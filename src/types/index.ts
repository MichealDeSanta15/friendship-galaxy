export type GroupId = string;

export type AppRoute = 'galaxy' | 'archive' | 'chronicle' | 'telemetry' | 'manifesto';

export type CameraPreset = 'overview' | 'core' | 'top';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline';

export interface ShaderConfig {
  bloomIntensity: number;
  coreSpeed: number;
  noiseScale: number;
  hueShift: number;
  warpField: boolean;
}

export interface Group {
  id: GroupId;
  name: string;
  color: string;
  description?: string;
  constellationName: string;
  createdAt: number;
}

export interface Person {
  id: string;
  name: string;
  groupId: GroupId;
  note?: string;
  metAt?: string;
  closeness: number; // 1-5
  createdAt: number;
  x: number;
  y: number;
  z: number;
}

export interface ShootingMoment {
  id: string;
  personId?: string;
  groupId?: string;
  text: string;
  createdAt: number;
}

export interface GalaxySnapshot {
  groups: Group[];
  people: Person[];
  moments: ShootingMoment[];
}

export interface GalaxyState {
  groups: Group[];
  people: Person[];
  moments: ShootingMoment[];
  selectedPersonId: string | null;
  selectedGroupId: string | null;
  hoveredPersonId: string | null;
  focusTarget: [number, number, number] | null;
  cameraMode: 'free' | 'focus';
  cameraPreset: CameraPreset;
  autoOrbit: boolean;
  introComplete: boolean;
  route: AppRoute;
  searchQuery: string;
  panelOpen: boolean;
  addModalOpen: boolean;
  managerOpen: boolean;
  showConstellationLines: boolean;
  showLabels: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  syncStatus: SyncStatus;
  backendLatencyMs: number | null;
  lastSyncedAt: number | null;
  shader: ShaderConfig;
}
