import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DATA_DIR = path.resolve(__dirname, '..', 'server', 'data');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? '/tmp/friendship-galaxy' : LOCAL_DATA_DIR;
const DATA_FILE = path.join(DATA_DIR, 'galaxy.json');
const startedAt = Date.now();

let memoryStore = null;

const DEFAULT_GROUPS = [
  { id: 'g-school', name: 'School', color: '#8FD3FF', constellationName: 'The Origin', createdAt: Date.now() },
  { id: 'g-college', name: 'College', color: '#B7A6FF', constellationName: 'The Ascent', createdAt: Date.now() },
  { id: 'g-hometown', name: 'Hometown', color: '#7CF4C6', constellationName: 'The Hearth', createdAt: Date.now() },
  { id: 'g-work', name: 'Work', color: '#FFD38D', constellationName: 'The Forge', createdAt: Date.now() },
];

const DEFAULT_NOTES = [
  'The one who makes ordinary days feel cinematic.',
  'Always shows up with the right song at the right time.',
  'Met by chance, stayed by choice.',
  'Can turn a five-minute chat into a core memory.',
  'Brings calm chaos and good energy.',
  'A reminder that some people feel like home.',
];

const NAMES = [
  'Aanya', 'Rohan', 'Maya', 'Kabir', 'Isha', 'Arjun', 'Zara', 'Dev',
  'Nia', 'Vihaan', 'Sana', 'Reyansh', 'Lila', 'Omar', 'Meera', 'Noah',
  'Tara', 'Aarav', 'Sienna', 'Leo', 'Priya', 'Eli', 'Anika', 'Sam',
];

function groupAnchor(groupId) {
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
      return [Math.cos(a) * r, (Math.abs(hash >> 5) % 16) - 8, Math.sin(a) * r - 2];
    }
  }
}

function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed) {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function layoutPeople(people) {
  const byGroup = new Map();
  for (const p of people) {
    const arr = byGroup.get(p.groupId) || [];
    arr.push(p);
    byGroup.set(p.groupId, arr);
  }
  const next = [];
  for (const [, groupPeople] of byGroup) {
    groupPeople.forEach((p, i) => {
      const [ax, ay, az] = groupAnchor(p.groupId);
      const seed = hashString(p.id);
      const r1 = seededRandom(seed);
      const r2 = seededRandom(seed ^ 0x9e3779b9);
      const r3 = seededRandom(seed ^ 0x85ebca6b);
      const golden = Math.PI * (3 - Math.sqrt(5));
      const t = groupPeople.length <= 1 ? 0.5 : i / (groupPeople.length - 1);
      const y = 1 - t * 2;
      const radial = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i + r1 * 0.8;
      const radius = 4.5 + r2 * 5.5 + (groupPeople.length > 8 ? Math.min(groupPeople.length * 0.15, 3) : 0);
      next.push({
        ...p,
        x: ax + Math.cos(theta) * radial * radius + (r1 - 0.5) * 1.2,
        y: ay + y * radius * 0.65 + (r2 - 0.5) * 1.2,
        z: az + Math.sin(theta) * radial * radius + (r3 - 0.5) * 1.2,
      });
    });
  }
  const order = new Map(people.map((p, i) => [p.id, i]));
  next.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return next;
}

function createSeedData() {
  const now = Date.now();
  const groups = DEFAULT_GROUPS.map((g) => ({ ...g, createdAt: now }));
  const rawPeople = NAMES.map((name, i) => ({
    id: `p-${i + 1}`,
    name,
    groupId: groups[i % groups.length].id,
    note: DEFAULT_NOTES[i % DEFAULT_NOTES.length],
    closeness: 2 + (i % 4),
    metAt: ['2018', '2020', '2022', '2024'][i % 4],
    createdAt: now - i * 1000,
    x: 0,
    y: 0,
    z: 0,
  }));
  const people = layoutPeople(rawPeople);
  const moments = [
    { id: 'm-seed-1', text: 'Late-night rooftop playlist under clear skies.', groupId: 'g-college', personId: 'p-2', createdAt: now - 3600_000 },
    { id: 'm-seed-2', text: 'First coffee after months apart — picked up mid-sentence.', groupId: 'g-school', personId: 'p-1', createdAt: now - 7200_000 },
    { id: 'm-seed-3', text: 'Shipped the prototype at 3:14 AM with zero sleep.', groupId: 'g-work', personId: 'p-4', createdAt: now - 14400_000 },
  ];
  return { groups, people, moments };
}

export function ensureStore() {
  if (memoryStore) return memoryStore;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DATA_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (Array.isArray(raw.groups) && Array.isArray(raw.people)) {
        memoryStore = {
          groups: raw.groups,
          people: raw.people,
          moments: Array.isArray(raw.moments) ? raw.moments : [],
        };
        return memoryStore;
      }
    }
  } catch {
    // fall through to seed
  }
  const seed = createSeedData();
  saveStore(seed);
  return seed;
}

function saveStore(data) {
  memoryStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch {
    // keep in-memory store if filesystem is read-only
  }
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

async function readJson(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') return req.body.trim() ? JSON.parse(req.body) : {};
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8');
      return text.trim() ? JSON.parse(text) : {};
    }
    if (typeof req.body === 'object') return req.body;
  }
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

export async function handleApiRequest(req, res, pathnameOverride) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return true;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const rewritten = url.searchParams.get('path');
  const pathname = pathnameOverride || (rewritten !== null ? `/api/${rewritten.replace(/^\/+/, '')}` : url.pathname);

  if (!pathname.startsWith('/api')) return false;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      const db = ensureStore();
      sendJson(res, 200, {
        ok: true,
        status: 'online',
        runtime: IS_SERVERLESS ? 'vercel-serverless' : 'node-local',
        uptimeMs: Date.now() - startedAt,
        counts: { groups: db.groups.length, people: db.people.length, moments: db.moments.length },
        timestamp: new Date().toISOString(),
      });
      return true;
    }

    if (pathname === '/api/galaxy' && req.method === 'GET') {
      sendJson(res, 200, ensureStore());
      return true;
    }

    if (pathname === '/api/people' && req.method === 'POST') {
      const body = await readJson(req);
      const name = String(body.name || '').trim();
      const groupId = String(body.groupId || '').trim();
      if (!name || !groupId) {
        sendJson(res, 400, { error: 'name and groupId are required' });
        return true;
      }
      const db = ensureStore();
      const person = {
        id: typeof body.id === 'string' && body.id ? body.id : createId('p'),
        name,
        groupId,
        note: body.note ? String(body.note).trim() : undefined,
        metAt: body.metAt ? String(body.metAt).trim() : undefined,
        closeness: Math.min(5, Math.max(1, Math.round(Number(body.closeness || 3)))),
        createdAt: Number(body.createdAt) || Date.now(),
        x: 0,
        y: 0,
        z: 0,
      };
      db.people = layoutPeople([...db.people, person]);
      saveStore(db);
      const placed = db.people.find((p) => p.id === person.id) || person;
      sendJson(res, 201, { person: placed, galaxy: db });
      return true;
    }

    if (pathname.startsWith('/api/people/') && req.method === 'PATCH') {
      const id = decodeURIComponent(pathname.slice('/api/people/'.length));
      const body = await readJson(req);
      const db = ensureStore();
      const idx = db.people.findIndex((p) => p.id === id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Person not found' });
        return true;
      }
      const prev = db.people[idx];
      const updated = {
        ...prev,
        ...(body.name !== undefined ? { name: String(body.name).trim() || prev.name } : {}),
        ...(body.groupId !== undefined ? { groupId: String(body.groupId) } : {}),
        ...(body.note !== undefined ? { note: body.note ? String(body.note).trim() : undefined } : {}),
        ...(body.metAt !== undefined ? { metAt: body.metAt ? String(body.metAt).trim() : undefined } : {}),
        ...(body.closeness !== undefined ? { closeness: Math.min(5, Math.max(1, Math.round(Number(body.closeness)))) } : {}),
      };
      db.people = layoutPeople(db.people.map((p) => (p.id === id ? updated : p)));
      saveStore(db);
      sendJson(res, 200, { person: db.people.find((p) => p.id === id), galaxy: db });
      return true;
    }

    if (pathname.startsWith('/api/people/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/people/'.length));
      const db = ensureStore();
      db.people = layoutPeople(db.people.filter((p) => p.id !== id));
      saveStore(db);
      sendJson(res, 200, { ok: true, galaxy: db });
      return true;
    }

    if (pathname === '/api/groups' && req.method === 'POST') {
      const body = await readJson(req);
      const name = String(body.name || '').trim();
      if (!name) {
        sendJson(res, 400, { error: 'name is required' });
        return true;
      }
      const db = ensureStore();
      const group = {
        id: typeof body.id === 'string' && body.id ? body.id : createId('g'),
        name,
        constellationName: String(body.constellationName || name).trim(),
        color: String(body.color || '#8FD3FF'),
        createdAt: Number(body.createdAt) || Date.now(),
      };
      db.groups = [...db.groups, group];
      saveStore(db);
      sendJson(res, 201, { group, galaxy: db });
      return true;
    }

    if (pathname.startsWith('/api/groups/') && req.method === 'PATCH') {
      const id = decodeURIComponent(pathname.slice('/api/groups/'.length));
      const body = await readJson(req);
      const db = ensureStore();
      db.groups = db.groups.map((g) => (g.id === id ? {
        ...g,
        ...(body.name !== undefined ? { name: String(body.name).trim() || g.name } : {}),
        ...(body.constellationName !== undefined ? { constellationName: String(body.constellationName).trim() || g.constellationName } : {}),
        ...(body.color !== undefined ? { color: String(body.color) } : {}),
      } : g));
      saveStore(db);
      sendJson(res, 200, { galaxy: db });
      return true;
    }

    if (pathname.startsWith('/api/groups/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/groups/'.length));
      const db = ensureStore();
      if (db.groups.length <= 1) {
        sendJson(res, 400, { error: 'Must keep at least one constellation' });
        return true;
      }
      const fallback = db.groups.find((g) => g.id !== id);
      db.groups = db.groups.filter((g) => g.id !== id);
      db.people = layoutPeople(db.people.map((p) => (p.groupId === id ? { ...p, groupId: fallback.id } : p)));
      saveStore(db);
      sendJson(res, 200, { ok: true, galaxy: db });
      return true;
    }

    if (pathname === '/api/moments' && req.method === 'POST') {
      const body = await readJson(req);
      const text = String(body.text || '').trim().slice(0, 180);
      if (!text) {
        sendJson(res, 400, { error: 'text is required' });
        return true;
      }
      const db = ensureStore();
      const moment = {
        id: typeof body.id === 'string' && body.id ? body.id : createId('m'),
        text,
        personId: body.personId ? String(body.personId) : undefined,
        groupId: body.groupId ? String(body.groupId) : undefined,
        createdAt: Number(body.createdAt) || Date.now(),
      };
      db.moments = [moment, ...db.moments].slice(0, 50);
      saveStore(db);
      sendJson(res, 201, { moment, galaxy: db });
      return true;
    }

    if (pathname.startsWith('/api/moments/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/moments/'.length));
      const db = ensureStore();
      db.moments = db.moments.filter((m) => m.id !== id);
      saveStore(db);
      sendJson(res, 200, { ok: true, galaxy: db });
      return true;
    }

    if (pathname === '/api/import' && req.method === 'POST') {
      const body = await readJson(req);
      const db = ensureStore();
      const groups = Array.isArray(body.groups) && body.groups.length ? body.groups : db.groups;
      const people = layoutPeople(Array.isArray(body.people) && body.people.length ? body.people : db.people);
      const moments = Array.isArray(body.moments) ? body.moments : db.moments;
      const next = { groups, people, moments };
      saveStore(next);
      sendJson(res, 200, next);
      return true;
    }

    if (pathname === '/api/reset' && req.method === 'POST') {
      const seed = createSeedData();
      saveStore(seed);
      sendJson(res, 200, seed);
      return true;
    }

    sendJson(res, 404, { error: 'Not found' });
    return true;
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : 'Internal server error' });
    return true;
  }
}
