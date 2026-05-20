import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(userId?: string) {
  if (!socket) {
    socket = io(window.location.origin, {
      path: "/socket.io",
      transports: ["websocket"],
      autoConnect: false,
      withCredentials: true,
      auth: { userId },
    });
  }

  if (userId) {
    socket.auth = { userId };
  }

  return socket;
}
