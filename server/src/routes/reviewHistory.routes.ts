import { Router } from "express";
import { getHistory } from "../controllers/analytics.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/history", protect, getHistory);

export default router;
