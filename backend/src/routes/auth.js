import { Router } from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { parseBody } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import User from "../models/User.js";

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  branch: z.string().trim().max(80).optional().default(""),
  college: z.string().trim().max(120).optional().default(""),
  semester: z.number().int().min(1).max(8).default(1),
  section: z.string().trim().max(40).optional().default("")
}).strict();
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
}).strict();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait a few minutes and try again." }
});

router.post("/register", loginLimiter, asyncRoute(async (request, response) => {
  const data = parseBody(registerSchema, request.body);
  const existing = await User.exists({ email: data.email.toLowerCase() });
  if (existing) throw new HttpError(409, "An account with that email already exists.");
  const user = await User.create({ ...data, email: data.email.toLowerCase() });
  setAuthCookie(response, request, user._id.toString());
  response.status(201).json({ user: publicUser(user) });
}));

router.post("/login", loginLimiter, asyncRoute(async (request, response) => {
  const data = parseBody(loginSchema, request.body);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(data.password))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  setAuthCookie(response, request, user._id.toString());
  response.json({ user: publicUser(user) });
}));

router.post("/logout", (_request, response) => {
  clearAuthCookie(response, _request);
  response.status(204).end();
});

router.get("/me", authRequired, (request, response) => {
  response.json({ user: publicUser(request.user) });
});

router.post("/teacher-request", authRequired, asyncRoute(async (request, response) => {
  parseBody(z.object({}).strict(), request.body);
  if (request.user.role !== "student") throw new HttpError(409, "Only student accounts can request Teacher Mode.");
  if (request.user.teacherStatus === "pending") throw new HttpError(409, "Your Teacher Mode request is already awaiting review.");
  request.user.teacherStatus = "pending";
  await request.user.save();
  response.json({ teacherStatus: request.user.teacherStatus });
}));

function setAuthCookie(response, request, userId) {
  const token = jwt.sign({}, request.app.locals.jwtSecret, { subject: userId, expiresIn: "7d" });
  response.cookie("studymate_token", token, {
    httpOnly: true,
    secure: request.app.locals.production,
    sameSite: request.app.locals.production ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

function clearAuthCookie(response, request) {
  response.clearCookie("studymate_token", {
    httpOnly: true,
    secure: request.app.locals.production,
    sameSite: request.app.locals.production ? "none" : "lax",
    path: "/"
  });
}

export function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    branch: user.branch,
    college: user.college,
    semester: user.semester,
    section: user.section,
    role: user.role,
    teacherStatus: user.teacherStatus
  };
}

export default router;
