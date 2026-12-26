import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.MONGODB_URI) {
  console.error("Usage: npm run admin:promote -- <existing-account-email> (configure backend/.env first)");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: "admin", teacherStatus: "approved" } },
      { new: true }
    ).select("name email role");
    if (!user) {
      console.error("No account exists for that email. Register the account first, then promote it.");
      process.exitCode = 1;
    } else {
      console.info(`Administrator access granted to ${user.email}.`);
    }
  } catch (error) {
    console.error("Could not promote the administrator account:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
