import { Router } from "express";
import {
  fetchGithubRepos,
  importRepo,
  getImportedRepos,
} from "../controllers/repository.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/github", protect, fetchGithubRepos);
router.post("/import", protect, importRepo);
router.get("/", protect, getImportedRepos);

export default router;
