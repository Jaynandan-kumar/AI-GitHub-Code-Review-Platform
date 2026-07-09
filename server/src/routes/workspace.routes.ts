import { Router } from "express";
import { getWorkspaces, createWorkspace, inviteMember } from "../controllers/workspace.controller";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", protect, getWorkspaces);
router.post("/", protect, createWorkspace);
router.post("/invite", protect, inviteMember);

export default router;
