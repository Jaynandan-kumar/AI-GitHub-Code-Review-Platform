import { Router } from "express";
import { getNotifications } from "../controllers/analytics.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", protect, getNotifications);

export default router;
