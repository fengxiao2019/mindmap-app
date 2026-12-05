import { t } from "../i18n";
import type { Graph, NodeInfo } from "../graph/graph";
import { ROLE_IDS, roleLabel } from "../model/roles";
import { REVIEW_WEEKS, isConsolidated, type Mark, type NodeRecord } from "../model/review";
import { $, clamp, closest, esc, linkOnly } from "../util";

const WIDTH_KEY = "mindmap.detailWidth.v1";
const DEFAULT_WIDTH = 340;
const MIN_WIDTH = 260;
const KEY_STEP = 24;
/** Labels longer than this (e.g. a video title) get their own line instead of a cramped fixed-width column. */
const LONG_LABEL = 10;

function loadWidth(): number {
  try {
    const n = Number(localStorage.getItem(WIDTH_KEY));
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
}

function saveWidth(width: number): void {
  try {
    localStorage.setItem(WIDTH_KEY, String(Math.round(width)));
  } catch {
    /* storage unavailable: the width just won't persist */
  }
}

/** What the panel needs from the review state: a node's record, and a way to mark it. */
export interface DetailReview {
  recordOf(id: string): NodeRecord | undefined;
  mark(id: string, status: Mark): void;
}

/** Right-hand panel with the selected node's explanation, key facts and sub-topics. */
export function createDetail(graph: Graph, review: DetailReview) {
  const panel = $("#detail");
  const body = $("#detail-body");

  function reviewHTML(id: string): string {
    const record = review.recordOf(id);
    const pressed = (status: Mark): string => `aria-pressed="${record?.status === status}"`;
    const meta = !record
      ? t("review.notMarked")
      : isConsolidated(record)
        ? t("review.consolidated", { weeks: REVIEW_WEEKS })
        : t("review.meta", { learned: record.learned, last: record.last, n: record.reviews, weeks: REVIEW_WEEKS });
    return (
      `<div class="review-box" data-review="${esc(id)}"><div class="review-actions">` +
      `<button type="button" data-mark="ok" ${pressed("ok")}>${esc(t("review.markOk"))}</button>` +
      `<button type="button" data-mark="weak" ${pressed("weak")}>${esc(t("review.markWeak"))}</button></div>` +
      `<p class="review-meta">${esc(meta)}</p></div>`
    );
  }

  /** Who the node is for, as chips; nothing for a node that is for everyone by default (or when the topic has no tags). */
  function rolesHTML(info: NodeInfo): string {
    const roles = info.roles;
    if (!roles || info.node.id === graph.rootId() || (roles.inherited && roles.roles.length === ROLE_IDS.length)) return "";
    return (
      `<div class="detail-roles"><span class="side-label">${esc(t("detail.roles"))}</span>` +
      roles.roles.map(role => `<span class="role-chip is-full" data-role="${role}">${esc(roleLabel(role))}</span>`).join("") +
      (roles.inherited ? `<span class="detail-roles-note">${esc(t("roles.inherited"))}</span>` : "") +
      `</div>`
    );
  }

  function html(info: NodeInfo): string {
    const { node, path, children } = info;
    const parts: string[] = [];
    if (node.kicker) parts.push(`<p class="detail-kicker">${esc(node.kicker)}</p>`);
    parts.push(`<h2 class="detail-title">${esc(node.title)}</h2>`);
    if (path.length) parts.push(`<p class="detail-path">${path.map(p => esc(p.title)).join(" › ")}</p>`);
    parts.push(rolesHTML(info));
    if (node.id !== graph.rootId()) parts.push(reviewHTML(node.id));
    if (node.detail) parts.push(`<p class="detail-text">${esc(node.detail)}</p>`);
    if (node.facts?.length) {
      const value = (text: string): string => {
        const href = linkOnly(text);
        return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text);
      };
      parts.push(`<dl class="facts">${node.facts.map(f => `<div${f.label.length > LONG_LABEL ? ' class="is-long"' : ""}><dt>${esc(f.label)}</dt><dd>${value(f.value)}</dd></div>`).join("")}</dl>`);
    }
    if (children.length) {
      parts.push(`<p class="side-label detail-sub">${esc(t("detail.contains", { n: children.length }))}</p><div class="outline">`);
      parts.push(...children.map(c => `<button type="button" class="outline-item" data-focus="${c.id}" style="--node-color:${esc(graph.colorOf(c.id))}">${esc(c.title)}</button>`));
      parts.push(`</div>`);
    }
    if (!node.detail && !node.facts?.length && !children.length) {
      parts.push(`<p class="detail-empty">${t("detail.empty")}</p>`);
    }
    return parts.join("");
  }

  const hide = (): void => { panel.hidden = true; };

  function show(id: string | null): void {
    const info = id ? graph.describe(id) : null;
    if (!info) return hide();
    body.innerHTML = html(info);
    body.style.setProperty("--node-color", info.color);
    body.scrollTop = 0;
    panel.hidden = false;
  }

  // Drag the panel's left edge to resize. The width lives on the panel (not re-rendered per node), so it
  // stays put when another node is selected, and is remembered across reloads.
  const resizer = $("#detail-resizer");
  let width = loadWidth();
  const maxWidth = (): number => Math.max(MIN_WIDTH, Math.round(window.innerWidth * 0.7));
  const applyWidth = (next: number): void => {
    width = clamp(next, MIN_WIDTH, maxWidth());
    panel.style.setProperty("--detail-width", `${width}px`);
  };
  applyWidth(width);
  window.addEventListener("resize", () => applyWidth(width));

  resizer.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = panel.getBoundingClientRect().width;
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add("is-dragging");
    document.body.classList.add("is-resizing-detail");
    const move = (e: PointerEvent): void => applyWidth(startWidth + (startX - e.clientX));
    const end = (): void => {
      resizer.removeEventListener("pointermove", move);
      resizer.removeEventListener("pointerup", end);
      resizer.removeEventListener("pointercancel", end);
      resizer.classList.remove("is-dragging");
      document.body.classList.remove("is-resizing-detail");
      saveWidth(width);
    };
    resizer.addEventListener("pointermove", move);
    resizer.addEventListener("pointerup", end);
    resizer.addEventListener("pointercancel", end);
  });
  resizer.addEventListener("dblclick", () => { applyWidth(DEFAULT_WIDTH); saveWidth(width); });
  resizer.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    applyWidth(width + (event.key === "ArrowLeft" ? KEY_STEP : -KEY_STEP));
    saveWidth(width);
  });

  $("#detail-close").addEventListener("click", () => graph.select(null));
  body.addEventListener("click", event => {
    const markEl = closest(event, "[data-mark]");
    const reviewId = closest(event, "[data-review]")?.dataset.review;
    if (markEl && reviewId) {
      review.mark(reviewId, markEl.dataset.mark === "ok" ? "ok" : "weak");
      return;
    }
    const id = closest(event, "[data-focus]")?.dataset.focus;
    if (id) graph.focusNode(id, { select: true });
  });

  return { show, hide, isOpen: (): boolean => !panel.hidden };
}
