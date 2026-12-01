import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

function spriteTexture(colorA: string, colorB: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, colorA);
  g.addColorStop(0.45, colorB);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function Nebula() {
  const group = useRef<THREE.Group>(null);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);
  const clouds = useMemo(() => [
    { pos: [-24, 8, -30], scale: 34, colorA: 'rgba(120,150,255,0.24)', colorB: 'rgba(70,60,140,0.05)', rot: 0.2 },
    { pos: [26, -6, -24], scale: 30, colorA: 'rgba(255,150,210,0.16)', colorB: 'rgba(90,40,120,0.04)', rot: -0.4 },
    { pos: [4, -14, -18], scale: 26, colorA: 'rgba(120,255,210,0.12)', colorB: 'rgba(40,90,100,0.03)', rot: 0.8 },
    { pos: [-8, 16, -42], scale: 42, colorA: 'rgba(170,140,255,0.14)', colorB: 'rgba(50,40,100,0.03)', rot: 1.2 },
  ].map((c) => ({ ...c, tex: spriteTexture(c.colorA, c.colorB) })), []);

  useFrame((_, delta) => {
    if (reducedMotion || !group.current) return;
    group.current.rotation.y += delta * 0.005;
  });

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.pos as [number, number, number]} scale={[c.scale, c.scale, 1]}>
          <spriteMaterial map={c.tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} />
        </sprite>
      ))}
    </group>
  );
}
