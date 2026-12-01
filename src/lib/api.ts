import type { GalaxySnapshot, Group, Person, ShootingMoment } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<{ data: T; latencyMs: number }> {
  const start = performance.now();
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as T;
  return { data, latencyMs: Math.round(performance.now() - start) };
}

export const galaxyApi = {
  health: () => request<{ ok: boolean; status: string; uptimeMs: number; counts: { groups: number; people: number; moments: number } }>('/api/health'),
  getGalaxy: () => request<GalaxySnapshot>('/api/galaxy'),
  createPerson: (body: Partial<Person> & { name: string; groupId: string }) =>
    request<{ person: Person; galaxy: GalaxySnapshot }>('/api/people', { method: 'POST', body: JSON.stringify(body) }),
  updatePerson: (id: string, patch: Partial<Person>) =>
    request<{ person: Person; galaxy: GalaxySnapshot }>(`/api/people/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deletePerson: (id: string) =>
    request<{ ok: boolean; galaxy: GalaxySnapshot }>(`/api/people/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createGroup: (body: Partial<Group> & { name: string }) =>
    request<{ group: Group; galaxy: GalaxySnapshot }>('/api/groups', { method: 'POST', body: JSON.stringify(body) }),
  updateGroup: (id: string, patch: Partial<Group>) =>
    request<{ galaxy: GalaxySnapshot }>(`/api/groups/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteGroup: (id: string) =>
    request<{ ok: boolean; galaxy: GalaxySnapshot }>(`/api/groups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createMoment: (body: Partial<ShootingMoment> & { text: string }) =>
    request<{ moment: ShootingMoment; galaxy: GalaxySnapshot }>('/api/moments', { method: 'POST', body: JSON.stringify(body) }),
  deleteMoment: (id: string) =>
    request<{ ok: boolean; galaxy: GalaxySnapshot }>(`/api/moments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  importGalaxy: (data: Partial<GalaxySnapshot>) =>
    request<GalaxySnapshot>('/api/import', { method: 'POST', body: JSON.stringify(data) }),
  resetGalaxy: () =>
    request<GalaxySnapshot>('/api/reset', { method: 'POST' }),
};
