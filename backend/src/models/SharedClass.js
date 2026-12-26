import mongoose from "mongoose";

const sharedClassSchema = new mongoose.Schema({
  cohortKey: { type: String, required: true, index: true },
  college: { type: String, required: true, trim: true, maxlength: 120 },
  branch: { type: String, required: true, trim: true, maxlength: 80 },
  semester: { type: Number, required: true, min: 1, max: 8 },
  section: { type: String, default: "", trim: true, maxlength: 40 },
  subject: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  facultyName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  room: { type: String, default: "", trim: true, maxlength: 100 },
  day: { type: String, required: true, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  status: { type: String, enum: ["scheduled", "cancelled", "delayed", "rescheduled", "room_changed"], default: "scheduled" },
  revisedDay: { type: String, default: null, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
  revisedStartTime: { type: String, default: null, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  revisedEndTime: { type: String, default: null, match: /^([01]\d|2[0-3]):[0-5]\d$/ }
}, { timestamps: true });

sharedClassSchema.index({ cohortKey: 1, day: 1, startTime: 1 });
sharedClassSchema.index({ teacherId: 1, day: 1, startTime: 1 });

export default mongoose.models.SharedClass || mongoose.model("SharedClass", sharedClassSchema);
