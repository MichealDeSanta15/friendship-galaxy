import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Scene } from './components/galaxy/Scene';
import { Overlay } from './components/ui/Overlay';
import { AddPersonModal } from './components/ui/AddPersonModal';
import { ConstellationManager } from './components/ui/ConstellationManager';
import { IntroScreen } from './components/ui/IntroScreen';
import { CursorReticle } from './components/ui/CursorReticle';
import { ArchivePage } from './components/pages/ArchivePage';
import { ChroniclePage } from './components/pages/ChroniclePage';
import { TelemetryPage } from './components/pages/TelemetryPage';
import { ManifestoPage } from './components/pages/ManifestoPage';
import { useGalaxyStore } from './store/useGalaxyStore';
import { synth } from './lib/sound';
import type { AppRoute } from './types';

export default function App() {
  const introComplete = useGalaxyStore((s) => s.introComplete);
  const route = useGalaxyStore((s) => s.route);
  const setRoute = useGalaxyStore((s) => s.setRoute);
  const setReducedMotion = useGalaxyStore((s) => s.setReducedMotion);
  const hydrateFromBackend = useGalaxyStore((s) => s.hydrateFromBackend);

  useEffect(() => {
    void hydrateFromBackend();
  }, [hydrateFromBackend]);

  useEffect(() => {
    const onHash = () => {
      const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase() as AppRoute;
      if (['galaxy', 'archive', 'chronicle', 'telemetry', 'manifesto'].includes(raw) && raw !== route) {
        setRoute(raw);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [route, setRoute]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [setReducedMotion]);

  useEffect(() => {
    let lastHover: Element | null = null;
    const onOver = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.('.btn, .nav-pill, .chip');
      if (btn && btn !== lastHover) {
        lastHover = btn;
        synth.hover(2);
      } else if (!btn) {
        lastHover = null;
      }
    };
    const onDown = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.('.btn, .nav-pill, .chip');
      if (btn) synth.click();
    };
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <div className="app-shell">
      <div className="canvas-wrap">
        <Scene />
      </div>
      <div className="vignette" />
      <div className="grid-overlay" />
      <div className="scanlines" />
      <div className="noise" />

      <div className="ui-layer">
        <Overlay />
        <AnimatePresence mode="wait">
          {introComplete && route === 'archive' && <ArchivePage key="archive" />}
          {introComplete && route === 'chronicle' && <ChroniclePage key="chronicle" />}
          {introComplete && route === 'telemetry' && <TelemetryPage key="telemetry" />}
          {introComplete && route === 'manifesto' && <ManifestoPage key="manifesto" />}
        </AnimatePresence>
        <AnimatePresence>{!introComplete && <IntroScreen />}</AnimatePresence>
        <AddPersonModal />
        <ConstellationManager />
      </div>

      <CursorReticle />
    </div>
  );
}
