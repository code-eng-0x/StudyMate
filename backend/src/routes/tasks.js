import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { dateOrNull, nonEmptyString, objectIdOrNull, optionalText, parseBody, validateId } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import Notification from "../models/Notification.js";
import Subject from "../models/Subject.js";
import Task from "../models/Task.js";

const router = Router();
const taskSchema = z.object({
  title: nonEmptyString(120).min(2),
  description: optionalText(1000),
  subjectId: objectIdOrNull,
  dueDate: dateOrNull,
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  status: z.enum(["pending", "completed"]).optional().default("pending")
}).strict();
const taskPatchSchema = taskSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "Provide at least one task field.");

router.use(authRequired);

router.get("/", asyncRoute(async (request, response) => {
  const query = { userId: request.user._id };
  if (request.query.status === "pending" || request.query.status === "completed") query.status = request.query.status;
  if (request.query.priority === "low" || request.query.priority === "medium" || request.query.priority === "high") query.priority = request.query.priority;
  const tasks = await Task.find(query).populate({ path: "subjectId", select: "name" }).sort({ dueDate: 1, createdAt: -1 }).lean();
  response.json({ tasks: tasks.map(withSubject) });
}));

router.post("/", asyncRoute(async (request, response) => {
  const data = parseBody(taskSchema, request.body);
  await assertOwnedSubject(data.subjectId, request.user._id);
  const task = await Task.create({ ...data, userId: request.user._id, completedAt: data.status === "completed" ? new Date() : null });
  const populated = await task.populate({ path: "subjectId", select: "name" });
  response.status(201).json({ task: withSubject(populated.toObject()) });
}));

router.patch("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(taskPatchSchema, request.body);
  if (Object.hasOwn(data, "subjectId")) await assertOwnedSubject(data.subjectId, request.user._id);
  const task = await Task.findOne({ _id: id, userId: request.user._id });
  if (!task) throw new HttpError(404, "Task not found.");
  const wasComplete = task.status === "completed";
  Object.assign(task, data);
  if (data.status === "completed" && !wasComplete) task.completedAt = new Date();
  if (data.status === "pending") task.completedAt = null;
  await task.save();
  if (Object.hasOwn(data, "dueDate") || data.status === "completed") {
    await Notification.deleteOne({ userId: request.user._id, sourceKey: `task:${task._id}:deadline` });
  }
  if (task.status === "completed" && !wasComplete) {
    await Notification.create({
      userId: request.user._id,
      title: "Task completed",
      message: `You checked off “${task.title}”. Nice work.`,
      type: "task",
      sourceKey: `task-completed:${task._id}:${task.completedAt.getTime()}`
    });
  }
  const populated = await task.populate({ path: "subjectId", select: "name" });
  response.json({ task: withSubject(populated.toObject()) });
}));

router.delete("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const task = await Task.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!task) throw new HttpError(404, "Task not found.");
  await Notification.deleteMany({ userId: request.user._id, sourceKey: { $regex: `^task:${id}:` } });
  response.status(204).end();
}));

function withSubject(task) {
  const { subjectId, ...rest } = task;
  return { ...rest, subjectId: subjectId?._id || null, subject: subjectId || null };
}

async function assertOwnedSubject(subjectId, userId) {
  if (!subjectId) return;
  const found = await Subject.exists({ _id: subjectId, userId });
  if (!found) throw new HttpError(400, "Selected subject is not available in your account.");
}

export default router;
