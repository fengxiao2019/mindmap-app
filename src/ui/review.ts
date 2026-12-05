import { applyStaticTranslations, t } from "../i18n";
import { REVIEW_WEEKS, type Mark, type ReviewSummary } from "../model/review";
import { $, closest, esc } from "../util";

/* ---------- the bar over the canvas while recalling ---------- */
export interface RecallProgress {
  judged: number;
  total: number;
  weak: number;
  scoped: boolean;
}

export function createRecallBar(handlers: { onRestart(): void; onExit(): void }) {
  const bar = $("#recall-bar");

  function render(progress: RecallProgress | null): void {
    bar.hidden = progress === null;
    if (!progress) return;
    const done = progress.total > 0 && progress.judged >= progress.total;
    bar.innerHTML =
      `<span class="focus-label">${esc(t(progress.scoped ? "recall.labelWeekly" : "recall.label"))}</span>` +
      `<span class="recall-progress" role="status">${esc(t("recall.progress", { done: progress.judged, total: progress.total, weak: progress.weak }))}${done ? ` · ${esc(t("recall.done"))}` : ""}</span>` +
      `<span class="recall-hint">${esc(t("recall.hint"))}</span>` +
      `<button type="button" data-recall="restart">${esc(t("recall.restart"))}</button>` +
      `<button type="button" class="btn-primary" data-recall="exit">${esc(t("recall.exit"))}</button>`;
  }

  bar.addEventListener("click", event => {
    const action = closest(event, "[data-recall]")?.dataset.recall;
    if (action === "restart") handlers.onRestart();
    else if (action === "exit") handlers.onExit();
  });
  return { render };
}

/* ---------- the weekly review dialog ---------- */
export type WeeklyKind = "due" | "weak" | "all";

export interface WeeklyItem {
  id: string;
  title: string;
  path: string[];
  status: Mark;
}

export interface WeeklyData {
  /** Nodes in the topic (the root does not count). */
  total: number;
  summary: ReviewSummary;
  due: WeeklyItem[];
}

export function createWeeklyDialog(handlers: { onStart(kind: WeeklyKind): void }) {
  const dialog = $<HTMLDialogElement>("#weekly-dialog");
  const body = $("#weekly-body");

  function open(data: WeeklyData): void {
    applyStaticTranslations(dialog);
    const { summary } = data;
    const stat = (value: number, label: string): string => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
    const start = (kind: WeeklyKind, label: string, count: number, primary = false): string =>
      `<button type="button" data-weekly="${kind}"${primary ? ' class="btn-primary"' : ""}${count === 0 ? " disabled" : ""}>${esc(label)}</button>`;
    const list = data.due.length
      ? `<details class="weekly-list"><summary>${esc(t("weekly.list", { n: data.due.length }))}</summary><ul>${data.due
          .map(item => `<li class="is-${item.status}"><span>${esc(item.title)}</span>${item.path.length ? `<small>${esc(item.path.join(" › "))}</small>` : ""}</li>`)
          .join("")}</ul><p class="weekly-spoiler">${esc(t("weekly.spoiler"))}</p></details>`
      : "";
    body.innerHTML =
      `<p class="weekly-lead">${esc(t("weekly.lead", { weeks: REVIEW_WEEKS }))}</p>` +
      `<dl class="weekly-stats">${stat(summary.marked, t("weekly.marked"))}${stat(summary.due.length, t("weekly.due"))}${stat(summary.weak, t("weekly.weak"))}${stat(summary.consolidated, t("weekly.consolidated", { weeks: REVIEW_WEEKS }))}</dl>` +
      (summary.marked === 0 ? `<p class="weekly-empty">${esc(t("weekly.empty"))}</p>` : "") +
      `<div class="weekly-actions">${start("due", t("weekly.startDue", { n: summary.due.length }), summary.due.length, true)}${start("weak", t("weekly.startWeak", { n: summary.weak }), summary.weak)}${start("all", t("weekly.startAll", { n: data.total }), data.total)}</div>` +
      list;
    if (!dialog.open) dialog.showModal();
  }

  dialog.addEventListener("click", event => {
    if (event.target === dialog) return dialog.close(); // the dimmed backdrop closes, like Esc
    const el = closest(event, "[data-weekly]");
    if (!el) return;
    if (el.dataset.weekly === "close") return dialog.close();
    if (el.hasAttribute("disabled")) return;
    dialog.close();
    handlers.onStart(el.dataset.weekly as WeeklyKind);
  });
  return { open };
}
