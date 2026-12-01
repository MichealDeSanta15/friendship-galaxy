import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

interface CometData {
  start: THREE.Vector3;
  end: THREE.Vector3;
  offset: number;
  speed: number;
  color: string;
}

export function AmbientComets() {
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);
  const lineRef = useRef<THREE.LineSegments>(null);
  const headRef = useRef<THREE.Points>(null);

  const count = 6;
  const comets = useMemo<CometData[]>(() => {
    const colors = ['#8fd3ff', '#c9a4ff', '#7cf4c6', '#ffd38d'];
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      const r = 42 + (i % 3) * 10;
      const start = new THREE.Vector3(Math.cos(a) * r, 12 + (i % 3) * 4, Math.sin(a) * r);
      const end = new THREE.Vector3(-Math.cos(a + 0.55) * r, -10 - (i % 2) * 6, -Math.sin(a + 0.55) * r);
      return {
        start,
        end,
        offset: i * 1.9,
        speed: 0.14 + (i % 3) * 0.035,
        color: colors[i % colors.length],
      };
    });
  }, []);

  const linePositions = useMemo(() => new Float32Array(count * 6), []);
  const headPositions = useMemo(() => new Float32Array(count * 3), []);
  const pTmp = useMemo(() => new THREE.Vector3(), []);
  const tTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const elapsed = clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      const c = comets[i];
      const cycle = ((elapsed * c.speed + c.offset) % 1.8);
      if (cycle > 1.0) {
        const li = i * 6;
        linePositions[li] = linePositions[li + 1] = linePositions[li + 2] = 9999;
        linePositions[li + 3] = linePositions[li + 4] = linePositions[li + 5] = 9999;
        const hi = i * 3;
        headPositions[hi] = headPositions[hi + 1] = headPositions[hi + 2] = 9999;
        continue;
      }

      pTmp.lerpVectors(c.start, c.end, cycle);
      tTmp.lerpVectors(c.start, c.end, Math.max(0, cycle - 0.085));

      const li = i * 6;
      linePositions[li] = tTmp.x;
      linePositions[li + 1] = tTmp.y;
      linePositions[li + 2] = tTmp.z;
      linePositions[li + 3] = pTmp.x;
      linePositions[li + 4] = pTmp.y;
      linePositions[li + 5] = pTmp.z;

      const hi = i * 3;
      headPositions[hi] = pTmp.x;
      headPositions[hi + 1] = pTmp.y;
      headPositions[hi + 2] = pTmp.z;
    }

    if (lineRef.current) {
      (lineRef.current.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }
    if (headRef.current) {
      (headRef.current.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }
  });

  if (reducedMotion) return null;

  return (
    <group>
      <lineSegments ref={lineRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#b8e4ff" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <points ref={headRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[headPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffffff" size={0.55} sizeAttenuation transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}
