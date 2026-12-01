import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import type { Group, Person } from '../../types';

function PersonPanelContent({ person, group, groups }: { person: Person; group: Group | null; groups: Group[] }) {
  const setPanelOpen = useGalaxyStore((s) => s.setPanelOpen);
  const updatePerson = useGalaxyStore((s) => s.updatePerson);
  const removePerson = useGalaxyStore((s) => s.removePerson);
  const focusGroup = useGalaxyStore((s) => s.focusGroup);
  const selectGroup = useGalaxyStore((s) => s.selectGroup);

  const [name, setName] = useState(person.name);
  const [note, setNote] = useState(person.note || '');
  const [metAt, setMetAt] = useState(person.metAt || '');
  const [closeness, setCloseness] = useState(person.closeness);
  const [groupId, setGroupId] = useState(person.groupId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const people = useGalaxyStore((s) => s.people);
  const connections = useMemo(() => people.filter((p) => p.groupId === person.groupId && p.id !== person.id).slice(0, 8), [people, person]);

  const save = () => {
    if (!name.trim()) return;
    updatePerson(person.id, { name: name.trim(), note: note.trim() || undefined, metAt: metAt.trim() || undefined, closeness, groupId });
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 40, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      className="panel"
      style={{
        position: 'absolute', top: 100, right: 24, bottom: 24, width: 'min(380px, calc(100vw - 48px))',
        borderRadius: 24, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}
    >
      <div style={{ padding: '22px 22px 18px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: `linear-gradient(180deg, color-mix(in srgb, ${group?.color || '#8fd3ff'} 14%, transparent), transparent)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="dot" style={{ width: 10, height: 10, color: group?.color || '#8fd3ff', background: group?.color || '#8fd3ff' }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(229,234,255,0.55)' }}>{group?.constellationName || 'Constellation'}</span>
            </div>
            <h2 style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: '2.4rem', lineHeight: 0.95, margin: 0, fontWeight: 600 }}>{person.name}</h2>
            <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="chip"><span className="dot" style={{ color: group?.color || '#8fd3ff', background: group?.color || '#8fd3ff' }} />{group?.name}</span>
              {person.metAt && <span className="chip">Met {person.metAt}</span>}
              <span className="chip">{'★'.repeat(person.closeness)}{'☆'.repeat(5 - person.closeness)}</span>
            </div>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={() => setPanelOpen(false)} aria-label="Close panel">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6l-12 12"/></svg>
          </button>
        </div>
      </div>

      <div style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <label>Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label>Constellation / Group</label>
          <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.constellationName}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label>Met</label>
            <input className="input" value={metAt} onChange={(e) => setMetAt(e.target.value)} placeholder="2024 / College" />
          </div>
          <div className="field">
            <label>Closeness {closeness}/5</label>
            <input type="range" min={1} max={5} value={closeness} onChange={(e) => setCloseness(Number(e.target.value))} style={{ width: '100%', accentColor: group?.color || '#8fd3ff' }} />
          </div>
        </div>
        <div className="field">
          <label>Memory / Note</label>
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="A small memory that makes this star shine..." />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>Save Changes</button>
          <button className="btn" onClick={() => { if (group) { selectGroup(group.id); focusGroup(group.id); } }}>Focus Group</button>
        </div>

        {connections.length > 0 && (
          <div style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--dim)', marginBottom: 10 }}>In this constellation</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {connections.map((c) => (
                <button key={c.id} className="chip" style={{ cursor: 'pointer' }} onClick={() => useGalaxyStore.getState().focusPerson(c.id)}>
                  <span className="dot" style={{ width: 6, height: 6, color: group?.color || '#8fd3ff', background: group?.color || '#8fd3ff' }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: 'auto' }}>
          {!confirmDelete ? (
            <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}>Remove Star</button>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>Remove {person.name}?</span>
              <button className="btn btn-danger btn-sm" onClick={() => removePerson(person.id)}>Yes, remove</button>
              <button className="btn btn-sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}

export function PersonPanel() {
  const personId = useGalaxyStore((s) => s.selectedPersonId);
  const panelOpen = useGalaxyStore((s) => s.panelOpen);
  const people = useGalaxyStore((s) => s.people);
  const groups = useGalaxyStore((s) => s.groups);

  const person = useMemo(() => people.find((p) => p.id === personId) || null, [people, personId]);
  const group = useMemo(() => groups.find((g) => g.id === person?.groupId) || null, [groups, person]);

  return (
    <AnimatePresence>
      {panelOpen && person && <PersonPanelContent key={person.id} person={person} group={group} groups={groups} />}
    </AnimatePresence>
  );
}
