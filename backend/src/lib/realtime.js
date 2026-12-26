import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { cohortKeyForUser } from "./cohort.js";

export function attachRealtime(server, { clientOrigin, jwtSecret }) {
  const io = new Server(server, {
    cors: { origin: clientOrigin, credentials: true }
  });

  io.use(async (socket, next) => {
    const origin = socket.handshake.headers.origin;
    if (origin && origin !== clientOrigin) return next(new Error("Origin is not allowed."));
    const token = readCookie(socket.handshake.headers.cookie, "studymate_token");
    if (!token) return next(new Error("Authentication required."));
    try {
      const claims = jwt.verify(token, jwtSecret);
      const user = await User.findById(claims.sub).select("_id role teacherStatus college branch semester section");
      if (!user) return next(new Error("Authentication required."));
      socket.data.user = user;
      next();
    } catch {
      next(new Error("Authentication required."));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;
    socket.join(`user:${user._id}`);
    if (user.role === "student" && user.college && user.branch) {
      socket.join(`cohort:${cohortKeyForUser(user)}`);
    }
  });

  return io;
}

function readCookie(header = "", name) {
  const prefix = `${name}=`;
  for (const part of header.split(";")) {
    const cookie = part.trim();
    if (cookie.startsWith(prefix)) {
      try {
        return decodeURIComponent(cookie.slice(prefix.length));
      } catch {
        return "";
      }
    }
  }
  return "";
}
