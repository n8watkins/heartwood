import type { Graph } from "./graph";

export const CARD = { w: 150, h: 78, gapX: 16, gapY: 42 };

export interface Node { id: string; key: string; x: number; y: number; gen: number }
export interface Edge { from: Node; to: Node }
export interface Bounds { x: number; y: number; w: number; h: number }

/** A person with their ancestors. `left` and `right` are the edges of the branch at each generation, from this person. */
interface Branch { id: string; x: number; above: Branch[]; left: number[]; right: number[] }

/** Packs two parents' branches as close as their outlines allow, so a wide old generation never pushes parents apart. */
function branch(g: Graph, id: string, step: number): Branch {
  const above = g.parents(id).map((p) => branch(g, p, step));
  const [a, b] = above;
  if (a && b) {
    let gap = step;
    for (let d = 0; d < Math.min(a.right.length, b.left.length); d++) gap = Math.max(gap, a.right[d]! - b.left[d]! + step);
    a.x = -gap / 2;
    b.x = gap / 2;
  }
  const depth = Math.max(0, ...above.map((n) => n.left.length));
  const edge = (side: "left" | "right", pick: (...n: number[]) => number) =>
    Array.from({ length: depth }, (_, d) => pick(...above.filter((n) => d < n[side].length).map((n) => n.x + n[side][d]!)));
  return { id, x: 0, above, left: [0, ...edge("left", Math.min)], right: [0, ...edge("right", Math.max)] };
}

/** Ancestors stacked above the person, their children below. Coordinates are card centers. */
export function treeLayout(g: Graph, focus: string): { nodes: Node[]; edges: Edge[]; bounds: Bounds } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const stepY = CARD.h + CARD.gapY;
  const stepX = CARD.w + CARD.gapX;

  const place = (b: Branch, x: number, gen: number, key: string): Node => {
    const node = { id: b.id, key, x, y: -gen * stepY, gen };
    nodes.push(node);
    b.above.forEach((up, i) => edges.push({ from: node, to: place(up, x + up.x, gen + 1, `${key}.${i}`) }));
    return node;
  };
  const root = place(branch(g, focus, stepX), 0, 0, "f");

  const kids = g.children(focus);
  kids.forEach((id, i) => {
    const node = { id, key: `c${i}`, x: root.x + (i - (kids.length - 1) / 2) * stepX, y: stepY, gen: -1 };
    nodes.push(node);
    edges.push({ from: node, to: root });
  });

  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const x = Math.min(...xs) - CARD.w / 2;
  const y = Math.min(...ys) - CARD.h / 2;
  return { nodes, edges, bounds: { x, y, w: Math.max(...xs) + CARD.w / 2 - x, h: Math.max(...ys) + CARD.h / 2 - y } };
}

export const RING = { core: 78, width: 112 };

/** One piece of a ring. `id` is null where one parent is known and the other is missing. */
export interface Wedge { id: string | null; of: string; key: string; gen: number; a0: number; a1: number }

/** Rings sized by how much is known, so a long single line gets room instead of a sliver. */
export function ringLayout(g: Graph, focus: string, maxGen: number): Wedge[] {
  const UNKNOWN = 0.45;
  const weight = (id: string, gen: number): number => {
    const ps = gen < maxGen ? g.parents(id) : [];
    if (!ps.length) return 1;
    return ps.reduce((s, p) => s + weight(p, gen + 1), 0) + (ps.length === 1 ? UNKNOWN : 0);
  };
  const out: Wedge[] = [];
  const spread = (id: string, gen: number, a0: number, a1: number, key: string) => {
    if (gen >= maxGen) return;
    const { father, mother } = g.get(id);
    const slots = [father, mother].map((p) => (p && g.people.has(p) ? p : null));
    if (!slots.some(Boolean)) return;
    const weights = slots.map((p) => (p ? weight(p, gen + 1) : UNKNOWN));
    const total = weights.reduce((s, w) => s + w, 0);
    let a = a0;
    slots.forEach((p, i) => {
      const end = a + ((a1 - a0) * weights[i]!) / total;
      out.push({ id: p, of: id, key: `${key}.${i}`, gen: gen + 1, a0: a, a1: end });
      if (p) spread(p, gen + 1, a, end, `${key}.${i}`);
      a = end;
    });
  };
  spread(focus, 0, -Math.PI, Math.PI, "r");
  return out;
}
