import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { dateOrNull, parseBody } from "../src/lib/validation.js";
import { HttpError } from "../src/lib/errors.js";

test("request validation rejects unknown fields instead of persisting them", () => {
  assert.throws(
    () => parseBody(z.object({ title: z.string() }).strict(), { title: "Study", userId: "attacker-controlled" }),
    (error) => error instanceof HttpError && error.status === 400
  );
});

test("optional due dates accept an ISO timestamp or an explicit null", () => {
  const parsedDate = dateOrNull.parse("2026-12-25T10:00:00.000Z");
  assert.equal(parsedDate.toISOString(), "2026-12-25T10:00:00.000Z");
  assert.equal(dateOrNull.parse(null), null);
});
