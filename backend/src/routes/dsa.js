import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { nonEmptyString, parseBody, validateId } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import DSAProblem from "../models/DSAProblem.js";

const router = Router();
const problemSchema = z.object({
  name: nonEmptyString(140),
  platform: nonEmptyString(80),
  topic: nonEmptyString(80),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  dateSolved: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid solve date.").transform((value) => new Date(`${value}T12:00:00.000Z`)),
  notes: z.string().trim().max(1000).optional().default(""),
  referenceUrl: z.string().trim().max(500).optional().default("").refine((value) => !value || /^https?:\/\//i.test(value), "Reference must be an HTTP or HTTPS URL.")
}).strict();

router.use(authRequired);

router.get("/", asyncRoute(async (request, response) => {
  const problems = await DSAProblem.find({ userId: request.user._id }).sort({ dateSolved: -1, createdAt: -1 }).lean();
  response.json({ problems });
}));

router.post("/", asyncRoute(async (request, response) => {
  const data = parseBody(problemSchema, request.body);
  if (Number.isNaN(data.dateSolved.getTime())) throw new HttpError(400, "Enter a valid solve date.");
  const problem = await DSAProblem.create({ ...data, userId: request.user._id });
  response.status(201).json({ problem });
}));

router.delete("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const problem = await DSAProblem.findOneAndDelete({ _id: id, userId: request.user._id });
  if (!problem) throw new HttpError(404, "Problem not found.");
  response.status(204).end();
}));

export default router;
