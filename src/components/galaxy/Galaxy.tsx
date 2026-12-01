import { useMemo } from 'react';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { Starfield } from './Starfield';
import { SpiralDust } from './SpiralDust';
import { Nebula } from './Nebula';
import { CosmicAccretion } from './CosmicAccretion';
import { ProceduralCore } from './ProceduralCore';
import { ConstellationBeacons } from './ConstellationBeacons';
import { StarNode } from './StarNode';
import { ConstellationLines } from './ConstellationLines';
import { ConstellationLabels } from './ConstellationLabels';
import { AmbientComets } from './AmbientComets';
import { ShootingStars } from './ShootingStars';

export function Galaxy() {
  const people = useGalaxyStore((s) => s.people);
  const groups = useGalaxyStore((s) => s.groups);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);
  const selectedPersonId = useGalaxyStore((s) => s.selectedPersonId);
  const searchQuery = useGalaxyStore((s) => s.searchQuery);

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const search = searchQuery.trim().toLowerCase();
  const selectedPerson = people.find((p) => p.id === selectedPersonId);

  return (
    <group>
      <Starfield />
      <SpiralDust />
      <Nebula />
      <CosmicAccretion />
      <ProceduralCore />
      <ConstellationBeacons />
      <ConstellationLines />
      <ConstellationLabels />
      <AmbientComets />
      <ShootingStars />

      {people.map((person) => {
        const group = groupMap.get(person.groupId);
        if (!group) return null;
        const inSelectedGroup = !selectedGroupId || selectedGroupId === person.groupId || selectedPerson?.groupId === person.groupId;
        const matchesSearch = !search || person.name.toLowerCase().includes(search);
        const dimmed = !inSelectedGroup || (!matchesSearch && !!search && selectedPersonId !== person.id);
        return <StarNode key={person.id} person={person} group={group} dimmed={dimmed} />;
      })}
    </group>
  );
}
