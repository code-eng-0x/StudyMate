import { HttpError } from "../lib/errors.js";

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!roles.includes(request.user.role)) return next(new HttpError(403, "You are not allowed to use this feature."));
    next();
  };
}

export function requireApprovedTeacher(request, _response, next) {
  if (request.user.role !== "teacher" || request.user.teacherStatus !== "approved") {
    return next(new HttpError(403, "An administrator must approve your Teacher Mode access."));
  }
  next();
}
