import { createHash } from "node:crypto";
import { z } from "zod";

export const cohortSchema = z.object({
  college: z.string().trim().min(1).max(120),
  branch: z.string().trim().min(1).max(80),
  semester: z.number().int().min(1).max(8),
  section: z.string().trim().max(40).optional().default("")
}).strict();

export function cohortKeyFor({ college, branch, semester, section = "" }) {
  const identity = [college, branch, semester, section]
    .map((value) => String(value ?? "").trim().toLocaleLowerCase("en-US").replace(/\s+/g, " "));
  return createHash("sha256").update(JSON.stringify(identity)).digest("hex");
}

export function cohortKeyForUser(user, semester = user.semester) {
  return cohortKeyFor({
    college: user.college,
    branch: user.branch,
    semester,
    section: user.section
  });
}
