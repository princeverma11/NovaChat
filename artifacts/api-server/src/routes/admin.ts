/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/admin.ts
 */
import { Router, Request, Response } from "express";
import { User } from "../models/user.js";
import { Chat } from "../models/chat.js";
import { Message } from "../models/message.js";
import { requireAuth, requireAdmin, formatUser } from "../middlewares/auth.js";

const router = Router();

// All admin routes require auth + admin role
router.use(requireAuth, requireAdmin);

// ==================== ADMIN STATS ====================

/**
 * GET /api/admin/stats — Dashboard KPI cards
 */
router.get("/stats", async (_req: Request, res: Response) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [totalUsers, onlineNow, messagesToday, newSignupsToday, totalGroups, totalMessages] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: "online" }),
    Message.countDocuments({ createdAt: { $gte: todayStart } }),
    User.countDocuments({ createdAt: { $gte: todayStart } }),
    Chat.countDocuments({ isGroup: true }),
    Message.countDocuments(),
  ]);

  res.json({ totalUsers, onlineNow, messagesToday, newSignupsToday, totalGroups, totalMessages });
});

// ==================== ADMIN USER MANAGEMENT ====================

/**
 * GET /api/admin/users — Paginated list of all users with message counts
 */
router.get("/users", async (req: Request, res: Response) => {
  const { q, page = "1", limit = "20" } = req.query as Record<string, string>;
  const p = Math.max(1, parseInt(page, 10));
  const l = Math.min(50, parseInt(limit, 10));
  const skip = (p - 1) * l;

  const filter: any = {};
  if (q) filter.$or = [{ name: { $regex: q, $options: "i" } }, { email: { $regex: q, $options: "i" } }];

  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(l).lean(),
    User.countDocuments(filter),
  ]);

  // Get message counts per user
  const ids = users.map((u) => u._id);
  const msgCounts = await Message.aggregate([
    { $match: { senderId: { $in: ids } } },
    { $group: { _id: "$senderId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(msgCounts.map((m) => [m._id.toString(), m.count]));

  const formatted = users.map((u) => ({
    ...formatUser(u),
    messageCount: countMap.get(u._id.toString()) ?? 0,
  }));

  res.json({ users: formatted, total, page: p, pages: Math.ceil(total / l) });
});

/**
 * POST /api/admin/users/:userId/ban
 */
router.post("/users/:userId/ban", async (req: Request, res: Response) => {
  await User.findByIdAndUpdate(req.params.userId, { isBanned: true });
  res.json({ success: true, message: "User banned" });
});

/**
 * POST /api/admin/users/:userId/unban
 */
router.post("/users/:userId/unban", async (req: Request, res: Response) => {
  await User.findByIdAndUpdate(req.params.userId, { isBanned: false });
  res.json({ success: true, message: "User unbanned" });
});

/**
 * DELETE /api/admin/users/:userId
 */
router.delete("/users/:userId", async (req: Request, res: Response) => {
  await User.findByIdAndDelete(req.params.userId);
  res.json({ success: true, message: "User deleted" });
});

// ==================== ADMIN GROUP MANAGEMENT ====================

/**
 * GET /api/admin/groups
 */
router.get("/groups", async (req: Request, res: Response) => {
  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const p = Math.max(1, parseInt(page, 10));
  const l = Math.min(50, parseInt(limit, 10));
  const skip = (p - 1) * l;

  const [groups, total] = await Promise.all([
    Chat.find({ isGroup: true }).populate("groupAdmin").skip(skip).limit(l).lean(),
    Chat.countDocuments({ isGroup: true }),
  ]);

  const ids = groups.map((g) => g._id);
  const msgCounts = await Message.aggregate([
    { $match: { chatId: { $in: ids } } },
    { $group: { _id: "$chatId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(msgCounts.map((m) => [m._id.toString(), m.count]));

  const formatted = groups.map((g: any) => ({
    id: g._id.toString(),
    groupName: g.groupName ?? "Unnamed Group",
    memberCount: g.participants?.length ?? 0,
    messageCount: countMap.get(g._id.toString()) ?? 0,
    createdAt: g.createdAt.toISOString(),
    adminName: g.groupAdmin?.name ?? "Unknown",
  }));

  res.json({ groups: formatted, total, page: p, pages: Math.ceil(total / l) });
});

/**
 * DELETE /api/admin/groups/:chatId
 */
router.delete("/groups/:chatId", async (req: Request, res: Response) => {
  await Chat.findByIdAndDelete(req.params.chatId);
  await Message.deleteMany({ chatId: req.params.chatId });
  res.json({ success: true, message: "Group deleted" });
});

// ==================== ADMIN ANALYTICS ====================

/**
 * GET /api/admin/analytics/user-growth — Last 30 days user signups
 */
router.get("/analytics/user-growth", async (_req: Request, res: Response) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const data = await User.aggregate([
    { $match: { createdAt: { $gte: thirtyDaysAgo } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json(data.map((d) => ({ date: d._id, count: d.count })));
});

/**
 * GET /api/admin/analytics/messages-per-day — Last 30 days messages
 */
router.get("/analytics/messages-per-day", async (_req: Request, res: Response) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const data = await Message.aggregate([
    { $match: { createdAt: { $gte: thirtyDaysAgo } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json(data.map((d) => ({ date: d._id, count: d.count })));
});

/**
 * GET /api/admin/analytics/top-users — Top 10 most active users
 */
router.get("/analytics/top-users", async (_req: Request, res: Response) => {
  const data = await Message.aggregate([
    { $group: { _id: "$senderId", messageCount: { $sum: 1 } } },
    { $sort: { messageCount: -1 } },
    { $limit: 10 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
  ]);

  res.json(data.map((d) => ({
    id: d.user._id.toString(),
    name: d.user.name,
    avatar: d.user.avatar ?? null,
    messageCount: d.messageCount,
  })));
});

export default router;
