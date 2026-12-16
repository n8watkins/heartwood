import { useMemo } from "react";
import { fullName, lifespan, shortGiven } from "../graph";
import { CARD, treeLayout } from "../layout";
import { PanZoom, press } from "../PanZoom";
import type { ViewProps } from "../App";

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function TreeView({ g, focus, selected, colorOf, onSelect }: ViewProps) {
  const { nodes, edges, bounds } = useMemo(() => treeLayout(g, focus), [g, focus]);
  const root = nodes.find((n) => n.key === "f")!;
  return (
    <PanZoom
      label={`Family tree of ${fullName(g.get(focus))}`}
      bounds={bounds}
      start={{ x: root.x, y: root.y, fx: 0.5, fy: g.children(focus).length || window.innerHeight < 500 ? 0.6 : 0.78, k: window.innerWidth < 500 ? 0.82 : 1 }}
      resetKey={focus}
    >
      {edges.map(({ from, to }) => {
        const y1 = from.y - CARD.h / 2;
        const y2 = to.y + CARD.h / 2;
        const mid = (y1 + y2) / 2;
        const weak = g.get(from.id).link?.grade === "weak";
        return <path key={`${from.key}-${to.key}`} className={weak ? "limb weak" : "limb"} d={`M${from.x} ${y1}V${mid}H${to.x}V${y2}`} />;
      })}
      {nodes.map((n) => {
        const p = g.get(n.id);
        return (
          <g
            key={n.key}
            transform={`translate(${n.x - CARD.w / 2} ${n.y - CARD.h / 2})`}
            className={`card${n.id === selected ? " on" : ""}${n.key === "f" ? " focus" : ""}`}
            {...press(`${fullName(p)}, ${lifespan(p)}`, () => onSelect(n.id))}
          >
            <rect width={CARD.w} height={CARD.h} rx={4} />
            <rect className="band" width={6} height={CARD.h} rx={3} fill={colorOf(p.surname)} />
            <text x={16} y={24} className="name">{cut(shortGiven(p), 17)}</text>
            <text x={16} y={43} className="name">{cut(p.surname, 17)}</text>
            <text x={16} y={64} className="dates">{lifespan(p)}</text>
          </g>
        );
      })}
    </PanZoom>
  );
}
