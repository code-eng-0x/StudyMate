import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../src/app.js";

test("health endpoint works and protected resources require authentication", async (context) => {
  const app = createApp({ clientOrigin: "http://localhost:5173", jwtSecret: "a-test-secret-long-enough-to-pass-configuration" });
  const server = app.listen(0);
  await once(server, "listening");
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const protectedResponse = await fetch(`${base}/api/tasks`);
  assert.equal(protectedResponse.status, 401);
  assert.equal((await protectedResponse.json()).message, "Please log in to continue.");
});

test("mutating browser requests reject untrusted origins", async (context) => {
  const app = createApp({ clientOrigin: "http://localhost:5173", jwtSecret: "a-test-secret-long-enough-to-pass-configuration" });
  const server = app.listen(0);
  await once(server, "listening");
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/logout`, {
    method: "POST",
    headers: { Origin: "https://untrusted.example" }
  });
  assert.equal(response.status, 403);
});
