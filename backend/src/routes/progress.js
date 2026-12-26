import { Router } from "express";
import { z } from "zod";
import { asyncRoute } from "../lib/errors.js";
import { calculatePercent } from "../lib/progress.js";
import { authRequired } from "../middleware/auth.js";
import DSAProblem from "../models/DSAProblem.js";
import Skill from "../models/Skill.js";
import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Unit from "../models/Unit.js";

const router = Router();
const dashboardQuery = z.object({
  dayStart: z.string().datetime({ offset: true }).optional(),
  dayEnd: z.string().datetime({ offset: true }).optional()
});

router.use(authRequired);

router.get("/dashboard", asyncRoute(async (request, response) => {
  const query = dashboardQuery.safeParse(request.query);
  const now = new Date();
  const start = query.success && query.data.dayStart ? new Date(query.data.dayStart) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = query.success && query.data.dayEnd ? new Date(query.data.dayEnd) : new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const weekStart = new Date(now);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  weekStart.setUTCHours(0, 0, 0, 0);

  const userId = request.user._id;
  const [subjects, units, tasks, todayTasks, weeklyDone, skills, dsaSolved] = await Promise.all([
    Subject.find({ userId }).sort({ name: 1 }).lean(),
    Unit.find({ userId }).lean(),
    Task.find({ userId }).lean(),
    Task.find({ userId, dueDate: { $gte: start, $lt: end } }).populate({ path: "subjectId", select: "name" }).sort({ dueDate: 1 }).lean(),
    Task.find({ userId, status: "completed", completedAt: { $gte: weekStart } }).select("completedAt").lean(),
    Skill.find({ userId }).select("progress status").lean(),
    DSAProblem.countDocuments({ userId })
  ]);
  const unitsBySubject = groupBy(units, (unit) => String(unit.subjectId));
  const completedUnits = units.filter((unit) => unit.completed).length;
  const totalUnits = units.length;
  const completedTasks = tasks.filter((task) => task.status === "completed").length;
  const activity = weeklyActivity(weeklyDone, now);
  const subjectSummaries = subjects.map((subject) => {
    const subjectUnits = unitsBySubject.get(String(subject._id)) || [];
    const done = subjectUnits.filter((unit) => unit.completed).length;
    return { _id: subject._id, name: subject.name, progress: calculatePercent(done, subjectUnits.length), completedUnits: done, totalUnits: subjectUnits.length };
  });

  response.json({
    metrics: {
      syllabusProgress: calculatePercent(completedUnits, totalUnits),
      completedUnits,
      totalUnits,
      completedTasks,
      totalTasks: tasks.length,
      taskProgress: calculatePercent(completedTasks, tasks.length),
      dsaSolved,
      skillsInProgress: skills.filter((skill) => skill.status !== "comfortable").length,
      weeklyTasksCompleted: weeklyDone.length
    },
    subjects: subjectSummaries,
    todayTasks: todayTasks.map((task) => ({ ...task, subject: task.subjectId || null, subjectId: task.subjectId?._id || null })),
    activity
  });
}));

router.get("/analytics", asyncRoute(async (request, response) => {
  const userId = request.user._id;
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  weekStart.setUTCHours(0, 0, 0, 0);
  const [subjects, units, tasks, skills, dsaProblems, weeklyDone] = await Promise.all([
    Subject.find({ userId }).sort({ name: 1 }).lean(),
    Unit.find({ userId }).lean(),
    Task.find({ userId }).select("status completedAt").lean(),
    Skill.find({ userId }).select("name progress status").sort({ name: 1 }).lean(),
    DSAProblem.find({ userId }).select("topic").lean(),
    Task.find({ userId, status: "completed", completedAt: { $gte: weekStart } }).select("completedAt").lean()
  ]);
  const unitsBySubject = groupBy(units, (unit) => String(unit.subjectId));
  const doneUnits = units.filter((unit) => unit.completed).length;
  const doneTasks = tasks.filter((task) => task.status === "completed").length;
  const topicCounts = new Map();
  for (const problem of dsaProblems) topicCounts.set(problem.topic, (topicCounts.get(problem.topic) || 0) + 1);
  response.json({
    overall: {
      syllabusProgress: calculatePercent(doneUnits, units.length),
      completedUnits: doneUnits,
      totalUnits: units.length,
      completedTasks: doneTasks,
      totalTasks: tasks.length,
      dsaSolved: dsaProblems.length,
      topicsPracticed: topicCounts.size,
      skillsCount: skills.length,
      skillsAverage: skills.length ? Math.round(skills.reduce((sum, skill) => sum + skill.progress, 0) / skills.length) : 0,
      subjectsCount: subjects.length
    },
    syllabus: subjects.map((subject) => {
      const entries = unitsBySubject.get(String(subject._id)) || [];
      const complete = entries.filter((unit) => unit.completed).length;
      return { _id: subject._id, name: subject.name, completedUnits: complete, totalUnits: entries.length, progress: calculatePercent(complete, entries.length) };
    }),
    weeklyActivity: weeklyActivity(weeklyDone, now),
    skills,
    dsa: [...topicCounts].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count)
  });
}));

function groupBy(items, keyFn) {
  const result = new Map();
  for (const item of items) {
    const key = keyFn(item);
    result.set(key, [...(result.get(key) || []), item]);
  }
  return result;
}

function weeklyActivity(completedTasks, today) {
  const counts = new Map();
  for (const task of completedTasks) {
    if (!task.completedAt) continue;
    const key = task.completedAt.toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return { date: key, day: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(date), count: counts.get(key) || 0 };
  });
}

export default router;
