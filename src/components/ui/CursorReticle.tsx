import { useEffect, useRef, useState } from 'react';

export function CursorReticle() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) setVisible(true);
      const target = (e.target as HTMLElement | null)?.closest?.('[data-cursor], button, a, input, select, textarea');
      const cursorLabel = target?.getAttribute('data-cursor') || (target ? 'ACT' : '');
      if (ringRef.current) {
        ringRef.current.dataset.active = target ? 'true' : 'false';
      }
      if (labelRef.current) {
        labelRef.current.textContent = cursorLabel
          ? `${cursorLabel} · ${Math.round(mx)},${Math.round(my)}`
          : `${Math.round(mx).toString().padStart(4, '0')}:${Math.round(my).toString().padStart(4, '0')}`;
      }
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="cursor-layer" aria-hidden="true">
      <div ref={ringRef} className="cursor-ring" data-active="false">
        <span className="cursor-crosshair" />
        <div ref={labelRef} className="cursor-coords" />
      </div>
      <div ref={dotRef} className="cursor-dot" />
    </div>
  );
}
