import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppRoute, CameraPreset, GalaxySnapshot, GalaxyState, Group, Person, ShaderConfig, ShootingMoment } from '../types';
import { DEFAULT_GROUPS, DEFAULT_PEOPLE, GROUP_PALETTE } from '../lib/constants';
import { createId, groupCenter, layoutPeople } from '../lib/galaxy';
import { galaxyApi } from '../lib/api';
import { synth } from '../lib/sound';

const VALID_ROUTES: AppRoute[] = ['galaxy', 'archive', 'chronicle', 'telemetry', 'manifesto'];

function routeFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'galaxy';
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase() as AppRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'galaxy';
}

interface GalaxyActions {
  hydrateFromBackend: () => Promise<void>;
  addPerson: (input: { name: string; groupId: string; note?: string; metAt?: string; closeness: number }) => void;
  updatePerson: (id: string, patch: Partial<Omit<Person, 'id' | 'createdAt' | 'x' | 'y' | 'z'>>) => void;
  removePerson: (id: string) => void;
  addGroup: (input: { name: string; constellationName: string; color?: string }) => void;
  updateGroup: (id: string, patch: Partial<Omit<Group, 'id' | 'createdAt'>>) => void;
  removeGroup: (id: string) => void;
  selectPerson: (id: string | null) => void;
  selectGroup: (id: string | null) => void;
  setHoveredPerson: (id: string | null) => void;
  setFocusTarget: (target: [number, number, number] | null) => void;
  setCameraMode: (mode: 'free' | 'focus') => void;
  setCameraPreset: (preset: CameraPreset) => void;
  toggleAutoOrbit: () => void;
  setIntroComplete: (value: boolean) => void;
  setRoute: (route: AppRoute) => void;
  setSearchQuery: (q: string) => void;
  setPanelOpen: (open: boolean) => void;
  setAddModalOpen: (open: boolean) => void;
  setManagerOpen: (open: boolean) => void;
  toggleConstellationLines: () => void;
  toggleLabels: () => void;
  setReducedMotion: (value: boolean) => void;
  toggleSound: () => void;
  updateShader: (patch: Partial<ShaderConfig>) => void;
  resetShader: () => void;
  focusPerson: (id: string) => void;
  focusGroup: (id: string) => void;
  resetCamera: () => void;
  addMoment: (input: { text: string; personId?: string; groupId?: string }) => ShootingMoment;
  removeMoment: (id: string) => void;
  clearMoments: () => void;
  importState: (data: Partial<GalaxySnapshot>) => void;
  resetDemo: () => void;
}

export type GalaxyStore = GalaxyState & GalaxyActions;

const DEFAULT_SHADER: ShaderConfig = {
  bloomIntensity: 0.85,
  coreSpeed: 1.0,
  noiseScale: 1.35,
  hueShift: 0.0,
  warpField: true,
};

const initialData = () => {
  const groups = DEFAULT_GROUPS.map((g) => ({ ...g }));
  const people = layoutPeople(DEFAULT_PEOPLE.map((p) => ({ ...p })));
  return { groups, people, moments: [] as ShootingMoment[] };
};

export const useGalaxyStore = create<GalaxyStore>()(
  persist(
    (set, get) => {
      const syncCall = async (fn: () => Promise<{ galaxy?: GalaxySnapshot; latencyMs: number } | GalaxySnapshot & { latencyMs?: number }>) => {
        set({ syncStatus: 'syncing' });
        try {
          const res = await fn();
          const latencyMs = 'latencyMs' in res && typeof res.latencyMs === 'number' ? res.latencyMs : get().backendLatencyMs;
          set({ syncStatus: 'synced', backendLatencyMs: latencyMs, lastSyncedAt: Date.now() });
        } catch {
          set({ syncStatus: 'offline' });
        }
      };

      return {
        ...initialData(),
        selectedPersonId: null,
        selectedGroupId: null,
        hoveredPersonId: null,
        focusTarget: null,
        cameraMode: 'free',
        cameraPreset: 'overview',
        autoOrbit: true,
        introComplete: false,
        route: routeFromHash(),
        searchQuery: '',
        panelOpen: false,
        addModalOpen: false,
        managerOpen: false,
        showConstellationLines: true,
        showLabels: true,
        reducedMotion: typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
        soundEnabled: false,
        syncStatus: 'idle',
        backendLatencyMs: null,
        lastSyncedAt: null,
        shader: { ...DEFAULT_SHADER },

        hydrateFromBackend: async () => {
          set({ syncStatus: 'syncing' });
          try {
            const { data, latencyMs } = await galaxyApi.getGalaxy();
            set({
              groups: data.groups.length ? data.groups : get().groups,
              people: data.people.length ? layoutPeople(data.people) : get().people,
              moments: Array.isArray(data.moments) ? data.moments : get().moments,
              syncStatus: 'synced',
              backendLatencyMs: latencyMs,
              lastSyncedAt: Date.now(),
            });
          } catch {
            set({ syncStatus: 'offline' });
          }
        },

        addPerson: (input) => {
          const id = createId('p');
          const createdAt = Date.now();
          const person: Person = {
            id,
            name: input.name.trim(),
            groupId: input.groupId,
            note: input.note?.trim() || undefined,
            metAt: input.metAt?.trim() || undefined,
            closeness: Math.min(5, Math.max(1, Math.round(input.closeness))),
            createdAt,
            x: 0, y: 0, z: 0,
          };
          set((state) => {
            const people = layoutPeople([...state.people, person]);
            const placed = people.find((p) => p.id === id) || person;
            return {
              people,
              selectedPersonId: id,
              selectedGroupId: person.groupId,
              panelOpen: state.route === 'galaxy',
              focusTarget: [placed.x, placed.y, placed.z],
              cameraMode: 'focus',
            };
          });
          synth.chime();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.createPerson(person);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        updatePerson: (id, patch) => {
          set((state) => {
            const people = layoutPeople(state.people.map((p) => (p.id === id ? { ...p, ...patch, name: patch.name?.trim() ?? p.name } : p)));
            const selected = state.selectedPersonId === id ? people.find((p) => p.id === id) : null;
            return {
              people,
              focusTarget: selected ? [selected.x, selected.y, selected.z] : state.focusTarget,
            };
          });
          synth.click();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.updatePerson(id, patch);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        removePerson: (id) => {
          set((state) => {
            const people = layoutPeople(state.people.filter((p) => p.id !== id));
            const selectedPersonId = state.selectedPersonId === id ? null : state.selectedPersonId;
            return {
              people,
              selectedPersonId,
              panelOpen: selectedPersonId ? state.panelOpen : false,
              focusTarget: selectedPersonId ? state.focusTarget : null,
              cameraMode: selectedPersonId ? state.cameraMode : 'free',
            };
          });
          synth.click();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.deletePerson(id);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        addGroup: (input) => {
          const id = createId('g');
          const color = input.color || GROUP_PALETTE[get().groups.length % GROUP_PALETTE.length];
          const group: Group = {
            id,
            name: input.name.trim(),
            constellationName: input.constellationName.trim() || input.name.trim(),
            color,
            createdAt: Date.now(),
          };
          set((state) => ({ groups: [...state.groups, group] }));
          synth.chime();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.createGroup(group);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        updateGroup: (id, patch) => {
          set((state) => ({
            groups: state.groups.map((g) => (g.id === id ? { ...g, ...patch, name: patch.name?.trim() ?? g.name, constellationName: patch.constellationName?.trim() ?? g.constellationName } : g)),
          }));
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.updateGroup(id, patch);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        removeGroup: (id) => {
          if (get().groups.length <= 1) return;
          set((state) => {
            const fallback = state.groups.find((g) => g.id !== id)!;
            const groups = state.groups.filter((g) => g.id !== id);
            const people = layoutPeople(state.people.map((p) => (p.groupId === id ? { ...p, groupId: fallback.id } : p)));
            return {
              groups,
              people,
              selectedGroupId: state.selectedGroupId === id ? null : state.selectedGroupId,
            };
          });
          synth.click();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.deleteGroup(id);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        selectPerson: (id) => set({ selectedPersonId: id, panelOpen: !!id, selectedGroupId: id ? (get().people.find((p) => p.id === id)?.groupId ?? get().selectedGroupId) : get().selectedGroupId }),
        selectGroup: (id) => set({ selectedGroupId: id }),
        setHoveredPerson: (id) => set({ hoveredPersonId: id }),
        setFocusTarget: (target) => set({ focusTarget: target }),
        setCameraMode: (mode) => set({ cameraMode: mode }),
        setCameraPreset: (preset) => {
          synth.warp();
          set({ cameraPreset: preset, cameraMode: 'free', focusTarget: null, selectedPersonId: null, panelOpen: false });
        },
        toggleAutoOrbit: () => {
          synth.click();
          set((s) => ({ autoOrbit: !s.autoOrbit }));
        },
        setIntroComplete: (value) => {
          if (value) {
            synth.setEnabled(true);
            synth.warp();
            set({ introComplete: value, soundEnabled: true });
          } else {
            set({ introComplete: value });
          }
        },
        setRoute: (route) => {
          if (typeof window !== 'undefined' && window.location.hash !== `#/${route}`) {
            window.location.hash = `#/${route}`;
          }
          synth.click();
          set({ route, panelOpen: route === 'galaxy' ? get().panelOpen : false });
        },
        setSearchQuery: (q) => set({ searchQuery: q }),
        setPanelOpen: (open) => set({ panelOpen: open, ...(open ? {} : { selectedPersonId: null, cameraMode: 'free', focusTarget: null }) }),
        setAddModalOpen: (open) => set({ addModalOpen: open }),
        setManagerOpen: (open) => set({ managerOpen: open }),
        toggleConstellationLines: () => set((s) => ({ showConstellationLines: !s.showConstellationLines })),
        toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
        setReducedMotion: (value) => set({ reducedMotion: value }),
        toggleSound: () => {
          const next = !get().soundEnabled;
          synth.setEnabled(next);
          if (next) synth.chime();
          set({ soundEnabled: next });
        },
        updateShader: (patch) => set((s) => ({ shader: { ...s.shader, ...patch } })),
        resetShader: () => set({ shader: { ...DEFAULT_SHADER } }),

        focusPerson: (id) => {
          const person = get().people.find((p) => p.id === id);
          if (!person) return;
          if (typeof window !== 'undefined' && get().route !== 'galaxy') {
            window.location.hash = '#/galaxy';
          }
          synth.warp();
          set({ route: 'galaxy', introComplete: true, selectedPersonId: id, selectedGroupId: person.groupId, panelOpen: true, focusTarget: [person.x, person.y, person.z], cameraMode: 'focus' });
        },
        focusGroup: (id) => {
          const center = groupCenter(id, get().people);
          if (typeof window !== 'undefined' && get().route !== 'galaxy') {
            window.location.hash = '#/galaxy';
          }
          synth.warp();
          set({ route: 'galaxy', introComplete: true, selectedGroupId: id, focusTarget: center, cameraMode: 'focus' });
        },
        resetCamera: () => set({ cameraMode: 'free', focusTarget: null, selectedPersonId: null, panelOpen: false }),

        addMoment: (input) => {
          const moment: ShootingMoment = {
            id: createId('m'),
            text: input.text.trim().slice(0, 180),
            personId: input.personId,
            groupId: input.groupId,
            createdAt: Date.now(),
          };
          set((s) => ({ moments: [moment, ...s.moments].slice(0, 50) }));
          synth.chime();
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.createMoment(moment);
            return { galaxy: data.galaxy, latencyMs };
          });
          return moment;
        },

        removeMoment: (id) => {
          set((s) => ({ moments: s.moments.filter((m) => m.id !== id) }));
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.deleteMoment(id);
            return { galaxy: data.galaxy, latencyMs };
          });
        },

        clearMoments: () => set({ moments: [] }),

        importState: (data) => {
          set((state) => {
            const groups = data.groups?.length ? data.groups : state.groups;
            const people = layoutPeople(data.people?.length ? data.people : state.people);
            const moments = data.moments ?? state.moments;
            return { groups, people, moments };
          });
          void syncCall(async () => {
            const { data: res, latencyMs } = await galaxyApi.importGalaxy(data);
            return { galaxy: res, latencyMs };
          });
        },
        resetDemo: () => {
          set({ ...initialData(), selectedPersonId: null, selectedGroupId: null, hoveredPersonId: null, focusTarget: null, cameraMode: 'free', panelOpen: false, addModalOpen: false, managerOpen: false, searchQuery: '' });
          void syncCall(async () => {
            const { data, latencyMs } = await galaxyApi.resetGalaxy();
            set({ groups: data.groups, people: layoutPeople(data.people), moments: data.moments });
            return { galaxy: data, latencyMs };
          });
        },
      };
    },
    {
      name: 'friendship-galaxy-v2',
      partialize: (s) => ({ groups: s.groups, people: s.people, moments: s.moments, showConstellationLines: s.showConstellationLines, showLabels: s.showLabels, shader: s.shader }),
    },
  ),
);
