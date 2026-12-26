import test from "node:test";
import assert from "node:assert/strict";
import { cohortKeyFor } from "../src/lib/cohort.js";
import { requireApprovedTeacher, requireRole } from "../src/middleware/roles.js";

test("cohort identity normalizes names but keeps semester and section isolated", () => {
  const first = cohortKeyFor({ college: "North College", branch: "CSE", semester: 3, section: "A" });
  assert.equal(first, cohortKeyFor({ college: " north   college ", branch: "cse", semester: 3, section: "a" }));
  assert.notEqual(first, cohortKeyFor({ college: "North College", branch: "CSE", semester: 3, section: "B" }));
  assert.notEqual(first, cohortKeyFor({ college: "North College", branch: "CSE", semester: 4, section: "A" }));
});

test("teacher routes require approved teacher role rather than profile fields", () => {
  const errors = [];
  requireRole("teacher")({ user: { role: "student", teacherStatus: "approved" } }, {}, (error) => errors.push(error));
  requireApprovedTeacher({ user: { role: "teacher", teacherStatus: "pending" } }, {}, (error) => errors.push(error));
  assert.equal(errors.length, 2);
  assert.deepEqual(errors.map((error) => error.status), [403, 403]);
});
