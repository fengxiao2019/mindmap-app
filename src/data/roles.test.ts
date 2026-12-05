import { describe, expect, it } from "vitest";
import { ROLE_IDS, effectiveRoles, roleCounts } from "../model/roles";
import { normalizeTopic } from "../model/topic";
import type { MindNode } from "../types";
import { NODE_ROLES } from "./roles";
import { SAMPLE } from "./sample";
import { SAMPLE_EN } from "./sample.en";

const nodes = (root: MindNode): MindNode[] => [root, ...(root.children ?? []).flatMap(nodes)];
const below = (root: MindNode): MindNode[] => nodes(root).slice(1);

describe("built-in roles", () => {
  const zh = normalizeTopic(SAMPLE, "cyber-security").tree;
  const en = normalizeTopic(SAMPLE_EN, "cyber-security").tree;

  it("tags every node below the root, and only existing nodes", () => {
    const ids = new Set(below(zh).map(n => n.id));
    expect([...ids].filter(id => !NODE_ROLES[id]?.length)).toEqual([]);
    expect(Object.keys(NODE_ROLES).filter(id => !ids.has(id))).toEqual([]);
  });

  it.each([["zh", zh], ["en", en]] as const)("puts the same tags on the %s map", (_lang, tree) => {
    for (const node of below(tree)) expect(node.roles, node.id).toEqual(NODE_ROLES[node.id]);
  });

  it("uses each role at most once per node, in the canonical order", () => {
    for (const [id, roles] of Object.entries(NODE_ROLES)) {
      expect(roles, id).toEqual(ROLE_IDS.filter(role => roles.includes(role)));
    }
  });

  it("tags a parent for everything its children are for", () => {
    for (const node of nodes(zh)) {
      const own = new Set(node.roles ?? ROLE_IDS);
      for (const child of node.children ?? []) for (const role of child.roles ?? []) expect(own.has(role), `${node.id} ⊇ ${child.id}`).toBe(true);
    }
  });

  it("gives every role a real, but not total, share of the map", () => {
    const total = below(zh).length;
    const counts = roleCounts(zh, effectiveRoles(zh));
    for (const role of ROLE_IDS) {
      expect(counts[role], role).toBeGreaterThanOrEqual(25);
      expect(counts[role], role).toBeLessThan(total * 0.8);
    }
  });
});
