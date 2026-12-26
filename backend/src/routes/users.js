import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcrypt";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { parseBody } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import User from "../models/User.js";
import { publicUser } from "./auth.js";

const router = Router();
const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  branch: z.string().trim().max(80).optional(),
  college: z.string().trim().max(120).optional(),
  semester: z.number().int().min(1).max(8).optional(),
  section: z.string().trim().max(40).optional()
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one profile field.");
const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128)
}).strict();

router.use(authRequired);

router.get("/me", (request, response) => response.json({ user: publicUser(request.user) }));

router.patch("/me", asyncRoute(async (request, response) => {
  const fields = parseBody(profileSchema, request.body);
  Object.assign(request.user, fields);
  await request.user.save();
  response.json({ user: publicUser(request.user) });
}));

router.patch("/me/password", asyncRoute(async (request, response) => {
  const { currentPassword, newPassword } = parseBody(passwordSchema, request.body);
  const user = await User.findById(request.user._id).select("+password");
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Current password is incorrect.");
  }
  user.password = newPassword;
  await user.save();
  response.json({ message: "Password updated successfully." });
}));

export default router;
