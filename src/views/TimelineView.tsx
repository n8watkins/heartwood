import { useMemo, useState } from "react";
import { fullName, lifespan, shortName, year } from "../graph";
import type { ViewProps } from "../App";

const NOW = new Date().getFullYear();

export function TimelineView({ g, focus, selected, colorOf, onSelect }: ViewProps) {
  const [everyone, setEveryone] = useState(false);
  const { rows, from, to, undated } = useMemo(() => {
    const line = g.ancestors(focus);
    const pool = everyone ? [...g.people.values()] : [...line.keys()].map((id) => g.get(id));
    const all = pool.map((p) => ({ p, b: year(p.birth?.date), d: p.living ? NOW : year(p.death?.date) }));
    const rows = all.filter((r) => r.b || (r.d && !r.p.living)).sort((x, y) => (x.b ?? x.d! - 60) - (y.b ?? y.d! - 60));
    const years = rows.flatMap((r) => [r.b, r.d]).filter((y): y is number => !!y);
    return {
      rows,
      undated: all.length - rows.length,
      from: Math.floor((Math.min(...years) - 5) / 50) * 50,
      to: Math.ceil((Math.max(...years) + 1) / 50) * 50,
    };
  }, [g, focus, everyone]);

  const pct = (y: number) => ((y - from) / (to - from)) * 100;
  const marks = [];
  for (let y = from; y <= to; y += 50) marks.push(y);

  return (
    <div className="page">
      <header className="pagehead">
        <h2>{everyone ? "Everyone" : `The line behind ${shortName(g.get(focus))}`}</h2>
        <div className="seg" role="group" aria-label="Who to show">
          <button aria-pressed={!everyone} onClick={() => setEveryone(false)}>Direct line</button>
          <button aria-pressed={everyone} onClick={() => setEveryone(true)}>Everyone</button>
        </div>
      </header>
      <div className="years" aria-hidden="true">
        {marks.map((y, i) => <span key={y} className={i % 2 ? "half" : ""} style={{ left: `${pct(y)}%` }}>{y}</span>)}
      </div>
      <ul className="lives" style={{ ["--step" as string]: `${100 / (marks.length - 1)}%` }}>
        {rows.map(({ p, b, d }) => {
          const a = b ?? d! - 8;
          const z = d ?? b! + 8;
          const open = `${b ? "" : " noborn"}${d ? "" : " nodied"}`;
          const left = pct(a);
          return (
            <li key={p.id}>
              <button className={p.id === selected ? "on" : ""} onClick={() => onSelect(p.id)} aria-label={`${fullName(p)}, ${lifespan(p)}`}>
                <span className="who" style={left > 55 ? { right: `${100 - pct(z)}%` } : { left: `${left}%` }}>
                  <b>{shortName(p)}</b> {lifespan(p)}
                </span>
                <i className={`bar${open}`} style={{ left: `${left}%`, width: `${Math.max(pct(z) - left, 1)}%`, ["--c" as string]: colorOf(p.surname) }} />
              </button>
            </li>
          );
        })}
      </ul>
      {undated > 0 && <p className="soft">{undated} {undated === 1 ? "person has" : "people have"} no dates yet, so they are not shown here.</p>}
      <p className="soft">A bar that fades out means that date is not known.</p>
    </div>
  );
}
