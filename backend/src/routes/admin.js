import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { parseBody, timeSchema, validateId } from "../lib/validation.js";
import { cohortKeyFor, cohortSchema } from "../lib/cohort.js";
import { authRequired } from "../middleware/auth.js";
import { requireRole } from "../middleware/roles.js";
import SharedClass from "../models/SharedClass.js";
import User from "../models/User.js";
import { hasTimeOverlap } from "../lib/progress.js";

const router = Router();
const classSchema = cohortSchema.extend({
  subject: z.string().trim().min(2).max(100),
  facultyName: z.string().trim().min(2).max(100),
  room: z.string().trim().max(100).optional().default(""),
  day: z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]),
  startTime: timeSchema,
  endTime: timeSchema,
  teacherId: z.string().regex(/^[a-f\d]{24}$/i)
}).strict().refine((value) => value.startTime < value.endTime, { message: "Class end time must be after its start time.", path: ["endTime"] });

router.use(authRequired, requireRole("admin"));

router.get("/teachers", asyncRoute(async (_request, response) => {
  const users = await User.find({
    $or: [{ teacherStatus: "pending" }, { role: "teacher", teacherStatus: "approved" }]
  }).select("name email role teacherStatus college branch semester section").sort({ name: 1 }).lean();
  response.json({
    pending: users.filter((user) => user.teacherStatus === "pending"),
    approved: users.filter((user) => user.role === "teacher" && user.teacherStatus === "approved")
  });
}));

router.patch("/teachers/:id/approval", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const { approved } = parseBody(z.object({ approved: z.boolean() }).strict(), request.body);
  const teacher = await User.findOne({ _id: id, role: "student", teacherStatus: "pending" });
  if (!teacher) throw new HttpError(404, "Pending Teacher Mode request not found.");
  teacher.role = approved ? "teacher" : "student";
  teacher.teacherStatus = approved ? "approved" : "rejected";
  await teacher.save();
  response.json({ teacher: { _id: teacher._id, name: teacher.name, email: teacher.email, role: teacher.role, teacherStatus: teacher.teacherStatus } });
}));

router.get("/classes", asyncRoute(async (request, response) => {
  const classes = await SharedClass.find().populate("teacherId", "name email").sort({ college: 1, branch: 1, semester: 1, day: 1, startTime: 1 }).lean();
  response.json({ classes });
}));

router.post("/classes", asyncRoute(async (request, response) => {
  const data = parseBody(classSchema, request.body);
  await assertApprovedTeacher(data.teacherId);
  const cohortKey = cohortKeyFor(data);
  const entry = { ...data, cohortKey };
  await assertNoOverlap(cohortKey, entry);
  const sharedClass = await SharedClass.create(entry);
  response.status(201).json({ sharedClass });
}));

router.patch("/classes/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(classSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "Provide at least one class field."), request.body);
  const existing = await SharedClass.findById(id);
  if (!existing) throw new HttpError(404, "Shared class not found.");
  const updated = { ...existing.toObject(), ...data };
  await assertApprovedTeacher(updated.teacherId);
  if (updated.startTime >= updated.endTime) throw new HttpError(400, "Class end time must be after its start time.");
  const cohortKey = cohortKeyFor(updated);
  await assertNoOverlap(cohortKey, updated, id);
  Object.assign(existing, data, { cohortKey, status: "scheduled", revisedDay: null, revisedStartTime: null, revisedEndTime: null });
  await existing.save();
  response.json({ sharedClass: existing });
}));

router.delete("/classes/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const sharedClass = await SharedClass.findByIdAndDelete(id);
  if (!sharedClass) throw new HttpError(404, "Shared class not found.");
  response.status(204).end();
}));

async function assertApprovedTeacher(teacherId) {
  if (!await User.exists({ _id: teacherId, role: "teacher", teacherStatus: "approved" })) {
    throw new HttpError(400, "Assign this class to an administrator-approved teacher.");
  }
}

async function assertNoOverlap(cohortKey, candidate, excludedId) {
  const entries = await SharedClass.find({ cohortKey }).select("_id day startTime endTime status revisedDay revisedStartTime revisedEndTime").lean();
  const effectiveEntries = entries.map((entry) => ({
    ...entry,
    day: entry.revisedDay || entry.day,
    startTime: entry.revisedStartTime || entry.startTime,
    endTime: entry.revisedEndTime || entry.endTime
  }));
  if (hasTimeOverlap(effectiveEntries, candidate, excludedId)) throw new HttpError(409, "This shared class overlaps another class in the same cohort.");
}

export default router;
