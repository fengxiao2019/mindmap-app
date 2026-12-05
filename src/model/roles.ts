import { t } from "../i18n";
import type { MessageKey } from "../locales/zh";
import type { MindNode, RoleId } from "../types";

/** The audiences a node can be tagged for, in the order they are shown. */
export const ROLE_IDS: readonly RoleId[] = ["architect", "developer", "product", "project"];

const LABEL: Record<RoleId, MessageKey> = { architect: "role.architect", developer: "role.developer", product: "role.product", project: "role.project" };
const SHORT: Record<RoleId, MessageKey> = { architect: "role.architect.short", developer: "role.developer.short", product: "role.product.short", project: "role.project.short" };
/** Full name of a role in the current language (a tooltip, the filter bar). */
export const roleLabel = (role: RoleId): string => t(LABEL[role]);
/** One short word for a node's tag chip. */
export const roleShort = (role: RoleId): string => t(SHORT[role]);

export const isRoleId = (value: unknown): value is RoleId => ROLE_IDS.includes(value as RoleId);

/** Keeps the known role ids, without duplicates, in the canonical order. Anything else is dropped. */
export function cleanRoles(raw: unknown): RoleId[] {
  if (!Array.isArray(raw)) return [];
  const given = new Set(raw.filter(isRoleId));
  return ROLE_IDS.filter(id => given.has(id));
}

export interface RoleInfo {
  roles: readonly RoleId[];
  /** True when the node has no tags of its own and takes its parent's. */
  inherited: boolean;
}

/**
 * The roles every node is for. A node's own `roles` win; a node without any takes its parent's; the root,
 * when untagged, is for everyone. That makes "applies to everyone" the default, and lets a tagged branch
 * cover its whole subtree until a child says otherwise.
 */
export function effectiveRoles(root: MindNode): Map<string, RoleInfo> {
  const info = new Map<string, RoleInfo>();
  const walk = (node: MindNode, parent: readonly RoleId[]): void => {
    const own = node.roles?.length ? node.roles : undefined;
    const roles = own ?? parent;
    info.set(node.id, { roles, inherited: !own });
    for (const child of node.children ?? []) walk(child, roles);
  };
  walk(root, ROLE_IDS);
  return info;
}

/** True when at least one node carries its own role tags (otherwise there is nothing to filter by). */
export function hasRoleTags(node: MindNode): boolean {
  return Boolean(node.roles?.length) || (node.children ?? []).some(hasRoleTags);
}

export interface RoleView {
  /** Nodes that are for one of the selected roles. */
  matched: ReadonlySet<string>;
  /** Nodes to draw: the matched ones plus every ancestor leading to them (and the root). */
  shown: ReadonlySet<string>;
}

/**
 * What a role filter keeps. With no role selected there is no filter (everything is shown); the caller
 * should not call this then. An ancestor that is not for the selected role stays, as the way to its
 * descendants that are; it is in `shown` but not in `matched`.
 */
export function roleView(root: MindNode, selected: ReadonlySet<RoleId>, info: ReadonlyMap<string, RoleInfo> = effectiveRoles(root)): RoleView {
  const matched = new Set<string>();
  const shown = new Set<string>();
  const walk = (node: MindNode): boolean => {
    const isMatch = node !== root && (info.get(node.id)?.roles ?? []).some(role => selected.has(role));
    let keep = isMatch;
    for (const child of node.children ?? []) if (walk(child)) keep = true;
    if (isMatch) matched.add(node.id);
    if (keep || node === root) shown.add(node.id);
    return keep;
  };
  walk(root);
  return { matched, shown };
}

/** How many nodes (below the root) are for each role. */
export function roleCounts(root: MindNode, info: ReadonlyMap<string, RoleInfo> = effectiveRoles(root)): Record<RoleId, number> {
  const counts: Record<RoleId, number> = { architect: 0, developer: 0, product: 0, project: 0 };
  for (const [id, { roles }] of info) {
    if (id === root.id) continue;
    for (const role of roles) counts[role]++;
  }
  return counts;
}
