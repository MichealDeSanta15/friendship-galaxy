import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { GROUP_PALETTE } from '../../lib/constants';

export function ConstellationManager() {
  const open = useGalaxyStore((s) => s.managerOpen);
  const setOpen = useGalaxyStore((s) => s.setManagerOpen);
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const addGroup = useGalaxyStore((s) => s.addGroup);
  const updateGroup = useGalaxyStore((s) => s.updateGroup);
  const removeGroup = useGalaxyStore((s) => s.removeGroup);
  const resetDemo = useGalaxyStore((s) => s.resetDemo);

  const [newName, setNewName] = useState('');
  const [newConstellation, setNewConstellation] = useState('');
  const [newColor, setNewColor] = useState(GROUP_PALETTE[0]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addGroup({ name: newName.trim(), constellationName: newConstellation.trim() || newName.trim(), color: newColor });
    setNewName('');
    setNewConstellation('');
    setNewColor(GROUP_PALETTE[(groups.length + 1) % GROUP_PALETTE.length]);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'absolute', inset: 0, zIndex: 60, display: 'grid', placeItems: 'center', padding: 24, background: 'rgba(2,1,8,0.45)', backdropFilter: 'blur(6px)' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="panel"
            style={{ width: 'min(760px, 100%)', maxHeight: 'min(80vh, 760px)', borderRadius: 24, padding: 24, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(188,220,255,0.6)', marginBottom: 6 }}>Constellations</div>
                <h2 style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: '2.2rem', margin: 0, lineHeight: 1 }}>Shape your galaxy</h2>
                <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 14 }}>Create groups, rename constellations, and tune their colors.</p>
              </div>
              <button className="btn btn-icon btn-ghost" onClick={() => setOpen(false)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6l-12 12"/></svg>
              </button>
            </div>

            <div style={{ overflowY: 'auto', paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {groups.map((g) => {
                const count = people.filter((p) => p.groupId === g.id).length;
                return (
                  <div key={g.id} className="glass" style={{ borderRadius: 16, padding: 14, display: 'grid', gridTemplateColumns: 'auto 1fr 1fr auto', gap: 10, alignItems: 'center' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer' }}>
                      <input type="color" value={g.color} onChange={(e) => updateGroup(g.id, { color: e.target.value })} style={{ width: 28, height: 28, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }} />
                    </label>
                    <input className="input" value={g.name} onChange={(e) => updateGroup(g.id, { name: e.target.value })} placeholder="Group name" />
                    <input className="input" value={g.constellationName} onChange={(e) => updateGroup(g.id, { constellationName: e.target.value })} placeholder="Constellation name" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="chip">{count} star{count !== 1 ? 's' : ''}</span>
                      <button className="btn btn-sm btn-danger" onClick={() => removeGroup(g.id)} disabled={groups.length <= 1} title={groups.length <= 1 ? 'Keep at least one constellation' : 'Remove constellation'}>Remove</button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={submit} style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'grid', gridTemplateColumns: 'auto 1fr 1fr auto', gap: 10, alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer' }}>
                <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} style={{ width: 28, height: 28, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }} />
              </label>
              <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New group (e.g. Family)" />
              <input className="input" value={newConstellation} onChange={(e) => setNewConstellation(e.target.value)} placeholder="Constellation name (e.g. The Anchor)" />
              <button className="btn btn-primary" type="submit" disabled={!newName.trim()}>Add Group</button>
            </form>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--dim)' }}>Tip: removing a group moves its stars to another constellation.</div>
              <button className="btn btn-sm btn-ghost" onClick={() => { if (window.confirm('Reset to demo galaxy? This replaces your current data.')) resetDemo(); }}>Reset Demo</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
