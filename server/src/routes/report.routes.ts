import { Router } from "express";
import { getReport, exportReport } from "../controllers/analytics.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/:id", protect, getReport);
router.post("/export", protect, exportReport);

export default router;
