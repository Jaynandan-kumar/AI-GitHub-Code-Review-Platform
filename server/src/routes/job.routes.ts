import { Router, Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";
import { protect } from "../middlewares/auth.middleware";

const router = Router();

// GET /api/jobs/status/:id
router.get(
  "/status/:id",
  protect,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const job = await prisma.job.findUnique({
      where: { id: id as string },
    });

    if (!job) {
      throw new ApiError(404, "Job not found");
    }

    if (job.userId !== req.user.id) {
      throw new ApiError(403, "You do not own this job");
    }

    // Try parsing result if it's stored as JSON
    let resultPayload = job.result;
    if (job.result) {
      try {
        resultPayload = JSON.parse(job.result);
      } catch (e) {
        // Keep as raw string if not JSON
      }
    }

    res.json(
      new ApiResponse(true, "Job status retrieved", {
        id: job.id,
        type: job.type,
        status: job.status,
        progress: job.progress,
        result: resultPayload,
        createdAt: job.createdAt,
      })
    );
  })
);

export default router;
