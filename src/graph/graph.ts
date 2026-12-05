import { t } from "../i18n";
import { type InsertKind, insertNode, removeNode } from "../model/edit";
import type { Mark } from "../model/review";
import { ROLE_IDS, type RoleInfo, type RoleView, effectiveRoles, hasRoleTags, roleCounts, roleLabel, roleShort, roleView } from "../model/roles";
import { ROOT_COLOR, countNodes } from "../model/topic";
import type { MindNode, Pos, RoleId, Side, Size, Topic } from "../types";
import { $, clamp, closest, esc } from "../util";
import type { SavedView } from "../model/viewstate";
import { createContextMenu } from "./contextmenu";
import type { ExportSpec } from "./exportImage";
import {
  NODE_W,
  ROOT_W,
  balancedSide,
  checkBranchMove,
  collectVisible,
  computeLayout,
  drawnChildren,
  edgePath,
  type LayoutInput,
  type MoveVerdict
} from "./layout";

const MIN_SCALE = 0.05;
const MAX_SCALE = 4;
const PAD = 64;
const DRAG_THRESHOLD = 4;

interface NodeMeta {
  node: MindNode;
  parent: MindNode | null;
  depth: number;
  side: Side | "center";
  color: string;
}

export interface OutlineItem {
  id: string;
  title: string;
  depth: number;
  color: string;
  open: boolean;
}

export interface NodeInfo {
  node: MindNode;
  color: string;
  depth: number;
  /** Ancestors from the first level down to the parent (the topic root is left out). */
  path: { id: string; title: string }[];
  children: { id: string; title: string }[];
  /** Who the node is for (its own tags, or its parent's); null when the topic has no role tags at all. */
  roles: RoleInfo | null;
}

export interface GraphHooks {
  /** The selected node changed (null = nothing selected); the detail panel follows. */
  onSelect(id: string | null): void;
  /** Nodes were expanded or collapsed (the sidebar outline marks open nodes). */
  onExpansionChange(): void;
  /** A first-level branch was dragged to the other side; the topic should be saved. */
  onBranchMoved(): void;
  /** Nodes were inserted, removed or renamed; the topic should be saved and dependent views refreshed. */
  onTreeChanged(): void;
  /** "Export as image" was chosen for a node (it becomes the picture's root). */
  onExportNode(id: string): void;
  /** Show a short message (limits reached, ...). */
  notify(message: string, isError?: boolean): void;
  /** The camera moved by the user (zoom / pan): the view to remember, or null once it is back to "fit to window". */
  onViewChange(view: SavedView | null): void;
  /** The user pressed on the canvas (lets a narrow-screen sidebar close itself). */
  onCanvasPointerDown(): void;
  /** The focused node changed (zoomed in, or back out); the breadcrumb and the outline follow. */
  onFocusChange(): void;
  /** The role filter changed (or was dropped because another topic was loaded / recall mode started). */
  onRoleFilterChange(): void;
  /** The review mark of a node (shown as a badge), if it has one. */
  statusOf(id: string): Mark | undefined;
  /** A ✓ / ✗ button on a node was pressed in recall mode. */
  onMark(id: string, status: Mark): void;
  /** Recall mode started, stopped, or a node was uncovered (the progress bar follows). */
  onRecallChange(): void;
}

/** Recall mode: node texts are hidden until the user has tried to write them out and uncovers them. */
interface RecallState {
  on: boolean;
  /** Only these nodes are hidden (weekly review); null = every node except the root. */
  scope: Set<string> | null;
  revealed: Set<string>;
}

const MASK = "▒▒▒▒▒";

/** One level of "focus in": the node that became the root, and what is needed to come back to the way it was. */
interface FocusLevel {
  node: MindNode;
  /** The node's branch colour, so the new root keeps it. */
  color: string;
  /** The camera of the level that was left, restored when coming back out. */
  cam: { scale: number; x: number; y: number; touched: boolean };
}

interface DragState {
  pointerId: number | null;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
  nodeId: string | null;
  el: HTMLElement | null;
  verdict: MoveVerdict | null;
  side: Side | null;
}

export type Graph = ReturnType<typeof createGraph>;

/** The pan / zoom canvas: renders one topic's tree and handles all pointer interaction. */
export function createGraph(map: HTMLElement, hooks: GraphHooks) {
  const viewport = $(".graph-viewport", map);
  const world = $(".graph-world", map);
  const linesLayer = $(".graph-lines", map);
  const nodesLayer = $(".graph-nodes", map);
  const zoomLabel = $(".zoom-level", map);
  const dropZone = $("#drop-zone", map);
  const dragBanner = $("#drag-banner", map);

  /** The whole topic; `tree` is what is currently drawn: this, or the node that was focused in on. */
  let fullTree: MindNode = { id: "root", title: "" };
  let tree: MindNode = fullTree;
  const focusStack: FocusLevel[] = [];
  const expanded = new Set<string>();
  const recall: RecallState = { on: false, scope: null, revealed: new Set() };
  /** What was open before recall mode collapsed the map; restored when it ends. */
  let expandedBeforeRecall: Set<string> | null = null;
  /** Role filter: the selected roles (empty = no filter), what they leave in the picture, and what was open before. */
  let roleSel = new Set<RoleId>();
  let roleInfo = new Map<string, RoleInfo>();
  let roleTagged = false;
  let rview: RoleView | null = null;
  let expandedBeforeRoles: Set<string> | null = null;
  const included = (): ((node: MindNode) => boolean) | undefined => {
    const view = rview;
    return view ? node => view.shown.has(node.id) : undefined;
  };
  /** The children of a node as drawn: all of them, or only those the role filter keeps. */
  const kidsOf = (node: MindNode): MindNode[] => drawnChildren(node, included());
  const isTarget = (id: string): boolean => recall.on && id !== fullTree.id && (!recall.scope || recall.scope.has(id));
  const isMasked = (id: string): boolean => isTarget(id) && id !== tree.id && !recall.revealed.has(id);
  let seen = new Set<string>();
  let selectedId: string | null = null;
  const cam = { scale: 1, x: 0, y: 0, touched: false };
  let layoutPos = new Map<string, Pos>();
  let layoutSizes = new Map<string, Size>();

  /* ---------- per-node metadata: parent, depth, side, branch colour ---------- */
  const meta = new Map<string, NodeMeta>();
  const metaOf = (id: string): NodeMeta => {
    const info = meta.get(id);
    if (!info) throw new Error(`Unknown node ${id}`);
    return info;
  };
  function rebuildMeta(): void {
    meta.clear();
    roleInfo = effectiveRoles(fullTree);
    roleTagged = hasRoleTags(fullTree);
    rview = roleSel.size ? roleView(fullTree, roleSel, roleInfo) : null;
    const focus = focusStack.at(-1);
    const walk = (node: MindNode, parent: MindNode | null, depth: number, side: Side | "center", color: string): void => {
      meta.set(node.id, { node, parent, depth, side, color });
      const kids = node.children ?? [];
      const drawn = kidsOf(node);
      kids.forEach((child, i) => {
        // A focused node arranges its children by itself; stored sides only mean something under the topic root.
        // Only the children that are drawn share out the two sides (the ones a role filter hides keep their place in the data).
        const at = drawn.indexOf(child);
        const childSide = focus && depth === 0 ? (at < 0 ? balancedSide(i, kids.length) : balancedSide(at, drawn.length)) : child.side ?? side;
        walk(child, node, depth + 1, childSide, child.color ?? color);
      });
    };
    walk(tree, null, 0, "center", focus ? focus.color : tree.color ?? ROOT_COLOR);
  }

  const layoutInput = (sizes: ReadonlyMap<string, Size>): LayoutInput => ({
    root: tree,
    expanded,
    sizes,
    sideOf: id => (metaOf(id).side === "left" ? "left" : "right"),
    include: included()
  });
  const collapseSubtree = (node: MindNode): void => {
    expanded.delete(node.id);
    node.children?.forEach(collapseSubtree);
  };

  /* ---------- rendering ---------- */
  const markButtons = (status: Mark | undefined): string =>
    `<span class="node-marks">` +
    `<button type="button" tabindex="-1" data-mark="ok" aria-pressed="${status === "ok"}">${esc(t("recall.ok"))}</button>` +
    `<button type="button" tabindex="-1" data-mark="weak" aria-pressed="${status === "weak"}">${esc(t("recall.weak"))}</button></span>`;

  /** The role tags of a node as small chips; nothing for "everyone" (an untagged branch) or a topic without tags. */
  function roleChips(node: MindNode): string {
    const info = roleInfo.get(node.id);
    if (!roleTagged || !info || (info.inherited && info.roles.length === ROLE_IDS.length)) return "";
    if (info.inherited && node.id === fullTree.id) return "";
    return (
      `<span class="node-roles${info.inherited ? " is-inherited" : ""}">` +
      info.roles.map(role => `<span class="role-chip" data-role="${role}" title="${esc(roleLabel(role))}">${esc(roleShort(role))}</span>`).join("") +
      `</span>`
    );
  }

  function nodeHTML(node: MindNode): string {
    const info = metaOf(node.id);
    const isRoot = node.id === tree.id;
    const expandable = kidsOf(node).length > 0;
    const masked = isMasked(node.id);
    const status = masked ? undefined : hooks.statusOf(node.id);
    // Under a role filter, a node that is only on the way to matching ones is drawn faded.
    const context = rview !== null && node.id !== fullTree.id && !rview.matched.has(node.id);
    const classes = ["graph-node", isRoot && "is-root", info.depth === 1 && "is-branch", node.id === selectedId && "is-selected", !seen.has(node.id) && "is-new", masked && "is-masked", status && `is-${status}`, context && "is-context"]
      .filter(Boolean)
      .join(" ");
    const a11y =
      ` role="button" tabindex="0"` +
      (expandable ? ` data-expandable aria-expanded="${expanded.has(node.id)}"` : "") +
      (node.id === selectedId ? ` aria-current="true"` : "") +
      (masked ? ` aria-label="${esc(t("recall.hidden"))}"` : "");
    const kicker = node.kicker || (isRoot ? (focusStack.length ? "FOCUS" : "TOPIC") : expandable ? "NEXT LEVEL" : "KNOWLEDGE");
    return (
      `<div class="${classes}" data-node="${node.id}"${a11y} style="width:${isRoot ? ROOT_W : NODE_W}px;--node-color:${info.color}">` +
      `<span class="node-kicker">${masked ? "?" : esc(kicker)}</span><span class="node-title">${masked ? MASK : esc(node.title)}</span>` +
      (node.detail && !masked ? `<span class="node-detail">${esc(node.detail)}</span>` : "") +
      (!masked && !isRoot ? roleChips(node) : "") +
      (status ? `<span class="node-badge" title="${esc(t(status === "ok" ? "review.statusOk" : "review.statusWeak"))}" aria-hidden="true"></span>` : "") +
      (isTarget(node.id) && !masked && !isRoot ? markButtons(status) : "") +
      `</div>`
    );
  }

  function renderGraph(focusId?: string): void {
    const active = document.activeElement as HTMLElement | null;
    const hadFocus = active !== null && nodesLayer.contains(active);
    const focusTarget = focusId ?? active?.dataset?.node;
    const visible = collectVisible(tree, expanded, included());

    nodesLayer.innerHTML = visible.map(nodeHTML).join("");
    relayout();
    seen = new Set(visible.map(node => node.id));
    if (selectedId && !seen.has(selectedId)) select(null); // the selected node got hidden by a collapse
    if (hadFocus && focusTarget) nodesLayer.querySelector<HTMLElement>(`[data-node="${focusTarget}"]`)?.focus({ preventScroll: true });
  }

  /** Re-measure the nodes already in the DOM and reposition them and their edges (no re-render). */
  function relayout(): void {
    const visible = collectVisible(tree, expanded, included());
    const elements = [...nodesLayer.querySelectorAll<HTMLElement>(".graph-node")];
    const sizes = new Map<string, Size>(elements.map(el => [el.dataset.node ?? "", { w: el.offsetWidth, h: el.offsetHeight }]));
    const pos = computeLayout(layoutInput(sizes));
    for (const el of elements) {
      const p = pos.get(el.dataset.node ?? "");
      if (p) {
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
      }
    }
    linesLayer.innerHTML = visible
      .filter(node => node.id !== tree.id)
      .map(node => {
        const info = metaOf(node.id);
        const side: Side = info.side === "left" ? "left" : "right";
        return `<path class="graph-line" stroke="${info.color}" d="${edgePath(info.parent?.id ?? tree.id, node.id, side, pos, sizes)}"></path>`;
      })
      .join("");

    layoutPos = pos;
    layoutSizes = sizes;
  }

  // A web font slice that arrives late changes text metrics: re-measure so nodes never overlap.
  document.fonts?.addEventListener("loadingdone", () => relayout());

  /* ---------- camera ---------- */
  function applyTransform(animate = false): void {
    world.classList.toggle("is-animated", animate);
    world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`;
    // Keep the grid locked to the world so the canvas feels endless.
    let grid = 28 * cam.scale;
    while (grid < 14) grid *= 2;
    map.style.backgroundSize = `${grid}px ${grid}px`;
    map.style.backgroundPosition = `${cam.x}px ${cam.y}px`;
    zoomLabel.textContent = `${Math.round(cam.scale * 100)}%`;
    if (!focusStack.length) hooks.onViewChange(currentView()); // a zoomed-in view is not worth remembering
  }
  /** Zoom and the world point at the window centre; null while the camera is just auto-fitted. */
  function currentView(): SavedView | null {
    if (!cam.touched) return null;
    return { scale: cam.scale, cx: (viewport.clientWidth / 2 - cam.x) / cam.scale, cy: (viewport.clientHeight / 2 - cam.y) / cam.scale };
  }

  function boundsOf(ids: string[]): { x: number; y: number; w: number; h: number } {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const id of ids) {
      const p = layoutPos.get(id), s = layoutSizes.get(id);
      if (!p || !s) continue;
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x + s.w);
      maxY = Math.max(maxY, p.y + s.h);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  /** Centre the camera on a bounding box at the given scale. */
  function centreOn(b: { x: number; y: number; w: number; h: number }, scale: number): void {
    cam.scale = scale;
    cam.x = viewport.clientWidth / 2 - (b.x + b.w / 2) * scale;
    cam.y = viewport.clientHeight / 2 - (b.y + b.h / 2) * scale;
  }
  const fitScaleFor = (b: { w: number; h: number }): number =>
    Math.min((viewport.clientWidth - 2 * PAD) / b.w, (viewport.clientHeight - 2 * PAD) / b.h);

  function fitView(animate = true): void {
    const b = boundsOf([...layoutPos.keys()]);
    centreOn(b, clamp(Math.min(fitScaleFor(b), 1), MIN_SCALE, 1));
    cam.touched = false;
    applyTransform(animate);
  }

  /** Bring nodes into view with the smallest possible pan (shrinking only if they cannot fit). */
  function reveal(ids: string[]): void {
    const W = viewport.clientWidth, H = viewport.clientHeight;
    const b = boundsOf(ids);
    const fitScale = fitScaleFor(b);
    if (fitScale < cam.scale) {
      centreOn(b, Math.max(MIN_SCALE, fitScale));
    } else {
      const left = b.x * cam.scale + cam.x, right = (b.x + b.w) * cam.scale + cam.x;
      const top = b.y * cam.scale + cam.y, bottom = (b.y + b.h) * cam.scale + cam.y;
      let dx = right > W - PAD ? W - PAD - right : 0;
      let dy = bottom > H - PAD ? H - PAD - bottom : 0;
      if (left + dx < PAD) dx = PAD - left;
      if (top + dy < PAD) dy = PAD - top;
      cam.x += dx;
      cam.y += dy;
    }
    applyTransform(true);
  }

  function zoomAt(cx: number, cy: number, factor: number, animate = false): void {
    const next = clamp(cam.scale * factor, MIN_SCALE, MAX_SCALE);
    const ratio = next / cam.scale;
    cam.x = cx - (cx - cam.x) * ratio;
    cam.y = cy - (cy - cam.y) * ratio;
    cam.scale = next;
    cam.touched = true;
    applyTransform(animate);
  }

  /* ---------- selection (drives the detail panel) ---------- */
  function select(id: string | null): void {
    if (id === selectedId || (id && isMasked(id))) return; // a hidden node must not leak through the detail panel
    selectedId = id;
    for (const el of nodesLayer.querySelectorAll(".graph-node.is-selected")) {
      el.classList.remove("is-selected");
      el.removeAttribute("aria-current");
    }
    if (id) {
      const el = nodesLayer.querySelector(`[data-node="${id}"]`);
      el?.classList.add("is-selected");
      el?.setAttribute("aria-current", "true");
    }
    hooks.onSelect(id);
  }

  /* ---------- focus in / out: a subtree becomes the root ---------- */
  /** Make a node (with children) the root of the drawing. Nothing is changed in the data; it is only a view. */
  function focusIn(id: string): void {
    const info = meta.get(id);
    if (!info || !kidsOf(info.node).length || id === tree.id || isMasked(id)) return;
    focusStack.push({ node: info.node, color: info.color, cam: { ...cam } });
    switchRoot(info.node);
    expanded.add(id); // its children are the point of looking at it
    renderGraph();
    fitView(false);
    hooks.onExpansionChange();
    hooks.onFocusChange();
  }

  /** Go back out until `keep` levels remain (0 = the whole map), and put the camera back where it was. */
  function focusOutTo(keep: number): void {
    if (keep < 0 || keep >= focusStack.length) return;
    const leaving = focusStack[keep];
    if (!leaving) return;
    focusStack.length = keep;
    switchRoot(focusStack.at(-1)?.node ?? fullTree);
    renderGraph();
    if (leaving.cam.touched) {
      Object.assign(cam, leaving.cam);
      applyTransform(false);
      reveal([leaving.node.id]);
    } else {
      fitView(false);
    }
    const el = nodesLayer.querySelector<HTMLElement>(`[data-node="${leaving.node.id}"]`);
    el?.classList.add("is-pulse");
    setTimeout(() => el?.classList.remove("is-pulse"), 1200);
    hooks.onFocusChange();
  }

  function switchRoot(root: MindNode): void {
    select(null); // the selected node may not be part of the new drawing, and the panel should not linger
    tree = root;
    seen = new Set();
    rebuildMeta();
  }

  /* ---------- expand / collapse ---------- */
  function toggle(id: string): void {
    const node = metaOf(id).node;
    const opening = !expanded.has(id);
    if (opening) expanded.add(id);
    else collapseSubtree(node); // collapsing closes deeper levels too
    renderGraph(id);
    hooks.onExpansionChange();
    if (opening) reveal([id, ...kidsOf(node).map(child => child.id)]);
  }

  let suppressClick = false;
  /** Click / Enter on a node: select it (opens the detail panel) and, if it has children, expand or collapse. */
  function activate(el: HTMLElement): void {
    const id = el.dataset.node;
    if (!id) return;
    if (isMasked(id)) { // first touch only uncovers the node: now compare it with what you wrote
      recall.revealed.add(id);
      renderGraph(id);
      hooks.onRecallChange();
      return;
    }
    select(id);
    if (el.hasAttribute("data-expandable")) toggle(id);
    else reveal([id]); // the panel may have narrowed the canvas
  }
  world.addEventListener("click", event => {
    if (suppressClick || closest(event, ".is-editing")) return;
    const markEl = closest(event, "[data-mark]");
    if (markEl) {
      const id = markEl.closest<HTMLElement>(".graph-node")?.dataset.node;
      if (id) hooks.onMark(id, markEl.dataset.mark === "ok" ? "ok" : "weak");
      return;
    }
    const el = closest(event, ".graph-node");
    if (el) activate(el);
  });
  world.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (closest(event, ".is-editing") || closest(event, "[data-mark]")) return; // typing a title / a mark button handles its own key
    const el = closest(event, ".graph-node");
    if (!el) return;
    event.preventDefault();
    activate(el);
  });
  // Clicking empty canvas clears the selection.
  map.addEventListener("click", event => {
    if (suppressClick || closest(event, ".graph-node") || closest(event, ".ui")) return;
    select(null);
  });

  /* ---------- right-click: insert new nodes ---------- */
  const contextMenu = createContextMenu(choice => {
    if (!menuTarget) return;
    if (choice === "rename") startEdit(menuTarget, false);
    else if (choice === "delete") deleteNode(menuTarget);
    else if (choice === "export-image") hooks.onExportNode(menuTarget);
    else if (choice === "focus-in") focusIn(menuTarget);
    else if (choice === "focus-up") focusOutTo(focusStack.length - 1);
    else if (choice === "focus-exit") focusOutTo(0);
    else insert(menuTarget, choice as InsertKind);
  });
  let menuTarget: string | null = null;

  world.addEventListener("contextmenu", event => {
    const el = closest(event, ".graph-node");
    if (!el || closest(event, ".is-editing") || recall.on) return; // no editing or exporting while recalling
    event.preventDefault();
    const id = el.dataset.node;
    if (!id) return;
    let { clientX: x, clientY: y } = event;
    if (!x && !y) { // opened from the keyboard (menu key / Shift+F10): anchor to the node
      const r = el.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
    menuTarget = id;
    const rename = { id: "rename", label: t("ctx.rename") };
    const exportImage = { id: "export-image", label: t("ctx.exportImage") };
    const focusing = focusStack.length > 0;
    const filtered = rview !== null; // adding or deleting nodes needs the whole map: a new node would just vanish again
    const rootItems = focusing
      ? [
          ...(focusStack.length > 1 ? [{ id: "focus-up", label: t("ctx.focusUp") }] : []),
          { id: "focus-exit", label: t("ctx.focusExit") },
          null,
          // The branch-left / branch-right items belong to the topic root only.
          { id: "child", label: t("ctx.child") }
        ]
      : [{ id: "branch-left", label: t("ctx.branchLeft") }, { id: "branch-right", label: t("ctx.branchRight") }];
    const focusIn = kidsOf(metaOf(id).node).length ? [{ id: "focus-in", label: t("ctx.focusIn") }, null] : [];
    const rootTop = filtered ? rootItems.filter(item => item?.id === "focus-up" || item?.id === "focus-exit") : rootItems;
    contextMenu.open(
      id === tree.id
        ? [...rootTop, ...(rootTop.length ? [null] : []), rename, null, exportImage]
        : filtered
          ? [...focusIn, rename, null, exportImage]
          : [
              ...focusIn,
              { id: "child", label: t("ctx.child") },
              null,
              { id: "before", label: t("ctx.before") },
              { id: "after", label: t("ctx.after") },
              null,
              rename,
              { id: "delete", label: t("ctx.delete"), danger: true },
              null,
              exportImage
            ],
      x,
      y
    );
  });
  // No browser menu over the canvas either (but keep it while typing a title, for copy / paste).
  map.addEventListener("contextmenu", event => { if (!closest(event, ".is-editing")) event.preventDefault(); });

  function insert(targetId: string, kind: InsertKind): void {
    const result = insertNode(fullTree, targetId, kind); // the whole topic: limits and depth are not about the focused part
    if (!result.ok) { hooks.notify(result.reason, true); return; }
    expanded.add(result.parent.id); // make sure the new node is visible
    rebuildMeta();
    hooks.onTreeChanged();
    renderGraph(result.node.id);
    reveal([result.node.id, result.parent.id]);
    startEdit(result.node.id, true);
  }

  /** Delete a node with everything below it; asks first when that would take sub-nodes with it. */
  function deleteNode(id: string): void {
    const info = meta.get(id);
    if (!info?.parent) return; // the root cannot be deleted
    const extra = countNodes(info.node) - 1;
    if (extra > 0 && !confirm(t("node.deleteConfirm", { title: info.node.title, n: extra }))) return;
    const doomed = [...collectAll(info.node)];
    removeNode(fullTree, id);
    for (const gone of doomed) expanded.delete(gone);
    rebuildMeta();
    renderGraph();
    hooks.onTreeChanged();
    reveal([info.parent.id]);
    hooks.notify(extra > 0 ? t("node.deletedN", { title: info.node.title, n: extra }) : t("node.deleted", { title: info.node.title }));
  }
  const collectAll = (node: MindNode, out: string[] = []): string[] => {
    out.push(node.id);
    node.children?.forEach(child => collectAll(child, out));
    return out;
  };

  /**
   * Edit a node's title and subtitle in place. Enter in the title jumps to the subtitle; Enter in the subtitle,
   * or clicking away, saves; Esc cancels (a brand-new node is discarded).
   */
  function startEdit(id: string, isNew: boolean): void {
    const nodeEl = nodesLayer.querySelector<HTMLElement>(`[data-node="${id}"]`);
    const titleEl = nodeEl?.querySelector<HTMLElement>(".node-title");
    const node = meta.get(id)?.node;
    if (!nodeEl || !titleEl || !node) return;

    // A node without a subtitle gets an empty, placeholder-labelled field to type into.
    let detailEl = nodeEl.querySelector<HTMLElement>(".node-detail");
    if (!detailEl) {
      detailEl = Object.assign(document.createElement("span"), { className: "node-detail" });
      detailEl.dataset.placeholder = t("node.subtitlePlaceholder");
      titleEl.after(detailEl);
    }
    const fields = [titleEl, detailEl];
    for (const field of fields) {
      field.contentEditable = "plaintext-only";
      if (field.contentEditable !== "plaintext-only") field.contentEditable = "true"; // browsers without plaintext-only
      field.classList.add("is-editing");
    }
    const focusField = (field: HTMLElement): void => {
      field.focus({ preventScroll: true });
      getSelection()?.selectAllChildren(field);
    };
    focusField(titleEl);
    relayout(); // the subtitle field may have made the node taller
    // Typing can wrap onto more lines: keep pushing the neighbours out of the way as the node grows.
    nodeEl.addEventListener("input", relayout);

    const read = (field: HTMLElement): string => (field.textContent ?? "").replace(/\s+/g, " ").trim();
    let done = false;
    const finish = (commit: boolean): void => {
      if (done) return;
      done = true;
      nodeEl.removeEventListener("input", relayout);
      nodeEl.removeEventListener("focusout", onFocusOut);
      nodeEl.removeEventListener("keydown", onKey);
      if (!commit && isNew) {
        removeNode(fullTree, id);
        expanded.delete(id);
        rebuildMeta();
      } else if (commit) {
        const title = read(titleEl) || node.title; // a title is required
        const detail = read(detailEl);
        const changed = title !== node.title || detail !== (node.detail ?? "");
        node.title = title;
        if (detail) node.detail = detail;
        else delete node.detail;
        if (!changed && !isNew) { renderGraph(); return; } // nothing changed: just restore the display
      } else {
        renderGraph(); // cancelled rename
        return;
      }
      hooks.onTreeChanged();
      renderGraph();
    };
    // Moving between the two fields keeps editing; leaving the node saves.
    const onFocusOut = (event: FocusEvent): void => {
      if (event.relatedTarget instanceof Node && nodeEl.contains(event.relatedTarget)) return;
      finish(true);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.isComposing) return; // confirming an IME candidate, not the text
      if (event.key === "Enter") {
        event.preventDefault();
        if (event.target === titleEl) focusField(detailEl);
        else finish(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      }
    };
    nodeEl.addEventListener("focusout", onFocusOut);
    nodeEl.addEventListener("keydown", onKey);
  }

  /* ---------- moving a first-level branch to the other side ---------- */
  function moveBranch(id: string, side: Side): void {
    const { node } = metaOf(id);
    node.side = side;
    hooks.onBranchMoved();
    rebuildMeta();
    renderGraph(id);
    reveal(collectVisible(node, expanded, included()).map(n => n.id));
  }

  const drag: DragState = { pointerId: null, startX: 0, startY: 0, originX: 0, originY: 0, moved: false, nodeId: null, el: null, verdict: null, side: null };

  function updateNodeDrag(event: PointerEvent, dx: number, dy: number): void {
    if (!drag.el || !drag.nodeId) return;
    drag.el.style.transform = `translate(${dx / cam.scale}px, ${dy / cam.scale}px)`;
    const rect = viewport.getBoundingClientRect();
    const worldX = (event.clientX - rect.left - cam.x) / cam.scale;
    const side: Side = worldX < 0 ? "left" : "right";
    const info = metaOf(drag.nodeId);
    const verdict = checkBranchMove({ layout: layoutInput(layoutSizes), id: drag.nodeId, depth: info.depth, currentSide: info.side, targetSide: side });
    drag.side = side;
    drag.verdict = verdict;

    const rootX = cam.x, W = viewport.clientWidth;
    dropZone.className = "drop-zone" + (verdict.noop ? "" : verdict.ok ? " is-ok" : " is-blocked");
    dropZone.style.left = `${side === "left" ? 0 : rootX}px`;
    dropZone.style.width = `${side === "left" ? rootX : W - rootX}px`;
    dragBanner.hidden = false;
    dragBanner.className = "ui drag-banner" + (verdict.noop ? "" : verdict.ok ? " is-ok" : " is-blocked");
    dragBanner.textContent = verdict.reason;
  }

  function clearNodeDrag(): void {
    dropZone.className = "drop-zone";
    dragBanner.hidden = true;
    if (drag.el) {
      drag.el.classList.remove("is-dragging-node");
      drag.el.style.transform = "";
    }
    drag.nodeId = null;
    drag.el = null;
    drag.verdict = null;
  }

  /* ---------- pointer: pan the canvas, or drag a branch ---------- */
  map.addEventListener("pointerdown", event => {
    hooks.onCanvasPointerDown();
    if (event.button !== 0 || !event.isPrimary || closest(event, ".ui, .is-editing")) return;
    Object.assign(drag, { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: cam.x, originY: cam.y, moved: false });
    // Sides are only stored under the topic root: while zoomed in, a press on a branch just pans like anywhere else.
    const nodeEl = focusStack.length ? null : closest(event, ".graph-node.is-branch");
    drag.nodeId = nodeEl?.dataset.node ?? null;
    drag.el = nodeEl;
  });
  map.addEventListener("pointermove", event => {
    if (event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return; // still a click, not a drag
      drag.moved = true;
      cam.touched = true;
      // A title edit that ended on this very press re-rendered the nodes, so re-find the element.
      if (drag.nodeId && !drag.el?.isConnected) drag.el = nodesLayer.querySelector<HTMLElement>(`[data-node="${drag.nodeId}"]`);
      map.classList.add("is-dragging");
      drag.el?.classList.add("is-dragging-node");
      try { map.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
    }
    if (drag.nodeId) {
      updateNodeDrag(event, dx, dy);
      return;
    }
    cam.x = drag.originX + dx;
    cam.y = drag.originY + dy;
    applyTransform(false);
  });
  const endDrag = (event: PointerEvent): void => {
    if (event.pointerId !== drag.pointerId) return;
    if (drag.moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
    const commit = drag.moved && drag.nodeId && event.type === "pointerup" && drag.verdict?.ok && drag.side ? { id: drag.nodeId, side: drag.side } : null;
    clearNodeDrag();
    if (commit) moveBranch(commit.id, commit.side);
    drag.pointerId = null;
    drag.moved = false;
    map.classList.remove("is-dragging");
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) map.addEventListener(type, endDrag);
  // Native drag-and-drop / text selection would otherwise steal the pointer mid-pan.
  map.addEventListener("dragstart", event => event.preventDefault());
  map.addEventListener("selectstart", event => { if (!(document.activeElement as HTMLElement | null)?.isContentEditable) event.preventDefault(); });

  /* ---------- wheel: pan, Ctrl/⌘ + wheel (or pinch): zoom ---------- */
  map.addEventListener(
    "wheel",
    event => {
      if (closest(event, ".ui")) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 33 : 1;
      if (event.ctrlKey || event.metaKey) {
        const rect = viewport.getBoundingClientRect();
        const strength = clamp(event.deltaY * unit, -120, 120) * (event.ctrlKey ? 0.01 : 0.0025);
        zoomAt(event.clientX - rect.left, event.clientY - rect.top, Math.exp(-strength));
      } else {
        cam.x -= event.deltaX * unit;
        cam.y -= event.deltaY * unit;
        cam.touched = true;
        applyTransform(false);
      }
    },
    { passive: false }
  );

  const zoomCentre = (factor: number): void => zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, factor, true);
  $(".graph-toolbar", map).addEventListener("click", event => {
    const action = closest(event, "[data-zoom]")?.dataset.zoom;
    if (action === "in") zoomCentre(1.2);
    else if (action === "out") zoomCentre(1 / 1.2);
    else if (action === "reset") fitView(true);
  });
  window.addEventListener("resize", () => { if (!cam.touched) fitView(false); });

  /* ---------- role filter ---------- */
  /** A filtered map opens level by level while at most this many nodes are drawn; the rest is one click away. */
  const OPEN_BUDGET = 40;
  function openWithinBudget(): void {
    expanded.clear();
    let level = kidsOf(fullTree);
    if (level.length) expanded.add(fullTree.id); // the first level is always shown
    let count = 1 + level.length;
    while (level.length) {
      const next = level.flatMap(kidsOf);
      if (!next.length || count + next.length > OPEN_BUDGET) break;
      for (const node of level) if (kidsOf(node).length) expanded.add(node.id);
      count += next.length;
      level = next;
    }
  }

  /**
   * Show only what is for the selected roles (an empty selection clears the filter). The result is opened as far as is
   * still readable (`OPEN_BUDGET`); clearing the filter puts the map back the way it was opened before.
   * Not available in recall mode, which is about the whole map.
   */
  function setRoleFilter(next: ReadonlySet<RoleId>): void {
    if (recall.on) return;
    const wasOn = roleSel.size > 0;
    if (!wasOn && next.size === 0) return;
    if (focusStack.length) focusOutTo(0); // the focused node may be filtered out
    roleSel = new Set(next);
    if (!roleSel.size) {
      rview = null;
      if (expandedBeforeRoles) {
        expanded.clear();
        for (const id of expandedBeforeRoles) if (meta.get(id)?.node.children?.length) expanded.add(id);
      }
      expandedBeforeRoles = null;
    } else {
      if (!wasOn) expandedBeforeRoles = new Set(expanded);
      rview = roleView(fullTree, roleSel, roleInfo);
      openWithinBudget();
    }
    renderGraph();
    fitView(true);
    hooks.onExpansionChange();
    hooks.onRoleFilterChange();
  }

  /* ---------- public API ---------- */
  return {
    /** Show a topic fitted to the window: collapsed to its root, or with `expandedIds` (remembered state) opened. */
    load(topic: Topic, expandedIds: readonly string[] = [], view: SavedView | null = null): void {
      select(null);
      recall.on = false; // another topic: leave recall mode
      recall.scope = null;
      recall.revealed.clear();
      expandedBeforeRecall = null;
      const hadRoleFilter = roleSel.size > 0;
      roleSel = new Set(); // another topic: no role filter
      rview = null;
      expandedBeforeRoles = null;
      const wasFocused = focusStack.length > 0;
      focusStack.length = 0;
      fullTree = topic.tree;
      tree = fullTree;
      expanded.clear();
      seen = new Set();
      rebuildMeta();
      // Only nodes that still exist and have something to show can be open.
      for (const id of expandedIds) if (meta.get(id)?.node.children?.length) expanded.add(id);
      renderGraph();
      if (view) {
        cam.scale = clamp(view.scale, MIN_SCALE, MAX_SCALE);
        cam.x = viewport.clientWidth / 2 - view.cx * cam.scale;
        cam.y = viewport.clientHeight / 2 - view.cy * cam.scale;
        cam.touched = true;
        applyTransform(false);
      } else {
        fitView(false);
      }
      // Opening a topic should just appear: no pop-in animation for the nodes of the first render.
      for (const el of nodesLayer.querySelectorAll(".is-new")) el.classList.remove("is-new");
      if (wasFocused) hooks.onFocusChange();
      if (hadRoleFilter) hooks.onRoleFilterChange();
    },
    expandAll(): void {
      for (const { node } of meta.values()) if (kidsOf(node).length) expanded.add(node.id);
      renderGraph();
      fitView(true);
      hooks.onExpansionChange();
    },
    collapseAll(): void {
      expanded.clear();
      renderGraph();
      fitView(true);
      hooks.onExpansionChange();
    },
    focusIn,
    focusOutTo,
    /** The nodes zoomed in on, outermost first (empty = the whole map). */
    focusPath: (): { id: string; title: string }[] => focusStack.map(level => ({ id: level.node.id, title: level.node.title })),
    /** The title of the whole map's root, the first stop of the breadcrumb. */
    rootTitle: (): string => fullTree.title,
    /** The id of the whole map's root (the topic itself: nothing to recall or mark there). */
    rootId: (): string => fullTree.id,
    fit: (): void => fitView(true),
    zoomBy: zoomCentre,
    select,
    selectedId: (): string | null => selectedId,

    /** What the detail panel shows for a node. */
    describe(id: string): NodeInfo | null {
      const info = meta.get(id);
      if (!info) return null;
      const path: NodeInfo["path"] = [];
      const shown = (node: MindNode): string => (isMasked(node.id) ? MASK : node.title);
      for (let parent = info.parent; parent && parent.id !== tree.id; parent = metaOf(parent.id).parent) {
        path.unshift({ id: parent.id, title: shown(parent) });
      }
      return {
        node: info.node,
        color: info.color,
        depth: info.depth,
        path,
        children: kidsOf(info.node).map(child => ({ id: child.id, title: shown(child) })),
        roles: roleTagged ? roleInfo.get(id) ?? null : null
      };
    },
    /** The node as the root of a picture: its whole subtree, with each node's colour and side. */
    exportSpec(id: string): ExportSpec | null {
      const info = meta.get(id);
      if (!info) return null;
      const isTreeRoot = id === tree.id;
      return {
        root: info.node,
        colorOf: nodeId => meta.get(nodeId)?.color ?? ROOT_COLOR,
        // Keep the left / right arrangement for the whole map; any other node hangs everything to its right.
        sideOf: branchId => (isTreeRoot && meta.get(branchId)?.side === "left" ? "left" : "right"),
        include: included()
      };
    },
    /** Redraw the nodes (a review mark changed), keeping keyboard focus on `focusId`. */
    refresh: (focusId?: string): void => renderGraph(focusId),
    recallActive: (): boolean => recall.on,
    /**
     * Start (or restart) recall mode. Every node but the root is hidden, or only those in `scope`.
     * Without a scope the map is collapsed to its root; with one, the paths to the hidden nodes are opened.
     */
    startRecall(scope: ReadonlySet<string> | null = null): void {
      if (rview) setRoleFilter(new Set()); // recall asks about the whole map
      if (focusStack.length) focusOutTo(0);
      if (!recall.on) expandedBeforeRecall = new Set(expanded);
      recall.on = true;
      recall.scope = scope ? new Set(scope) : null;
      recall.revealed.clear();
      select(null);
      if (!scope) expanded.clear();
      else {
        for (const id of scope) {
          for (let parent = meta.get(id)?.parent; parent; parent = meta.get(parent.id)?.parent) expanded.add(parent.id);
        }
      }
      renderGraph();
      fitView(true);
      hooks.onExpansionChange();
      hooks.onRecallChange();
    },
    stopRecall(): void {
      if (!recall.on) return;
      recall.on = false;
      recall.scope = null;
      recall.revealed.clear();
      if (expandedBeforeRecall) {
        expanded.clear();
        for (const id of expandedBeforeRecall) if (meta.get(id)?.node.children?.length) expanded.add(id);
      }
      expandedBeforeRecall = null;
      renderGraph();
      fitView(true);
      hooks.onExpansionChange();
      hooks.onRecallChange();
    },
    /** The nodes recall mode asks about: every node except the root, or the scope. */
    recallTargets(): string[] {
      const ids: string[] = [];
      const walk = (node: MindNode): void => {
        for (const child of node.children ?? []) {
          if (!recall.scope || recall.scope.has(child.id)) ids.push(child.id);
          walk(child);
        }
      };
      walk(fullTree);
      return ids;
    },
    /** Every node of the whole topic (ignores focus): title and the titles above it. */
    nodeIndex(): Map<string, { title: string; path: string[] }> {
      const index = new Map<string, { title: string; path: string[] }>();
      const walk = (node: MindNode, path: string[]): void => {
        for (const child of node.children ?? []) {
          index.set(child.id, { title: child.title, path });
          walk(child, [...path, child.title]);
        }
      };
      walk(fullTree, []);
      return index;
    },
    setRoleFilter,
    roleFilter: (): ReadonlySet<RoleId> => roleSel,
    /** What the role bar shows: whether the topic has tags, nodes per role, and how many nodes the filter keeps. */
    roleStats(): { tagged: boolean; counts: Record<RoleId, number>; total: number; matched: number } {
      return {
        tagged: roleTagged,
        counts: roleCounts(fullTree, roleInfo),
        total: countNodes(fullTree) - 1,
        matched: rview ? rview.matched.size : countNodes(fullTree) - 1
      };
    },
    isExpanded: (id: string): boolean => expanded.has(id),
    // While a role filter has everything open, what is worth remembering is what was open before it.
    expandedIds: (): string[] => [...(expandedBeforeRoles ?? expanded)],
    view: currentView,
    colorOf: (id: string): string => metaOf(id).color,

    /** First- and second-level nodes, for the sidebar outline. */
    outline(): OutlineItem[] {
      const items: OutlineItem[] = [];
      const walk = (node: MindNode, depth: number): void => {
        if (depth > 2) return;
        if (depth > 0 && !isMasked(node.id)) items.push({ id: node.id, title: node.title, depth, color: metaOf(node.id).color, open: expanded.has(node.id) });
        kidsOf(node).forEach(child => walk(child, depth + 1));
      };
      walk(tree, 0);
      return items;
    },

    /** Expand the path to a node, then bring it (and its children) to the centre of the canvas. */
    focusNode(id: string, options: { select?: boolean } = {}): void {
      if (rview && !rview.shown.has(id)) return; // hidden by the role filter
      const info = metaOf(id);
      for (let parent = info.parent; parent; parent = metaOf(parent.id).parent) expanded.add(parent.id);
      if (kidsOf(info.node).length) expanded.add(id);
      renderGraph();
      hooks.onExpansionChange();
      const b = boundsOf([id, ...kidsOf(info.node).map(child => child.id)]);
      centreOn(b, clamp(Math.min(fitScaleFor(b), 1), MIN_SCALE, 1));
      cam.touched = true;
      applyTransform(true);
      const el = nodesLayer.querySelector<HTMLElement>(`[data-node="${id}"]`);
      el?.classList.add("is-pulse");
      setTimeout(() => el?.classList.remove("is-pulse"), 1200);
      if (options.select) select(id);
    },

    /** Call after the canvas' left edge moved (sidebar toggled) to keep content where it was on screen. */
    keepScreenPosition(leftBefore: number): void {
      if (cam.touched) {
        cam.x -= map.getBoundingClientRect().left - leftBefore;
        applyTransform(false);
      } else {
        fitView(false);
      }
    },
    left: (): number => map.getBoundingClientRect().left
  };
}
