import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import {
  reviewPullRequest,
  autoFixCode,
  generateTests,
  generateDocs,
} from "../controllers/aiAction.controller";

const router = Router();

router.post("/repositories/:id/pulls/:prNumber/review", protect, reviewPullRequest);
router.post("/repositories/:id/fix", protect, autoFixCode);
router.post("/repositories/:id/generate-tests", protect, generateTests);
router.post("/repositories/:id/generate-docs", protect, generateDocs);

export default router;
