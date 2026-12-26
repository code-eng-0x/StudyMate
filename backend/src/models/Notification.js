import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 300 },
  type: { type: String, enum: ["deadline", "overdue", "class", "class_update", "task"], required: true },
  sourceKey: { type: String, required: true },
  classUpdateId: { type: mongoose.Schema.Types.ObjectId, ref: "ClassUpdate", default: null },
  read: { type: Boolean, default: false }
}, { timestamps: true });

notificationSchema.index({ userId: 1, sourceKey: 1 }, { unique: true });
export default mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
