import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { ScrambleText } from '../ui/ScrambleText';

type SortKey = 'name' | 'closeness' | 'recent';

export function ArchivePage() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const focusPerson = useGalaxyStore((s) => s.focusPerson);
  const focusGroup = useGalaxyStore((s) => s.focusGroup);
  const removePerson = useGalaxyStore((s) => s.removePerson);
  const setAddModalOpen = useGalaxyStore((s) => s.setAddModalOpen);
  const setManagerOpen = useGalaxyStore((s) => s.setManagerOpen);

  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('closeness');

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const avgCloseness = useMemo(() => {
    if (!people.length) return '0.0';
    return (people.reduce((acc, p) => acc + p.closeness, 0) / people.length).toFixed(1);
  }, [people]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people
      .filter((p) => (groupFilter === 'all' || p.groupId === groupFilter))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.note || '').toLowerCase().includes(q) || (p.metAt || '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'closeness') return b.closeness - a.closeness || a.name.localeCompare(b.name);
        return b.createdAt - a.createdAt;
      });
  }, [people, query, groupFilter, sortBy]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="page-scroll"
    >
      <div className="page-container">
        {/* Section 01: Editorial Hero */}
        <section className="page-section">
          <div className="eyebrow">02 // STAR ARCHIVE &amp; DIRECTORY</div>
          <div className="hero-split">
            <div>
              <h1 className="display-title">
                <ScrambleText text="CONSTELLATION" />
                <span className="display-accent"> INDEX</span>
              </h1>
              <p className="lead-copy">
                Every friend indexed in spatial coordinates, orbital cluster, and resonance weight. Inspect memories or warp straight to any star in 3D space.
              </p>
            </div>
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">INDEXED STARS</span>
                <span className="kpi-value">{people.length}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">CLUSTERS</span>
                <span className="kpi-value">{groups.length}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">AVG RESONANCE</span>
                <span className="kpi-value">{avgCloseness}<small>/5</small></span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">VISIBLE MATCH</span>
                <span className="kpi-value">{filtered.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Constellation Matrix */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">SECTOR MATRIX</div>
              <h2 className="section-title">Constellation Sectors</h2>
            </div>
            <button className="btn btn-sm" data-cursor="MANAGE" onClick={() => setManagerOpen(true)}>
              Configure Sectors
            </button>
          </div>

          <div className="sector-grid">
            {groups.map((g, idx) => {
              const members = people.filter((p) => p.groupId === g.id);
              const avg = members.length
                ? (members.reduce((acc, p) => acc + p.closeness, 0) / members.length).toFixed(1)
                : '0.0';
              return (
                <div key={g.id} className="sector-card glass">
                  <div className="sector-top">
                    <span className="mono-tag">SEC-0{idx + 1}</span>
                    <span className="dot" style={{ color: g.color, background: g.color }} />
                  </div>
                  <div className="sector-name">{g.constellationName}</div>
                  <div className="sector-sub">{g.name} · {members.length} stars · avg {avg}/5</div>
                  <div className="sector-bar">
                    <div className="sector-bar-fill" style={{ width: `${Math.min(100, (members.length / Math.max(1, people.length)) * 100 * 2)}%`, background: g.color }} />
                  </div>
                  <div className="sector-actions">
                    <button className="btn btn-sm btn-ghost" data-cursor="FILTER" onClick={() => setGroupFilter(groupFilter === g.id ? 'all' : g.id)}>
                      {groupFilter === g.id ? 'Show All' : 'Filter Sector'}
                    </button>
                    <button className="btn btn-sm" data-cursor="WARP" onClick={() => focusGroup(g.id)}>
                      Warp 3D →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 03: Directory Controls & Star Grid */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">NODE REGISTRY</div>
              <h2 className="section-title">All Stars ({filtered.length})</h2>
            </div>
            <div className="toolbar-row">
              <input
                className="input"
                style={{ width: 230 }}
                placeholder="Filter name, year, note..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select className="select" style={{ width: 165 }} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                <option value="all">All Sectors</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <select className="select" style={{ width: 155 }} value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)}>
                <option value="closeness">Sort: Closeness</option>
                <option value="name">Sort: Name</option>
                <option value="recent">Sort: Recent</option>
              </select>
              <button className="btn btn-primary" data-cursor="ADD" onClick={() => setAddModalOpen(true)}>
                + Add Star
              </button>
            </div>
          </div>

          <div className="archive-grid">
            {filtered.map((p) => {
              const g = groupMap.get(p.groupId);
              const color = g?.color || '#8fd3ff';
              return (
                <div key={p.id} className="archive-card panel">
                  <div className="archive-card-head">
                    <div className="archive-id">
                      <span className="dot" style={{ color, background: color }} />
                      <span className="mono-tag">{g?.constellationName || 'SECTOR'}</span>
                    </div>
                    <span className="mono-tag">{'★'.repeat(p.closeness)}{'·'.repeat(5 - p.closeness)}</span>
                  </div>
                  <div className="archive-name">{p.name}</div>
                  <div className="archive-meta">
                    <span>{g?.name}</span>
                    {p.metAt && <span>MET {p.metAt}</span>}
                    <span className="mono-tag">[{p.x.toFixed(1)}, {p.y.toFixed(1)}, {p.z.toFixed(1)}]</span>
                  </div>
                  <p className="archive-note">{p.note || 'No memory recorded yet.'}</p>
                  <div className="archive-actions">
                    <button className="btn btn-sm btn-primary" data-cursor="FOCUS" onClick={() => focusPerson(p.id)}>
                      Focus in 3D
                    </button>
                    <button className="btn btn-sm btn-danger" data-cursor="DEL" onClick={() => removePerson(p.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
