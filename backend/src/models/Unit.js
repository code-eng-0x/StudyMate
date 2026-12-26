import mongoose from "mongoose";

const unitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description: { type: String, default: "", trim: true, maxlength: 500 },
  order: { type: Number, min: 0, default: 0 },
  completed: { type: Boolean, default: false }
}, { timestamps: true });

unitSchema.index({ userId: 1, subjectId: 1, order: 1 });
export default mongoose.models.Unit || mongoose.model("Unit", unitSchema);
