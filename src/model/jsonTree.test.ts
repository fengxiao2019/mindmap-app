import { describe, expect, it } from "vitest";
import { importDocument } from "./jsonTree";
import { LIMITS } from "./topic";
import type { MindNode } from "../types";

const child = (node: MindNode, title: string): MindNode => {
  const found = node.children?.find(c => c.title === title);
  if (!found) throw new Error(`no child "${title}" under "${node.title}"`);
  return found;
};

describe("importDocument (generic JSON)", () => {
  it("keeps the app's own format strict", () => {
    expect(() => importDocument({ tree: { title: "r", children: "oops" } }, "x.json")).toThrow("children");
    expect(() => importDocument({ tree: { title: "r", children: [{}] } }, "x.json")).toThrow("title");
    expect(importDocument({ title: "Root", children: [{ title: "a" }] }, "x.json").tree.children).toHaveLength(1);
  });

  it("maps keys to nodes; plain properties become leaves (key as title, value as subtitle)", () => {
    const topic = importDocument({ name: "App", version: 3, ok: true, none: null, server: { host: "h", port: 1 } }, "app.json");
    expect(topic.title).toBe("App");
    const root = topic.tree;
    expect(root.children?.map(c => [c.title, c.detail])).toEqual([
      ["version", "3"],
      ["ok", "true"],
      ["none", "null"],
      ["server", undefined]
    ]);
    expect(child(root, "server").children?.map(c => [c.title, c.detail])).toEqual([["host", "h"], ["port", "1"]]);
  });

  it("keeps requestId-style properties visible as nodes, even when the key looks like a name", () => {
    const root = importDocument({ requestId: "req-1", timestamp: "2026-12-05", status: { code: 200 } }, "r.json").tree;
    expect(root.title).toBe("r");
    expect(child(root, "requestId").detail).toBe("req-1");
    expect(child(root, "timestamp").detail).toBe("2026-12-05");
  });

  it("turns arrays into children, naming objects by a title-like field", () => {
    const topic = importDocument({ team: [{ name: "Alice", role: "dev" }, { role: "x" }], tags: ["a", 2], grid: [[1], [2]] }, "t.json");
    const team = child(topic.tree, "team");
    expect(child(child(team, "Alice"), "role").detail).toBe("dev");
    expect(child(child(team, "[1]"), "role").detail).toBe("x");
    expect(child(topic.tree, "tags").children?.map(c => c.title)).toEqual(["a", "2"]);
    expect(child(child(topic.tree, "grid"), "[0]").children?.[0]?.title).toBe("1");
  });

  it("accepts top-level arrays and primitives, naming the root after the file", () => {
    const arr = importDocument([{ title: "one" }, { title: "two" }], "list.json");
    expect(arr.title).toBe("list");
    expect(arr.tree.children?.map(c => c.title)).toEqual(["one", "two"]);
    expect(importDocument("hello", "s.json").tree.detail).toBe("hello");
    expect(importDocument(42, "n.json").tree.detail).toBe("42");
    expect(importDocument({}, "empty.json").tree.title).toBe("empty");
  });

  it("shortens long titles and keeps the full text", () => {
    const long = "x".repeat(200);
    const leaf = importDocument({ list: [long] }, "l.json").tree.children![0]!.children![0]!;
    expect(leaf.title.length).toBeLessThanOrEqual(80);
    expect(leaf.detail).toBe(long);
  });

  it("keeps anything deeper than the depth limit as JSON text instead of failing", () => {
    let deep: unknown = { leaf: "bottom" };
    for (let i = 0; i < LIMITS.depth + 3; i++) deep = { next: deep };
    const topic = importDocument(deep, "d.json");
    let node = topic.tree;
    while (node.children?.length) node = node.children[0]!;
    expect(node.detail).toContain("bottom");
  });

  it("still enforces the node limit", () => {
    const wide = { items: Array.from({ length: LIMITS.nodes + 5 }, (_, i) => `n${i}`) };
    expect(() => importDocument(wide, "w.json")).toThrow("节点数");
  });
});
