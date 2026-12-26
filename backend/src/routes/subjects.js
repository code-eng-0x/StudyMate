import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { nonEmptyString, parseBody, validateId } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import Subject from "../models/Subject.js";
import Unit from "../models/Unit.js";
import Topic from "../models/Topic.js";
import Task from "../models/Task.js";

const router = Router();
const subjectSchema = z.object({
  name: nonEmptyString(100).min(2),
  code: z.string().trim().max(20).optional().default(""),
  semester: z.number().int().min(1).max(8).default(1),
  branch: z.string().trim().max(80).optional().default(""),
  color: z.enum(["blue", "violet", "green", "amber"]).optional().default("blue")
}).strict();
const subjectPatchSchema = subjectSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "Provide at least one subject field.");
const unitSchema = z.object({
  title: nonEmptyString(100),
  description: z.string().trim().max(500).optional().default(""),
  order: z.number().int().min(0).optional().default(0)
}).strict();
const unitPatchSchema = unitSchema.partial().extend({ completed: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one unit field.");
const topicSchema = z.object({ title: nonEmptyString(120) }).strict();
const topicPatchSchema = topicSchema.partial().extend({ completed: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one topic field.");

router.use(authRequired);

router.get("/", asyncRoute(async (request, response) => {
  const userId = request.user._id;
  const subjects = await Subject.find({ userId }).sort({ semester: 1, name: 1 }).lean();
  const subjectIds = subjects.map((subject) => subject._id);
  const units = await Unit.find({ userId, subjectId: { $in: subjectIds } }).sort({ order: 1, createdAt: 1 }).lean();
  const unitIds = units.map((unit) => unit._id);
  const topics = await Topic.find({ userId, unitId: { $in: unitIds } }).sort({ createdAt: 1 }).lean();
  const topicsByUnit = new Map();
  for (const topic of topics) {
    const key = String(topic.unitId);
    topicsByUnit.set(key, [...(topicsByUnit.get(key) || []), topic]);
  }
  const unitsBySubject = new Map();
  for (const unit of units) {
    const key = String(unit.subjectId);
    unitsBySubject.set(key, [...(unitsBySubject.get(key) || []), { ...unit, topics: topicsByUnit.get(String(unit._id)) || [] }]);
  }
  response.json({ subjects: subjects.map((subject) => ({ ...subject, units: unitsBySubject.get(String(subject._id)) || [] })) });
}));

router.post("/", asyncRoute(async (request, response) => {
  const data = parseBody(subjectSchema, request.body);
  const subject = await Subject.create({ ...data, userId: request.user._id });
  response.status(201).json({ subject: { ...subject.toObject(), units: [] } });
}));

router.patch("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(subjectPatchSchema, request.body);
  const subject = await Subject.findOneAndUpdate({ _id: id, userId: request.user._id }, data, { new: true, runValidators: true });
  if (!subject) throw new HttpError(404, "Subject not found.");
  response.json({ subject });
}));

router.delete("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const subject = await Subject.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!subject) throw new HttpError(404, "Subject not found.");
  await Promise.all([
    Topic.deleteMany({ subjectId: id, userId: request.user._id }),
    Unit.deleteMany({ subjectId: id, userId: request.user._id }),
    Task.updateMany({ subjectId: id, userId: request.user._id }, { $set: { subjectId: null } })
  ]);
  response.status(204).end();
}));

router.post("/:subjectId/units", asyncRoute(async (request, response) => {
  const subjectId = validateId(request.params.subjectId);
  const subject = await Subject.exists({ _id: subjectId, userId: request.user._id });
  if (!subject) throw new HttpError(404, "Subject not found.");
  const data = parseBody(unitSchema, request.body);
  const unit = await Unit.create({ ...data, subjectId, userId: request.user._id });
  response.status(201).json({ unit: { ...unit.toObject(), topics: [] } });
}));

router.patch("/units/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(unitPatchSchema, request.body);
  const unit = await Unit.findOneAndUpdate({ _id: id, userId: request.user._id }, data, { new: true, runValidators: true });
  if (!unit) throw new HttpError(404, "Unit not found.");
  response.json({ unit });
}));

router.delete("/units/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const unit = await Unit.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!unit) throw new HttpError(404, "Unit not found.");
  await Topic.deleteMany({ unitId: id, userId: request.user._id });
  response.status(204).end();
}));

router.post("/units/:unitId/topics", asyncRoute(async (request, response) => {
  const unitId = validateId(request.params.unitId);
  const unit = await Unit.findOne({ _id: unitId, userId: request.user._id });
  if (!unit) throw new HttpError(404, "Unit not found.");
  const data = parseBody(topicSchema, request.body);
  const topic = await Topic.create({ ...data, userId: request.user._id, subjectId: unit.subjectId, unitId });
  response.status(201).json({ topic });
}));

router.patch("/topics/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(topicPatchSchema, request.body);
  const topic = await Topic.findOneAndUpdate({ _id: id, userId: request.user._id }, data, { new: true, runValidators: true });
  if (!topic) throw new HttpError(404, "Topic not found.");
  response.json({ topic });
}));

router.delete("/topics/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const topic = await Topic.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!topic) throw new HttpError(404, "Topic not found.");
  response.status(204).end();
}));

export default router;
