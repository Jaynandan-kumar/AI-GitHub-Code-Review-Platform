import { Router } from "express";
import { triggerSecurityScan, getSecurityReport } from "../controllers/security.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.post("/scan", protect, triggerSecurityScan);
router.get("/report/:id", protect, getSecurityReport);

export default router;
