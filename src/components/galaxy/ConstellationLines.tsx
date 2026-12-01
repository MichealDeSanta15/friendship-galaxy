import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { constellationEdges } from '../../lib/galaxy';

interface EdgePulse {
  p1: THREE.Vector3;
  p2: THREE.Vector3;
  color: string;
  speed: number;
  offset: number;
  active: boolean;
}

export function ConstellationLines() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);
  const selectedPersonId = useGalaxyStore((s) => s.selectedPersonId);
  const showConstellationLines = useGalaxyStore((s) => s.showConstellationLines);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const pulseMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const posTmp = useMemo(() => new THREE.Vector3(), []);

  const selectedPerson = people.find((p) => p.id === selectedPersonId);

  const { constellations, pulses } = useMemo(() => {
    const list = groups.map((group) => {
      const members = people.filter((p) => p.groupId === group.id);
      const points = members.map((m) => [m.x, m.y, m.z] as [number, number, number]);
      const edges = constellationEdges(points);
      return { group, members, points, edges };
    });

    const pulseList: EdgePulse[] = [];
    list.forEach(({ group, points, edges }, gi) => {
      const active = !selectedGroupId || selectedGroupId === group.id || selectedPerson?.groupId === group.id;
      edges.forEach(([a, b], ei) => {
        const p1 = points[a];
        const p2 = points[b];
        if (!p1 || !p2) return;
        pulseList.push({
          p1: new THREE.Vector3(...p1),
          p2: new THREE.Vector3(...p2),
          color: group.color,
          speed: 0.24 + ((gi + ei) % 5) * 0.045,
          offset: (gi * 0.37 + ei * 0.23) % 1,
          active,
        });
      });
    });

    return { constellations: list, pulses: pulseList };
  }, [groups, people, selectedGroupId, selectedPerson?.groupId]);

  useEffect(() => {
    const mesh = pulseMeshRef.current;
    if (!mesh) return;
    const c = new THREE.Color();
    pulses.forEach((p, idx) => {
      c.set(p.color);
      mesh.setColorAt(idx, c);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [pulses]);

  useFrame(({ clock }) => {
    const mesh = pulseMeshRef.current;
    if (!mesh || !showConstellationLines || reducedMotion) return;
    const t = clock.getElapsedTime();

    for (let i = 0; i < pulses.length; i++) {
      const pulse = pulses[i];
      const u = (t * pulse.speed + pulse.offset) % 1;
      posTmp.lerpVectors(pulse.p1, pulse.p2, u);
      dummy.position.copy(posTmp);
      const s = pulse.active ? 0.095 : 0.035;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!showConstellationLines) return null;

  return (
    <group>
      {constellations.map(({ group, points, edges }) => {
        const active = !selectedGroupId || selectedGroupId === group.id || selectedPerson?.groupId === group.id;
        const opacity = active ? (selectedGroupId === group.id ? 0.56 : 0.26) : 0.05;
        return (
          <group key={group.id}>
            {edges.map(([a, b], i) => {
              const p1 = points[a];
              const p2 = points[b];
              if (!p1 || !p2) return null;
              return (
                <Line
                  key={`${group.id}-${i}`}
                  points={[p1, p2]}
                  color={group.color}
                  transparent
                  opacity={opacity}
                  lineWidth={active ? 1.35 : 0.7}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              );
            })}
          </group>
        );
      })}

      {!reducedMotion && pulses.length > 0 && (
        <instancedMesh key={pulses.length} ref={pulseMeshRef} args={[undefined, undefined, pulses.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </instancedMesh>
      )}
    </group>
  );
}
