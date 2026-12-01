import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Person, Group } from '../../types';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { rgba } from '../../lib/galaxy';
import { synth } from '../../lib/sound';

interface Props {
  person: Person;
  group: Group;
  dimmed: boolean;
}

function glowTexture(hex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.15, rgba(hex, 1));
  g.addColorStop(0.45, rgba(hex, 0.22));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function StarNode({ person, group, dimmed }: Props) {
  const meshRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const satRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const selectedPersonId = useGalaxyStore((s) => s.selectedPersonId);
  const focusPerson = useGalaxyStore((s) => s.focusPerson);
  const setHoveredPerson = useGalaxyStore((s) => s.setHoveredPerson);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const selected = selectedPersonId === person.id;
  const color = group.color;
  const size = 0.22 + person.closeness * 0.055;
  const phase = (person.createdAt % 10000) * 0.001;
  const glowTex = useMemo(() => glowTexture(color), [color]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 1.8 + phase) * 0.075;
    const hoverScale = hovered || selected ? 1.48 : 1;
    const s = size * pulse * hoverScale;

    if (meshRef.current) {
      meshRef.current.scale.setScalar(s);
    }
    if (cageRef.current) {
      cageRef.current.scale.setScalar(s * 1.65);
      if (!reducedMotion) {
        cageRef.current.rotation.y += delta * (hovered || selected ? 1.2 : 0.45);
        cageRef.current.rotation.x += delta * 0.3;
      }
      const cmat = cageRef.current.material as THREE.MeshBasicMaterial;
      cmat.opacity = dimmed ? 0.06 : hovered || selected ? 0.65 : 0.22;
    }
    if (glowRef.current) {
      const g = (hovered || selected ? 4.4 : 2.9) * size * pulse;
      glowRef.current.scale.set(g, g, 1);
      const mat = glowRef.current.material as THREE.SpriteMaterial;
      mat.opacity = dimmed ? 0.14 : hovered || selected ? 0.98 : 0.72;
    }
    if (ringRef.current) {
      ringRef.current.visible = selected || hovered;
      if (!reducedMotion) ringRef.current.rotation.z += delta * 1.1;
      ringRef.current.rotation.x = Math.PI / 2;
      const rs = size * 3.1 + Math.sin(t * 2.6) * 0.08;
      ringRef.current.scale.setScalar(rs);
    }
    if (ring2Ref.current) {
      ring2Ref.current.visible = selected || hovered;
      if (!reducedMotion) ring2Ref.current.rotation.y -= delta * 1.4;
      ring2Ref.current.rotation.x = Math.PI / 3;
      ring2Ref.current.scale.setScalar(size * 3.7);
    }
    if (satRef.current && person.closeness >= 4) {
      const orbitA = t * 1.35 + phase;
      const orbitR = size * 2.55;
      satRef.current.position.set(
        Math.cos(orbitA) * orbitR,
        Math.sin(orbitA * 1.7) * size * 0.5,
        Math.sin(orbitA) * orbitR,
      );
    }
  });

  return (
    <group position={[person.x, person.y, person.z]}>
      {/* Inner Star Plasma Core */}
      <mesh
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); focusPerson(person.id); }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          setHoveredPerson(person.id);
          synth.hover(person.closeness);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          setHoveredPerson(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[1, 20, 20]} />
        <meshStandardMaterial
          color={hovered || selected ? '#ffffff' : color}
          emissive={color}
          emissiveIntensity={dimmed ? 0.5 : hovered || selected ? 3.6 : 2.2}
          roughness={0.22}
          metalness={0.12}
          transparent
          opacity={dimmed ? 0.35 : 1}
        />
      </mesh>

      {/* Outer Geodesic Wireframe Aura */}
      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Orbiting Satellite Spark for close connections */}
      {person.closeness >= 4 && !dimmed && (
        <mesh ref={satRef}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} blending={THREE.AdditiveBlending} />
        </mesh>
      )}

      {/* Radial Corona Glow */}
      <sprite ref={glowRef}>
        <spriteMaterial map={glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.75} />
      </sprite>

      {/* Twin Counter-Rotating Gyroscope Selection Rings */}
      <mesh ref={ringRef} visible={false}>
        <ringGeometry args={[0.84, 1, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={ring2Ref} visible={false}>
        <ringGeometry args={[0.92, 1, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.45} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {(hovered || selected) && !dimmed && (
        <Html distanceFactor={18} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{
            transform: 'translate(14px, -50%)',
            padding: '8px 12px',
            borderRadius: 12,
            background: 'rgba(8, 10, 24, 0.78)',
            border: '1px solid rgba(255,255,255,0.14)',
            backdropFilter: 'blur(12px)',
            color: '#f5f7ff',
            whiteSpace: 'nowrap',
            boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
          }}>
            <div style={{ fontSize: 13, fontWeight: 650, letterSpacing: '0.01em' }}>{person.name}</div>
            <div style={{ fontSize: 11, color: 'rgba(229,234,255,0.65)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: color, boxShadow: `0 0 8px ${color}`, display: 'inline-block' }} />
              {group.name} · {'★'.repeat(person.closeness)}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
