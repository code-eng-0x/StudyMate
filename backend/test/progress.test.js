import test from "node:test";
import assert from "node:assert/strict";
import { calculatePercent, hasTimeOverlap, summarizeUnits } from "../src/lib/progress.js";

test("syllabus progress counts only completed units and rounds to a percent", () => {
  const summary = summarizeUnits([{ completed: true }, { completed: true }, { completed: false }, { completed: false }, { completed: false }, { completed: false }]);
  assert.deepEqual(summary, { totalUnits: 6, completedUnits: 2, progress: 33 });
});

test("empty progress is zero rather than NaN", () => {
  assert.equal(calculatePercent(0, 0), 0);
  assert.deepEqual(summarizeUnits([]), { totalUnits: 0, completedUnits: 0, progress: 0 });
});

test("class schedule overlap catches intersecting entries, but allows adjacent classes", () => {
  const entries = [
    { _id: "a", day: "Monday", startTime: "09:00", endTime: "10:00" },
    { _id: "b", day: "Monday", startTime: "10:00", endTime: "11:00" }
  ];
  assert.equal(hasTimeOverlap(entries, { day: "Monday", startTime: "09:45", endTime: "10:15" }), true);
  assert.equal(hasTimeOverlap(entries, { day: "Monday", startTime: "11:00", endTime: "12:00" }), false);
  assert.equal(hasTimeOverlap(entries, { day: "Tuesday", startTime: "09:30", endTime: "10:30" }), false);
  assert.equal(hasTimeOverlap(entries, { day: "Monday", startTime: "09:15", endTime: "09:45" }, "a"), false);
});
