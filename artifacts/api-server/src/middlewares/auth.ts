/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: middlewares/auth.ts
 */
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/user.js";

// ==================== AUTH MIDDLEWARE ====================

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: string;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET ?? "novachat-secret-key-2024";

/**
 * Verify JWT token attached as Authorization: Bearer <token>.
 * Attaches userId and userRole to the request object.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "No token provided" });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

/**
 * Require admin role after requireAuth has run.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.userRole !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

/**
 * Generate a JWT token for a user.
 */
export function generateToken(userId: string, role: string): string {
  return jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: "30d" });
}

/**
 * Format a Mongoose user document as a safe API response (no password).
 */
export function formatUser(user: any) {
  return {
    id: (user._id ?? user.id).toString(),
    name: user.name ?? "",
    email: user.email ?? "",
    avatar: user.avatar ?? null,
    role: user.role ?? "user",
    status: user.status ?? "offline",
    lastSeen: user.lastSeen ? new Date(user.lastSeen).toISOString() : null,
    isActive: user.isActive ?? true,
    isBanned: user.isBanned ?? false,
    bio: user.bio ?? null,
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };
}
