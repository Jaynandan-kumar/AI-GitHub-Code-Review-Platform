import { Request, Response } from "express";
import axios from "axios";
import prisma from "../config/prisma";
import { asyncHandler } from "../middlewares/asyncHandler";
import ApiResponse from "../utils/ApiResponse";
import ApiError from "../utils/ApiError";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

export const reviewPullRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const prNumber = req.params.prNumber as string;
  const userId = req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }

  // 1. Get repository and user githubToken
  const repo = await prisma.repository.findUnique({
    where: { id },
  });

  if (!repo) {
    throw new ApiError(404, "Repository not found");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || !user.githubToken) {
    throw new ApiError(400, "User GitHub OAuth token is missing. Please re-authenticate.");
  }

  // 2. Fetch the PR diff from GitHub REST API
  let diffContent = "";
  try {
    const ghResponse = await axios.get(
      `https://api.github.com/repos/${repo.fullName}/pulls/${prNumber}`,
      {
        headers: {
          Authorization: `token ${user.githubToken}`,
          Accept: "application/vnd.github.diff",
        },
        responseType: "text",
      }
    );
    diffContent = ghResponse.data;
  } catch (error: any) {
    console.error("Failed to fetch PR diff from GitHub:", error.message);
    throw new ApiError(500, `Could not retrieve PR diff from GitHub: ${error.message}`);
  }

  // 3. Send diff content to Python AI service
  let summaryReport;
  try {
    const aiResponse = await axios.post(`${AI_SERVICE_URL}/pr-summary`, {
      diff: diffContent,
    });
    summaryReport = aiResponse.data;
  } catch (error: any) {
    console.error("FastAPI PR review compilation failed:", error.message);
    throw new ApiError(524, `AI Review service failed: ${error.message}`);
  }

  // 4. Save/Upsert PR and Review records in database
  let prRecord = await prisma.pullRequest.findFirst({
    where: {
      repositoryId: repo.id,
      number: parseInt(prNumber, 10),
    },
  });

  if (!prRecord) {
    prRecord = await prisma.pullRequest.create({
      data: {
        number: parseInt(prNumber, 10),
        title: `PR #${prNumber}`,
        repositoryId: repo.id,
      },
    });
  }

  const scoreMap: Record<string, number> = {
    "READY_TO_MERGE": 9,
    "NEEDS_CHANGES": 6,
    "CRITICAL_ISSUES": 3,
  };
  const score = scoreMap[summaryReport.readiness as string] || 7;

  const reviewRecord = await prisma.review.create({
    data: {
      score,
      summary: JSON.stringify(summaryReport),
      repositoryHealth: summaryReport.readiness,
      pullRequestId: prRecord.id,
    },
  });

  res.json(
    new ApiResponse(true, "PR Review completed successfully", { review: reviewRecord, report: summaryReport })
  );
});

export const autoFixCode = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { filename, code, issue } = req.body;

  if (!code || !issue) {
    throw new ApiError(400, "Code content and issue description are required.");
  }

  try {
    const aiResponse = await axios.post(`${AI_SERVICE_URL}/fix`, {
      code,
      issue,
      filename: filename || "code.js",
    });
    res.json(new ApiResponse(true, "AI auto-fix compiled successfully", aiResponse.data));
  } catch (error: any) {
    console.error("AI Auto Fix failed:", error.message);
    throw new ApiError(524, `AI service error: ${error.message}`);
  }
});

export const generateTests = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { filename, code } = req.body;

  if (!code) {
    throw new ApiError(400, "Code content is required.");
  }

  try {
    const aiResponse = await axios.post(`${AI_SERVICE_URL}/generate-tests`, {
      code,
      filename: filename || "code.js",
    });
    res.json(new ApiResponse(true, "AI unit tests generated successfully", aiResponse.data));
  } catch (error: any) {
    console.error("AI Test generation failed:", error.message);
    throw new ApiError(524, `AI service error: ${error.message}`);
  }
});

export const generateDocs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { filename, code } = req.body;

  if (!code) {
    throw new ApiError(400, "Code content is required.");
  }

  try {
    const aiResponse = await axios.post(`${AI_SERVICE_URL}/generate-docs`, {
      code,
      filename: filename || "code.js",
    });
    res.json(new ApiResponse(true, "AI documentation generated successfully", aiResponse.data));
  } catch (error: any) {
    console.error("AI Documentation generation failed:", error.message);
    throw new ApiError(524, `AI service error: ${error.message}`);
  }
});
