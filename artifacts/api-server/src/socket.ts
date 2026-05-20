import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "./lib/logger.js";

let io: Server | null = null;

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    const userId = socket.handshake.auth?.userId as string | undefined;
    if (userId) {
      socket.join(`user:${userId}`);
    }

    socket.on("chat:join", (chatId: string) => {
      if (chatId) socket.join(`chat:${chatId}`);
    });

    socket.on("chat:leave", (chatId: string) => {
      if (chatId) socket.leave(`chat:${chatId}`);
    });

    socket.on("disconnect", () => {
      logger.debug({ socketId: socket.id }, "Socket disconnected");
    });
  });

  return io;
}

export function getIO() {
  return io;
}

export function emitToChat(chatId: string, event: string, payload: unknown) {
  io?.to(`chat:${chatId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}
