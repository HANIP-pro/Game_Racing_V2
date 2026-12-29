// =============================================================================
// Procedural GT / Hypercar 3D Builder — PBR Clearcoat + Emissive + Volumetrics
// =============================================================================
import * as THREE from 'three';
import { createContactAOTexture } from './textures.js';

function createVolumetricBeam(length = 26, radius = 3.2, colorHex = 0xfff3cf, opacity = 0.22) {
  const geo = new THREE.ConeGeometry(radius, length, 16, 1, true);
  // Orient cone apex at origin, opening forward along +Z
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormalV, viewDir)), 1.6);
        float fadeLen = smoothstep(0.0, 0.9, vUv.y);
        float soft = fresnel * fadeLen * uOpacity;
        gl_FragColor = vec4(uColor, soft);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export function createCarModel() {
  const root = new THREE.Group();
  root.name = 'PlayerHypercar';

  // Glossy clearcoat metallic race paint (reflects golden-hour PMREM sky!)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd92638,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0x181e29,
    metalness: 0.45,
    roughness: 0.38,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    metalness: 0.92,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.8,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x141414,
    roughness: 0.93,
    metalness: 0.05,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.16,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3cf,
    emissiveIntensity: 3.4,
    roughness: 0.1,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xff1e2d,
    emissiveIntensity: 1.4,
    roughness: 0.18,
  });

  const rainLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xff0022,
    emissiveIntensity: 1.2,
  });

  const dashLedMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.8,
  });

  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.25,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });

  // Main low-slung sculpted chassis (+Z = forward)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.50, 4.76), bodyMat);
  chassis.position.set(0, 0.55, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  // Sloped nose cone & wheel arches
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.30, 1.42), bodyMat);
  nose.position.set(0, 0.44, 2.0);
  nose.rotation.x = 0.16;
  nose.castShadow = true;
  root.add(nose);

  for (const sx of [-0.94, 0.94]) {
    for (const sz of [1.44, -1.42]) {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 1.08), bodyMat);
      arch.position.set(sx, 0.68, sz);
      arch.castShadow = true;
      root.add(arch);
    }
  }

  // Center racing stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 4.78), stripeMat);
  stripe.position.set(0, 0.81, 0);
  root.add(stripe);

  // Carbon aero splitter, side skirts & diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.07, 0.78), carbonMat);
  splitter.position.set(0, 0.25, 2.4);
  root.add(splitter);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.62), carbonMat);
  diffuser.position.set(0, 0.28, -2.28);
  root.add(diffuser);

  const leftSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 2.75), carbonMat);
  leftSkirt.position.set(-1.04, 0.29, 0);
  root.add(leftSkirt);
  const rightSkirt = leftSkirt.clone();
  rightSkirt.position.x = 1.04;
  root.add(rightSkirt);

  // Reflective cockpit canopy
  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.42, 2.18), glassMat);
  cabinBase.position.set(0, 0.97, -0.15);
  cabinBase.castShadow = true;
  root.add(cabinBase);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 1.32), carbonMat);
  roof.position.set(0, 1.20, -0.22);
  root.add(roof);

  // Emissive dashboard RPM indicator strip (visible in Hood view & from cockpit!)
  const dashBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.06), dashLedMat);
  dashBar.position.set(0, 0.96, 0.68);
  root.add(dashBar);

  // Engine deck & dorsal aero fin
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 1.22), carbonMat);
  deck.position.set(0, 0.84, -1.55);
  root.add(deck);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.28), bodyMat);
  fin.position.set(0, 1.11, -1.52);
  root.add(fin);

  // Rear GT Wing
  const wingPlane = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.06, 0.48), carbonMat);
  wingPlane.position.set(0, 1.28, -2.26);
  wingPlane.rotation.x = -0.12;
  wingPlane.castShadow = true;
  root.add(wingPlane);

  for (const sx of [-0.62, 0.62]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.32), carbonMat);
    pylon.position.set(sx, 1.03, -2.18);
    root.add(pylon);
  }
  for (const sx of [-1.10, 1.10]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.56), bodyMat);
    endplate.position.set(sx, 1.26, -2.26);
    root.add(endplate);
  }

  // Emissive Headlights + Volumetric Additive Light Cones
  const beams = [];
  for (const sx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.12), headlightMat);
    hl.position.set(sx, 0.56, 2.44);
    root.add(hl);

    const beam = createVolumetricBeam(26, 3.0, 0xfff1cc, 0.16);
    beam.position.set(sx, 0.54, 2.48);
    beam.rotation.x = 0.08; // tilted gently onto tarmac
    root.add(beam);
    beams.push(beam);
  }

  // Rear Emissive Brake Bar + Center Rain Fog Light
  const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.11, 0.09), brakeLightMat);
  brakeBar.position.set(0, 0.64, -2.39);
  root.add(brakeBar);

  const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), rainLightMat);
  rainLight.position.set(0, 0.28, -2.59);
  root.add(rainLight);

  // Wheels + Individual Contact AO Shadows
  const aoTex = createContactAOTexture();
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelAoGeo = new THREE.PlaneGeometry(0.95, 1.35);

  const wheelMeshes = [];
  const frontPivots = [];
  const wheelCoords = [
    { x: -1.06, y: 0.36, z: 1.44, front: true },
    { x: 1.06, y: 0.36, z: 1.44, front: true },
    { x: -1.08, y: 0.36, z: -1.42, front: false },
    { x: 1.08, y: 0.36, z: -1.42, front: false },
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

    // Individual wheel AO shadow
    const wAo = new THREE.Mesh(wheelAoGeo, aoMat);
    wAo.rotation.x = -Math.PI / 2;
    wAo.position.set(wc.x, 0.04, wc.z);
    root.add(wAo);
  }

  // Soft main chassis baked AO / contact shadow
  const chassisAo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.2), aoMat);
  chassisAo.rotation.x = -Math.PI / 2;
  chassisAo.position.y = 0.03;
  root.add(chassisAo);

  return {
    root,
    frontPivots,
    wheelMeshes,
    brakeLightMat,
    beams,
    setSteerAndSpin(steerAngle, wheelSpinAngle, braking, speedNorm = 0) {
      for (const p of frontPivots) p.rotation.y = steerAngle;
      for (const w of wheelMeshes) w.rotation.x = wheelSpinAngle;
      // Bright HDR emissive flare when braking so selective Bloom catches it!
      brakeLightMat.emissiveIntensity = braking ? 5.2 : 1.1;
      rainLightMat.emissiveIntensity = braking ? 4.4 : 1.2;
      // Dashboard shift-light transitions green -> amber -> red with speed
      if (speedNorm < 0.55) {
        dashLedMat.emissive.setHex(0x10b981);
      } else if (speedNorm < 0.82) {
        dashLedMat.emissive.setHex(0xf59e0b);
      } else {
        dashLedMat.emissive.setHex(0xef4444);
      }
      dashLedMat.emissiveIntensity = 1.6 + speedNorm * 1.8;
    },
  };
}
