/**
 * Review state for the "recall + weekly review" study method: for each node, did you manage to write it out from
 * memory (ok) or not (weak), when it was first marked, and how many weekly passes it has survived.
 * Kept apart from the topic content (own localStorage key), so exporting / importing a topic never touches it.
 */
const KEY = "mindmap.review.v1";

/** A node is "consolidated" after this many weekly passes (the method asks for about four weeks in a row). */
export const REVIEW_WEEKS = 4;
const WEEK_DAYS = 7;

export type Mark = "ok" | "weak";

export interface NodeRecord {
  status: Mark;
  /** Local date (YYYY-MM-DD) of the first mark: the start of its four weeks. */
  learned: string;
  /** Local date of the latest mark. */
  last: string;
  /** Weekly passes completed (an "ok" mark at least a week after the previous counted one). */
  reviews: number;
}

export type TopicReview = Record<string, NodeRecord>;
type Store = Record<string, TopicReview>;

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(date: Date = new Date()): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Whole days from `from` to `to` (both YYYY-MM-DD); calendar days, so daylight saving never skews it. */
export function daysBetween(from: string, to: string): number {
  const day = (key: string): number => {
    const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86_400_000;
  };
  return Math.round(day(to) - day(from));
}

/** The record after marking a node today. Same-day marks (fix a gap, write it again) never count as a weekly pass. */
export function applyMark(previous: NodeRecord | undefined, status: Mark, today: string): NodeRecord {
  if (!previous) return { status, learned: today, last: today, reviews: 0 };
  const counts = status === "ok" && daysBetween(previous.last, today) >= WEEK_DAYS;
  return {
    status,
    learned: previous.learned,
    // An early "ok" (re-writing it after fixing a gap) leaves the weekly clock where it was.
    last: status === "weak" || counts ? today : previous.last,
    reviews: Math.min(REVIEW_WEEKS, previous.reviews + (counts ? 1 : 0))
  };
}

export const isConsolidated = (record: NodeRecord): boolean => record.status === "ok" && record.reviews >= REVIEW_WEEKS;

/** Weak nodes are always due; an ok node is due a week after its last pass, until it has had all its passes. */
export function isDue(record: NodeRecord, today: string): boolean {
  if (record.status === "weak") return true;
  return record.reviews < REVIEW_WEEKS && daysBetween(record.last, today) >= WEEK_DAYS;
}

export interface ReviewSummary {
  marked: number;
  weak: number;
  due: string[];
  weakIds: string[];
  consolidated: number;
}

/** Counts over the nodes that still exist (`existing` filters out records of deleted nodes). */
export function summarize(review: TopicReview, today: string, existing?: ReadonlySet<string>): ReviewSummary {
  const summary: ReviewSummary = { marked: 0, weak: 0, due: [], weakIds: [], consolidated: 0 };
  for (const [id, record] of Object.entries(review)) {
    if (existing && !existing.has(id)) continue;
    summary.marked++;
    if (record.status === "weak") {
      summary.weak++;
      summary.weakIds.push(id);
    }
    if (isConsolidated(record)) summary.consolidated++;
    if (isDue(record, today)) summary.due.push(id);
  }
  return summary;
}

/* ---------- persistence ---------- */
const isMark = (value: unknown): value is Mark => value === "ok" || value === "weak";
const isDateKey = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

function parseRecord(value: unknown): NodeRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const { status, learned, last, reviews } = value as Record<string, unknown>;
  if (!isMark(status) || !isDateKey(learned) || !isDateKey(last)) return null;
  const count = typeof reviews === "number" && Number.isFinite(reviews) ? Math.max(0, Math.min(REVIEW_WEEKS, Math.floor(reviews))) : 0;
  return { status, learned, last, reviews: count };
}

function read(): Store {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
    const store: Store = {};
    for (const [topicId, nodes] of Object.entries(raw)) {
      if (typeof nodes !== "object" || nodes === null || Array.isArray(nodes)) continue;
      const topic: TopicReview = {};
      for (const [nodeId, value] of Object.entries(nodes)) {
        const record = parseRecord(value);
        if (record) topic[nodeId] = record;
      }
      store[topicId] = topic;
    }
    return store;
  } catch {
    return {};
  }
}

function write(store: Store): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export const loadReview = (topicId: string): TopicReview => read()[topicId] ?? {};

export function saveMark(topicId: string, nodeId: string, status: Mark, today: string = dateKey()): boolean {
  const store = read();
  const topic = (store[topicId] ??= {});
  topic[nodeId] = applyMark(topic[nodeId], status, today);
  return write(store);
}

/** Drop a topic's review state (the topic was deleted, or the user chose to start over). */
export function forgetReview(topicId: string): void {
  const store = read();
  if (!(topicId in store)) return;
  delete store[topicId];
  write(store);
}

/** A built-in topic that was turned into an ordinary one by an edit keeps its marks under the new id. */
export function moveReview(fromId: string, toId: string): void {
  const store = read();
  const topic = store[fromId];
  if (!topic) return;
  delete store[fromId];
  store[toId] = topic;
  write(store);
}
