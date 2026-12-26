import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { attachRealtime } from "./lib/realtime.js";

const { PORT = "5000", MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN = "http://localhost:5173" } = process.env;

async function startServer() {
  if (!MONGODB_URI?.trim()) {
    console.error("StudyMate startup failed: MONGODB_URI is missing. Set it in backend/.env to a reachable MongoDB database.");
    process.exitCode = 1;
    return;
  }

  if (!JWT_SECRET || JWT_SECRET.trim().length < 32) {
    console.error("StudyMate startup failed: JWT_SECRET must be set in backend/.env to a random value of at least 32 characters.");
    process.exitCode = 1;
    return;
  }

  try {
    await connectDatabase(MONGODB_URI);
  } catch (error) {
    const detail = safeMongoErrorDetails(error);
    console.error(`StudyMate startup failed: could not connect to MongoDB${detail ? ` (${detail})` : ""}. Check MONGODB_URI, Atlas network access, and database credentials.`);
    process.exitCode = 1;
    return;
  }

  const app = createApp({ clientOrigin: CLIENT_ORIGIN, jwtSecret: JWT_SECRET, production: process.env.NODE_ENV === "production" });
  const server = createServer(app);
  app.locals.io = attachRealtime(server, { clientOrigin: CLIENT_ORIGIN, jwtSecret: JWT_SECRET });
  server.listen(Number(PORT), () => {
    console.info(`StudyMate API listening on port ${PORT}`);
  });
}

function safeMongoErrorDetails(initialError) {
  const queue = [initialError];
  const seen = new Set();
  const details = new Set();

  while (queue.length && seen.size < 10) {
    const error = queue.shift();
    if (!error || typeof error !== "object" || seen.has(error)) continue;
    seen.add(error);

    if (typeof error.name === "string") details.add(error.name);
    if (typeof error.code === "string" || typeof error.code === "number") details.add(error.code);
    if (["connect", "querySrv", "getaddrinfo"].includes(error.syscall)) details.add(error.syscall);
    if (error.cause) queue.push(error.cause);
    for (const server of error.reason?.servers?.values?.() ?? []) {
      if (server.error) queue.push(server.error);
    }
  }

  return [...details].join(" / ");
}

await startServer();
