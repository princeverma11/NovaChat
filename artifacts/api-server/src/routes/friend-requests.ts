/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/friend-requests.ts
 */
import { Router, Request, Response } from "express";
import { FriendRequest } from "../models/friend-request.js";
import { User } from "../models/user.js";
import { requireAuth, formatUser } from "../middlewares/auth.js";

const router = Router();

/**
 * GET /api/friend-requests
 */
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const requests = await FriendRequest.find({
    $or: [{ receiverId: req.userId }, { senderId: req.userId }],
    status: "pending",
  }).populate("senderId").lean();

  const formatted = requests.map((r: any) => ({
    id: r._id.toString(),
    senderId: r.senderId._id?.toString() ?? r.senderId.toString(),
    receiverId: r.receiverId.toString(),
    sender: r.senderId._id ? formatUser(r.senderId) : null,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(formatted);
});

/**
 * POST /api/friend-requests
 */
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const { receiverId } = req.body;
  if (!receiverId) { res.status(400).json({ error: "receiverId required" }); return; }

  const existing = await FriendRequest.findOne({ senderId: req.userId, receiverId, status: "pending" });
  if (existing) { res.status(400).json({ error: "Request already sent" }); return; }

  const fr = await FriendRequest.create({ senderId: req.userId, receiverId });
  await fr.populate("senderId");

  res.status(201).json({
    id: fr._id.toString(),
    senderId: req.userId!,
    receiverId,
    sender: formatUser((fr as any).senderId),
    status: fr.status,
    createdAt: fr.createdAt.toISOString(),
  });
});

/**
 * POST /api/friend-requests/:requestId/accept
 */
router.post("/:requestId/accept", requireAuth, async (req: Request, res: Response) => {
  await FriendRequest.findByIdAndUpdate(req.params.requestId, { status: "accepted" });
  res.json({ success: true, message: "Request accepted" });
});

/**
 * POST /api/friend-requests/:requestId/reject
 */
router.post("/:requestId/reject", requireAuth, async (req: Request, res: Response) => {
  await FriendRequest.findByIdAndUpdate(req.params.requestId, { status: "rejected" });
  res.json({ success: true, message: "Request rejected" });
});

export default router;
