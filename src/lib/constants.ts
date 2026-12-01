import type { Group, Person } from '../types';

export const GROUP_PALETTE = [
  '#8FD3FF',
  '#FFB4D6',
  '#B7A6FF',
  '#7CF4C6',
  '#FFD38D',
  '#FF8FA3',
  '#9AE6FF',
  '#C8F57A',
];

export const DEFAULT_GROUPS: Group[] = [
  { id: 'g-school', name: 'School', color: '#8FD3FF', constellationName: 'The Origin', createdAt: Date.now() },
  { id: 'g-college', name: 'College', color: '#B7A6FF', constellationName: 'The Ascent', createdAt: Date.now() },
  { id: 'g-hometown', name: 'Hometown', color: '#7CF4C6', constellationName: 'The Hearth', createdAt: Date.now() },
  { id: 'g-work', name: 'Work', color: '#FFD38D', constellationName: 'The Forge', createdAt: Date.now() },
];

function seeded(i: number) {
  const x = Math.sin(i * 999 + 1) * 10000;
  return x - Math.floor(x);
}

function pointOnSphere(index: number, total: number, radius: number) {
  const t = index / Math.max(total, 1);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - t * 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = golden * index;
  const jitter = 0.75 + seeded(index) * 0.5;
  return [
    Math.cos(theta) * r * radius * jitter,
    y * radius * jitter * 0.75,
    Math.sin(theta) * r * radius * jitter,
  ] as [number, number, number];
}

const NAMES = [
  'Aanya', 'Rohan', 'Maya', 'Kabir', 'Isha', 'Arjun', 'Zara', 'Dev',
  'Nia', 'Vihaan', 'Sana', 'Reyansh', 'Lila', 'Omar', 'Meera', 'Noah',
  'Tara', 'Aarav', 'Sienna', 'Leo', 'Priya', 'Eli', 'Anika', 'Sam',
];

export const DEFAULT_NOTES = [
  'The one who makes ordinary days feel cinematic.',
  'Always shows up with the right song at the right time.',
  'Met by chance, stayed by choice.',
  'Can turn a five-minute chat into a core memory.',
  'Brings calm chaos and good energy.',
  'A reminder that some people feel like home.',
];

export const DEFAULT_PEOPLE: Person[] = NAMES.map((name, i) => {
  const group = DEFAULT_GROUPS[i % DEFAULT_GROUPS.length];
  const sameGroupIndex = Math.floor(i / DEFAULT_GROUPS.length);
  const sameGroupTotal = Math.ceil(NAMES.length / DEFAULT_GROUPS.length);
  const [gx, gy, gz] = groupAnchor(group.id);
  const [lx, ly, lz] = pointOnSphere(sameGroupIndex, sameGroupTotal, 7.5);
  return {
    id: `p-${i + 1}`,
    name,
    groupId: group.id,
    note: DEFAULT_NOTES[i % DEFAULT_NOTES.length],
    closeness: 2 + (i % 4),
    metAt: ['2018', '2020', '2022', '2024'][i % 4],
    createdAt: Date.now() - i * 1000,
    x: gx + lx,
    y: gy + ly,
    z: gz + lz,
  };
});

export function groupAnchor(groupId: string): [number, number, number] {
  switch (groupId) {
    case 'g-school': return [-16, 5, -4];
    case 'g-college': return [14, 2, -10];
    case 'g-hometown': return [-8, -8, 10];
    case 'g-work': return [16, -5, 12];
    default: {
      let hash = 0;
      for (let i = 0; i < groupId.length; i++) hash = (hash * 31 + groupId.charCodeAt(i)) | 0;
      const a = (Math.abs(hash) % 360) * (Math.PI / 180);
      const r = 14 + (Math.abs(hash >> 3) % 10);
      return [Math.cos(a) * r, ((Math.abs(hash >> 5) % 16) - 8), Math.sin(a) * r - 2];
    }
  }
}
