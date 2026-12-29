// =============================================================================
// Procedural Historical & Ancient World Landmarks Builder (Zero GLB / Zero CDN)
// Fills open infield islands, meadows, coastal hills, and mountain flanks:
//   - Ancient Egypt: Great Pyramid + Companions, Sphinx, Twin Obelisks
//   - Ancient Greece: Parthenon Marble Temple, Semicircular Amphitheater
//   - Ancient Rome: Multi-Tier Colosseum, Stone Aqueduct, Triumphal Arch
//   - Medieval Europe: Gothic Castle, Animated Windmill, Terracotta Village
//   - World Icons: 5-Tier Pagoda, Megalithic Stone Circle, Modern City Towers
// =============================================================================
import * as THREE from 'three';

function makeSandstoneMat(color = 0xd6b57c, rough = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.04 });
}
function makeMarbleMat(color = 0xefeae0, rough = 0.52) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.06 });
}
function makeStoneMat(color = 0x9ca3af, rough = 0.90) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
}

// =============================================================================
// 1. ANCIENT EGYPT (Giza Pyramid Complex + Sphinx + Twin Obelisks)
// =============================================================================
function buildEgyptianComplex() {
  const g = new THREE.Group();
  g.name = 'EgyptComplex';

  const sandPad = new THREE.Mesh(
    new THREE.CylinderGeometry(132, 146, 8, 28),
    makeSandstoneMat(0xdcbf82, 0.96)
  );
  sandPad.position.y = -2;
  g.add(sandPad);

  const limeMat = makeSandstoneMat(0xd8b473, 0.90);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.22,
  });

  // Helper: Stepped-profile Great Pyramid with gleaming gold capstone!
  const addPyramid = (x, z, radius, height, hasGoldCap = true) => {
    const p = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 4), limeMat);
    base.position.y = height * 0.5;
    base.rotation.y = Math.PI / 4;
    base.castShadow = true;
    base.receiveShadow = true;
    p.add(base);

    // Subtle limestone tier ridges
    for (let t = 1; t <= 4; t++) {
      const f = t / 5;
      const r = radius * (1 - f) * 1.015;
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, 1.4, 4), makeSandstoneMat(0xc49c5d, 0.94));
      ridge.position.y = height * f;
      ridge.rotation.y = Math.PI / 4;
      p.add(ridge);
    }

    if (hasGoldCap) {
      const capH = height * 0.14;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.145, capH, 4), goldMat);
      cap.position.y = height - capH * 0.45;
      cap.rotation.y = Math.PI / 4;
      p.add(cap);
    }
    p.position.set(x, 0, z);
    g.add(p);
  };

  addPyramid(0, 0, 76, 86, true);       // Great Pyramid of Giza
  addPyramid(-88, 66, 48, 56, true);    // Khafre companion
  addPyramid(-126, -42, 30, 36, false); // Menkaure companion

  // Great Sphinx silhouette facing outward
  const sphinx = new THREE.Group();
  const sMat = makeSandstoneMat(0xcba364, 0.92);
  const body = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 38), sMat);
  body.position.set(0, 6, 0);
  const pawL = new THREE.Mesh(new THREE.BoxGeometry(5, 4.5, 16), sMat);
  pawL.position.set(-6, 2.25, 22);
  const pawR = pawL.clone();
  pawR.position.x = 6;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(15, 16, 14), sMat);
  chest.position.set(0, 10, 14);
  const head = new THREE.Mesh(new THREE.BoxGeometry(10, 11, 10), sMat);
  head.position.set(0, 21, 15);
  const nemes = new THREE.Mesh(new THREE.ConeGeometry(10.5, 15, 4), makeSandstoneMat(0xb68a4b, 0.9));
  nemes.position.set(0, 19, 13.5);
  nemes.rotation.y = Math.PI / 4;
  sphinx.add(body, pawL, pawR, chest, head, nemes);
  sphinx.position.set(88, 1, 44);
  sphinx.rotation.y = 0.65;
  g.add(sphinx);

  // Twin Obelisks
  for (const sx of [-24, 24]) {
    const ob = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 6), sMat);
    plinth.position.y = 2.5;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.3, 30, 4), makeSandstoneMat(0xe2c799, 0.82));
    shaft.position.y = 20;
    shaft.rotation.y = Math.PI / 4;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.2, 4), goldMat);
    tip.position.y = 37;
    tip.rotation.y = Math.PI / 4;
    ob.add(plinth, shaft, tip);
    ob.position.set(78 + sx * 0.6, 1, -24 + sx * 0.8);
    g.add(ob);
  }

  return g;
}

// =============================================================================
// 2. ANCIENT GREECE (Parthenon Marble Temple + Semicircular Amphitheater)
// =============================================================================
function buildGreekComplex() {
  const g = new THREE.Group();
  g.name = 'GreekComplex';

  const marble = makeMarbleMat(0xf4efe4, 0.48);
  const trim = makeMarbleMat(0xdcd3c0, 0.58);

  // Parthenon Temple on stepped marble stylobate
  const temple = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(46 + (2 - i) * 4, 2.0, 74 + (2 - i) * 4), trim);
    step.position.y = i * 2.0 + 1.0;
    temple.add(step);
  }
  const colGeo = new THREE.CylinderGeometry(1.25, 1.55, 22, 10);
  // Front & back rows (8 columns) + side rows (12 columns)
  for (let i = 0; i < 8; i++) {
    const x = -18 + (i / 7) * 36;
    for (const z of [-31, 31]) {
      const col = new THREE.Mesh(colGeo, marble);
      col.position.set(x, 17, z);
      temple.add(col);
    }
  }
  for (let j = 1; j < 11; j++) {
    const z = -31 + (j / 11) * 62;
    for (const x of [-18, 18]) {
      const col = new THREE.Mesh(colGeo, marble);
      col.position.set(x, 17, z);
      temple.add(col);
    }
  }
  // Inner cella sanctuary
  const cella = new THREE.Mesh(new THREE.BoxGeometry(24, 18, 44), trim);
  cella.position.set(0, 15, 0);
  temple.add(cella);
  // Entablature & iconic triangular pediment roof
  const beam = new THREE.Mesh(new THREE.BoxGeometry(42, 4.5, 68), marble);
  beam.position.y = 30.2;
  temple.add(beam);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(28, 11, 4), trim);
  roof.scale.set(1.06, 1.0, 1.75);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 37.8;
  temple.add(roof);
  g.add(temple);

  // Greek Semicircular Amphitheater nearby
  const amp = new THREE.Group();
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 2, 20), trim);
  stage.position.y = 1;
  amp.add(stage);
  for (let r = 0; r < 5; r++) {
    const rad = 18 + r * 5.2;
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 2.2, 6, 20, Math.PI),
      makeMarbleMat(r % 2 === 0 ? 0xe7e0d2 : 0xd3cab8, 0.72)
    );
    arc.rotation.x = Math.PI / 2;
    arc.position.y = 2.5 + r * 3.0;
    amp.add(arc);
  }
  amp.position.set(58, 0, -14);
  amp.rotation.y = -0.6;
  g.add(amp);

  return g;
}

// =============================================================================
// 3. ANCIENT ROME (Colosseum + Multi-Arch Aqueduct + Triumphal Arch)
// =============================================================================
function buildRomanColosseum() {
  const g = new THREE.Group();
  g.name = 'RomanColosseum';

  const travertine = makeMarbleMat(0xd9cab0, 0.72);
  const darkArch = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.96 });
  const sandArena = makeSandstoneMat(0xcbb283, 0.95);

  const scaleX = 1.24;
  // Grounded stone plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(58, 62, 6, 28), travertine);
  base.scale.set(scaleX, 1, 1);
  base.position.y = 2;
  g.add(base);

  // Arena sandy floor inside bowl
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 4.5, 24), sandArena);
  floor.scale.set(scaleX, 1, 1);
  floor.position.y = 3;
  g.add(floor);

  // 3 stacked concentric outer arcade tiers + dark arched recesses
  for (let tier = 0; tier < 3; tier++) {
    const r = 56 - tier * 1.2;
    const h = 10.5;
    const y = 10 + tier * 11.2;

    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: tier === 2 ? 0xcabaa0 : 0xd9cab0, roughness: 0.72, side: THREE.DoubleSide })
    );
    wall.scale.set(scaleX, 1, 1);
    wall.position.y = y;
    g.add(wall);

    // Inner seating bowl ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r - 4.5, 3.2, 6, 28),
      travertine
    );
    ring.scale.set(scaleX, 1, 1);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y + 4.5;
    g.add(ring);

    // Arcade dark arch windows around exterior
    const archCount = 24;
    for (let a = 0; a < archCount; a++) {
      const ang = (a / archCount) * Math.PI * 2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.2, 1.4), darkArch);
      win.position.set(Math.cos(ang) * r * scaleX * 1.005, y - 0.8, Math.sin(ang) * r * 1.005);
      win.rotation.y = -ang + Math.PI / 2;
      g.add(win);
    }
  }

  // Crowning broken attic rim for iconic Roman silhouette
  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(53.5, 2.5, 6, 28, Math.PI * 1.45),
    makeMarbleMat(0xcbbca3, 0.75)
  );
  crown.scale.set(scaleX, 1, 1);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 39.5;
  g.add(crown);

  return g;
}

function buildRomanAqueduct(segments = 8) {
  const g = new THREE.Group();
  const stone = makeSandstoneMat(0xc9bca2, 0.86);
  const segLen = 22;
  const totalLen = segments * segLen;

  // Top water channel deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 8, 4.5, 8.2), stone);
  deck.position.y = 32;
  g.add(deck);

  // Lower deck cornice
  const mid = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 6, 2.8, 7.6), stone);
  mid.position.y = 18;
  g.add(mid);

  // Piers & semicircular arches
  for (let i = 0; i <= segments; i++) {
    const x = -totalLen * 0.5 + i * segLen;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.8, 34, 7.8), stone);
    pier.position.set(x, 15, 0);
    g.add(pier);

    if (i < segments) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(segLen * 0.39, 1.8, 6, 14, Math.PI), stone);
      arch.position.set(x + segLen * 0.5, 20, 0);
      g.add(arch);
    }
  }
  return g;
}

function buildTriumphalArch() {
  const g = new THREE.Group();
  const marble = makeMarbleMat(0xe8dfd0, 0.58);
  const trim = makeMarbleMat(0xcabca4, 0.68);
  const left = new THREE.Mesh(new THREE.BoxGeometry(9, 26, 10), marble);
  left.position.set(-10, 13, 0);
  const right = left.clone();
  right.position.x = 10;
  const top = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 11), marble);
  top.position.set(0, 29, 0);
  const attic = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 9), trim);
  attic.position.set(0, 35.5, 0);
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 1.6, 8, 16, Math.PI), trim);
  archRing.position.set(0, 17, 4.8);
  const archRing2 = archRing.clone();
  archRing2.position.z = -4.8;
  g.add(left, right, top, attic, archRing, archRing2);
  return g;
}

// =============================================================================
// 4. MEDIEVAL / ANCIENT EUROPE (Gothic Castle, Animated Windmill, Village)
// =============================================================================
function buildMedievalCastle() {
  const g = new THREE.Group();
  g.name = 'EuropeanCastle';

  const wallMat = makeStoneMat(0x7d8590, 0.88);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58, metalness: 0.2 });
  const trimMat = makeStoneMat(0x94a3b8, 0.82);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, emissive: 0x7f1d1d, emissiveIntensity: 0.25, side: THREE.DoubleSide });

  // Outer stone curtain walls
  const wThick = 6, wH = 22, span = 56;
  for (const z of [-span * 0.5, span * 0.5]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(span, wH, wThick), wallMat);
    w.position.set(0, wH * 0.5, z);
    g.add(w);
  }
  for (const x of [-span * 0.5, span * 0.5]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(wThick, wH, span), wallMat);
    w.position.set(x, wH * 0.5, 0);
    g.add(w);
  }

  // 4 Corner round towers with conical slate roofs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * span * 0.5, tz = sz * span * 0.5;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 34, 12), wallMat);
      tower.position.set(tx, 17, tz);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 7.6, 3, 12), trimMat);
      collar.position.set(tx, 34, tz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(9.4, 18, 12), roofMat);
      cone.position.set(tx, 44, tz);
      g.add(tower, collar, cone);
    }
  }

  // Central Gothic Keep Tower + Flagpole
  const keep = new THREE.Mesh(new THREE.BoxGeometry(22, 54, 22), wallMat);
  keep.position.set(0, 27, 0);
  const keepCap = new THREE.Mesh(new THREE.ConeGeometry(17.5, 22, 4), roofMat);
  keepCap.rotation.y = Math.PI / 4;
  keepCap.position.set(0, 64, 0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 14, 6), trimMat);
  pole.position.set(0, 79, 0);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), flagMat);
  banner.position.set(4, 83.5, 0);
  g.add(keep, keepCap, pole, banner);

  return g;
}

function buildWindmill(animatedRotors) {
  const g = new THREE.Group();
  const stone = makeMarbleMat(0xdcd6c8, 0.85);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.8, side: THREE.DoubleSide });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 8.6, 26, 10), stone);
  body.position.y = 13;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(6.8, 8.5, 10), roofMat);
  cap.position.y = 29.8;
  g.add(body, cap);

  const rotor = new THREE.Group();
  rotor.position.set(0, 23, 6.2);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 4) * Math.PI * 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 16, 0.6), woodMat);
    beam.position.y = 8;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 12.5), sailMat);
    sail.position.set(2.0, 9.2, 0.25);
    arm.add(beam, sail);
    rotor.add(arm);
  }
  g.add(rotor);
  animatedRotors.push(rotor);
  return g;
}

function buildEuropeanVillage() {
  const g = new THREE.Group();
  const plaster = makeMarbleMat(0xefe6d5, 0.82);
  const timber = new THREE.MeshStandardMaterial({ color: 0x4e3422, roughness: 0.9 });
  const roofTerracotta = new THREE.MeshStandardMaterial({ color: 0xb54c32, roughness: 0.78 });
  const roofSlate = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.68 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffdf99, emissive: 0xf59e0b, emissiveIntensity: 0.7 });

  const layout = [
    [-26, -12, 12, 10, 18, 0.15, true],
    [-8, -22, 14, 11, 16, -0.2, false],
    [16, -16, 13, 10, 19, 0.4, true],
    [-18, 14, 11, 9, 15, -0.35, true],
    [10, 18, 15, 11, 17, 0.1, false],
    [32, 6, 12, 10, 16, -0.45, true],
  ];

  for (const [x, z, w, h, d, rot, isRed] of layout) {
    const house = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plaster);
    box.position.y = h * 0.5;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, h * 0.78, 4), isRed ? roofTerracotta : roofSlate);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + h * 0.36;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.0, d + 0.3), timber);
    trim.position.y = h * 0.55;
    for (const wx of [-w * 0.25, w * 0.25]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.4), winMat);
      win.position.set(wx, h * 0.62, d * 0.5 + 0.05);
      house.add(win);
    }
    house.add(box, roof, trim);
    house.position.set(x, 0, z);
    house.rotation.y = rot;
    g.add(house);
  }

  // Stone village church steeple
  const church = new THREE.Mesh(new THREE.BoxGeometry(11, 24, 11), makeStoneMat(0x8c939c, 0.88));
  church.position.set(2, 12, -2);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(7.2, 22, 4), roofSlate);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(2, 34, -2);
  g.add(church, spire);

  return g;
}

// =============================================================================
// 5. WORLD ICONS (Japanese 5-Tier Pagoda, Megalithic Circle, Modern Towers)
// =============================================================================
function buildPagoda() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
  const darkRoof = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.2 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.2 });

  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.14;
    const y = i * 8.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(18 * s, 6.2, 18 * s), red);
    body.position.y = y + 3.1;
    const eave = new THREE.Mesh(new THREE.ConeGeometry(18 * s, 4.4, 4), darkRoof);
    eave.rotation.y = Math.PI / 4;
    eave.position.y = y + 7.4;
    g.add(body, eave);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 14, 8), gold);
  spire.position.y = 46;
  g.add(spire);
  return g;
}

function buildStoneCircle() {
  const g = new THREE.Group();
  const stone = makeStoneMat(0x7c838a, 0.94);
  const count = 10;
  const rad = 22;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 12.5, 2.8), stone);
    pillar.position.set(px, 6.2, pz);
    pillar.rotation.y = -ang + Math.PI / 2;
    g.add(pillar);
    if (i % 2 === 0) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.8, 3.2), stone);
      const nextA = ang + (Math.PI * 2) / count * 0.5;
      lintel.position.set(Math.cos(nextA) * rad, 13.6, Math.sin(nextA) * rad);
      lintel.rotation.y = -nextA + Math.PI / 2;
      g.add(lintel);
    }
  }
  return g;
}

function buildModernSkyline() {
  const g = new THREE.Group();
  const glassA = new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, emissive: 0x0ea5e9, emissiveIntensity: 0.22, metalness: 0.85, roughness: 0.14, clearcoat: 1 });
  const glassB = new THREE.MeshPhysicalMaterial({ color: 0x26323f, emissive: 0xf59e0b, emissiveIntensity: 0.14, metalness: 0.82, roughness: 0.18, clearcoat: 1 });
  const specs = [
    [-28, -10, 22, 86, 22, glassA],
    [4, 8, 26, 118, 20, glassB],
    [34, -14, 18, 70, 18, glassA],
  ];
  for (const [x, z, w, h, d, mat] of specs) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h * 0.5, z);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 8, d * 0.65), mat);
    crown.position.set(x, h + 4, z);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2a3c }));
    beacon.position.set(x, h + 10, z);
    g.add(b, crown, beacon);
  }
  return g;
}

// =============================================================================
// Smart Safe Placement Helper (checks ALL track corridors + grounds on terrain!)
// =============================================================================
function findSafeSpot(evalTerrain, track, targetX, targetZ, minClearance, maxSearchR = 520) {
  let best = null;
  for (let r = 0; r <= maxSearchR; r += 40) {
    const steps = r === 0 ? 1 : Math.min(20, Math.round((r / 40) * 6));
    for (let k = 0; k < steps; k++) {
      const ang = (k / steps) * Math.PI * 2;
      const x = targetX + Math.cos(ang) * r;
      const z = targetZ + Math.sin(ang) * r;
      const { y, near, oceanBlend } = evalTerrain(x, z);
      if (oceanBlend > 0.25 || y < 12) continue;
      if (near.absDist < minClearance) continue;
      // Avoid sheer cliffs
      const slope = Math.max(
        Math.abs(y - evalTerrain(x + 28, z).y),
        Math.abs(y - evalTerrain(x, z + 28).y)
      );
      if (slope > 22) continue;
      best = { x, y, z };
      break;
    }
    if (best) break;
  }
  return best;
}

export function buildWorldMonuments(world, track, evalTerrain, barrierOffset) {
  const b = track.bounds;
  const animatedRotors = [];
  const placedNames = [];

  const place = (name, obj, nx, nz, clearance, rotY = 0, scale = 1.0) => {
    const wx = b.minX + b.width * nx;
    const wz = b.minZ + b.depth * nz;
    const spot = findSafeSpot(evalTerrain, track, wx, wz, barrierOffset + clearance);
    if (!spot) return;
    obj.position.set(spot.x, spot.y - 2.5, spot.z);
    obj.rotation.y = rotY;
    obj.scale.setScalar(scale);
    world.add(obj);
    placedNames.push(name);
  };

  // 1. Ancient Egypt — Giza Pyramid Complex + Sphinx + Obelisks (strictly clear of S1!)
  place('Egypt', buildEgyptianComplex(), 0.78, 0.94, 240, -0.35, 1.45);
  place('EgyptEast', buildEgyptianComplex(), 0.95, 0.68, 240, 0.6, 1.25);

  // 2. Ancient Rome — Giant Colosseum (heart of the southern infield!)
  place('Colosseum', buildRomanColosseum(), 0.56, 0.78, 72, 0.4, 1.85);

  // 3. Ancient Rome — Twin Aqueducts across open infield meadows!
  place('AqueductEast', buildRomanAqueduct(8), 0.70, 0.62, 58, 0.18, 1.55);
  place('AqueductWest', buildRomanAqueduct(7), 0.36, 0.60, 52, -0.55, 1.35);

  // 4. Ancient Rome — Triumphal Arch overlooking S1 approach
  place('TriumphalArch', buildTriumphalArch(), 0.44, 0.80, 38, 0.0, 1.65);

  // 5. Ancient Greece — Parthenon Marble Temple & Amphitheater (coastal ridge!)
  place('Greece', buildGreekComplex(), 0.23, 0.72, 56, 0.55, 1.75);
  place('GreeceNorth', buildGreekComplex(), 0.15, 0.22, 56, -0.3, 1.45);

  // 6. Medieval Europe — Twin Gothic Castles (foothill overlooks!)
  place('CastleNE', buildMedievalCastle(), 0.63, 0.34, 52, 0.75, 1.85);
  place('CastleSE', buildMedievalCastle(), 0.94, 0.72, 58, -0.45, 1.6);

  // 7. Medieval Europe — Old Terracotta Villages + Spinning Windmills!
  place('VillageWest', buildEuropeanVillage(), 0.26, 0.48, 46, 0.2, 1.6);
  place('VillageSouth', buildEuropeanVillage(), 0.58, 0.95, 52, 0.9, 1.45);
  place('Windmill1', buildWindmill(animatedRotors), 0.22, 0.42, 34, 1.1, 1.6);
  place('Windmill2', buildWindmill(animatedRotors), 0.32, 0.44, 34, 0.4, 1.5);

  // 8. World Icon — Japanese 5-Tier Pagodas!
  place('PagodaNW', buildPagoda(), 0.36, 0.20, 38, 0.3, 1.9);
  place('PagodaEast', buildPagoda(), 0.78, 0.46, 40, -0.6, 1.65);

  // 9. World Icon — Stonehenge Megalithic Circle
  place('StoneCircle', buildStoneCircle(), 0.47, 0.40, 36, 0.0, 1.6);

  // 10. Modern Skyline Trio (grand coastal backdrop behind S1!)
  place('Skyline', buildModernSkyline(), 0.96, 0.92, 85, -0.5, 1.75);
  place('SkylineWest', buildModernSkyline(), 0.74, 0.96, 85, 0.35, 1.35);

  // 11. Outer-ring Medieval Watchtowers filling quiet hills
  const towerStone = makeStoneMat(0x88929f, 0.88);
  const towerRoof = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.62 });
  const outerSpots = [
    [0.08, 0.14], [0.95, 0.54], [0.46, 0.06], [0.96, 0.20], [0.64, 0.95], [0.14, 0.94],
    [0.04, 0.50], [0.24, 0.06], [0.80, 0.06], [0.86, 0.95],
  ];
  outerSpots.forEach(([nx, nz], idx) => {
    const wt = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.2, 28, 8), towerStone);
    base.position.y = 14;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(8.8, 12, 8), towerRoof);
    cap.position.y = 34;
    wt.add(base, cap);
    place(`Watchtower_${idx}`, wt, nx, nz, 34, idx * 0.6, 1.65);
  });

  return {
    count: placedNames.length,
    names: placedNames,
    update(dt) {
      for (const r of animatedRotors) r.rotation.z -= dt * 0.65;
    },
  };
}
