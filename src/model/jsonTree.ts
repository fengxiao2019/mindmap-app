import { t } from "../i18n";
import type { Topic } from "../types";
import { LIMITS, normalizeTopic } from "./topic";

/**
 * Turn any JSON value into a mind-map document, in the spirit of JSON Crack:
 *  - an object key becomes a node titled by the key; a nested object / array becomes its children
 *  - a primitive property (string, number, boolean, null) becomes a leaf node: the key is its title, the value its subtitle
 *  - array items become child nodes: primitives are titled by their value, objects by a name-like field
 *    (`title`, `name`, …) or `[index]`
 * The result goes through `normalizeTopic`, so the usual limits (nodes, depth) still apply; anything
 * nested deeper than the depth limit is kept as JSON text in the node's detail instead of being lost.
 */

type Json = Record<string, unknown>;
type Raw = { title: string; detail?: string; children?: Raw[] };

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isContainer = (value: unknown): value is Json | unknown[] => typeof value === "object" && value !== null;
const isEmptyContainer = (value: unknown): boolean => (Array.isArray(value) ? value.length === 0 : isObject(value) && Object.keys(value).length === 0);

const TITLE_KEYS = ["title", "name", "label", "text", "id", "key"];
const MAX_TITLE = 80;
const MAX_DETAIL = 2000;

/** True for the app's own format (`{ tree }`, a bare `{ title, children }` tree, or an explicit `format`). */
export function isNativeDocument(raw: unknown): boolean {
  return isObject(raw) && (raw.format === "mindmap" || "tree" in raw || "children" in raw);
}

function scalarText(value: unknown): string {
  if (typeof value === "string") return value.trim() || '""';
  if (value === null) return "null";
  if (isContainer(value)) return Array.isArray(value) ? "[]" : "{}";
  return String(value);
}

/** Short text for a node title; the full text moves to the detail when it had to be cut. */
function titled(full: string): { title: string; detail?: string } {
  const flat = full.replace(/\s+/g, " ").trim() || t("json.empty");
  if (flat.length <= MAX_TITLE) return { title: flat };
  return { title: `${flat.slice(0, MAX_TITLE - 1)}…`, detail: full.trim().slice(0, MAX_DETAIL) };
}

const NAMEISH = /(name|title|label|code|event|id)$/i;
const hasText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

/**
 * The key whose string value names an object that sits in an array: a well-known name field first
 * (`title`, `name`, …), then any string property that looks like one (`promoCode`, `orderId`, `event`, …).
 */
function nameKey(obj: Json): string | undefined {
  return TITLE_KEYS.find(key => hasText(obj[key])) ?? Object.keys(obj).find(key => NAMEISH.test(key) && hasText(obj[key]));
}

function jsonText(value: unknown): string {
  const text = JSON.stringify(value, null, 2) ?? "";
  return text.length > MAX_DETAIL ? `${text.slice(0, MAX_DETAIL)}…` : text;
}

function convert(value: unknown, label: string, depth: number, skipKey?: string): Raw {
  const node: Raw = { ...titled(label) };
  if (!isContainer(value)) {
    node.detail = scalarText(value);
    return node;
  }
  // Too deep for the node limit: keep what's below as readable JSON text.
  if (depth >= LIMITS.depth) {
    node.detail = jsonText(value);
    return node;
  }

  const children: Raw[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      if (isObject(item)) {
        const key = nameKey(item);
        children.push(convert(item, key ? (item[key] as string) : `[${i}]`, depth + 1, key));
      } else if (Array.isArray(item)) {
        children.push(convert(item, `[${i}]`, depth + 1));
      } else {
        children.push(titled(scalarText(item)));
      }
    });
  } else {
    for (const [key, item] of Object.entries(value)) {
      if (key === skipKey) continue;
      if (isContainer(item) && !isEmptyContainer(item)) children.push(convert(item, key, depth + 1));
      else children.push({ ...titled(key), detail: scalarText(item).slice(0, MAX_DETAIL) }); // plain property: key as title, value as subtitle
    }
  }
  if (children.length) node.children = children;
  return node;
}

/** Convert an arbitrary JSON value into a document `normalizeTopic` accepts. `name` is the file name, used for an unnamed root. */
export function jsonToDocument(raw: unknown, name: string): unknown {
  const base = name.replace(/\.[^.]+$/, "").trim() || t("json.root");
  const key = isObject(raw) ? ((["title", "name"] as const).find(k => hasText(raw[k]))) : undefined; // the root is only named by an explicit title / name
  const title = key ? (raw as Json)[key] as string : base;
  const root = convert(raw, title, 0, key);
  return { title: root.title, tree: root };
}

/** Import entry point: the app's own format is validated strictly; any other JSON is converted to a tree first. */
export function importDocument(raw: unknown, fileName: string): Topic {
  return normalizeTopic(isNativeDocument(raw) ? raw : jsonToDocument(raw, fileName));
}
