import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { nonEmptyString, parseBody, validateId } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import Skill from "../models/Skill.js";

const router = Router();
const skillSchema = z.object({
  name: nonEmptyString(100).min(2),
  progress: z.number().int().min(0).max(100).optional().default(0),
  status: z.enum(["not-started", "learning", "practicing", "comfortable"]).optional().default("learning"),
  goal: z.string().trim().max(500).optional().default("")
}).strict();
const skillPatchSchema = skillSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "Provide at least one skill field.");

router.use(authRequired);

router.get("/", asyncRoute(async (request, response) => {
  const skills = await Skill.find({ userId: request.user._id }).sort({ updatedAt: -1 }).lean();
  response.json({ skills });
}));

router.post("/", asyncRoute(async (request, response) => {
  const data = parseBody(skillSchema, request.body);
  if (await duplicateName(data.name, request.user._id)) throw new HttpError(409, "That skill already exists in your list.");
  const skill = await Skill.create({ ...data, userId: request.user._id });
  response.status(201).json({ skill });
}));

router.patch("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(skillPatchSchema, request.body);
  if (data.name && await duplicateName(data.name, request.user._id, id)) throw new HttpError(409, "That skill already exists in your list.");
  const skill = await Skill.findOneAndUpdate({ _id: id, userId: request.user._id }, data, { new: true, runValidators: true });
  if (!skill) throw new HttpError(404, "Skill not found.");
  response.json({ skill });
}));

router.delete("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const skill = await Skill.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!skill) throw new HttpError(404, "Skill not found.");
  response.status(204).end();
}));

async function duplicateName(name, userId, excludedId) {
  const query = { userId, name: new RegExp(`^${escapeRegex(name)}$`, "i") };
  if (excludedId) query._id = { $ne: excludedId };
  return Boolean(await Skill.exists(query));
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default router;
