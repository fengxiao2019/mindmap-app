import { t } from "../i18n";
import type { Graph } from "../graph/graph";
import { $, closest, esc } from "../util";

/** The breadcrumb over the canvas while a node is zoomed in on: click a stop (or "exit") to go back out. */
export function createFocusBar(graph: Graph) {
  const bar = $("#focus-bar");

  function render(): void {
    const path = graph.focusPath();
    bar.hidden = path.length === 0;
    if (!path.length) return;
    const stops = [{ title: graph.rootTitle() }, ...path];
    const crumbs = stops.map((stop, level) =>
      level === path.length
        ? `<span class="focus-current" aria-current="location">${esc(stop.title)}</span>`
        : `<button type="button" class="focus-crumb" data-level="${level}">${esc(stop.title)}</button>`
    );
    bar.innerHTML =
      `<span class="focus-label">${esc(t("focus.label"))}</span>` +
      `<nav class="focus-path" aria-label="${esc(t("focus.aria"))}">${crumbs.join('<span class="focus-sep" aria-hidden="true">›</span>')}</nav>` +
      `<button type="button" class="focus-exit" data-level="0" title="${esc(t("focus.exitTip"))}">${esc(t("focus.exit"))}</button>`;
  }

  bar.addEventListener("click", event => {
    const level = closest(event, "[data-level]")?.dataset.level;
    if (level !== undefined) graph.focusOutTo(Number(level));
  });

  return { render };
}
