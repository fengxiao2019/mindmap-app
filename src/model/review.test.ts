import { describe, expect, it } from "vitest";
import { REVIEW_WEEKS, applyMark, dateKey, daysBetween, isConsolidated, isDue, summarize, type NodeRecord } from "./review";

const rec = (over: Partial<NodeRecord> = {}): NodeRecord => ({ status: "ok", learned: "2026-12-01", last: "2026-12-01", reviews: 0, ...over });

describe("review model", () => {
  it("counts calendar days", () => {
    expect(daysBetween("2026-12-01", "2026-12-08")).toBe(7);
    expect(daysBetween("2026-02-27", "2026-03-02")).toBe(3);
    expect(daysBetween("2026-12-05", "2026-12-05")).toBe(0);
  });

  it("starts a record on the first mark", () => {
    expect(applyMark(undefined, "weak", "2026-12-01")).toEqual({ status: "weak", learned: "2026-12-01", last: "2026-12-01", reviews: 0 });
  });

  it("counts a weekly pass only when an ok mark comes a week after the last one", () => {
    const early = applyMark(rec(), "ok", "2026-12-04");
    expect(early).toEqual(rec()); // same record: the weekly clock is untouched
    const week = applyMark(rec(), "ok", "2026-12-08");
    expect(week).toEqual(rec({ last: "2026-12-08", reviews: 1 }));
  });

  it("becomes consolidated after four weekly passes and never exceeds them", () => {
    let r = rec();
    for (let i = 1; i <= REVIEW_WEEKS + 2; i++) r = applyMark(r, "ok", dateKey(new Date(2026, 11, 1 + 7 * i)));
    expect(r.reviews).toBe(REVIEW_WEEKS);
    expect(isConsolidated(r)).toBe(true);
    expect(isDue(r, "2027-06-01")).toBe(false);
  });

  it("keeps weak nodes due until they are written out again", () => {
    const weak = applyMark(rec({ reviews: 2 }), "weak", "2026-12-10");
    expect(weak.reviews).toBe(2);
    expect(isDue(weak, "2026-12-10")).toBe(true);
    const fixed = applyMark(weak, "ok", "2026-12-10");
    expect(fixed.status).toBe("ok");
    expect(isDue(fixed, "2026-12-10")).toBe(false);
    expect(isDue(fixed, "2026-12-17")).toBe(true);
  });

  it("makes an ok node due a week after its last pass", () => {
    expect(isDue(rec(), "2026-12-07")).toBe(false);
    expect(isDue(rec(), "2026-12-08")).toBe(true);
  });

  it("summarises only nodes that still exist", () => {
    const review = { a: rec({ status: "weak" }), b: rec(), gone: rec({ status: "weak" }) };
    const s = summarize(review, "2026-12-08", new Set(["a", "b"]));
    expect(s).toEqual({ marked: 2, weak: 1, due: ["a", "b"], weakIds: ["a"], consolidated: 0 });
  });
});
