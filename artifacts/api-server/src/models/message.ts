/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: models/message.ts
 */
import mongoose, { Document, Schema } from "mongoose";

export interface IReaction {
  userId: mongoose.Types.ObjectId;
  emoji: string;
}

export interface IMessage extends Document {
  chatId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  content: string;
  type: "text" | "image" | "file";
  fileUrl: string | null;
  replyTo: mongoose.Types.ObjectId | null;
  reactions: IReaction[];
  status: "sent" | "delivered" | "read";
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, ref: "Chat", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    type: { type: String, enum: ["text", "image", "file"], default: "text" },
    fileUrl: { type: String, default: null },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message", default: null },
    reactions: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        emoji: { type: String },
      },
    ],
    status: { type: String, enum: ["sent", "delivered", "read"], default: "sent" },
  },
  { timestamps: true }
);

export const Message = mongoose.model<IMessage>("Message", messageSchema);
