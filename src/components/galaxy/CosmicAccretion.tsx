import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

const DISC_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DISC_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uHueShift;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0 || r < 0.14) discard;

    float angle = atan(centered.y, centered.x);
    float swirl = angle * 3.0 - r * 7.5 + uTime * 0.9;
    float n1 = noise(vec2(cos(swirl) * 2.5 + r * 4.0, sin(swirl) * 2.5 - uTime * 0.4));
    float n2 = noise(vec2(r * 9.0 - uTime * 0.7, angle * 4.0));
    float ringBand = smoothstep(0.14, 0.28, r) * smoothstep(1.0, 0.35, r);
    float streaks = smoothstep(0.32, 0.88, n1 * 0.65 + n2 * 0.35);

    vec3 colA = vec3(0.55, 0.83, 1.0);
    vec3 colB = vec3(0.79, 0.64, 1.0);
    vec3 colC = vec3(0.49, 0.96, 0.78);
    float phase = fract(r * 0.9 + uTime * 0.08 + uHueShift);
    vec3 col = mix(colA, colB, smoothstep(0.0, 0.55, phase));
    col = mix(col, colC, smoothstep(0.55, 1.0, phase));

    float alpha = ringBand * streaks * 0.42;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function CosmicAccretion() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const discRef = useRef<THREE.Mesh>(null);
  const shaderCfg = useGalaxyStore((s) => s.shader);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const shardCount = 140;
  const shards = useMemo(() => {
    return Array.from({ length: shardCount }, (_, i) => {
      const r = 9.5 + (i % 19) * 1.45 + Math.random() * 1.2;
      const angle = (i / shardCount) * Math.PI * 2 + Math.random() * 0.5;
      const y = (Math.random() - 0.5) * 3.2;
      const speed = (0.045 + Math.random() * 0.06) * (i % 2 === 0 ? 1 : -0.7);
      const scale = 0.055 + Math.random() * 0.095;
      return { r, angle, y, speed, scale, rot: Math.random() * Math.PI };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHueShift: { value: 0 },
    }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const palette = [new THREE.Color('#8fd3ff'), new THREE.Color('#c9a4ff'), new THREE.Color('#7cf4c6'), new THREE.Color('#ffd38d')];
    for (let i = 0; i < shardCount; i++) {
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }, delta) => {
    const speed = reducedMotion ? 0.15 : shaderCfg.coreSpeed;
    const t = clock.getElapsedTime() * speed;
    uniforms.uTime.value += delta * speed;
    uniforms.uHueShift.value = shaderCfg.hueShift;

    if (discRef.current) {
      discRef.current.rotation.z += delta * 0.08 * speed;
    }

    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < shardCount; i++) {
      const s = shards[i];
      const a = s.angle + t * s.speed;
      dummy.position.set(
        Math.cos(a) * s.r,
        s.y + Math.sin(t * 0.9 + i) * 0.35,
        Math.sin(a) * s.r,
      );
      dummy.rotation.set(s.rot + t * 0.6, s.rot + t * 0.9, t * 0.4);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Swirling GLSL Accretion Disc */}
      <mesh ref={discRef} rotation={[-Math.PI / 2 + 0.18, 0.1, 0]}>
        <planeGeometry args={[32, 32]} />
        <shaderMaterial
          vertexShader={DISC_VERT}
          fragmentShader={DISC_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Instanced Floating Crystal Shards */}
      <instancedMesh ref={meshRef} args={[undefined, undefined, shardCount]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
