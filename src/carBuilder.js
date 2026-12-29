// =============================================================================
// Procedural GT / Hypercar 3D Prototype Builder (Zero external GLB needed)
// =============================================================================
import * as THREE from 'three';

export function createCarModel() {
  const root = new THREE.Group();
  root.name = 'PlayerHypercar';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe63946,
    metalness: 0.72,
    roughness: 0.22,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    metalness: 0.35,
    roughness: 0.52,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.9,
    roughness: 0.08,
    emissive: 0x0b1930,
    emissiveIntensity: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x141414,
    roughness: 0.88,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    metalness: 0.85,
    roughness: 0.22,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xff1e2d,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.3,
    roughness: 0.3,
  });

  // Main low-slung chassis (+Z = forward, so yaw aligns cleanly with heading)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.52, 4.72), bodyMat);
  chassis.position.set(0, 0.56, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  // Sloped nose cone
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.32, 1.35), bodyMat);
  nose.position.set(0, 0.45, 2.0);
  nose.rotation.x = 0.14;
  nose.castShadow = true;
  root.add(nose);

  // Racing livery center stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 4.74), stripeMat);
  stripe.position.set(0, 0.83, 0.0);
  root.add(stripe);

  // Side skirts & aero splitter/diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.72), carbonMat);
  splitter.position.set(0, 0.26, 2.38);
  root.add(splitter);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.2, 0.6), carbonMat);
  diffuser.position.set(0, 0.28, -2.26);
  root.add(diffuser);

  const leftSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 2.7), carbonMat);
  leftSkirt.position.set(-1.02, 0.30, 0);
  root.add(leftSkirt);
  const rightSkirt = leftSkirt.clone();
  rightSkirt.position.x = 1.02;
  root.add(rightSkirt);

  // Cabin canopy (sleek teardrop silhouette)
  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 2.15), glassMat);
  cabinBase.position.set(0, 0.98, -0.15);
  cabinBase.castShadow = true;
  root.add(cabinBase);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.35), carbonMat);
  roof.position.set(0, 1.21, -0.22);
  root.add(roof);

  // Rear engine deck & dorsal fin
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 1.2), carbonMat);
  deck.position.set(0, 0.86, -1.55);
  root.add(deck);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.25), bodyMat);
  fin.position.set(0, 1.12, -1.52);
  root.add(fin);

  // Rear GT Wing
  const wingPlane = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.06, 0.48), carbonMat);
  wingPlane.position.set(0, 1.26, -2.26);
  wingPlane.rotation.x = -0.12;
  wingPlane.castShadow = true;
  root.add(wingPlane);

  for (const sx of [-0.62, 0.62]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.3), carbonMat);
    pylon.position.set(sx, 1.02, -2.18);
    root.add(pylon);
  }
  for (const sx of [-1.08, 1.08]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.56), bodyMat);
    endplate.position.set(sx, 1.24, -2.26);
    root.add(endplate);
  }

  // Headlights (front = +Z)
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.12), headlightMat);
    hl.position.set(sx, 0.56, 2.42);
    root.add(hl);
  }

  // Rear LED light bar (rear = -Z)
  const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.11, 0.08), brakeLightMat);
  brakeBar.position.set(0, 0.64, -2.37);
  root.add(brakeBar);

  // Wheels (4 wheels, front pair inside steering pivots)
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelMeshes = [];
  const frontPivots = [];
  const wheelCoords = [
    { x: -1.04, y: 0.36, z: 1.44, front: true },
    { x: 1.04, y: 0.36, z: 1.44, front: true },
    { x: -1.06, y: 0.36, z: -1.42, front: false },
    { x: 1.06, y: 0.36, z: -1.42, front: false },
  ];

  for (const wc of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wc.y, wc.z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    spin.add(tire, rim);
    pivot.add(spin);
    root.add(pivot);
    wheelMeshes.push(spin);
    if (wc.front) frontPivots.push(pivot);
  }

  // Soft ground shadow contact quad under car
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(32, 64, 6, 32, 64, 48);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 6.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.05;
  root.add(contactShadow);

  return {
    root,
    frontPivots,
    wheelMeshes,
    brakeLightMat,
    setSteerAndSpin(steerAngle, wheelSpinAngle, braking) {
      for (const p of frontPivots) p.rotation.y = steerAngle;
      for (const w of wheelMeshes) w.rotation.x = wheelSpinAngle;
      brakeLightMat.emissiveIntensity = braking ? 3.2 : 0.7;
    },
  };
}
