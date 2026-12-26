import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", default: null },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  description: { type: String, default: "", trim: true, maxlength: 1000 },
  dueDate: { type: Date, default: null },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  status: { type: String, enum: ["pending", "completed"], default: "pending" },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

taskSchema.index({ userId: 1, dueDate: 1 });
export default mongoose.models.Task || mongoose.model("Task", taskSchema);
