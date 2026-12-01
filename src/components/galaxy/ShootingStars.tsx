import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { groupCenter } from '../../lib/galaxy';

interface ActiveShot {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  born: number;
  duration: number;
}

export function ShootingStars() {
  const moments = useGalaxyStore((s) => s.moments);
  const people = useGalaxyStore((s) => s.people);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);
  const [shots, setShots] = useState<ActiveShot[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const lineRef = useRef<THREE.LineSegments>(null);
  const headRef = useRef<THREE.Points>(null);

  useEffect(() => {
    const latest = moments[0];
    if (!latest || seen.current.has(latest.id) || reducedMotion) return;
    seen.current.add(latest.id);

    let target: [number, number, number] = [0, 0, 0];
    if (latest.personId) {
      const p = people.find((pp) => pp.id === latest.personId);
      if (p) target = [p.x, p.y, p.z];
    } else if (latest.groupId) {
      target = groupCenter(latest.groupId, people);
    } else {
      target = [ (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20 ];
    }

    const end = new THREE.Vector3(...target);
    const dir = new THREE.Vector3((Math.random() - 0.5), 0.25 + Math.random() * 0.3, (Math.random() - 0.5)).normalize();
    const start = end.clone().addScaledVector(dir, -26).add(new THREE.Vector3((Math.random() - 0.5) * 8, 6 + Math.random() * 6, (Math.random() - 0.5) * 8));
    const shot: ActiveShot = { id: latest.id, start, end, born: performance.now(), duration: 1800 };
    setShots((prev) => [...prev.slice(-4), shot]);
  }, [moments, people, reducedMotion]);

  const positions = useMemo(() => new Float32Array(6 * 5), []); // up to 5 shots * 2 verts
  const headPositions = useMemo(() => new Float32Array(3 * 5), []);

  useFrame(() => {
    if (shots.length === 0) {
      if (lineRef.current) lineRef.current.visible = false;
      if (headRef.current) headRef.current.visible = false;
      return;
    }
    const now = performance.now();
    const alive: ActiveShot[] = [];
    let segCount = 0;
    for (const s of shots) {
      const t = (now - s.born) / s.duration;
      if (t >= 1) continue;
      alive.push(s);
      const p = new THREE.Vector3().lerpVectors(s.start, s.end, easeOutCubic(t));
      const tail = new THREE.Vector3().lerpVectors(s.start, p, Math.max(0, t - 0.12));
      const i = segCount * 6;
      positions[i] = tail.x; positions[i + 1] = tail.y; positions[i + 2] = tail.z;
      positions[i + 3] = p.x; positions[i + 4] = p.y; positions[i + 5] = p.z;
      const hi = segCount * 3;
      headPositions[hi] = p.x; headPositions[hi + 1] = p.y; headPositions[hi + 2] = p.z;
      segCount++;
    }
    if (alive.length !== shots.length) setShots(alive);

    if (lineRef.current) {
      lineRef.current.visible = segCount > 0;
      const posAttr = lineRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.needsUpdate = true;
      lineRef.current.geometry.setDrawRange(0, segCount * 2);
    }
    if (headRef.current) {
      headRef.current.visible = segCount > 0;
      const posAttr = headRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.needsUpdate = true;
      headRef.current.geometry.setDrawRange(0, segCount);
    }
  });

  return (
    <group>
      <lineSegments ref={lineRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#eaf7ff" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <points ref={headRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[headPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffffff" size={0.9} sizeAttenuation transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}

function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3); }
