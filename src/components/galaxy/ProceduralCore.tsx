import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uNoiseScale;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = position * uNoiseScale + vec3(uTime * 0.28, -uTime * 0.19, uTime * 0.22);
    p.xy += uPointer * 0.45;
    float n = fbm(p);
    vDisp = n;
    vec3 displaced = position + normal * (n - 0.45) * 0.65;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uHueShift;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  vec3 palette(float t) {
    vec3 a = vec3(0.45, 0.55, 0.95);
    vec3 b = vec3(0.45, 0.35, 0.45);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.12 + uHueShift, 0.38 + uHueShift, 0.72 + uHueShift);
    return a + b * cos(6.28318 * (c * t + d));
  }

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.3);
    vec3 col = palette(vDisp * 1.45 + uTime * 0.07 + fresnel * 0.38);
    col = mix(vec3(0.05, 0.06, 0.18), col, 0.38 + fresnel * 0.95);
    col += vec3(0.55, 0.85, 1.0) * pow(fresnel, 3.0) * 1.05;
    float alpha = 0.35 + fresnel * 0.64;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function ProceduralCore() {
  const coreRef = useRef<THREE.Mesh>(null);
  const latticeRef = useRef<THREE.Mesh>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const ring4 = useRef<THREE.Mesh>(null);
  const sat1 = useRef<THREE.Mesh>(null);
  const sat2 = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();

  const shaderCfg = useGalaxyStore((s) => s.shader);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNoiseScale: { value: 1.35 },
      uHueShift: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    [],
  );

  useFrame(({ clock }, delta) => {
    const speed = reducedMotion ? 0.15 : shaderCfg.coreSpeed;
    const t = clock.getElapsedTime() * speed;
    uniforms.uTime.value += delta * speed;
    uniforms.uNoiseScale.value = shaderCfg.noiseScale;
    uniforms.uHueShift.value = shaderCfg.hueShift;
    uniforms.uPointer.value.lerp(pointer, 0.08);

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.18 * speed;
      coreRef.current.rotation.x += delta * 0.08 * speed;
    }
    if (latticeRef.current) {
      latticeRef.current.rotation.y -= delta * 0.14 * speed;
      latticeRef.current.rotation.z += delta * 0.09 * speed;
      const pulse = 1 + Math.sin(t * 1.4) * 0.04;
      latticeRef.current.scale.setScalar((shaderCfg.warpField ? 3.35 : 2.55) * pulse);
    }
    if (ring1.current) {
      ring1.current.rotation.z += delta * 0.28 * speed;
      ring1.current.rotation.x = Math.PI * 0.36 + pointer.y * 0.14;
    }
    if (ring2.current) {
      ring2.current.rotation.y -= delta * 0.22 * speed;
      ring2.current.rotation.z = -Math.PI * 0.25 + pointer.x * 0.14;
    }
    if (ring3.current) {
      ring3.current.rotation.x += delta * 0.16 * speed;
    }
    if (ring4.current) {
      ring4.current.rotation.z -= delta * 0.12 * speed;
    }
    if (sat1.current) {
      sat1.current.position.set(Math.cos(t * 0.85) * 4.5, Math.sin(t * 0.85) * 1.4, Math.sin(t * 0.85) * 4.5);
      sat1.current.rotation.y += delta * 1.5;
    }
    if (sat2.current) {
      sat2.current.position.set(Math.cos(-t * 0.65 + 2.1) * 6.4, Math.cos(t * 0.65) * 2.1, Math.sin(-t * 0.65 + 2.1) * 6.4);
      sat2.current.rotation.x += delta * 1.3;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* GLSL FBM Plasma Singularity */}
      <mesh ref={coreRef} scale={shaderCfg.warpField ? 2.75 : 2.0}>
        <icosahedronGeometry args={[1, 4]} />
        <shaderMaterial
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Outer Wireframe Geodesic Containment Lattice */}
      <mesh ref={latticeRef} scale={3.35}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#8fd3ff" wireframe transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Polar Volumetric Energy Cones */}
      <mesh position={[0, 5.2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.35, 9.5, 24, 1, true]} />
        <meshBasicMaterial color="#8fd3ff" transparent opacity={0.055} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, -5.2, 0]}>
        <coneGeometry args={[1.35, 9.5, 24, 1, true]} />
        <meshBasicMaterial color="#c9a4ff" transparent opacity={0.055} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Gyroscope Orbital Rings */}
      <mesh ref={ring1}>
        <torusGeometry args={[4.5, 0.025, 12, 120]} />
        <meshBasicMaterial color="#8fd3ff" transparent opacity={0.38} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[6.4, 0.02, 12, 120]} />
        <meshBasicMaterial color="#c9a4ff" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={ring3} rotation={[Math.PI / 2, 0.4, 0]}>
        <torusGeometry args={[8.8, 0.016, 12, 140]} />
        <meshBasicMaterial color="#7cf4c6" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={ring4} rotation={[0.45, 0.8, 0.2]}>
        <torusGeometry args={[11.2, 0.012, 10, 140]} />
        <meshBasicMaterial color="#ffd38d" transparent opacity={0.11} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Orbiting Energy Satellites */}
      <mesh ref={sat1}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshBasicMaterial color="#8fd3ff" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={sat2}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshBasicMaterial color="#c9a4ff" transparent opacity={0.9} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}
