import mongoose from "mongoose";

const classUpdateSchema = new mongoose.Schema({
  sharedClassId: { type: mongoose.Schema.Types.ObjectId, ref: "SharedClass", required: true, index: true },
  cohortKey: { type: String, required: true, index: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  day: { type: String, required: true },
  originalStartTime: { type: String, required: true },
  endTime: { type: String, required: true },
  status: { type: String, enum: ["scheduled", "cancelled", "delayed", "rescheduled", "room_changed"], required: true },
  revisedDay: { type: String, default: null },
  revisedStartTime: { type: String, default: null },
  revisedEndTime: { type: String, default: null },
  room: { type: String, default: "" },
  reason: { type: String, default: "", trim: true, maxlength: 300 }
}, { timestamps: true });

classUpdateSchema.index({ cohortKey: 1, createdAt: -1 });
export default mongoose.models.ClassUpdate || mongoose.model("ClassUpdate", classUpdateSchema);
