import type { Family, Person } from "./types";

export interface Route {
  /** What `to` is to `from`, e.g. "great-grandmother" or "second cousin, once removed". */
  label: string;
  /** From `from` up to the shared ancestor, both included. */
  up: string[];
  /** From `to` up to the shared ancestor, both included. */
  down: string[];
  /** The shared ancestors. A couple counts as two. */
  shared: string[];
}

const bySex = (p: Person, m: string, f: string, n: string) => (p.sex === "M" ? m : p.sex === "F" ? f : n);
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const ordinal = (n: number) => ORDINAL[n] ?? `${n}th`;

/** "", "great-", "2x great-", "3x great-" ... */
const greats = (n: number) => (n <= 0 ? "" : n === 1 ? "great-" : `${n}x great-`);

export class Graph {
  readonly people: Map<string, Person>;
  private readonly kids = new Map<string, string[]>();

  constructor(readonly family: Family) {
    this.people = new Map(family.people.map((p) => [p.id, p]));
    for (const p of family.people) {
      for (const parent of this.parents(p.id)) this.kids.set(parent, [...(this.kids.get(parent) ?? []), p.id]);
    }
  }

  get(id: string): Person {
    const p = this.people.get(id);
    if (!p) throw new Error(`Unknown person: ${id}`);
    return p;
  }

  parents(id: string): string[] {
    const p = this.people.get(id);
    return [p?.father, p?.mother].filter((x): x is string => !!x && this.people.has(x));
  }

  children(id: string): string[] {
    return this.kids.get(id) ?? [];
  }

  partners(id: string): string[] {
    const found = new Set<string>();
    for (const m of this.family.marriages) if (m.people.includes(id)) m.people.forEach((x) => found.add(x));
    for (const kid of this.children(id)) this.parents(kid).forEach((x) => found.add(x));
    found.delete(id);
    return [...found].filter((x) => this.people.has(x));
  }

  siblings(id: string): string[] {
    const found = new Set(this.parents(id).flatMap((x) => this.children(x)));
    found.delete(id);
    return [...found];
  }

  /** Every ancestor of `id` (itself included), with the shortest way up to them. */
  ancestors(id: string): Map<string, string[]> {
    const out = new Map<string, string[]>([[id, [id]]]);
    const queue = [id];
    for (let at = queue.shift(); at; at = queue.shift()) {
      for (const parent of this.parents(at)) {
        if (out.has(parent)) continue;
        out.set(parent, [...out.get(at)!, parent]);
        queue.push(parent);
      }
    }
    return out;
  }

  route(from: string, to: string): Route | null {
    const a = this.ancestors(from);
    const b = this.ancestors(to);
    let best = Infinity;
    let shared: string[] = [];
    for (const [id, up] of a) {
      const down = b.get(id);
      if (!down) continue;
      const steps = up.length + down.length;
      if (steps < best) { best = steps; shared = [id]; }
      else if (steps === best && up.length === a.get(shared[0]!)!.length) shared.push(id);
    }
    const top = shared[0];
    if (!top) return null;
    const up = a.get(top)!;
    const down = b.get(top)!;
    return { label: this.label(this.get(to), up.length - 1, down.length - 1, from, to), up, down, shared };
  }

  private label(to: Person, up: number, down: number, fromId: string, toId: string): string {
    if (up === 0 && down === 0) return "same person";
    if (down === 0) {
      if (up === 1) return bySex(to, "father", "mother", "parent");
      return greats(up - 2) + bySex(to, "grandfather", "grandmother", "grandparent");
    }
    if (up === 0) {
      if (down === 1) return bySex(to, "son", "daughter", "child");
      return greats(down - 2) + bySex(to, "grandson", "granddaughter", "grandchild");
    }
    if (up === 1 && down === 1) {
      const mine = this.parents(fromId);
      const theirs = this.parents(toId);
      const half = mine.length === 2 && theirs.length === 2 && mine.some((x) => !theirs.includes(x));
      return (half ? "half-" : "") + bySex(to, "brother", "sister", "sibling");
    }
    if (down === 1) return greats(up - 2) + bySex(to, "uncle", "aunt", "aunt or uncle");
    if (up === 1) return greats(down - 2) + bySex(to, "nephew", "niece", "niece or nephew");
    const removed = Math.abs(up - down);
    return `${ordinal(Math.min(up, down) - 1)} cousin${removed ? `, ${times(removed)} removed` : ""}`;
  }
}

/** "~1592" and "1675-12-19" both give a year. */
export function year(date?: string | null): number | null {
  const m = /\d{4}/.exec(date ?? "");
  return m ? Number(m[0]) : null;
}

export const fullName = (p: Person) => `${p.given} ${p.surname}`.trim();

/** First names without a nickname in quotes or a maiden name in brackets. */
export const shortGiven = (p: Person) => p.given.replace(/\s*"[^"]*"|\s*\([^)]*\)/g, "").trim();
export const shortName = (p: Person) => `${shortGiven(p)} ${p.surname}`.trim();

const about = (d?: string | null) => (d?.startsWith("~") ? "about " : "") + (year(d) ?? "");

export function lifespan(p: Person): string {
  if (p.living) return "Living";
  const b = year(p.birth?.date) ? about(p.birth?.date) : "";
  const d = year(p.death?.date) ? about(p.death?.date) : "";
  if (b && d) return `${b} to ${d}`;
  if (b) return `born ${b}`;
  if (d) return `died ${d}`;
  return "dates unknown";
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function longDate(date?: string | null): string {
  if (!date) return "";
  const m = /^(~?)(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date);
  if (!m) return date.replace(/^(\d{4})-(\d{4})$/, "$1 to $2");
  const month = m[3] ? MONTHS[Number(m[3]) - 1] : "";
  const text = month ? (m[4] ? `${month} ${Number(m[4])}, ${m[2]}` : `${month} ${m[2]}`) : m[2]!;
  return (m[1] ? "about " : "") + text;
}
