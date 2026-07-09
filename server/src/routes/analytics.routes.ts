import { Router } from "express";
import { getOverview, getHealth } from "../controllers/analytics.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/overview", protect, getOverview);
router.get("/health", protect, getHealth);

export default router;
