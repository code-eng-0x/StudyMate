import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { authRequired } from "../middleware/auth.js";
import Notification from "../models/Notification.js";
import Task from "../models/Task.js";
import { validateId } from "../lib/validation.js";

const router = Router();
const readSchema = z.object({ read: z.boolean() }).strict();

router.use(authRequired);

router.get("/", asyncRoute(async (request, response) => {
  const now = new Date();
  const userId = request.user._id;
  const [dueTasks, activeTasks] = await Promise.all([
    Task.find({ userId, status: "pending", dueDate: { $lt: new Date(now.getTime() + 24 * 60 * 60 * 1000) } }).select("_id title dueDate").lean(),
    Task.find({ userId, status: "pending" }).select("_id").lean()
  ]);
  const activeTaskKeys = activeTasks.map((task) => `task:${task._id}:deadline`);
  await Notification.deleteMany({
    userId,
    type: { $in: ["deadline", "overdue"] },
    sourceKey: { $nin: activeTaskKeys }
  });

  for (const task of dueTasks) {
    const overdue = task.dueDate < now;
    await Notification.updateOne(
      { userId, sourceKey: `task:${task._id}:deadline` },
      {
        $set: { title: overdue ? "Task is overdue" : "Deadline coming up", message: overdue ? `“${task.title}” is past its due date.` : `“${task.title}” is due within the next 24 hours.`, type: overdue ? "overdue" : "deadline" },
        $setOnInsert: { userId, sourceKey: `task:${task._id}:deadline`, read: false }
      },
      { upsert: true }
    );
  }

  await Notification.deleteMany({ userId, type: "class" });

  const notifications = await Notification.find({ userId }).sort({ read: 1, createdAt: -1 }).limit(30).lean();
  response.json({ notifications });
}));

router.patch("/:id", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const parsed = readSchema.safeParse(request.body);
  if (!parsed.success) throw new HttpError(400, "Provide a valid read status.");
  const notification = await Notification.findOneAndUpdate({ _id: id, userId: request.user._id }, parsed.data, { new: true, runValidators: true });
  if (!notification) throw new HttpError(404, "Notification not found.");
  response.json({ notification });
}));

export default router;
