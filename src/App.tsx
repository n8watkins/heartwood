import { useCallback, useEffect, useMemo, useState } from "react";
import { Graph, shortName } from "./graph";
import { Profile } from "./Profile";
import type { Family } from "./types";
import { DirectoryView } from "./views/DirectoryView";
import { PathView } from "./views/PathView";
import { RingsView } from "./views/RingsView";
import { TimelineView } from "./views/TimelineView";
import { TreeView } from "./views/TreeView";

export interface ViewProps {
  g: Graph;
  /** The person the views are built around. */
  focus: string;
  /** The person whose profile is open. */
  selected: string | null;
  colorOf: (surname: string) => string;
  onSelect: (id: string) => void;
}

const TABS = [["tree", "Tree"], ["rings", "Rings"], ["timeline", "Timeline"], ["directory", "Directory"], ["path", "Path"]] as const;
type Tab = (typeof TABS)[number][0];
const tabFromHash = (): Tab => TABS.find(([id]) => `#${id}` === location.hash)?.[0] ?? "tree";

/** The furthest-back known ancestor makes a good first path. */
function farthest(g: Graph): string {
  let best: string[] = [g.family.subject];
  for (const up of g.ancestors(g.family.subject).values()) if (up.length > best.length) best = up;
  return best.at(-1)!;
}

export function App({ family }: { family: Family }) {
  const g = useMemo(() => new Graph(family), [family]);
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [focus, setFocus] = useState(family.subject);
  const [selected, setSelected] = useState<string | null>(null);
  const [path, setPath] = useState<[string, string]>(() => [family.subject, farthest(g)]);

  useEffect(() => {
    const on = () => setTab(tabFromHash());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  const go = (t: Tab) => { location.hash = t; setTab(t); setSelected(null); };

  /** The commonest surnames get their own color. Spelling variants share one. */
  const colorOf = useMemo(() => {
    const key = (s: string) => s.toLowerCase().replace(/lain$/, "lin");
    const count = new Map<string, number>();
    for (const p of family.people) count.set(key(p.surname), (count.get(key(p.surname)) ?? 0) + 1);
    const order = [...count].sort((a, b) => b[1] - a[1]).map(([s]) => s);
    return (s: string) => { const i = order.indexOf(key(s)); return i < 5 ? `var(--line-${i + 1})` : "var(--line-6)"; };
  }, [family]);

  const close = useCallback(() => setSelected(null), []);
  const shared: ViewProps = { g, focus, selected, colorOf, onSelect: setSelected };

  return (
    <div className="app">
      <header className="top">
        <h1>{family.title}</h1>
        {family.sample && <span className="soft">A made-up family, for trying the app</span>}
        {focus !== family.subject && (
          <button className="plain" onClick={() => { setFocus(family.subject); setSelected(null); }}>Back to {shortName(g.get(family.subject)).split(" ")[0]}</button>
        )}
      </header>
      <nav aria-label="Views">
        {TABS.map(([id, label]) => <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>{label}</button>)}
      </nav>
      <main>
        {tab === "tree" && <TreeView {...shared} />}
        {tab === "rings" && <RingsView {...shared} />}
        {tab === "timeline" && <TimelineView {...shared} />}
        {tab === "directory" && <DirectoryView {...shared} />}
        {tab === "path" && <PathView {...shared} from={path[0]} to={path[1]} onPath={(a, b) => setPath([a, b])} />}
      </main>
      {selected && (
        <Profile
          g={g} id={selected} focus={focus} onSelect={setSelected} onClose={close}
          onCenter={(id) => { setFocus(id); setSelected(null); if (tab === "directory" || tab === "path") go("tree"); }}
          onTrace={(id) => { setPath([family.subject, id]); go("path"); }}
        />
      )}
    </div>
  );
}
