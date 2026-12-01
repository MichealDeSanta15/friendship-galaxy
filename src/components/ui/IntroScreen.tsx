import { motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { ScrambleText } from './ScrambleText';

export function IntroScreen() {
  const setIntroComplete = useGalaxyStore((s) => s.setIntroComplete);
  const setRoute = useGalaxyStore((s) => s.setRoute);
  const people = useGalaxyStore((s) => s.people);
  const groups = useGalaxyStore((s) => s.groups);
  const syncStatus = useGalaxyStore((s) => s.syncStatus);
  const soundEnabled = useGalaxyStore((s) => s.soundEnabled);
  const toggleSound = useGalaxyStore((s) => s.toggleSound);

  const enter = (targetRoute: 'galaxy' | 'archive' | 'telemetry' | 'manifesto' = 'galaxy') => {
    setRoute(targetRoute);
    setIntroComplete(true);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
      className="intro-shell"
    >
      {/* Architectural corner markers */}
      <div className="intro-telemetry top-left">
        <span className="pulse-dot" />
        <span>AT//NODDAL SPATIAL ENGINE</span>
      </div>
      <div className="intro-telemetry top-right">
        <span>BACKEND: {syncStatus.toUpperCase()}</span>
        <span>·</span>
        <span>{people.length} NODES / {groups.length} SECTORS</span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        style={{ textAlign: 'center', padding: '24px', maxWidth: 880, position: 'relative', zIndex: 2 }}
      >
        <div className="eyebrow" style={{ justifyContent: 'center', marginBottom: 18 }}>
          00 // INTERACTIVE CONSTELLATION SYSTEM
        </div>
        <h1 className="intro-title">
          <ScrambleText text="FRIENDSHIP" />
          <span className="intro-gradient">
            <ScrambleText text="GALAXY" />
          </span>
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.8 }}
          className="intro-copy"
        >
          A procedural WebGL universe mapping human connections as luminous star clusters, real-time GLSL fields, and persistent memory trajectories.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.7 }}
          style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <button
            className="btn btn-primary"
            data-cursor="ENTER"
            onClick={() => enter('galaxy')}
            style={{ padding: '0.95rem 1.75rem', fontSize: '0.95rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Enter the Galaxy
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
          </button>
          <button className="btn" data-cursor="INDEX" onClick={() => enter('archive')}>
            02 // Archive
          </button>
          <button className="btn" data-cursor="RADAR" onClick={() => enter('telemetry')}>
            04 // Telemetry
          </button>
          <button className="btn btn-ghost" data-cursor="AUDIO" onClick={toggleSound}>
            Synth: {soundEnabled ? 'ON' : 'OFF'}
          </button>
        </motion.div>
      </motion.div>

      <div className="intro-telemetry bottom-left">
        <span className="kbd">DRAG</span> ORBIT <span className="kbd">SCROLL</span> ZOOM <span className="kbd">CLICK</span> FOCUS
      </div>
      <div className="intro-telemetry bottom-right">
        GLSL FBM · R3F POSTFX · NODE API
      </div>
    </motion.div>
  );
}
