import { Router } from "express";
import {
  indexRepository,
  createChat,
  sendMessage,
  getChats,
  getChatMessages,
} from "../controllers/chat.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.post("/index/:id", protect, indexRepository);
router.post("/", protect, createChat);
router.post("/:chatId/message", protect, sendMessage);
router.get("/repository/:id", protect, getChats);
router.get("/:chatId/messages", protect, getChatMessages);

export default router;
