import mongoose from "mongoose";

const topicSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
  unitId: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  completed: { type: Boolean, default: false }
}, { timestamps: true });

topicSchema.index({ userId: 1, unitId: 1 });
export default mongoose.models.Topic || mongoose.model("Topic", topicSchema);
