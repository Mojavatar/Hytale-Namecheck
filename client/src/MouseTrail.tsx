import { useEffect, useRef, useState } from "react";

type TrailGlyph = {
  id: number;
  x: number;
  y: number;
  char: string;
  rotate: number;
};

const GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン名前確認白黒";
const MAX_GLYPHS = 24;
const SPAWN_DISTANCE = 26;
const LIFETIME = 900;

export default function MouseTrail() {
  const [glyphs, setGlyphs] = useState<TrailGlyph[]>([]);
  const idRef = useRef(0);
  const lastRef = useRef({ x: 0, y: 0, set: false });
  const timersRef = useRef(new Set<number>());

  useEffect(() => {
    const handleMove = (event: MouseEvent) => {
      const last = lastRef.current;
      const distance = Math.hypot(event.clientX - last.x, event.clientY - last.y);
      if (last.set && distance < SPAWN_DISTANCE) return;

      lastRef.current = { x: event.clientX, y: event.clientY, set: true };

      const id = ++idRef.current;
      const glyph: TrailGlyph = {
        id,
        x: event.clientX,
        y: event.clientY,
        char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        rotate: Math.random() * 40 - 20,
      };

      setGlyphs((current) => [...current.slice(-(MAX_GLYPHS - 1)), glyph]);

      const timer = window.setTimeout(() => {
        setGlyphs((current) => current.filter((item) => item.id !== id));
        timersRef.current.delete(timer);
      }, LIFETIME);

      timersRef.current.add(timer);
    };

    window.addEventListener("mousemove", handleMove, { passive: true });

    return () => {
      window.removeEventListener("mousemove", handleMove);
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  return (
    <div className="mouse-trail" aria-hidden="true">
      {glyphs.map((glyph) => (
        <span
          key={glyph.id}
          className="mouse-trail__glyph"
          style={{
            left: glyph.x,
            top: glyph.y,
            transform: `translate(-50%, -50%) rotate(${glyph.rotate}deg)`,
          }}
        >
          {glyph.char}
        </span>
      ))}
    </div>
  );
}
