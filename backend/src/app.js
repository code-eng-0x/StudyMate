import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import helmet from "helmet";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import subjectsRouter from "./routes/subjects.js";
import tasksRouter from "./routes/tasks.js";
import skillsRouter from "./routes/skills.js";
import dsaRouter from "./routes/dsa.js";
import progressRouter from "./routes/progress.js";
import notificationsRouter from "./routes/notifications.js";
import adminRouter from "./routes/admin.js";
import teacherRouter from "./routes/teacher.js";

export function createApp({ clientOrigin, jwtSecret, production = false }) {
  const app = express();

  app.disable("x-powered-by");
  app.locals.jwtSecret = jwtSecret;
  app.locals.production = production;
  app.use(helmet());
  app.use(cors({
    origin: clientOrigin,
    credentials: true
  }));
  app.use((request, response, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      const origin = request.get("origin");
      if (origin && origin !== clientOrigin) {
        return response.status(403).json({ message: "Request origin is not allowed." });
      }
    }
    next();
  });
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use("/api", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false
  }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/subjects", subjectsRouter);
  app.use("/api/tasks", tasksRouter);
  app.use("/api/skills", skillsRouter);
  app.use("/api/dsa", dsaRouter);
  app.use("/api/progress", progressRouter);
  app.use("/api/notifications", notificationsRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/teacher", teacherRouter);

  app.use("/api", (_request, response) => response.status(404).json({ message: "API endpoint not found." }));
  app.use((error, _request, response, _next) => {
    if (error.code === 11000) return response.status(409).json({ message: "That record already exists." });
    if (error.name === "ValidationError" || error.name === "CastError") {
      return response.status(400).json({ message: "Please check the information you entered." });
    }
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) console.error("StudyMate API error:", error);
    response.status(status).json({
      message: status >= 500 ? "The server could not complete this request. Please try again." : error.message
    });
  });

  return app;
}
