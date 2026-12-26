import mongoose from "mongoose";

const dsaProblemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 140 },
  platform: { type: String, required: true, trim: true, maxlength: 80 },
  topic: { type: String, required: true, trim: true, maxlength: 80 },
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  dateSolved: { type: Date, required: true, default: Date.now },
  notes: { type: String, default: "", trim: true, maxlength: 1000 },
  referenceUrl: { type: String, default: "", trim: true, maxlength: 500 }
}, { timestamps: true });

dsaProblemSchema.index({ userId: 1, dateSolved: -1 });
export default mongoose.models.DSAProblem || mongoose.model("DSAProblem", dsaProblemSchema);
