import { useMemo, useState } from "react";
import { fullName, lifespan, longDate, shortName, year } from "../graph";
import type { Confidence } from "../types";
import type { ViewProps } from "../App";

export const GRADE: Record<Confidence, string> = {
  documented: "Documented", probable: "Probable", tradition: "Family tradition", speculative: "A guess",
};

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function DirectoryView({ g, focus, selected, colorOf, onSelect }: ViewProps) {
  const [tab, setTab] = useState<"people" | "facts">("people");
  const [text, setText] = useState("");
  const [surname, setSurname] = useState("");
  const [grade, setGrade] = useState("");
  const { family } = g;
  const line = useMemo(() => g.ancestors(focus), [g, focus]);
  const surnames = useMemo(() => [...new Set(family.people.map((p) => p.surname))].sort(), [family]);
  const words = plain(text).split(/\s+/).filter(Boolean);
  const has = (hay: string) => { const h = plain(hay); return words.every((w) => h.includes(w)); };

  const people = useMemo(() => {
    const age = (id: string) => year(g.get(id).birth?.date) ?? (year(g.get(id).death?.date) ?? 3000) - 60;
    return family.people
      .filter((p) => !surname || p.surname === surname)
      .filter((p) => has([fullName(p), p.birth?.date, p.birth?.place, p.death?.date, p.death?.place].join(" ")))
      .sort((a, b) => Number(line.has(b.id)) - Number(line.has(a.id)) || (line.get(a.id)?.length ?? 0) - (line.get(b.id)?.length ?? 0) || age(b.id) - age(a.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, text, surname, line]);

  const facts = family.claims
    .filter((c) => !grade || c.confidence === grade)
    .filter((c) => has([c.text, c.when, c.place, ...c.people.map((id) => fullName(g.get(id)))].join(" ")))
    .sort((a, b) => (year(a.when) ?? 0) - (year(b.when) ?? 0));
  const count = tab === "people" ? people.length : facts.length;

  return (
    <div className="page">
      <header className="pagehead">
        <h2>Directory</h2>
        <div className="seg" role="group" aria-label="What to list">
          <button aria-pressed={tab === "people"} onClick={() => setTab("people")}>People</button>
          <button aria-pressed={tab === "facts"} onClick={() => setTab("facts")}>Facts</button>
        </div>
      </header>
      <div className="filters">
        <input id="directory-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, place or year" aria-label="Search by name, place or year" />
        {tab === "people" ? (
          <select id="directory-surname" value={surname} onChange={(e) => setSurname(e.target.value)} aria-label="Surname">
            <option value="">All surnames</option>
            {surnames.map((s) => <option key={s}>{s}</option>)}
          </select>
        ) : (
          <select id="directory-grade" value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="How sure">
            <option value="">Any certainty</option>
            {Object.entries(GRADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
      </div>
      <p className="soft" aria-live="polite">{count} {tab === "people" ? (count === 1 ? "person" : "people") : count === 1 ? "fact" : "facts"}</p>
      {tab === "people" ? (
        <ul className="rows">
          {people.map((p) => (
            <li key={p.id}>
              <button className={p.id === selected ? "on" : ""} onClick={() => onSelect(p.id)}>
                <i style={{ background: colorOf(p.surname) }} />
                <span><b>{shortName(p)}</b><small>{lifespan(p)}{p.birth?.place ? `, ${p.birth.place}` : ""}</small></span>
                <em>{p.id === focus ? "Center" : line.has(p.id) ? g.route(focus, p.id)?.label : "Relative"}</em>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="facts">
          {facts.map((c) => (
            <li key={c.id}>
              <p><b>{longDate(c.when)}</b>{c.place ? ` · ${c.place}` : ""}</p>
              <p>{c.text}</p>
              <p className="meta"><span className={`grade ${c.confidence}`}>{GRADE[c.confidence]}</span>
                {c.people.map((id) => <button key={id} className="link" onClick={() => onSelect(id)}>{shortName(g.get(id))}</button>)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {count === 0 && <p>Nothing matches. Try a shorter search or clear the filter.</p>}
    </div>
  );
}
