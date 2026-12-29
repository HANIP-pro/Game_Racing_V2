# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v11 — Free P2P Multiplayer Mabar via PeerJS WebRTC)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added in v11:
- **Local PeerJS Bundle (`vendor/peerjs/peerjs.min.js`, 92.8 KB):** Zero external library CDN dependency; free Google STUN servers + PeerJS public signaling.
- **P2P Multiplayer Manager (`src/netMultiplayer.js`):** Star topology (Host creates 5-char room code `apexia-v2-room-<CODE>` → up to 5 players join directly via WebRTC DataChannel), shareable invite link `?room=<CODE>`, throttled ~18 Hz state sync, graceful disconnect/room-full handling.
- **Mabar Lobby UI (`index.html`, `styles.css`, `src/main.js`):** `🌐 Mabar (Online)` button in Main Menu, player name persistence (`localStorage`), Create Room / Join Code / Copy Invite Link, optional `Isi slot kosong dengan lawan AI` toggle (Host-authoritative AI sync), live lobby player list showing chosen car accents & `HOST`/`P2..P5` badges, auto-open on `?room=CODE`.
- **In-Race Multiplayer Sync (`src/main.js`):** Dedicated GLB car instances per remote player (works even when multiple players pick the same car!), smooth exponential interpolation (`lerp`), floating real-name tags, distinct minimap dots, synchronized `3-2-1-GO!` countdown & settings (Mode, AI Difficulty, Time of Day, Weather), and unified standings/podium table.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright QA (`1280×720` menu + modal + `?room=APX92`; mobile `375×812` `?room=APX92`): **`PEERJS_LOADED: true`, `INVITE_PREFILL: APX92`, `0` console errors, `0` failed requests**.
- Pushed to `main` (GitHub Pages live).
