import bcrypt from "bcrypt";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false, minlength: 8 },
  branch: { type: String, default: "", trim: true, maxlength: 80 },
  college: { type: String, default: "", trim: true, maxlength: 120 },
  semester: { type: Number, min: 1, max: 8, default: 1 },
  section: { type: String, default: "", trim: true, maxlength: 40 },
  role: { type: String, enum: ["student", "teacher", "admin"], default: "student", required: true },
  teacherStatus: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none", required: true }
}, { timestamps: true });

userSchema.pre("save", async function hashPassword() {
  if (this.isModified("password")) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.models.User || mongoose.model("User", userSchema);
