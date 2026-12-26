import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  code: { type: String, default: "", trim: true, maxlength: 20 },
  semester: { type: Number, min: 1, max: 8, default: 1 },
  branch: { type: String, default: "", trim: true, maxlength: 80 },
  color: { type: String, enum: ["blue", "violet", "green", "amber"], default: "blue" }
}, { timestamps: true });

subjectSchema.index({ userId: 1, name: 1 });
export default mongoose.models.Subject || mongoose.model("Subject", subjectSchema);
