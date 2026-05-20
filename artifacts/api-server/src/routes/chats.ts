/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/chats.ts
 */
import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import { Chat } from "../models/chat.js";
import { Message } from "../models/message.js";
import { requireAuth, formatUser } from "../middlewares/auth.js";

const router = Router();

// ==================== FORMAT HELPERS ====================

function formatMessage(m: any) {
  return {
    id: m._id.toString(),
    chatId: m.chatId.toString(),
    senderId: m.senderId?._id?.toString() ?? m.senderId?.toString() ?? "",
    sender: m.senderId?._id ? formatUser(m.senderId) : null,
    content: m.content,
    type: m.type,
    fileUrl: m.fileUrl ?? null,
    replyTo: m.replyTo?._id?.toString() ?? m.replyTo?.toString() ?? null,
    replyToMessage: m.replyTo?._id ? {
      id: m.replyTo._id.toString(),
      content: m.replyTo.content,
      senderName: m.replyTo.senderId?.name ?? "Unknown",
    } : null,
    reactions: (m.reactions ?? []).map((r: any) => ({ userId: r.userId.toString(), emoji: r.emoji })),
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  };
}

function formatChat(chat: any, userId: string) {
  const unread = chat.unreadCounts?.get?.(userId) ?? 0;
  return {
    id: chat._id.toString(),
    isGroup: chat.isGroup,
    groupName: chat.groupName ?? null,
    groupAvatar: chat.groupAvatar ?? null,
    participants: (chat.participants ?? []).map((p: any) => p._id ? formatUser(p) : { id: p.toString() }),
    lastMessage: chat.lastMessage?._id ? formatMessage(chat.lastMessage) : null,
    unreadCount: unread,
    createdAt: chat.createdAt.toISOString(),
  };
}

// ==================== CHAT ROUTES ====================

/**
 * GET /api/chats — Get all chats for current user
 */
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const chats = await Chat.find({ participants: req.userId })
    .populate("participants")
    .populate({ path: "lastMessage", populate: { path: "senderId" } })
    .sort({ updatedAt: -1 })
    .lean();

  res.json(chats.map((c) => formatChat(c, req.userId!)));
});

/**
 * POST /api/chats — Create a new direct or group chat
 */
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const { participantIds, isGroup = false, groupName } = req.body;
  if (!participantIds?.length) {
    res.status(400).json({ error: "participantIds required" });
    return;
  }

  const allParticipants = [...new Set([req.userId!, ...participantIds])];

  // For DMs, find existing chat
  if (!isGroup && allParticipants.length === 2) {
    const existing = await Chat.findOne({
      isGroup: false,
      participants: { $all: allParticipants, $size: 2 },
    }).populate("participants").lean();

    if (existing) {
      res.json(formatChat(existing, req.userId!));
      return;
    }
  }

  const chat = await Chat.create({ participants: allParticipants, isGroup, groupName: isGroup ? groupName : null, groupAdmin: isGroup ? req.userId : null });
  await chat.populate("participants");

  res.status(201).json(formatChat(chat, req.userId!));
});

/**
 * GET /api/chats/:chatId
 */
router.get("/:chatId", requireAuth, async (req: Request, res: Response) => {
  const chat = await Chat.findById(req.params.chatId)
    .populate("participants")
    .populate({ path: "lastMessage", populate: { path: "senderId" } })
    .lean();

  if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
  res.json(formatChat(chat, req.userId!));
});

/**
 * DELETE /api/chats/:chatId
 */
router.delete("/:chatId", requireAuth, async (req: Request, res: Response) => {
  await Chat.findByIdAndDelete(req.params.chatId);
  await Message.deleteMany({ chatId: req.params.chatId });
  res.json({ success: true, message: "Chat deleted" });
});

// ==================== MESSAGE ROUTES ====================

/**
 * GET /api/chats/:chatId/messages
 */
router.get("/:chatId/messages", requireAuth, async (req: Request, res: Response) => {
  const messages = await Message.find({ chatId: req.params.chatId })
    .populate("senderId")
    .populate({ path: "replyTo", populate: { path: "senderId" } })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const total = messages.length;
  res.json({ messages: messages.reverse().map(formatMessage), total, page: 1, pages: 1 });
});

/**
 * POST /api/chats/:chatId/messages — Send a message
 */
router.post("/:chatId/messages", requireAuth, async (req: Request, res: Response) => {
  const { content, type = "text", fileUrl, replyTo } = req.body;
  if (!content) { res.status(400).json({ error: "content required" }); return; }

  const message = await Message.create({
    chatId: req.params.chatId,
    senderId: req.userId,
    content,
    type,
    fileUrl: fileUrl ?? null,
    replyTo: replyTo ?? null,
  });

  // Update last message + increment unread for other participants
  const chat = await Chat.findById(req.params.chatId);
  if (chat) {
    chat.lastMessage = message._id as any;
    chat.participants.forEach((pid) => {
      const key = pid.toString();
      if (key !== req.userId) {
        const current = chat.unreadCounts.get(key) ?? 0;
        chat.unreadCounts.set(key, current + 1);
      }
    });
    await chat.save();
  }

  await message.populate("senderId");
  res.status(201).json(formatMessage(message));
});

/**
 * DELETE /api/chats/:chatId/messages/:messageId
 */
router.delete("/:chatId/messages/:messageId", requireAuth, async (req: Request, res: Response) => {
  await Message.findOneAndDelete({ _id: req.params.messageId, senderId: req.userId });
  res.json({ success: true, message: "Message deleted" });
});

/**
 * POST /api/chats/:chatId/messages/:messageId/react — Add emoji reaction
 */
router.post("/:chatId/messages/:messageId/react", requireAuth, async (req: Request, res: Response) => {
  const { emoji } = req.body;
  if (!emoji) { res.status(400).json({ error: "emoji required" }); return; }

  const message = await Message.findById(req.params.messageId);
  if (!message) { res.status(404).json({ error: "Message not found" }); return; }

  const userId = new mongoose.Types.ObjectId(req.userId);
  const existing = message.reactions.findIndex((r) => r.userId.toString() === req.userId && r.emoji === emoji);
  if (existing >= 0) {
    message.reactions.splice(existing, 1); // toggle off
  } else {
    message.reactions.push({ userId, emoji });
  }
  await message.save();
  await message.populate("senderId");
  res.json(formatMessage(message));
});

/**
 * POST /api/chats/:chatId/read — Mark all messages as read
 */
router.post("/:chatId/read", requireAuth, async (req: Request, res: Response) => {
  await Message.updateMany(
    { chatId: req.params.chatId, senderId: { $ne: req.userId }, status: { $ne: "read" } },
    { $set: { status: "read" } }
  );
  const chat = await Chat.findById(req.params.chatId);
  if (chat && req.userId) {
    chat.unreadCounts.set(req.userId, 0);
    await chat.save();
  }
  res.json({ success: true, message: "Marked as read" });
});

export default router;
