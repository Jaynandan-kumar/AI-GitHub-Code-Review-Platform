import { Router } from "express";
import {
  fetchGithubRepos,
  importRepo,
  getImportedRepos,
  getBranches,
  getCommits,
  getPullRequests,
  getFileContents,
  triggerAiReview,
} from "../controllers/repository.controller";
import { addPRComment, getPRComments } from "../controllers/workspace.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/github", protect, fetchGithubRepos);
router.post("/import", protect, importRepo);
router.get("/", protect, getImportedRepos);

router.get("/:id/branches", protect, getBranches);
router.get("/:id/commits", protect, getCommits);
router.get("/:id/pulls", protect, getPullRequests);
router.get("/:id/contents", protect, getFileContents);
router.post("/:id/review", protect, triggerAiReview);

router.post("/:id/pulls/:prNumber/comments", protect, addPRComment);
router.get("/:id/pulls/:prNumber/comments", protect, getPRComments);

export default router;
