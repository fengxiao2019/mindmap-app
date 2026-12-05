import { t } from "../i18n";
import type { Graph } from "../graph/graph";
import { ROLE_IDS, isRoleId, roleLabel } from "../model/roles";
import type { RoleId } from "../types";
import { $, closest, esc } from "../util";

/**
 * The "角色" menu in the menu bar: one checkable item per role (several can be combined), "all" to clear. It only
 * shows up for topics whose nodes carry role tags, and not while recalling, which is about the whole map. The menu
 * stays open while roles are ticked; a small badge on its title says that a filter is on.
 */
export function createRoleMenu(graph: Graph) {
  const wrap = $("#menu-roles-wrap");
  const trigger = $("#trigger-roles");
  const badge = $("#roles-badge");
  const panel = $("#menu-roles");

  function render(): void {
    const stats = graph.roleStats();
    wrap.hidden = !stats.tagged || graph.recallActive();
    if (wrap.hidden) return;
    const selected = graph.roleFilter();
    const filtered = selected.size > 0;
    badge.hidden = !filtered;
    badge.textContent = String(stats.matched);
    trigger.title = filtered ? t("roles.count", { shown: stats.matched, total: stats.total }) : "";

    const item = (attrs: string, label: string, count: number, on: boolean, dot = ""): string =>
      `<button type="button" role="menuitemcheckbox" aria-checked="${on}" ${attrs}>${dot}<span>${esc(label)}</span><small>${count}</small></button>`;
    panel.innerHTML =
      item('data-role-all title="' + esc(t("roles.allTip")) + '"', t("roles.all"), stats.total, !filtered) +
      `<hr role="separator">` +
      ROLE_IDS.map(role => item(`data-role="${role}" title="${esc(t("roles.chipTip", { role: roleLabel(role) }))}"`, roleLabel(role), stats.counts[role], selected.has(role), `<i class="role-dot" aria-hidden="true"></i>`)).join("") +
      (filtered
        ? `<hr role="separator"><p class="mb-note" role="status">${esc(t("roles.count", { shown: stats.matched, total: stats.total }))}<br>${esc(t("roles.hint"))}</p>`
        : "");
  }

  panel.addEventListener("click", event => {
    const role = closest(event, "[data-role]")?.dataset.role;
    let focus: string;
    if (closest(event, "[data-role-all]")) {
      graph.setRoleFilter(new Set());
      focus = "[data-role-all]";
    } else if (isRoleId(role)) {
      const next = new Set<RoleId>(graph.roleFilter());
      if (!next.delete(role)) next.add(role);
      graph.setRoleFilter(next);
      focus = `[data-role="${role}"]`;
    } else {
      return;
    }
    // The graph's change hook has re-drawn the items; keep the keyboard on the one that was used.
    panel.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  });

  return { render };
}
