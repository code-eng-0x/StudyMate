import mongoose from "mongoose";

const skillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  status: { type: String, enum: ["not-started", "learning", "practicing", "comfortable"], default: "learning" },
  goal: { type: String, default: "", trim: true, maxlength: 500 }
}, { timestamps: true });

skillSchema.index({ userId: 1, name: 1 });
export default mongoose.models.Skill || mongoose.model("Skill", skillSchema);
