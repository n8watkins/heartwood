import { useEffect, useRef } from "react";
import { fullName, lifespan, longDate, shortName, year, type Graph } from "./graph";
import { GRADE } from "./views/DirectoryView";

interface Props { g: Graph; id: string; focus: string; onSelect: (id: string) => void; onCenter: (id: string) => void; onTrace: (id: string) => void; onClose: () => void }

const LINK = {
  family: "The link to their parents comes from a family account.",
  published: "The link to their parents comes from a published family history or online tree, not an original record.",
  weak: "The link to their parents needs a record.",
} as const;

export function Profile({ g, id, focus, onSelect, onCenter, onTrace, onClose }: Props) {
  const p = g.get(id);
  const me = g.family.subject;
  const panel = useRef<HTMLElement>(null);
  const route = id === me ? null : g.route(me, id);
  const relation = id === me ? "You" : route ? `Your ${route.label}` : p.relation;
  const facts = g.family.claims.filter((c) => c.people.includes(id)).sort((a, b) => (year(a.when) ?? 0) - (year(b.when) ?? 0));
  const groups = [["Parents", g.parents(id)], ["Partner", g.partners(id)], ["Brothers and sisters", g.siblings(id)], ["Children", g.children(id)]] as const;

  useEffect(() => { panel.current?.scrollTo(0, 0); }, [id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);

  const life = (word: string, l?: { date?: string | null; place?: string | null } | null) =>
    l && (l.date || l.place) ? <p>{word} {longDate(l.date)}{l.place ? ` in ${l.place}` : ""}</p> : null;

  return (
    <aside ref={panel} className="profile" aria-label={`About ${fullName(p)}`}>
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <h2>{fullName(p)}</h2>
      {relation && <p className="rel">{relation}</p>}
      <div className="acts">
        {id !== focus && <button className="main" onClick={() => onCenter(id)}>Center on {p.given.split(" ")[0] === "Rev." || /\.$/.test(p.given.split(" ")[0]!) ? p.given.split(" ")[1] : p.given.split(" ")[0]}</button>}
        {id !== me && <button className="plain" onClick={() => onTrace(id)}>Trace the path to you</button>}
      </div>
      {p.photo && (
        <figure>
          <img src={p.photo.src} alt={p.photo.alt} />
          <figcaption>{p.photo.credit}{p.photo.url && <> <a href={p.photo.url}>Source</a></>}</figcaption>
        </figure>
      )}
      {p.living ? <p>Living. Details are kept private.</p> : <div className="life">{life("Born", p.birth)}{life("Died", p.death)}{!p.birth?.date && !p.death?.date && <p>{lifespan(p)}</p>}</div>}
      {p.notes && <p>{p.notes}</p>}
      {groups.map(([title, ids]) => ids.length > 0 && (
        <section key={title}>
          <h3>{title}</h3>
          <p className="chips">{ids.map((x) => <button key={x} onClick={() => onSelect(x)}>{shortName(g.get(x))}</button>)}</p>
          {title === "Parents" && <p className={`soft${p.link?.grade === "weak" ? " warn" : ""}`}>{LINK[p.link?.grade ?? "published"]}{p.link?.note ? ` ${p.link.note}` : ""}</p>}
        </section>
      ))}
      <section>
        <h3>What we know</h3>
        {facts.length === 0 && <p className="soft">No facts with sources yet.</p>}
        <ul className="facts">
          {facts.map((c) => (
            <li key={c.id}>
              <p><b>{longDate(c.when)}</b>{c.place ? ` · ${c.place}` : ""}</p>
              <p>{c.text}</p>
              <p className="meta"><span className={`grade ${c.confidence}`}>{GRADE[c.confidence]}</span>
                {c.sources.map((s) => {
                  const src = g.family.sources[s];
                  return src ? <span key={s}>{src.url ? <a href={src.url}>{src.title}</a> : src.title}</span> : null;
                })}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
