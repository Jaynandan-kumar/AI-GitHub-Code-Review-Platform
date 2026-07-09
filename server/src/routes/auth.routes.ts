import { Router } from "express";
import {
  loginWithGithub,
  githubCallback,
  getCurrentUser,
  logout,
} from "../controllers/auth.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/github", loginWithGithub);
router.get("/github/callback", githubCallback);
router.get("/me", protect, getCurrentUser);
router.post("/logout", logout);

export default router;
