import { describe, expect, it } from "vitest";
import { LIMITS, normalizeTopic } from "../model/topic";
import type { MindNode } from "../types";
import { SAMPLE } from "./sample";
import { SAMPLE_EN } from "./sample.en";
import { RESOURCES } from "./resources";
import { VIDEOS } from "./videos";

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

  it.each([["zh", SAMPLE], ["en", SAMPLE_EN]] as const)("puts the resource, then the video if any, last on every node (%s)", (_lang, doc) => {
    const topic = normalizeTopic(doc, "cyber-security");
    for (const node of below(topic.tree)) {
      const added = [RESOURCES[node.id], VIDEOS[node.id]].filter(r => r !== undefined);
      expect(RESOURCES[node.id], node.id).toBeDefined();
      const tail = node.facts?.slice(-added.length) ?? [];
      expect(tail.map(f => f.value), node.id).toEqual(added.map(r => r.url));
      tail.forEach((f, i) => expect(f.label, node.id).toContain(` · ${added[i]?.title}`));
      expect(node.facts?.length ?? 0, node.id).toBeLessThanOrEqual(LIMITS.facts);
    }
  });

  it("labels the type in the language of the map", () => {
    const labelOf = (doc: typeof SAMPLE, url: string | undefined) =>
      below(normalizeTopic(doc, "cyber-security").tree).find(n => n.id === "acct-stuffing")?.facts?.find(f => f.value === url)?.label;
    expect(labelOf(SAMPLE, RESOURCES["acct-stuffing"]?.url)).toMatch(/^速查表 · /);
    expect(labelOf(SAMPLE_EN, RESOURCES["acct-stuffing"]?.url)).toMatch(/^Cheat sheet · /);
    expect(labelOf(SAMPLE, VIDEOS["acct-stuffing"]?.url)).toMatch(/^视频 · /);
    expect(labelOf(SAMPLE_EN, VIDEOS["acct-stuffing"]?.url)).toMatch(/^Video · /);
  });

  describe("videos", () => {
    const ids = new Set(below(SAMPLE.tree).map(n => n.id));

    it("only belong to existing nodes, and are YouTube watch links with a title", () => {
      expect(Object.keys(VIDEOS).filter(id => !ids.has(id))).toEqual([]);
      for (const [id, v] of Object.entries(VIDEOS)) {
        expect(v.type, id).toBe("video");
        expect(v.url, id).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s?)?$/);
        expect(v.title.trim(), id).not.toBe("");
      }
    });

    it("never repeat a video more than twice, and never double up on a node that already has a video", () => {
      const uses = new Map<string, number>();
      for (const v of Object.values(VIDEOS)) uses.set(v.url.split("&")[0] ?? "", (uses.get(v.url.split("&")[0] ?? "") ?? 0) + 1);
      expect(Math.max(0, ...uses.values())).toBeLessThanOrEqual(2);
      for (const id of Object.keys(VIDEOS)) expect(RESOURCES[id]?.type, id).not.toBe("video");
    });
  });

  it("keeps both languages in step", () => {
    expect(below(SAMPLE.tree).map(n => n.id)).toEqual(below(SAMPLE_EN.tree).map(n => n.id));
  });
});
