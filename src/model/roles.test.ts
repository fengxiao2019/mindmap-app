import { describe, expect, it } from "vitest";
import type { MindNode, RoleId } from "../types";
import { cleanRoles, effectiveRoles, hasRoleTags, roleCounts, roleView } from "./roles";
import { normalizeTopic } from "./topic";

const tree: MindNode = {
  id: "root", title: "r",
  children: [
    { id: "a", title: "a", roles: ["architect", "developer"], children: [
      { id: "a1", title: "a1" },
      { id: "a2", title: "a2", roles: ["product"] }
    ] },
    { id: "b", title: "b", children: [{ id: "b1", title: "b1", roles: ["project"] }] },
    { id: "c", title: "c" }
  ]
};
const sel = (...roles: RoleId[]): ReadonlySet<RoleId> => new Set(roles);

describe("cleanRoles", () => {
  it("keeps known roles once, in the canonical order, and drops the rest", () => {
    expect(cleanRoles(["project", "architect", "architect", "nope", 3])).toEqual(["architect", "project"]);
    expect(cleanRoles("architect")).toEqual([]);
    expect(cleanRoles(undefined)).toEqual([]);
  });
});

describe("effectiveRoles", () => {
  const info = effectiveRoles(tree);
  it("uses a node's own tags, else its parent's, and everyone for an untagged root", () => {
    expect(info.get("a")).toEqual({ roles: ["architect", "developer"], inherited: false });
    expect(info.get("a1")).toEqual({ roles: ["architect", "developer"], inherited: true });
    expect(info.get("a2")).toEqual({ roles: ["product"], inherited: false });
    expect(info.get("b")?.roles).toEqual(["architect", "developer", "product", "project"]);
    expect(info.get("b1")).toEqual({ roles: ["project"], inherited: false });
    expect(info.get("root")?.inherited).toBe(true);
  });
  it("detects whether anything is tagged", () => {
    expect(hasRoleTags(tree)).toBe(true);
    expect(hasRoleTags({ id: "root", title: "r", children: [{ id: "x", title: "x" }] })).toBe(false);
  });
});

describe("roleView", () => {
  it("keeps matching nodes and the ancestors that lead to them", () => {
    const view = roleView(tree, sel("product"));
    // a2 is for product; a is not (own tags win) but is on the way; b and c are untagged = everyone.
    expect([...view.matched].sort()).toEqual(["a2", "b", "c"]);
    expect([...view.shown].sort()).toEqual(["a", "a2", "b", "c", "root"]);
    expect(view.shown.has("b1")).toBe(false); // b1 is for project only
  });
  it("hides branches nobody selected is interested in", () => {
    const view = roleView(tree, sel("developer"));
    expect(view.shown.has("a2")).toBe(false);
    expect(view.shown.has("a1")).toBe(true);
  });
  it("unions several roles", () => {
    const view = roleView(tree, sel("project", "product"));
    expect(view.shown.has("a2")).toBe(true);
    expect(view.shown.has("b1")).toBe(true);
  });
  it("always shows the root, but never counts it as a match", () => {
    const view = roleView(tree, sel("architect"));
    expect(view.shown.has("root")).toBe(true);
    expect(view.matched.has("root")).toBe(false);
  });
});

describe("roleCounts", () => {
  it("counts nodes per role, root excluded", () => {
    expect(roleCounts(tree)).toEqual({ architect: 4, developer: 4, product: 3, project: 3 });
  });
});

describe("roles in imported JSON", () => {
  it("are kept, cleaned and survive normalisation", () => {
    const topic = normalizeTopic({ tree: { title: "r", children: [{ title: "x", roles: ["developer", "ceo", "architect"] }, { title: "y", roles: [] }] } });
    expect(topic.tree.children?.[0]?.roles).toEqual(["architect", "developer"]);
    expect(topic.tree.children?.[1]?.roles).toBeUndefined();
  });
});
