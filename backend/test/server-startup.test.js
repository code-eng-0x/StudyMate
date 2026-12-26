import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const backendDirectory = fileURLToPath(new URL("../", import.meta.url));
const jwtSecret = "a-test-secret-long-enough-to-pass-configuration";

function runServer(overrides) {
  return spawnSync(process.execPath, ["src/server.js"], {
    cwd: backendDirectory,
    encoding: "utf8",
    timeout: 10000,
    env: { ...process.env, JWT_SECRET: jwtSecret, ...overrides }
  });
}

test("startup logs a helpful error when MONGODB_URI is missing", () => {
  const result = runServer({ MONGODB_URI: "" });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /MONGODB_URI is missing/);
  assert.doesNotMatch(result.stderr, /MongooseServerSelectionError/);
});

test("startup logs a helpful error when MongoDB is unreachable", () => {
  const result = runServer({ MONGODB_URI: "mongodb://127.0.0.1:1/studymate" });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /could not connect to MongoDB/);
  assert.match(result.stderr, /MongooseServerSelectionError/);
  assert.match(result.stderr, /ECONNREFUSED/);
  assert.match(result.stderr, /connect/);
  assert.match(result.stderr, /Check MONGODB_URI, Atlas network access, and database credentials/);
  assert.doesNotMatch(result.stderr, /mongodb:\/\/127\.0\.0\.1:1/);
});
