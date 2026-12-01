import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { ScrambleText } from '../ui/ScrambleText';

export function ChroniclePage() {
  const moments = useGalaxyStore((s) => s.moments);
  const people = useGalaxyStore((s) => s.people);
  const groups = useGalaxyStore((s) => s.groups);
  const addMoment = useGalaxyStore((s) => s.addMoment);
  const removeMoment = useGalaxyStore((s) => s.removeMoment);
  const focusPerson = useGalaxyStore((s) => s.focusPerson);
  const focusGroup = useGalaxyStore((s) => s.focusGroup);
  const setRoute = useGalaxyStore((s) => s.setRoute);

  const [text, setText] = useState('');
  const [personId, setPersonId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');

  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const targetPerson = peopleMap.get(personId);
    addMoment({
      text: text.trim(),
      personId: personId || undefined,
      groupId: groupId || targetPerson?.groupId || undefined,
    });
    setText('');
  };

  const visibleMoments = useMemo(() => {
    if (filterGroup === 'all') return moments;
    return moments.filter((m) => m.groupId === filterGroup || peopleMap.get(m.personId || '')?.groupId === filterGroup);
  }, [moments, filterGroup, peopleMap]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="page-scroll"
    >
      <div className="page-container">
        <section className="page-section">
          <div className="eyebrow">03 // MOMENT CHRONICLE</div>
          <div className="hero-split">
            <div>
              <h1 className="display-title">
                <ScrambleText text="SHOOTING" />
                <span className="display-accent"> MOMENTS</span>
              </h1>
              <p className="lead-copy">
                Dispatch luminous memories across the galaxy. Every logged moment fires a live shooting star trajectory toward its target star or constellation and persists to the backend store.
              </p>
            </div>
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">LOGGED SIGNALS</span>
                <span className="kpi-value">{moments.length}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">STAR TARGETS</span>
                <span className="kpi-value">{people.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Composer */}
        <section className="page-section">
          <form onSubmit={submit} className="composer-card panel">
            <div className="section-head" style={{ marginBottom: 14 }}>
              <div>
                <div className="eyebrow">SIGNAL TRANSMITTER</div>
                <h2 className="section-title">Broadcast a New Moment</h2>
              </div>
              <button type="button" className="btn btn-sm" data-cursor="VIEW" onClick={() => setRoute('galaxy')}>
                Watch in 3D →
              </button>
            </div>

            <div className="composer-grid">
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Memory Transmission</label>
                <input
                  className="input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={180}
                  placeholder="e.g. Late-night drive with the windows down and zero destination..."
                  required
                />
              </div>
              <div className="field">
                <label>Target Star (Optional)</label>
                <select className="select" value={personId} onChange={(e) => setPersonId(e.target.value)}>
                  <option value="">Free-flight trajectory</option>
                  {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Target Constellation (Optional)</label>
                <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                  <option value="">Auto / None</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.constellationName} ({g.name})</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} data-cursor="FIRE" disabled={!text.trim()}>
                  Launch Shooting Star
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Section 03: Timeline Feed */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">TRANSMISSION LOG</div>
              <h2 className="section-title">Chronicle Feed ({visibleMoments.length})</h2>
            </div>
            <div className="toolbar-row">
              <button className={`btn btn-sm ${filterGroup === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilterGroup('all')}>
                All
              </button>
              {groups.map((g) => (
                <button
                  key={g.id}
                  className={`btn btn-sm ${filterGroup === g.id ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setFilterGroup(g.id)}
                >
                  <span className="dot" style={{ color: g.color, background: g.color }} />
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          {visibleMoments.length === 0 ? (
            <div className="panel" style={{ padding: 32, borderRadius: 20, color: 'var(--muted)' }}>
              No moments logged in this sector yet. Launch one above to create a shooting star.
            </div>
          ) : (
            <div className="timeline-list">
              {visibleMoments.map((m, idx) => {
                const person = m.personId ? peopleMap.get(m.personId) : undefined;
                const group = m.groupId ? groupMap.get(m.groupId) : (person ? groupMap.get(person.groupId) : undefined);
                const color = group?.color || '#8fd3ff';
                return (
                  <div key={m.id} className="timeline-item panel">
                    <div className="timeline-rail">
                      <span className="dot" style={{ color, background: color, width: 10, height: 10 }} />
                      <span className="mono-tag">SIG-{String(visibleMoments.length - idx).padStart(3, '0')}</span>
                    </div>
                    <div className="timeline-body">
                      <div className="timeline-text">{m.text}</div>
                      <div className="timeline-meta">
                        <span className="mono-tag">{new Date(m.createdAt).toLocaleString()}</span>
                        {group && (
                          <button className="chip" onClick={() => focusGroup(group.id)} style={{ cursor: 'pointer' }}>
                            <span className="dot" style={{ color, background: color, width: 6, height: 6 }} />
                            {group.constellationName}
                          </button>
                        )}
                        {person && (
                          <button className="chip" onClick={() => focusPerson(person.id)} style={{ cursor: 'pointer' }}>
                            ★ {person.name}
                          </button>
                        )}
                      </div>
                    </div>
                    <button className="btn btn-sm btn-ghost" data-cursor="DEL" onClick={() => removeMoment(m.id)}>
                      Dismiss
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
