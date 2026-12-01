import { Html } from '@react-three/drei';
import { useMemo } from 'react';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { groupCenter } from '../../lib/galaxy';

export function ConstellationLabels() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);
  const showLabels = useGalaxyStore((s) => s.showLabels);
  const route = useGalaxyStore((s) => s.route);
  const introComplete = useGalaxyStore((s) => s.introComplete);
  const focusGroup = useGalaxyStore((s) => s.focusGroup);
  const selectGroup = useGalaxyStore((s) => s.selectGroup);

  const labels = useMemo(() => groups.map((g) => {
    const members = people.filter((p) => p.groupId === g.id);
    const center = groupCenter(g.id, people);
    // lift label above cluster
    let maxY = center[1];
    for (const m of members) maxY = Math.max(maxY, m.y);
    return { group: g, count: members.length, position: [center[0], maxY + 2.4, center[2]] as [number, number, number] };
  }), [groups, people]);

  if (!showLabels || !introComplete || route !== 'galaxy') return null;

  return (
    <group>
      {labels.map(({ group, count, position }) => {
        const active = !selectedGroupId || selectedGroupId === group.id;
        return (
          <Html key={group.id} position={position} center distanceFactor={28} zIndexRange={[10, 0]} style={{ pointerEvents: 'auto' }}>
            <button
              onClick={(e) => { e.stopPropagation(); selectGroup(group.id); focusGroup(group.id); }}
              style={{
                background: 'rgba(8,10,24,0.35)',
                color: active ? 'rgba(245,247,255,0.95)' : 'rgba(245,247,255,0.35)',
                border: `1px solid ${active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)'}`,
                borderRadius: 999,
                padding: '6px 12px',
                fontFamily: '"Space Grotesk", system-ui, sans-serif',
                fontSize: 11,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                backdropFilter: 'blur(8px)',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                transform: 'translateY(-4px)',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: 999, background: group.color, boxShadow: `0 0 12px ${group.color}`, display: 'inline-block' }} />
              <span style={{ fontWeight: 700 }}>{group.constellationName}</span>
              <span style={{ opacity: 0.55, fontWeight: 500 }}>{count}</span>
            </button>
          </Html>
        );
      })}
    </group>
  );
}
