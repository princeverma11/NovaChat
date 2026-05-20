/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * Branch: Software Engineering (SWE)
 * File: models/user.ts
 */
import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

// ==================== USER MODEL ====================

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar: string | null;
  role: "user" | "admin";
  status: "online" | "offline" | "away";
  lastSeen: Date | null;
  isActive: boolean;
  isBanned: boolean;
  bio: string | null;
  notifications: boolean;
  theme: "dark" | "light";
  blockedUsers: mongoose.Types.ObjectId[];
  createdAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: null },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    status: { type: String, enum: ["online", "offline", "away"], default: "offline" },
    lastSeen: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    isBanned: { type: Boolean, default: false },
    bio: { type: String, default: null },
    notifications: { type: Boolean, default: true },
    theme: { type: String, enum: ["dark", "light"], default: "dark" },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

/**
 * Hash password before saving to database.
 * Uses bcrypt with a salt factor of 12 for security.
 */
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/**
 * Compare a plain-text password against the hashed password stored in DB.
 */
userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<IUser>("User", userSchema);
