import { z } from "zod";
import { HttpError } from "./errors.js";

const objectIdPattern = /^[a-f\d]{24}$/i;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const idSchema = z.string().regex(objectIdPattern, "Invalid record ID.");
export const nonEmptyString = (max) => z.string().trim().min(1).max(max);
export const optionalText = (max) => z.string().trim().max(max).optional().default("");
export const objectIdOrNull = z.union([z.string().regex(objectIdPattern), z.null()]).optional().default(null);
export const dateOrNull = z.union([z.string().datetime({ offset: true }).transform((value) => new Date(value)), z.null()]).optional().default(null);
export const timeSchema = z.string().regex(timePattern, "Enter a valid time.");

export function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join(" ");
    throw new HttpError(400, message);
  }
  return result.data;
}

export function validateId(id) {
  const result = idSchema.safeParse(id);
  if (!result.success) throw new HttpError(400, "Invalid record ID.");
  return result.data;
}
