import { useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { PersonPanel } from './PersonPanel';
import { constellationEdges } from '../../lib/galaxy';
import type { AppRoute } from '../../types';

const NAV_ITEMS: Array<{ id: AppRoute; code: string; label: string }> = [
  { id: 'galaxy', code: '01', label: 'Galaxy' },
  { id: 'archive', code: '02', label: 'Archive' },
  { id: 'chronicle', code: '03', label: 'Chronicle' },
  { id: 'telemetry', code: '04', label: 'Telemetry' },
  { id: 'manifesto', code: '05', label: 'Lab' },
];

export function Overlay() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const moments = useGalaxyStore((s) => s.moments);
  const selectedPersonId = useGalaxyStore((s) => s.selectedPersonId);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);
  const searchQuery = useGalaxyStore((s) => s.searchQuery);
  const setSearchQuery = useGalaxyStore((s) => s.setSearchQuery);
  const setAddModalOpen = useGalaxyStore((s) => s.setAddModalOpen);
  const setManagerOpen = useGalaxyStore((s) => s.setManagerOpen);
  const focusGroup = useGalaxyStore((s) => s.focusGroup);
  const selectGroup = useGalaxyStore((s) => s.selectGroup);
  const focusPerson = useGalaxyStore((s) => s.focusPerson);
  const resetCamera = useGalaxyStore((s) => s.resetCamera);
  const showConstellationLines = useGalaxyStore((s) => s.showConstellationLines);
  const showLabels = useGalaxyStore((s) => s.showLabels);
  const toggleConstellationLines = useGalaxyStore((s) => s.toggleConstellationLines);
  const toggleLabels = useGalaxyStore((s) => s.toggleLabels);
  const cameraPreset = useGalaxyStore((s) => s.cameraPreset);
  const setCameraPreset = useGalaxyStore((s) => s.setCameraPreset);
  const autoOrbit = useGalaxyStore((s) => s.autoOrbit);
  const toggleAutoOrbit = useGalaxyStore((s) => s.toggleAutoOrbit);
  const addMoment = useGalaxyStore((s) => s.addMoment);
  const introComplete = useGalaxyStore((s) => s.introComplete);
  const route = useGalaxyStore((s) => s.route);
  const setRoute = useGalaxyStore((s) => s.setRoute);
  const soundEnabled = useGalaxyStore((s) => s.soundEnabled);
  const toggleSound = useGalaxyStore((s) => s.toggleSound);
  const syncStatus = useGalaxyStore((s) => s.syncStatus);
  const backendLatencyMs = useGalaxyStore((s) => s.backendLatencyMs);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return people.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
  }, [people, searchQuery]);

  const exportVectorBlueprint = () => {
    const W = 1200;
    const H = 760;
    const proj = (x: number, y: number, z: number) => ({
      sx: W / 2 + x * 18 + z * 4.5,
      sy: H / 2 - y * 16 + z * 3.5,
    });
    const edgeEls: string[] = [];
    const nodeEls: string[] = [];
    for (const g of groups) {
      const members = people.filter((p) => p.groupId === g.id);
      const pts = members.map((m) => [m.x, m.y, m.z] as [number, number, number]);
      for (const [a, b] of constellationEdges(pts)) {
        const pa = proj(...pts[a]);
        const pb = proj(...pts[b]);
        edgeEls.push(`<line x1="${pa.sx.toFixed(1)}" y1="${pa.sy.toFixed(1)}" x2="${pb.sx.toFixed(1)}" y2="${pb.sy.toFixed(1)}" stroke="${g.color}" stroke-opacity="0.45" stroke-width="1.4" />`);
      }
      for (const m of members) {
        const p = proj(m.x, m.y, m.z);
        nodeEls.push(`<circle cx="${p.sx.toFixed(1)}" cy="${p.sy.toFixed(1)}" r="${3 + m.closeness}" fill="${g.color}" /><text x="${(p.sx + 9).toFixed(1)}" y="${(p.sy + 4).toFixed(1)}" fill="#f5f7ff" font-size="11" font-family="sans-serif">${m.name.replace(/[<>&]/g, '')}</text>`);
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#05030f"/>${edgeEls.join('')}${nodeEls.join('')}<text x="40" y="${H - 42}" fill="#f5f7ff" font-size="26" font-family="serif">Friendship Galaxy Blueprint</text><text x="40" y="${H - 20}" fill="#8fd3ff" font-size="12" font-family="monospace">${people.length} STARS · ${groups.length} CONSTELLATIONS</text></svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'friendship-galaxy-blueprint.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportData = () => {
    const data = { groups, people, moments, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'friendship-galaxy.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = async (file: File) => {
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      useGalaxyStore.getState().importState(data);
    } catch {
      // ignore invalid JSON import
    }
  };

  const handleMoment = () => {
    const text = window.prompt('Broadcast a happy moment across your galaxy:');
    if (!text?.trim()) return;
    addMoment({ text, personId: selectedPersonId || undefined, groupId: selectedGroupId || undefined });
  };

  if (!introComplete) return null;

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="studio-header"
      >
        <div className="header-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              className="brand-lockup"
              data-cursor="HOME"
              onClick={() => { setRoute('galaxy'); resetCamera(); }}
            >
              <span className="brand-code">FG//07</span>
              <span className="brand-title">Friendship <span>Galaxy</span></span>
            </button>
            <span className="status-pill hide-mobile" title="Node backend sync status">
              <span className={`status-dot ${syncStatus === 'synced' ? 'ok' : syncStatus === 'syncing' ? 'busy' : 'off'}`} />
              API: {syncStatus.toUpperCase()}{backendLatencyMs !== null ? ` ${backendLatencyMs}ms` : ''}
            </span>
          </div>

          <nav className="nav-dock" aria-label="Primary pages">
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  className={`nav-pill ${active ? 'active' : ''}`}
                  data-cursor={item.label.toUpperCase()}
                  onClick={() => setRoute(item.id)}
                >
                  <span className="nav-code">{item.code}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn btn-sm btn-ghost hide-mobile" data-cursor="AUDIO" onClick={toggleSound}>
              <span className={`sfx-bars ${soundEnabled ? 'on' : ''}`} aria-hidden="true">
                <i /><i /><i />
              </span>
              {soundEnabled ? 'SFX: ON' : 'SFX: OFF'}
            </button>
            <button className="btn btn-sm btn-primary" data-cursor="ADD" onClick={() => setAddModalOpen(true)}>
              + Add Star
            </button>
          </div>
        </div>

        {route === 'galaxy' && (
          <div className="header-sub-bar">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                className="btn btn-sm"
                data-cursor="ALL"
                onClick={() => { selectGroup(null); resetCamera(); }}
                style={{ background: !selectedGroupId ? 'rgba(143,211,255,0.16)' : undefined, borderColor: !selectedGroupId ? 'rgba(143,211,255,0.35)' : undefined }}
              >
                All Stars ({people.length})
              </button>
              {groups.map((g) => (
                <button
                  key={g.id}
                  className="btn btn-sm"
                  data-cursor="SECTOR"
                  onClick={() => { selectGroup(g.id); focusGroup(g.id); }}
                  style={{
                    background: selectedGroupId === g.id ? `color-mix(in srgb, ${g.color} 18%, rgba(255,255,255,0.04))` : undefined,
                    borderColor: selectedGroupId === g.id ? `color-mix(in srgb, ${g.color} 50%, rgba(255,255,255,0.1))` : undefined,
                  }}
                >
                  <span className="dot" style={{ color: g.color, background: g.color }} />
                  {g.name}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  placeholder="Search stars..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ width: 205, padding: '0.52rem 0.9rem 0.52rem 2.2rem', borderRadius: 999, fontSize: '0.88rem' }}
                />
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
                <AnimatePresence>
                  {filteredPeople.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                      className="panel"
                      style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, width: 270, borderRadius: 16, padding: 8, zIndex: 40 }}
                    >
                      {filteredPeople.map((p) => {
                        const g = groups.find((gg) => gg.id === p.groupId);
                        return (
                          <button key={p.id} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', borderRadius: 10, padding: '0.55rem 0.75rem' }} onClick={() => { focusPerson(p.id); setSearchQuery(''); }}>
                            <span className="dot" style={{ color: g?.color || '#8fd3ff', background: g?.color || '#8fd3ff' }} />
                            <span style={{ flex: 1, textAlign: 'left' }}>{p.name}</span>
                            <span style={{ color: 'var(--dim)', fontSize: 12 }}>{g?.name}</span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button className="btn btn-sm btn-ghost" onClick={() => setManagerOpen(true)}>Sectors</button>
              <button className="btn btn-sm btn-ghost" onClick={handleMoment}>Drop Moment</button>
              <button className="btn btn-sm btn-ghost hide-mobile" onClick={exportVectorBlueprint}>Export SVG</button>
              <button className="btn btn-sm btn-ghost hide-mobile" onClick={exportData}>Export JSON</button>
              <button className="btn btn-sm btn-ghost hide-mobile" onClick={() => fileRef.current?.click()}>Import</button>
              <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.currentTarget.value = ''; }} />
            </div>
          </div>
        )}
      </motion.header>

      {route === 'galaxy' && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{ position: 'absolute', left: 24, bottom: 20, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', maxWidth: 'calc(100vw - 400px)', zIndex: 10 }}
          >
            <button className={`btn btn-sm ${showConstellationLines ? '' : 'btn-ghost'}`} onClick={toggleConstellationLines} style={{ opacity: showConstellationLines ? 1 : 0.7 }}>Lines</button>
            <button className={`btn btn-sm ${showLabels ? '' : 'btn-ghost'}`} onClick={toggleLabels} style={{ opacity: showLabels ? 1 : 0.7 }}>Labels</button>
            <button className={`btn btn-sm ${autoOrbit ? 'btn-primary' : 'btn-ghost'}`} data-cursor="ORBIT" onClick={toggleAutoOrbit}>Orbit: {autoOrbit ? 'ON' : 'OFF'}</button>
            <span className="hide-mobile" style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.12)', margin: '0 2px' }} />
            <button className={`btn btn-sm ${cameraPreset === 'overview' ? '' : 'btn-ghost'}`} data-cursor="CAM" onClick={() => setCameraPreset('overview')}>Overview</button>
            <button className={`btn btn-sm ${cameraPreset === 'core' ? '' : 'btn-ghost'}`} data-cursor="CORE" onClick={() => setCameraPreset('core')}>Core</button>
            <button className={`btn btn-sm ${cameraPreset === 'top' ? '' : 'btn-ghost'}`} data-cursor="MAP" onClick={() => setCameraPreset('top')}>Top-Down</button>
            <button className="btn btn-sm btn-ghost" onClick={resetCamera}>Reset</button>
            <div className="hide-mobile" style={{ color: 'var(--dim)', fontSize: 11, display: 'flex', gap: 10, alignItems: 'center', marginLeft: 4 }}>
              <span><span className="kbd">DRAG</span> orbit</span>
              <span><span className="kbd">SCROLL</span> zoom</span>
              <span><span className="kbd">CLICK</span> focus</span>
            </div>
          </motion.div>

          <AnimatePresence>
            {moments[0] && (
              <motion.div
                key={moments[0].id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="panel"
                style={{ position: 'absolute', right: 24, bottom: 20, width: 'min(340px, calc(100vw - 48px))', padding: 14, borderRadius: 16, zIndex: 10, cursor: 'pointer' }}
                onClick={() => setRoute('chronicle')}
              >
                <div className="mono-tag" style={{ marginBottom: 6, color: 'var(--accent)' }}>LATEST SIGNAL · CLICK FOR CHRONICLE →</div>
                <div style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--muted)' }}>{moments[0].text}</div>
              </motion.div>
            )}
          </AnimatePresence>

          <PersonPanel />
        </>
      )}
    </>
  );
}
