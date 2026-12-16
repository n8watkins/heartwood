import { describe, expect, it } from "vitest";
import { Graph, lifespan, longDate } from "../src/graph";
import { CARD, ringLayout, treeLayout } from "../src/layout";
import sample from "../src/sample/family.json";
import type { Family } from "../src/types";
import { researchRequest } from "../src/views/PathView";

const g = new Graph(sample as unknown as Family);
const rel = (from: string, to: string) => g.route(from, to)?.label;

describe("relationships", () => {
  it.each([
    ["ada", "jonah", "father"], ["ada", "ruth", "grandmother"], ["ada", "silas", "great-grandfather"],
    ["ada", "gideon", "2x great-grandfather"], ["ada", "nathaniel", "3x great-grandfather"],
    ["nathaniel", "ada", "3x great-granddaughter"], ["ada", "theo", "brother"], ["gideon", "lydia", "sister"],
    ["silas", "lydia", "aunt"], ["walter", "lydia", "great-aunt"], ["lydia", "silas", "nephew"], ["lydia", "walter", "great-nephew"],
    ["silas", "rosa", "first cousin"], ["ada", "rosa", "first cousin, 3 times removed"], ["walter", "rosa", "first cousin, once removed"],
  ])("%s to %s is %s", (a, b, label) => expect(rel(a, b)).toBe(label));

  it("finds no route between people who share no ancestor", () => expect(g.route("jonah", "ines")).toBeNull());
  it("names both parents as shared by full siblings", () => expect(g.route("ada", "theo")!.shared.sort()).toEqual(["ines", "jonah"]));
  it("finds partners through marriages and children", () => {
    expect(g.partners("walter")).toEqual(["ruth"]);
    expect(g.partners("jonah")).toEqual(["ines"]);
  });
});

describe("dates", () => {
  it("keeps 'about' and never shows dates for the living", () => {
    expect(lifespan(g.get("nathaniel"))).toBe("about 1820 to 1877");
    expect(lifespan(g.get("ada"))).toBe("Living");
  });
  it("writes dates out", () => {
    expect(longDate("1775-06-17")).toBe("June 17, 1775");
    expect(longDate("~1592")).toBe("about 1592");
    expect(longDate("1690-1701")).toBe("1690 to 1701");
  });
});

describe("layout", () => {
  it("never overlaps two cards", () => {
    for (const id of g.people.keys()) {
      const { nodes } = treeLayout(g, id);
      for (const a of nodes) for (const b of nodes) {
        if (a !== b && a.y === b.y) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(CARD.w);
      }
    }
  });
  it("fills the first ring and leaves a gap for a missing parent", () => {
    const rings = ringLayout(g, "ada", 8);
    const first = rings.filter((w) => w.gen === 1);
    expect(first.reduce((s, w) => s + w.a1 - w.a0, 0)).toBeCloseTo(2 * Math.PI);
    expect(rings.some((w) => w.id === null && w.of === "ines")).toBe(true);
  });
});

it("leaves living relatives in the middle of a path out of the research request", () => {
  const family = structuredClone(sample) as unknown as Family;
  family.people.find((p) => p.id === "jonah")!.living = true;
  const h = new Graph(family);
  const text = researchRequest(h, "ada", "walter", h.route("ada", "walter")!);
  expect(text).not.toContain("Jonah");
  expect(text).toContain("A living relative");
});
