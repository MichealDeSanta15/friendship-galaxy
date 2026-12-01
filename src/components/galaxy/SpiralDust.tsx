import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

const VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uSpeed;
  uniform vec2 uPointer;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    // Gentle orbital swirl faster near the core
    float dist = length(pos.xz) + 0.001;
    float angle = uTime * uSpeed * (0.28 / (0.35 + dist * 0.08));
    float s = sin(angle);
    float c = cos(angle);
    pos.xz = mat2(c, -s, s, c) * pos.xz;

    // Vertical wave breathing + subtle cursor parallax
    pos.y += sin(uTime * 0.9 + aPhase + dist * 0.22) * 0.45;
    pos.x += uPointer.x * (0.6 + dist * 0.025);
    pos.y += uPointer.y * (0.6 + dist * 0.025);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase * 3.0);
    vAlpha = twinkle * smoothstep(110.0, 14.0, -mvPos.z);
    gl_PointSize = aScale * (260.0 / max(1.0, -mvPos.z)) * (0.75 + 0.4 * twinkle);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vColor, glow * vAlpha * 0.85);
  }
`;

export function SpiralDust() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { pointer } = useThree();
  const coreSpeed = useGalaxyStore((s) => s.shader.coreSpeed);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const count = 4800;
  const { positions, colors, scales, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sc = new Float32Array(count);
    const ph = new Float32Array(count);

    const cCore = new THREE.Color('#8fd3ff');
    const cMid = new THREE.Color('#c9a4ff');
    const cOuter = new THREE.Color('#7cf4c6');
    const cWarm = new THREE.Color('#ffd38d');
    const tmp = new THREE.Color();

    const arms = 4;
    for (let i = 0; i < count; i++) {
      const r = 3.5 + Math.pow(Math.random(), 1.35) * 44;
      const arm = i % arms;
      const armAngle = (arm / arms) * Math.PI * 2;
      const spin = r * 0.14;
      const scatter = (Math.random() - 0.5) * (0.75 + r * 0.032);
      const angle = armAngle + spin + scatter;

      pos[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * 1.6;
      pos[i * 3 + 1] = (Math.random() - 0.5) * (3.8 * Math.exp(-r * 0.035) + 1.4);
      pos[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 1.6;

      const t = Math.min(1, r / 42);
      if (t < 0.45) {
        tmp.lerpColors(cCore, cMid, t / 0.45);
      } else if (t < 0.8) {
        tmp.lerpColors(cMid, cOuter, (t - 0.45) / 0.35);
      } else {
        tmp.lerpColors(cOuter, cWarm, (t - 0.8) / 0.2);
      }
      tmp.multiplyScalar(0.65 + Math.random() * 0.65);

      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;

      sc[i] = 0.55 + Math.random() * 1.65;
      ph[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, colors: col, scales: sc, phases: ph };
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 1 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    [],
  );

  useFrame((_, delta) => {
    const speed = reducedMotion ? 0.15 : coreSpeed;
    uniforms.uTime.value += delta;
    uniforms.uSpeed.value = speed;
    uniforms.uPointer.value.lerp(pointer, 0.06);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
