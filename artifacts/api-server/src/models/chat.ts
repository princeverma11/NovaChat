/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: models/chat.ts
 */
import mongoose, { Document, Schema } from "mongoose";

export interface IChat extends Document {
  participants: mongoose.Types.ObjectId[];
  isGroup: boolean;
  groupName: string | null;
  groupAvatar: string | null;
  groupAdmin: mongoose.Types.ObjectId | null;
  lastMessage: mongoose.Types.ObjectId | null;
  unreadCounts: Map<string, number>;
  createdAt: Date;
}

const chatSchema = new Schema<IChat>(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    isGroup: { type: Boolean, default: false },
    groupName: { type: String, default: null },
    groupAvatar: { type: String, default: null },
    groupAdmin: { type: Schema.Types.ObjectId, ref: "User", default: null },
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message", default: null },
    unreadCounts: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

export const Chat = mongoose.model<IChat>("Chat", chatSchema);
