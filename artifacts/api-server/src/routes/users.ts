/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/users.ts
 */
import { Router, Request, Response } from "express";
import { User } from "../models/user.js";
import { FriendRequest } from "../models/friend-request.js";
import { requireAuth, formatUser } from "../middlewares/auth.js";

const router = Router();

// ==================== USER ROUTES ====================

/**
 * GET /api/users — Search users by name or email
 */
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const { q, page = "1", limit = "20" } = req.query as Record<string, string>;
  const p = Math.max(1, parseInt(page, 10));
  const l = Math.min(50, parseInt(limit, 10));
  const skip = (p - 1) * l;

  const filter: any = { _id: { $ne: req.userId } };
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(l).lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    users: users.map(formatUser),
    total,
    page: p,
    pages: Math.ceil(total / l),
  });
});

/**
 * GET /api/users/:userId — Get a user by ID
 */
router.get("/:userId", requireAuth, async (req: Request, res: Response) => {
  const user = await User.findById(req.params.userId).lean();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

/**
 * PATCH /api/users/:userId/profile — Update profile
 */
router.patch("/:userId/profile", requireAuth, async (req: Request, res: Response) => {
  if (req.params.userId !== req.userId && req.userRole !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { name, bio, avatar, notifications, theme } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.userId,
    { ...(name && { name }), ...(bio !== undefined && { bio }), ...(avatar && { avatar }), ...(notifications !== undefined && { notifications }), ...(theme && { theme }) },
    { new: true }
  );
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(formatUser(user));
});

/**
 * POST /api/users/:userId/block
 */
router.post("/:userId/block", requireAuth, async (req: Request, res: Response) => {
  await User.findByIdAndUpdate(req.userId, { $addToSet: { blockedUsers: req.params.userId } });
  res.json({ success: true, message: "User blocked" });
});

/**
 * POST /api/users/:userId/unblock
 */
router.post("/:userId/unblock", requireAuth, async (req: Request, res: Response) => {
  await User.findByIdAndUpdate(req.userId, { $pull: { blockedUsers: req.params.userId } });
  res.json({ success: true, message: "User unblocked" });
});

// ==================== FRIEND REQUEST ROUTES ====================

/**
 * GET /api/friend-requests — Get pending requests for current user
 */
router.get("/friend-requests", requireAuth, async (_req: Request, res: Response) => {
  res.json([]);
});

export default router;
