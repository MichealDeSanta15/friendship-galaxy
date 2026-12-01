import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { groupCenter } from '../../lib/galaxy';

function Beacon({ center, color, active }: { center: [number, number, number]; color: string; active: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z += delta * (active ? 0.55 : 0.22);
      const pulse = 1 + Math.sin(t * 1.5 + center[0]) * 0.05;
      ringRef.current.scale.setScalar(pulse);
    }
    if (haloRef.current && !reducedMotion) {
      haloRef.current.rotation.y -= delta * 0.3;
    }
  });

  return (
    <group position={center}>
      {/* Horizontal Orbital Sector Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[active ? 6.8 : 5.9, active ? 6.95 : 6.02, 72]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={active ? 0.34 : 0.12}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Tilted Gyroscope Wireframe Halo */}
      <mesh ref={haloRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[active ? 5.6 : 4.8, 0.02, 8, 72]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={active ? 0.28 : 0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Vertical Light Axis */}
      <mesh>
        <cylinderGeometry args={[0.02, 0.02, active ? 11 : 7, 8]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={active ? 0.22 : 0.06}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function ConstellationBeacons() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);

  const beacons = useMemo(() => {
    return groups.map((g) => ({
      group: g,
      center: groupCenter(g.id, people),
    }));
  }, [groups, people]);

  return (
    <group>
      {beacons.map(({ group, center }) => (
        <Beacon
          key={group.id}
          center={center}
          color={group.color}
          active={selectedGroupId === group.id}
        />
      ))}
    </group>
  );
}
