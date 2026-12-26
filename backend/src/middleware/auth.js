import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { asyncRoute, HttpError } from "../lib/errors.js";

export const authRequired = asyncRoute(async (request, _response, next) => {
  const token = request.cookies?.studymate_token;
  if (!token) throw new HttpError(401, "Please log in to continue.");

  let claims;
  try {
    claims = jwt.verify(token, request.app.locals.jwtSecret);
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again.");
  }

  const user = await User.findById(claims.sub);
  if (!user) throw new HttpError(401, "Your account could not be found.");
  request.user = user;
  next();
});
