import { useMemo, useState } from "react";
import { fullName, lifespan, shortName } from "../graph";
import { RING, ringLayout, type Wedge } from "../layout";
import { PanZoom, press } from "../PanZoom";
import type { ViewProps } from "../App";

const at = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;

function slice(r0: number, r1: number, a0: number, a1: number): string {
  const mid = (a0 + a1) / 2; // two arcs each way, so a nearly full ring still draws
  return `M${at(r1, a0)}A${r1} ${r1} 0 0 1 ${at(r1, mid)}A${r1} ${r1} 0 0 1 ${at(r1, a1)}L${at(r0, a1)}A${r0} ${r0} 0 0 0 ${at(r0, mid)}A${r0} ${r0} 0 0 0 ${at(r0, a0)}Z`;
}

/** Text runs around the ring where there is room, and outward where there is not. */
function textSpot(w: Wedge, r0: number) {
  const r = r0 + RING.width / 2;
  const a = (w.a0 + w.a1) / 2;
  const deg = (a * 180) / Math.PI;
  const arc = r * (w.a1 - w.a0);
  const around = arc > 150;
  let turn = around ? deg : deg - 90;
  turn = ((((turn + 180) % 360) + 360) % 360) - 180;
  if (turn > 90 || turn < -90) turn += 180;
  return { transform: `translate(${at(r, a)}) rotate(${turn.toFixed(1)})`, room: around ? Math.min(arc, 190) : RING.width - 12, tall: around ? RING.width : arc };
}

export function RingsView({ g, focus, selected, colorOf, onSelect }: ViewProps) {
  const [depth, setDepth] = useState(6);
  const deepest = useMemo(() => Math.max(...[...g.ancestors(focus).values()].map((up) => up.length - 1)), [g, focus]);
  const shown = Math.min(depth, deepest);
  const wedges = useMemo(() => ringLayout(g, focus, shown), [g, focus, shown]);
  const R = RING.core + RING.width * shown + 10;
  const me = g.get(focus);
  const options = [4, 6, 8].filter((n) => n < deepest);
  const small = window.innerWidth < 700;

  return (
    <>
      <div className="tools" role="group" aria-label="Generations shown">
        {options.map((n) => <button key={n} aria-pressed={depth === n} onClick={() => setDepth(n)}>{n} generations</button>)}
        <button aria-pressed={depth >= deepest} onClick={() => setDepth(99)}>All {deepest}</button>
      </div>
      <PanZoom
        label={`Ancestors of ${fullName(me)} as rings`}
        bounds={{ x: -R, y: -R, w: 2 * R, h: 2 * R }}
        start={{ x: 0, y: 0, fx: 0.5, fy: 0.5, k: small ? 0.62 : 0.85 }}
        resetKey={focus}
      >
        {wedges.map((w) => {
          const r0 = RING.core + RING.width * (w.gen - 1);
          const d = slice(r0 + 1.5, r0 + RING.width - 1.5, w.a0, w.a1);
          const spot = textSpot(w, r0);
          if (!w.id) {
            return (
              <g key={w.key} className="gap">
                <path d={d} />
                {spot.tall > 14 && <text transform={spot.transform} dy="0.35em">not known</text>}
              </g>
            );
          }
          const p = g.get(w.id);
          const max = Math.floor(spot.room / 7.2);
          const name = shortName(p);
          const text = name.length <= max ? name : `${p.given.replace(/^(Rev|Gen|Capt|Col|Lt|Sen|Gov)\. /, "").split(" ")[0]} ${p.surname[0]}.`;
          return (
            <g key={w.key} className={`wedge${w.id === selected ? " on" : ""}`} {...press(`${fullName(p)}, ${lifespan(p)}`, () => onSelect(p.id))}>
              <path d={d} fill={colorOf(p.surname)} fillOpacity={w.gen % 2 ? 0.92 : 0.78} />
              {spot.tall > 12 && (
                <text transform={spot.transform}>
                  <tspan x="0" dy={spot.tall > 32 ? "-0.2em" : "0.35em"}>{text}</tspan>
                  {spot.tall > 32 && <tspan x="0" dy="1.3em" className="dates">{lifespan(p)}</tspan>}
                </text>
              )}
            </g>
          );
        })}
        <g className="core" {...press(fullName(me), () => onSelect(focus))}>
          <circle r={RING.core - 2} />
          {shortName(me).split(" ").slice(0, 3).map((word, i, all) => (
            <text key={i} y={(i - (all.length - 1) / 2) * 22} dy="0.35em">{word}</text>
          ))}
        </g>
      </PanZoom>
    </>
  );
}
