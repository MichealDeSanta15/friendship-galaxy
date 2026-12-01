import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useGalaxyStore } from '../../store/useGalaxyStore';

function AddPersonForm({ onClose }: { onClose: () => void }) {
  const groups = useGalaxyStore((s) => s.groups);
  const selectedGroupId = useGalaxyStore((s) => s.selectedGroupId);
  const addPerson = useGalaxyStore((s) => s.addPerson);

  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState(selectedGroupId || groups[0]?.id || '');
  const [note, setNote] = useState('');
  const [metAt, setMetAt] = useState('');
  const [closeness, setCloseness] = useState(3);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !groupId) return;
    addPerson({ name: name.trim(), groupId, note, metAt, closeness });
    onClose();
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className="panel"
      onSubmit={submit}
      style={{ width: 'min(560px, 100%)', borderRadius: 24, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(188,220,255,0.6)', marginBottom: 6 }}>New Star</div>
          <h2 style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: '2.2rem', margin: 0, lineHeight: 1 }}>Add a person to your galaxy</h2>
        </div>
        <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6l-12 12"/></svg>
        </button>
      </div>

      <div className="field">
        <label>Name</label>
        <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Who is this star?" required />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="field">
          <label>Constellation</label>
          <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)} required>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Met when / where</label>
          <input className="input" value={metAt} onChange={(e) => setMetAt(e.target.value)} placeholder="2023 / Hackathon" />
        </div>
      </div>

      <div className="field">
        <label>Closeness: {closeness}/5</label>
        <input type="range" min={1} max={5} value={closeness} onChange={(e) => setCloseness(Number(e.target.value))} style={{ width: '100%', accentColor: '#8fd3ff' }} />
      </div>

      <div className="field">
        <label>Memory / Note</label>
        <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What makes this connection special?" />
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Add to Galaxy</button>
      </div>
    </motion.form>
  );
}

export function AddPersonModal() {
  const open = useGalaxyStore((s) => s.addModalOpen);
  const setOpen = useGalaxyStore((s) => s.setAddModalOpen);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'absolute', inset: 0, zIndex: 60, display: 'grid', placeItems: 'center', padding: 24, background: 'rgba(2,1,8,0.45)', backdropFilter: 'blur(6px)' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <AddPersonForm onClose={() => setOpen(false)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
