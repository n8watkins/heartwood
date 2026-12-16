import { useMemo, useState } from "react";
import { fullName, lifespan, shortName, type Graph, type Route } from "../graph";
import type { Person } from "../types";
import type { ViewProps } from "../App";

interface Props extends ViewProps { from: string; to: string; onPath: (from: string, to: string) => void }

const LINK = { family: "Family account", published: "Published history", weak: "Needs a record" } as const;

/** A research request for the reader's own AI. Living people are named only if they picked them. */
export function researchRequest(g: Graph, from: string, to: string, route: Route): string {
  const ids = [...route.up, ...route.down.slice(0, -1).reverse()];
  const line = (id: string) => {
    const p = g.get(id);
    if (p.living) return `- ${id === from || id === to ? fullName(p) : "A living relative"} (living, do not research)`;
    const link = p.link?.grade === "weak" ? ` [link to parents needs a record${p.link.note ? `: ${p.link.note}` : ""}]` : "";
    return `- ${fullName(p)}, ${lifespan(p)}${p.birth?.place ? `, born in ${p.birth.place}` : ""}${link}`;
  };
  return [
    "Research this family path one generation at a time.",
    "",
    ...ids.map(line),
    "",
    "For each link between a parent and child:",
    "1. Look for a birth, marriage, census, will or church record that proves it.",
    "2. Give the source and a web link for every fact.",
    "3. Grade each fact: documented, probable, family tradition, or a guess.",
    "4. Watch for two people with the same name, and say so when sources disagree.",
    "5. Look for pictures that are free to use, and notable relatives.",
    "Do not research living people. List findings for me to approve. Do not treat them as settled.",
  ].join("\n");
}

function Stop({ p, colorOf, onSelect, showLink }: { p: Person; showLink: boolean } & Pick<ViewProps, "colorOf" | "onSelect">) {
  const grade = p.link?.grade ?? "published";
  return (
    <li className={showLink ? `up ${grade}` : ""}>
      <button onClick={() => onSelect(p.id)} style={{ ["--c" as string]: colorOf(p.surname) }}>
        <b>{shortName(p)}</b><small>{lifespan(p)}</small>
      </button>
      {showLink && grade === "weak" && <span className="flag">{LINK.weak}</span>}
    </li>
  );
}

export function PathView({ g, from, to, onPath, colorOf, onSelect }: Props) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const route = useMemo(() => g.route(from, to), [g, from, to]);
  const options = useMemo(() => [...g.people.values()].sort((a, b) => fullName(a).localeCompare(fullName(b))), [g]);
  const a = g.get(from);
  const b = g.get(to);
  const request = route && from !== to ? researchRequest(g, from, to, route) : "";
  const pick = (next: [string, string]) => { setCopied(""); onPath(...next); };

  const choose = (id: string, label: string, value: string, set: (v: string) => void) => (
    <label htmlFor={id}>{label}
      <select id={id} value={value} onChange={(e) => set(e.target.value)}>
        {options.map((p) => <option key={p.id} value={p.id}>{shortName(p)}{p.living ? "" : ` (${lifespan(p)})`}</option>)}
      </select>
    </label>
  );
  const copy = async () => {
    try { await navigator.clipboard.writeText(request); setCopied("yes"); } catch { setCopied("no"); }
  };

  return (
    <div className="page">
      <header className="pagehead"><h2>Trace a path</h2></header>
      <div className="pickers">
        {choose("path-from", "From", from, (v) => pick([v, to]))}
        {choose("path-to", "To", to, (v) => pick([from, v]))}
        <button className="plain" onClick={() => pick([to, from])}>Swap</button>
      </div>

      {from === to ? <p className="answer">Pick two different people to see how they are related.</p> : route ? (
        <>
          <p className="answer"><strong>{shortName(b)}</strong> is {from === g.family.subject ? "your" : `${shortName(a)}'s`} <strong>{route.label}</strong>.</p>
          {route.down.length > 1 && route.up.length > 1 && (
            <p className="soft">They share {route.shared.map((id) => shortName(g.get(id))).join(" and ")}.</p>
          )}
          <div className={`route${route.down.length > 1 && route.up.length > 1 ? " two" : ""}`}>
            <ol className="shared">{route.shared.map((id) => <Stop key={id} p={g.get(id)} showLink={false} colorOf={colorOf} onSelect={onSelect} />)}</ol>
            {[route.up, route.down].filter((side) => side.length > 1).map((side) => (
              <ol key={side[0]}>{side.slice(0, -1).reverse().map((id) => <Stop key={id} p={g.get(id)} showLink colorOf={colorOf} onSelect={onSelect} />)}</ol>
            ))}
          </div>
          <section className="research">
            <h3>Research this path</h3>
            <p>Copy this request into Claude or another AI. A direct connection, with findings waiting for your approval, comes later.</p>
            <button className="main" onClick={copy}>{copied === "yes" ? "Copied" : "Copy research request"}</button>
            {copied === "no" && <p>Your browser blocked copying. Open the request below and copy it by hand.</p>}
            <details><summary>See the request</summary><pre>{request}</pre></details>
          </section>
        </>
      ) : (
        <div className="answer">
          {b.relation && from === g.family.subject
            ? <p><strong>{shortName(b)}</strong> is noted as: {b.relation}. The people in between are not in this tree yet, so the path cannot be drawn.</p>
            : <p>No shared ancestor in this tree yet.</p>}
        </div>
      )}
    </div>
  );
}
