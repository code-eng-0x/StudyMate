import { io } from "socket.io-client";

const SOCKET_BASE = import.meta.env.VITE_API_URL || window.location.origin;

export function connectRealtime() {
  return io(SOCKET_BASE, { withCredentials: true });
}
