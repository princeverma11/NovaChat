/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/auth.ts
 */
import { Router, Request, Response } from "express";
import { User } from "../models/user.js";
import { requireAuth, generateToken, formatUser } from "../middlewares/auth.js";

const router = Router();

// ==================== AUTH ROUTES ====================

/**
 * POST /api/auth/register
 * Register a new user with name, email, password, and optional role.
 */
router.post("/register", async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email and password are required" });
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const user = new User({ name, email, password, role: role === "admin" ? "admin" : "user" });
  await user.save();

  const token = generateToken(user._id.toString(), user.role);
  res.status(201).json({ token, user: formatUser(user) });
});

/**
 * POST /api/auth/login
 * Authenticate and return a JWT token.
 */
router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (user.isBanned) {
    res.status(403).json({ error: "Your account has been banned" });
    return;
  }

  // Mark online
  user.status = "online";
  user.lastSeen = new Date();
  await user.save();

  const token = generateToken(user._id.toString(), user.role);
  res.json({ token, user: formatUser(user) });
});

/**
 * POST /api/auth/logout
 * Mark user as offline and clear status.
 */
router.post("/logout", requireAuth, async (req: Request, res: Response) => {
  await User.findByIdAndUpdate(req.userId, { status: "offline", lastSeen: new Date() });
  res.json({ success: true, message: "Logged out" });
});

/**
 * GET /api/auth/me
 * Return the currently authenticated user.
 */
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  const user = await User.findById(req.userId);
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

export default router;
