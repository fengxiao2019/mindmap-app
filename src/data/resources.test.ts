import { describe, expect, it } from "vitest";
import { LIMITS, normalizeTopic } from "../model/topic";
import type { MindNode } from "../types";
import { SAMPLE } from "./sample";
import { SAMPLE_EN } from "./sample.en";
import { RESOURCES } from "./resources";

const nodes = (root: MindNode): MindNode[] => [root, ...(root.children ?? []).flatMap(nodes)];
const below = (root: MindNode): MindNode[] => nodes(root).slice(1); // the root itself has the sources list instead

describe("built-in resources", () => {
  it("covers every node below the root, and nothing else", () => {
    const ids = new Set(below(SAMPLE.tree).map(n => n.id));
    expect([...ids].filter(id => !RESOURCES[id])).toEqual([]);
    expect(Object.keys(RESOURCES).filter(id => !ids.has(id))).toEqual([]);
  });

  it("only uses https links, with a title", () => {
    for (const [id, r] of Object.entries(RESOURCES)) {
      expect(r.url, id).toMatch(/^https:\/\/[^\s"]+$/);
      expect(r.title.trim(), id).not.toBe("");
    }
  });

  it("is reused sparingly (the same page at most 6 times, only for section anchors)", () => {
    const uses = new Map<string, number>();
    for (const r of Object.values(RESOURCES)) uses.set(r.url.split("#")[0] ?? "", (uses.get(r.url.split("#")[0] ?? "") ?? 0) + 1);
    expect(Math.max(...uses.values())).toBeLessThanOrEqual(6);
  });

  it.each([["zh", SAMPLE], ["en", SAMPLE_EN]] as const)("puts the resource on every node as its last fact (%s)", (_lang, doc) => {
    const topic = normalizeTopic(doc, "cyber-security");
    for (const node of below(topic.tree)) {
      const resource = RESOURCES[node.id];
      expect(resource, node.id).toBeDefined();
      const last = node.facts?.at(-1);
      expect(last?.value, node.id).toBe(resource?.url);
      expect(last?.label, node.id).toContain(` · ${resource?.title}`);
      expect(node.facts?.length ?? 0, node.id).toBeLessThanOrEqual(LIMITS.facts);
    }
  });

  it("labels the type in the language of the map", () => {
    const zh = below(SAMPLE.tree).find(n => n.id === "acct-stuffing")?.facts?.at(-1)?.label;
    const en = below(SAMPLE_EN.tree).find(n => n.id === "acct-stuffing")?.facts?.at(-1)?.label;
    expect(zh).toMatch(/^速查表 · /);
    expect(en).toMatch(/^Cheat sheet · /);
  });

  it("keeps both languages in step", () => {
    expect(below(SAMPLE.tree).map(n => n.id)).toEqual(below(SAMPLE_EN.tree).map(n => n.id));
  });
});
