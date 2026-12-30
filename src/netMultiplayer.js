// =============================================================================
// PeerJS P2P Multiplayer Manager (Option A — Free, Zero Account, GitHub Pages)
// Star topology: Host creates room code -> Guests join directly via WebRTC
// DataChannel using free Google STUN servers & PeerJS public signaling.
// Supports 2-5 human players + optional AI filling empty grid slots.
// =============================================================================

const ROOM_PREFIX = 'apexia-v2-room-';
const MAX_PLAYERS = 5;
const SEND_INTERVAL_MS = 55; // ~18 Hz smooth real-time updates

const PEER_ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function createMultiplayerManager(callbacks = {}) {
  let peer = null;
  let hostConn = null;        // Guest -> Host connection
  const guestConns = new Map(); // Host -> Map<peerId, DataConnection>
  const players = new Map();  // peerId -> { id, name, carId, isHost, slot }

  let role = 'offline';       // 'offline' | 'host' | 'guest'
  let roomCode = '';
  let myId = '';
  let fillAi = true;
  let hostSettings = null;
  let lastSendTs = 0;
  let statusText = 'Offline';

  function emitStatus(msg, state = 'idle') {
    statusText = msg;
    callbacks.onStatus?.(msg, state);
  }

  function getSortedPlayers() {
    return Array.from(players.values()).sort((a, b) => a.slot - b.slot);
  }

  function reassignSlots() {
    let slot = 0;
    for (const p of players.values()) {
      if (p.isHost) {
        p.slot = 0;
        slot = 1;
        break;
      }
    }
    for (const p of players.values()) {
      if (!p.isHost) {
        p.slot = slot++;
      }
    }
  }

  function broadcastFromHost(msg, excludePeerId = null) {
    if (role !== 'host') return;
    for (const [pid, conn] of guestConns.entries()) {
      if (pid === excludePeerId) continue;
      if (conn && conn.open) {
        try { conn.send(msg); } catch {}
      }
    }
  }

  function emitLobby() {
    reassignSlots();
    const list = getSortedPlayers();
    callbacks.onLobbyUpdate?.({
      role,
      roomCode,
      myId,
      fillAi,
      settings: hostSettings,
      players: list,
    });
    if (role === 'host') {
      broadcastFromHost({
        type: 'lobby',
        roomCode,
        fillAi,
        settings: hostSettings,
        players: list,
      });
    }
  }

  function ensurePeerLib() {
    if (typeof window.Peer !== 'function') {
      emitStatus('Library PeerJS belum dimuat — coba refresh halaman.', 'error');
      return false;
    }
    return true;
  }

  function destroyPeer() {
    try { hostConn?.close(); } catch {}
    hostConn = null;
    for (const conn of guestConns.values()) {
      try { conn.close(); } catch {}
    }
    guestConns.clear();
    players.clear();
    if (peer) {
      try { peer.destroy(); } catch {}
      peer = null;
    }
    role = 'offline';
    roomCode = '';
    myId = '';
  }

  function handleHostData(fromPeerId, msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'hello') {
      if (players.size >= MAX_PLAYERS && !players.has(fromPeerId)) {
        const c = guestConns.get(fromPeerId);
        if (c && c.open) {
          try { c.send({ type: 'room_full' }); } catch {}
          setTimeout(() => { try { c.close(); } catch {} }, 120);
        }
        return;
      }
      players.set(fromPeerId, {
        id: fromPeerId,
        name: String(msg.name || 'Pemain').trim().slice(0, 14) || 'Pemain',
        carId: msg.carId || 'rosso_veloce',
        isHost: false,
        slot: players.size,
      });
      emitLobby();
      emitStatus(`Room ${roomCode} aktif (${players.size}/${MAX_PLAYERS} pemain)`, 'connected');
    } else if (msg.type === 'pick') {
      const p = players.get(fromPeerId);
      if (p) {
        if (msg.name) p.name = String(msg.name).trim().slice(0, 14) || p.name;
        if (msg.carId) p.carId = msg.carId;
        emitLobby();
      }
    } else if (msg.type === 'state') {
      const payload = { ...msg, id: fromPeerId };
      callbacks.onRemoteState?.(payload);
      // Relay guest state to all other guests
      broadcastFromHost(payload, fromPeerId);
    } else if (msg.type === 'player_finished') {
      const payload = { ...msg, id: fromPeerId };
      callbacks.onPlayerFinished?.(payload);
      broadcastFromHost(payload, fromPeerId);
    }
  }

  function handleGuestData(msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'lobby') {
      fillAi = Boolean(msg.fillAi);
      hostSettings = msg.settings || hostSettings;
      players.clear();
      if (Array.isArray(msg.players)) {
        for (const p of msg.players) players.set(p.id, p);
      }
      callbacks.onLobbyUpdate?.({
        role,
        roomCode: msg.roomCode || roomCode,
        myId,
        fillAi,
        settings: hostSettings,
        players: getSortedPlayers(),
      });
      emitStatus(`Terhubung ke Room ${roomCode} (${players.size}/${MAX_PLAYERS} pemain)`, 'connected');
    } else if (msg.type === 'map_switch') {
      callbacks.onMapSwitch?.(msg);
    } else if (msg.type === 'room_full') {
      emitStatus('Room sudah penuh (maks 5 pemain).', 'error');
      destroyPeer();
      callbacks.onError?.('Room sudah penuh (maks 5 pemain).');
    } else if (msg.type === 'start') {
      callbacks.onRaceStart?.(msg);
    } else if (msg.type === 'state') {
      if (msg.id && msg.id !== myId) callbacks.onRemoteState?.(msg);
    } else if (msg.type === 'player_finished') {
      if (msg.id && msg.id !== myId) callbacks.onPlayerFinished?.(msg);
    } else if (msg.type === 'results_sync') {
      callbacks.onResultsSync?.(msg.results || []);
    } else if (msg.type === 'ai_sync') {
      callbacks.onAiSync?.(msg.ai || []);
    } else if (msg.type === 'peer_left') {
      if (msg.id) {
        players.delete(msg.id);
        callbacks.onPeerLeft?.(msg.id);
        emitLobby();
      }
    } else if (msg.type === 'return_lobby') {
      callbacks.onReturnLobby?.();
    }
  }

  function createRoom({ name, carId, settings, fillAi: wantAi = true, preferredCode = '' }) {
    if (!ensurePeerLib()) return Promise.reject(new Error('PeerJS missing'));
    destroyPeer();

    role = 'host';
    roomCode = normalizeRoomCode(preferredCode) || generateRoomCode();
    fillAi = Boolean(wantAi);
    hostSettings = { ...settings };
    const peerId = `${ROOM_PREFIX}${roomCode}`;
    emitStatus(`Membuat Room ${roomCode}...`, 'connecting');

    return new Promise((resolve, reject) => {
      try {
        peer = new window.Peer(peerId, { config: PEER_ICE_CONFIG, debug: 0 });
      } catch (err) {
        destroyPeer();
        emitStatus('Gagal menginisialisasi koneksi P2P.', 'error');
        return reject(err);
      }

      const failTimer = setTimeout(() => {
        if (role === 'host' && !myId) {
          emitStatus('Server signaling sibuk — coba lagi sebentar.', 'error');
          destroyPeer();
          reject(new Error('Signaling timeout'));
        }
      }, 12000);

      peer.on('open', (id) => {
        clearTimeout(failTimer);
        myId = id;
        players.set(myId, {
          id: myId,
          name: String(name || 'Host').trim().slice(0, 14) || 'Host',
          carId,
          isHost: true,
          slot: 0,
        });
        emitStatus(`Room ${roomCode} siap! Bagikan kode/link ke teman.`, 'connected');
        emitLobby();
        resolve({ roomCode, peerId: id });
      });

      peer.on('connection', (conn) => {
        conn.on('open', () => {
          guestConns.set(conn.peer, conn);
        });
        conn.on('data', (data) => handleHostData(conn.peer, data));
        conn.on('close', () => {
          guestConns.delete(conn.peer);
          if (players.has(conn.peer)) {
            players.delete(conn.peer);
            broadcastFromHost({ type: 'peer_left', id: conn.peer });
            callbacks.onPeerLeft?.(conn.peer);
            emitLobby();
          }
        });
        conn.on('error', () => {
          guestConns.delete(conn.peer);
        });
      });

      peer.on('error', (err) => {
        clearTimeout(failTimer);
        if (err && err.type === 'unavailable-id') {
          // Retry once with a fresh random code
          destroyPeer();
          createRoom({ name, carId, settings, fillAi: wantAi }).then(resolve).catch(reject);
          return;
        }
        emitStatus(`Koneksi gagal (${err?.type || 'offline'}).`, 'error');
        callbacks.onError?.(`Koneksi gagal (${err?.type || 'offline'})`);
        reject(err);
      });
    });
  }

  function joinRoom({ code, name, carId }) {
    if (!ensurePeerLib()) return Promise.reject(new Error('PeerJS missing'));
    const cleanCode = normalizeRoomCode(code);
    if (cleanCode.length < 4) {
      emitStatus('Masukkan kode room yang valid (4–6 huruf/angka).', 'error');
      return Promise.reject(new Error('Invalid room code'));
    }

    destroyPeer();
    role = 'guest';
    roomCode = cleanCode;
    const hostPeerId = `${ROOM_PREFIX}${roomCode}`;
    emitStatus(`Menghubungkan ke Room ${roomCode}...`, 'connecting');

    return new Promise((resolve, reject) => {
      try {
        peer = new window.Peer(undefined, { config: PEER_ICE_CONFIG, debug: 0 });
      } catch (err) {
        destroyPeer();
        emitStatus('Gagal menginisialisasi koneksi P2P.', 'error');
        return reject(err);
      }

      let settled = false;
      const failTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          emitStatus(`Room ${roomCode} tidak ditemukan atau jaringan diblokir.`, 'error');
          destroyPeer();
          reject(new Error('Join timeout'));
        }
      }, 13000);

      peer.on('open', (id) => {
        myId = id;
        hostConn = peer.connect(hostPeerId, { reliable: true });

        hostConn.on('open', () => {
          if (settled) return;
          settled = true;
          clearTimeout(failTimer);
          hostConn.send({
            type: 'hello',
            name: String(name || 'Pemain').trim().slice(0, 14) || 'Pemain',
            carId,
          });
          emitStatus(`Terhubung ke Room ${roomCode}! Menunggu Host mulai.`, 'connected');
          resolve({ roomCode, peerId: id });
        });

        hostConn.on('data', handleGuestData);

        hostConn.on('close', () => {
          if (role === 'guest') {
            emitStatus('Host keluar dari room.', 'error');
            destroyPeer();
            callbacks.onHostDisconnected?.();
          }
        });

        hostConn.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(failTimer);
            emitStatus(`Gagal masuk ke Room ${roomCode}.`, 'error');
            destroyPeer();
            reject(err);
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(failTimer);
          const msg = err?.type === 'peer-unavailable'
            ? `Room ${roomCode} tidak aktif / salah kode.`
            : `Koneksi gagal (${err?.type || 'offline'}).`;
          emitStatus(msg, 'error');
          destroyPeer();
          reject(err);
        }
      });
    });
  }

  function leaveRoom() {
    destroyPeer();
    emitStatus('Offline', 'idle');
    callbacks.onLobbyUpdate?.({
      role: 'offline',
      roomCode: '',
      myId: '',
      fillAi: true,
      settings: hostSettings,
      players: [],
    });
  }

  function updateSelfLobby({ name, carId }) {
    if (role === 'host') {
      const me = players.get(myId);
      if (me) {
        if (name) me.name = String(name).trim().slice(0, 14) || me.name;
        if (carId) me.carId = carId;
        emitLobby();
      }
    } else if (role === 'guest' && hostConn && hostConn.open) {
      hostConn.send({ type: 'pick', name, carId });
    }
  }

  function updateHostSettings(settings, nextFillAi) {
    if (role !== 'host') return;
    if (settings) hostSettings = { ...settings };
    if (typeof nextFillAi === 'boolean') fillAi = nextFillAi;
    emitLobby();
  }

  function hostStartRace(payload) {
    if (role !== 'host') return;
    broadcastFromHost({ type: 'start', ...payload });
  }

  function hostReturnLobby() {
    if (role !== 'host') return;
    broadcastFromHost({ type: 'return_lobby' });
  }

  function sendRaceState(statePayload, force = false) {
    if (role === 'offline') return;
    const now = performance.now();
    if (!force && now - lastSendTs < SEND_INTERVAL_MS) return;
    lastSendTs = now;
    const msg = { type: 'state', id: myId, ...statePayload };
    if (role === 'host') {
      broadcastFromHost(msg);
    } else if (hostConn && hostConn.open) {
      try { hostConn.send(msg); } catch {}
    }
  }

  function hostBroadcastMapSwitch(mapId, settings) {
    if (role !== 'host') return;
    if (settings) hostSettings = { ...settings, mapId };
    broadcastFromHost({
      type: 'map_switch',
      roomCode,
      mapId,
      settings: hostSettings,
    });
  }

  function sendFinish(finishPayload) {
    if (role === 'offline') return;
    const msg = { type: 'player_finished', id: myId, ...finishPayload };
    if (role === 'host') {
      broadcastFromHost(msg);
    } else if (hostConn && hostConn.open) {
      try { hostConn.send(msg); } catch {}
    }
  }

  function hostSendResults(results) {
    if (role !== 'host') return;
    broadcastFromHost({ type: 'results_sync', results });
  }

  function hostSendAiSync(aiStates) {
    if (role !== 'host') return;
    broadcastFromHost({ type: 'ai_sync', ai: aiStates });
  }

  return {
    createRoom,
    joinRoom,
    leaveRoom,
    updateSelfLobby,
    updateHostSettings,
    hostStartRace,
    hostReturnLobby,
    hostBroadcastMapSwitch,
    sendRaceState,
    sendFinish,
    hostSendResults,
    hostSendAiSync,
    getRole: () => role,
    isActive: () => role !== 'offline',
    isHost: () => role === 'host',
    isGuest: () => role === 'guest',
    getRoomCode: () => roomCode,
    getMyId: () => myId,
    getFillAi: () => fillAi,
    getHostSettings: () => hostSettings,
    getPlayers: () => getSortedPlayers(),
    getStatus: () => statusText,
    getInviteUrl: (mapId = '') => {
      if (!roomCode) return '';
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomCode);
      if (mapId) url.searchParams.set('map', mapId);
      return url.toString();
    },
  };
}
