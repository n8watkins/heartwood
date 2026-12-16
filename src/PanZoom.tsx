import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Bounds } from "./layout";

interface View { x: number; y: number; k: number }
interface Props {
  label: string;
  bounds: Bounds;
  /** Opening position: content point (x, y) goes to the fraction (fx, fy) of the screen. */
  start: { x: number; y: number; fx: number; fy: number; k: number };
  /** Change this to go back to the opening position. */
  resetKey: string;
  children: ReactNode;
}

const MIN = 0.12;
const MAX = 3;
const clamp = (k: number) => Math.min(MAX, Math.max(MIN, k));

/** A drawing you can drag, pinch, scroll-zoom and fit. A tap still reaches what is under it. */
export function PanZoom({ label, bounds, start, resetKey, children }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);

  const open = useCallback(() => {
    const r = svg.current!.getBoundingClientRect();
    setView({ k: start.k, x: r.width * start.fx - start.x * start.k, y: r.height * start.fy - start.y * start.k });
  }, [start.x, start.y, start.fx, start.fy, start.k]);

  const fit = () => {
    const r = svg.current!.getBoundingClientRect();
    const k = clamp(Math.min((r.width - 32) / bounds.w, (r.height - 96) / bounds.h, 1.2));
    setView({ k, x: r.width / 2 - (bounds.x + bounds.w / 2) * k, y: (r.height - 40) / 2 - (bounds.y + bounds.h / 2) * k });
  };

  const zoomAt = (px: number, py: number, factor: number) =>
    setView((v) => {
      if (!v) return v;
      const k = clamp(v.k * factor);
      return { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k };
    });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(open, [resetKey]);

  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const down = (e: PointerEvent) => {
    if (pointers.current.size === 0) moved.current = false;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const move = (e: PointerEvent) => {
    const was = pointers.current.get(e.pointerId);
    if (!was) return;
    const now = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 1) {
      const dx = now.x - was.x;
      const dy = now.y - was.y;
      if (!moved.current && Math.hypot(dx, dy) < 6) return;
      if (!moved.current) { moved.current = true; svg.current!.setPointerCapture(e.pointerId); }
      setView((v) => v && { ...v, x: v.x + dx, y: v.y + dy });
    } else {
      moved.current = true;
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)![1];
      const r = svg.current!.getBoundingClientRect();
      const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
      zoomAt((now.x + other.x) / 2 - r.left, (now.y + other.y) / 2 - r.top, Math.hypot(now.x - other.x, now.y - other.y) / before);
    }
    pointers.current.set(e.pointerId, now);
  };
  const up = (e: PointerEvent) => { pointers.current.delete(e.pointerId); };

  const middle = (factor: number) => {
    const r = svg.current!.getBoundingClientRect();
    zoomAt(r.width / 2, r.height / 2, factor);
  };

  return (
    <div className="stage">
      <svg
        ref={svg}
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); moved.current = false; } }}
      >
        {view && <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{children}</g>}
      </svg>
      <div className="zoom">
        <button onClick={() => middle(1.35)} aria-label="Zoom in">+</button>
        <button onClick={() => middle(1 / 1.35)} aria-label="Zoom out">−</button>
        <button onClick={fit}>Show all</button>
        <button onClick={open}>Reset</button>
      </div>
    </div>
  );
}

/** Makes an SVG group work as a button, for the keyboard too. */
export const press = (label: string, act: () => void) => ({
  role: "button",
  tabIndex: 0,
  "aria-label": label,
  onClick: act,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } },
});
