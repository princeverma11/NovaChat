/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * File: routes/index.ts
 */
import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import friendRequestsRouter from "./friend-requests.js";
import chatsRouter from "./chats.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/friend-requests", friendRequestsRouter);
router.use("/chats", chatsRouter);
router.use("/admin", adminRouter);

export default router;
