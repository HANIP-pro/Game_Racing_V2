// =============================================================================
// Post-Processing Pipeline (100% local Three.js ESM, zero CDN)
// - Subtle selective UnrealBloomPass (emissive lamps, brake bars, sun glints)
// - Custom Radial Speed Motion Blur + Cinematic Color Grading ShaderPass
//   (warm golden highlights, cool shadows, subtle contrast & vignette)
// - OutputPass (ACES Filmic tone mapping + sRGB output)
// =============================================================================
import * as THREE from 'three';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';

const SpeedGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeedNorm: { value: 0.0 },
    uNosAmount: { value: 0.0 },
    uContrast: { value: 1.07 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSpeedNorm;
    uniform float uNosAmount;
    uniform float uContrast;
    varying vec2 vUv;

    void main() {
      vec2 center = vec2(0.5);
      vec2 dir = vUv - center;
      float dist = length(dir);

      // Speed-based radial motion blur amplified dramatically by NOS turbo!
      float blurAmt = (uSpeedNorm * uSpeedNorm * 0.016 + uNosAmount * 0.022) * smoothstep(0.16, 0.72, dist);
      vec3 col = vec3(0.0);
      if (blurAmt > 0.0005) {
        for (int i = 0; i < 6; i++) {
          float t = (float(i) / 5.0 - 0.5) * blurAmt;
          col += texture2D(tDiffuse, vUv - dir * t).rgb;
        }
        col /= 6.0;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      // Subtle chromatic kick along outer edge during NOS burst
      if (uNosAmount > 0.05) {
        float ca = uNosAmount * 0.0038 * smoothstep(0.28, 0.85, dist);
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        col.r = mix(col.r, r, 0.45 * uNosAmount);
        col.b = mix(col.b, b, 0.45 * uNosAmount);
      }

      // Subtle cinematic color grading: cool shadows, warm golden highlights
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 coolShadow = vec3(0.95, 0.98, 1.06);
      vec3 warmHigh = vec3(1.06, 1.01, 0.94);
      col *= mix(coolShadow, warmHigh, smoothstep(0.18, 0.78, lum));

      // Gentle contrast punch
      col = (col - 0.5) * uContrast + 0.5;

      // Subtle vignette + electric cyan NOS rim glow
      float edgeMask = smoothstep(0.45, 0.96, dist);
      float vig = 1.0 - edgeMask * (0.20 + uSpeedNorm * 0.14);
      col *= vig;
      col += vec3(0.0, 0.42, 0.65) * edgeMask * uNosAmount * 0.24;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export function createPostFX(renderer, scene, camera) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const composer = new EffectComposer(renderer);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // True selective HDR bloom at half resolution (~75% less GPU fill-rate, identical soft glow!)
  const bw = Math.max(1, Math.floor(width * 0.5));
  const bh = Math.max(1, Math.floor(height * 0.5));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.24, 0.36, 1.04);
  composer.addPass(bloomPass);

  const speedGradePass = new ShaderPass(SpeedGradeShader);
  composer.addPass(speedGradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    bloomPass,
    setSpeedNorm(v) {
      speedGradePass.uniforms.uSpeedNorm.value = Math.max(0, Math.min(1, v));
    },
    setNosAmount(v) {
      const clamped = Math.max(0, Math.min(1, v));
      speedGradePass.uniforms.uNosAmount.value = clamped;
      bloomPass.strength = 0.24 + clamped * 0.16;
    },
    setSize(w, h) {
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    },
    render() {
      composer.render();
    },
  };
}
