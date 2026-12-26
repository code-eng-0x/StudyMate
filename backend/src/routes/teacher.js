import { Router } from "express";
import { z } from "zod";
import { asyncRoute, HttpError } from "../lib/errors.js";
import { parseBody, timeSchema, validateId } from "../lib/validation.js";
import { authRequired } from "../middleware/auth.js";
import { requireApprovedTeacher } from "../middleware/roles.js";
import ClassUpdate from "../models/ClassUpdate.js";
import Notification from "../models/Notification.js";
import SharedClass from "../models/SharedClass.js";
import User from "../models/User.js";
import { cohortKeyFor } from "../lib/cohort.js";

const router = Router();
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const updateSchema = z.object({
  status: z.enum(["scheduled", "cancelled", "delayed", "rescheduled", "room_changed"]),
  revisedDay: z.enum(days).optional(),
  revisedStartTime: timeSchema.optional(),
  revisedEndTime: timeSchema.optional(),
  delayMinutes: z.number().int().min(1).max(480).optional(),
  room: z.string().trim().max(100).optional(),
  reason: z.string().trim().max(300).optional().default("")
}).strict();

router.use(authRequired, requireApprovedTeacher);

router.get("/classes", asyncRoute(async (request, response) => {
  const classes = await SharedClass.find({ teacherId: request.user._id }).sort({ day: 1, startTime: 1 }).lean();
  response.json({ classes });
}));

router.patch("/classes/:id/update", asyncRoute(async (request, response) => {
  const id = validateId(request.params.id);
  const data = parseBody(updateSchema, request.body);
  const sharedClass = await SharedClass.findOne({ _id: id, teacherId: request.user._id });
  if (!sharedClass) throw new HttpError(404, "This class is not assigned to your Teacher Mode account.");
  if (sharedClass.status === "cancelled" && data.status === "cancelled") throw new HttpError(409, "This class is already cancelled.");
  let delayedStart = null;
  if (data.status === "delayed") {
    if (data.revisedDay || data.revisedEndTime || Boolean(data.revisedStartTime) === Boolean(data.delayMinutes)) {
      throw new HttpError(400, "For a delay, provide exactly one revised start time or delay duration.");
    }
    const scheduledDay = sharedClass.revisedDay || sharedClass.day;
    const scheduledStart = sharedClass.revisedStartTime || sharedClass.startTime;
    const scheduledEnd = sharedClass.revisedEndTime || sharedClass.endTime;
    delayedStart = data.revisedStartTime || addMinutes(scheduledStart, data.delayMinutes);
    if (delayedStart <= scheduledStart || delayedStart >= scheduledEnd) {
      throw new HttpError(400, "Enter a revised start time after the scheduled start and before the class ends.");
    }
    const peers = await SharedClass.find({ cohortKey: sharedClass.cohortKey, _id: { $ne: sharedClass._id } })
      .select("day startTime endTime status revisedDay revisedStartTime revisedEndTime").lean();
    if (hasScheduleOverlap(peers, scheduledDay, delayedStart, scheduledEnd)) {
      throw new HttpError(409, "The revised time overlaps another class in this cohort.");
    }
  } else if (data.status === "rescheduled") {
    if (!data.revisedDay || !data.revisedStartTime || !data.revisedEndTime || data.delayMinutes !== undefined) {
      throw new HttpError(400, "Choose a new day, start time, and end time for this reschedule.");
    }
    if (data.revisedStartTime >= data.revisedEndTime) throw new HttpError(400, "Rescheduled class end time must be after its start time.");
    const peers = await SharedClass.find({ cohortKey: sharedClass.cohortKey, _id: { $ne: sharedClass._id } })
      .select("day startTime endTime status revisedDay revisedStartTime revisedEndTime").lean();
    if (hasScheduleOverlap(peers, data.revisedDay, data.revisedStartTime, data.revisedEndTime)) {
      throw new HttpError(409, "The rescheduled class overlaps another class in this cohort.");
    }
  } else if (data.delayMinutes !== undefined || data.revisedDay || data.revisedStartTime || data.revisedEndTime) {
    throw new HttpError(400, "Schedule changes are only accepted for delayed or rescheduled classes.");
  }
  if (data.status !== "room_changed" && data.room !== undefined) {
    throw new HttpError(400, "A new classroom can only be included in a room-change update.");
  }
  if (data.status === "room_changed" && (!data.room || (data.room === sharedClass.room && sharedClass.status !== "room_changed"))) {
    throw new HttpError(400, "Enter the new classroom for this update.");
  }
  const resetSchedule = data.status === "scheduled";
  const nextStart = delayedStart || (data.status === "rescheduled" ? data.revisedStartTime : resetSchedule ? null : sharedClass.revisedStartTime);
  const nextDay = data.status === "rescheduled" ? data.revisedDay : resetSchedule ? null : sharedClass.revisedDay;
  const nextEnd = data.status === "rescheduled" ? data.revisedEndTime : resetSchedule ? null : sharedClass.revisedEndTime;
  const nextRoom = data.status === "room_changed" ? data.room : sharedClass.room;
  const previousUpdate = await ClassUpdate.findOne({ sharedClassId: sharedClass._id }).sort({ createdAt: -1 }).select("status revisedDay revisedStartTime revisedEndTime room reason").lean();
  if (
    sharedClass.status === data.status &&
    sharedClass.revisedStartTime === nextStart &&
    sharedClass.revisedDay === nextDay &&
    sharedClass.revisedEndTime === nextEnd &&
    sharedClass.room === nextRoom &&
    previousUpdate?.status === data.status &&
    previousUpdate.revisedDay === nextDay &&
    previousUpdate.revisedStartTime === nextStart &&
    previousUpdate.revisedEndTime === nextEnd &&
    previousUpdate.room === nextRoom &&
    previousUpdate.reason === data.reason
  ) {
    throw new HttpError(409, "This class already has the same update.");
  }
  if (
    data.status === "rescheduled" &&
    data.revisedDay === (sharedClass.revisedDay || sharedClass.day) &&
    data.revisedStartTime === (sharedClass.revisedStartTime || sharedClass.startTime) &&
    data.revisedEndTime === (sharedClass.revisedEndTime || sharedClass.endTime)
  ) {
    throw new HttpError(400, "Choose a new day or time for the rescheduled class.");
  }

  sharedClass.status = data.status;
  sharedClass.revisedStartTime = nextStart;
  sharedClass.revisedDay = nextDay;
  sharedClass.revisedEndTime = nextEnd;
  if (data.status === "room_changed") sharedClass.room = data.room;
  await sharedClass.save();

  const announcement = await ClassUpdate.create({
    sharedClassId: sharedClass._id,
    cohortKey: sharedClass.cohortKey,
    teacherId: request.user._id,
    subject: sharedClass.subject,
    day: sharedClass.day,
    originalStartTime: sharedClass.startTime,
    endTime: sharedClass.endTime,
    status: sharedClass.status,
    revisedDay: sharedClass.revisedDay,
    revisedStartTime: sharedClass.revisedStartTime,
    revisedEndTime: sharedClass.revisedEndTime,
    room: sharedClass.room,
    reason: data.reason
  });

  const students = await User.find({ role: "student", semester: sharedClass.semester })
    .select("_id college branch semester section").lean();
  const recipients = students.filter((student) => cohortKeyFor(student) === sharedClass.cohortKey);
  const message = announcementMessage(announcement);
  await Promise.all(recipients.map((student) => Notification.updateOne(
    { userId: student._id, sourceKey: `class-update:${announcement._id}` },
    {
      $setOnInsert: {
        userId: student._id,
        sourceKey: `class-update:${announcement._id}`,
        classUpdateId: announcement._id,
        title: `${sharedClass.subject}: ${statusLabel(announcement.status)}`,
        message,
        type: "class_update",
        read: false
      }
    },
    { upsert: true }
  )));

  const payload = { announcement, sharedClass };
  request.app.locals.io?.to(`cohort:${sharedClass.cohortKey}`).emit("class:update", payload);
  response.status(201).json(payload);
}));

function statusLabel(status) {
  return ({ scheduled: "Class scheduled", cancelled: "Class cancelled", delayed: "Class delayed", rescheduled: "Class rescheduled", room_changed: "Room changed" })[status];
}

function announcementMessage(update) {
  const when = update.status === "rescheduled"
    ? ` New schedule: ${update.revisedDay} ${update.revisedStartTime}–${update.revisedEndTime}.`
    : update.revisedStartTime
      ? update.revisedDay
        ? ` New schedule: ${update.revisedDay} ${update.revisedStartTime}–${update.revisedEndTime || update.endTime}.`
        : ` New start: ${update.revisedStartTime}.`
      : "";
  const room = update.status === "room_changed" && update.room ? ` New room: ${update.room}.` : "";
  return `${update.day} ${update.originalStartTime}: ${statusLabel(update.status)}.${when}${room}${update.reason ? ` ${update.reason}` : ""}`;
}

function hasScheduleOverlap(entries, day, startTime, endTime) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return entries.some((entry) => {
    if (entry.status === "cancelled") return false;
    const effectiveDay = entry.revisedDay || entry.day;
    const effectiveStart = entry.revisedStartTime || entry.startTime;
    const effectiveEnd = entry.revisedEndTime || entry.endTime;
    return effectiveDay === day && start < toMinutes(effectiveEnd) && end > toMinutes(effectiveStart);
  });
}

function toMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function addMinutes(value, minutes) {
  const [hours, remainder] = value.split(":").map(Number);
  const total = hours * 60 + remainder + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default router;
