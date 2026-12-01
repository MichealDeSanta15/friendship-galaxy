import { useEffect, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*#';

export function ScrambleText({ text, trigger }: { text: string; trigger?: unknown }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const start = performance.now();
    const duration = 420;
    let raf = 0;
    let tick = 0;

    const step = (now: number) => {
      tick++;
      const progress = Math.min(1, (now - start) / duration);
      const revealed = Math.floor(progress * text.length);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || i < revealed) {
          out += ch;
        } else {
          out += GLYPHS[(tick * 3 + i * 7) % GLYPHS.length];
        }
      }
      setDisplay(out);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, trigger]);

  return <>{display}</>;
}
