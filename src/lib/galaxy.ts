import type { Person } from '../types';
import { groupAnchor } from './constants';

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function hashString(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed: number) {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function positionForPerson(person: Pick<Person, 'id' | 'groupId'>, indexInGroup: number, totalInGroup: number): [number, number, number] {
  const [ax, ay, az] = groupAnchor(person.groupId);
  const seed = hashString(person.id);
  const r1 = seededRandom(seed);
  const r2 = seededRandom(seed ^ 0x9e3779b9);
  const r3 = seededRandom(seed ^ 0x85ebca6b);

  // Distribute on a local sphere with jitter, keeping groups as clusters.
  const golden = Math.PI * (3 - Math.sqrt(5));
  const t = totalInGroup <= 1 ? 0.5 : indexInGroup / (totalInGroup - 1);
  const y = 1 - t * 2;
  const radial = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = golden * indexInGroup + r1 * 0.8;
  const radius = 4.5 + r2 * 5.5 + (totalInGroup > 8 ? Math.min(totalInGroup * 0.15, 3) : 0);

  return [
    ax + Math.cos(theta) * radial * radius + (r1 - 0.5) * 1.2,
    ay + y * radius * 0.65 + (r2 - 0.5) * 1.2,
    az + Math.sin(theta) * radial * radius + (r3 - 0.5) * 1.2,
  ];
}

export function layoutPeople(people: Person[]): Person[] {
  const byGroup = new Map<string, Person[]>();
  for (const p of people) {
    const arr = byGroup.get(p.groupId) || [];
    arr.push(p);
    byGroup.set(p.groupId, arr);
  }
  const next: Person[] = [];
  for (const [, groupPeople] of byGroup) {
    groupPeople.forEach((p, i) => {
      const [x, y, z] = positionForPerson(p, i, groupPeople.length);
      next.push({ ...p, x, y, z });
    });
  }
  // preserve original order
  const order = new Map(people.map((p, i) => [p.id, i]));
  next.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return next;
}

export function groupCenter(groupId: string, people: Person[]): [number, number, number] {
  const members = people.filter((p) => p.groupId === groupId);
  if (members.length === 0) return groupAnchor(groupId);
  let x = 0, y = 0, z = 0;
  for (const m of members) { x += m.x; y += m.y; z += m.z; }
  return [x / members.length, y / members.length, z / members.length];
}

export function constellationEdges(points: [number, number, number][]): Array<[number, number]> {
  const n = points.length;
  if (n < 2) return [];
  const edges: Array<[number, number]> = [];
  const connected = new Set<number>([0]);
  const remaining = new Set<number>();
  for (let i = 1; i < n; i++) remaining.add(i);

  const dist = (a: number, b: number) => {
    const dx = points[a][0] - points[b][0];
    const dy = points[a][1] - points[b][1];
    const dz = points[a][2] - points[b][2];
    return dx * dx + dy * dy + dz * dz;
  };

  // Prim-like sparse connection for constellation look
  while (remaining.size > 0) {
    let bestA = -1;
    let bestB = -1;
    let bestD = Infinity;
    for (const a of connected) {
      for (const b of remaining) {
        const d = dist(a, b);
        if (d < bestD) { bestD = d; bestA = a; bestB = b; }
      }
    }
    if (bestB === -1 || bestA === -1) break;
    edges.push([bestA, bestB]);
    connected.add(bestB);
    remaining.delete(bestB);
  }

  // Add a few near-neighbor accents for visual richness, avoid duplicates
  const has = new Set(edges.map(([a, b]) => a < b ? `${a}-${b}` : `${b}-${a}`));
  for (let i = 0; i < n; i++) {
    const neighbors = Array.from({ length: n }, (_, j) => j)
      .filter((j) => j !== i)
      .map((j) => ({ j, d: dist(i, j) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of neighbors) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!has.has(key)) {
        has.add(key);
        edges.push([i, j]);
      }
    }
  }

  return edges;
}

export function hexToRgb(hex: string) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return { r: 143, g: 211, b: 255 };
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

export function rgba(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function pick<T>(arr: T[], seed: number) {
  return arr[Math.floor(seededRandom(seed) * arr.length) % arr.length];
}

export function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}
