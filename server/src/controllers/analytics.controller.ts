import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";

// GET /api/analytics/overview
export const getOverview = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  // Count user's imported repositories
  const repositoriesCount = await prisma.repository.count({
    where: { ownerId: user.id as string },
  });

  // Get imported repositories IDs
  const repos = await prisma.repository.findMany({
    where: { ownerId: user.id as string },
    select: { id: true },
  });

  const repoIds = repos.map((r) => r.id);

  // Count reviews across all user's repos
  const totalReviews = await prisma.review.count({
    where: {
      pullRequest: {
        repositoryId: { in: repoIds },
      },
    },
  });

  // Calculate average quality score across reviews
  const avgScoreResult = await prisma.review.aggregate({
    where: {
      pullRequest: {
        repositoryId: { in: repoIds },
      },
    },
    _avg: {
      score: true,
    },
  });

  const averageScore = avgScoreResult._avg.score || 0;

  res.json(
    new ApiResponse(true, "Overview analytics retrieved", {
      totalRepositories: repositoriesCount,
      totalReviews: totalReviews,
      averageScore: Math.round(averageScore * 10) / 10,
    })
  );
});

// GET /api/analytics/health
export const getHealth = asyncHandler(async (req: Request, res: Response) => {
  const { repoId } = req.query;

  if (!repoId) {
    throw new ApiError(400, "repoId query parameter is required");
  }

  // Retrieve latest review
  const latestReview = await prisma.review.findFirst({
    where: {
      pullRequest: {
        repositoryId: repoId as string,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!latestReview) {
    res.json(
      new ApiResponse(true, "No reviews completed yet for this repository", {
        score: 0,
        health: "Unknown",
        summary: "No reviews completed yet. Run an AI review to generate health metrics.",
        qualityScore: 0,
        securityScore: 0,
        performanceScore: 0,
        bugsCount: 0,
        securityCount: 0,
        strengths: [],
        improvements: [],
      })
    );
    return;
  }

  try {
    const report = JSON.parse(latestReview.summary);

    res.json(
      new ApiResponse(true, "Repository health metrics retrieved", {
        score: latestReview.score,
        health: latestReview.repositoryHealth || report.health || "Good",
        summary: report.summary || "No executive summary available.",
        strengths: report.strengths || [],
        improvements: report.improvements || [],
        qualityScore: latestReview.score,
        securityScore: Math.max(0, 10 - (report.security?.length || 0)),
        performanceScore: Math.max(0, 10 - (report.performance?.length || 0)),
        bugsCount: report.bugs?.length || 0,
        securityCount: report.security?.length || 0,
      })
    );
  } catch (error) {
    res.json(
      new ApiResponse(true, "Failed to parse latest review. Returning generic health data.", {
        score: latestReview.score,
        health: latestReview.repositoryHealth || "Good",
        summary: "Execution logs saved successfully.",
        qualityScore: latestReview.score,
        securityScore: 8,
        performanceScore: 8,
        bugsCount: 0,
        securityCount: 0,
        strengths: [],
        improvements: [],
      })
    );
  }
});

// GET /api/reviews/history
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const { repoId } = req.query;

  if (!repoId) {
    throw new ApiError(400, "repoId query parameter is required");
  }

  const reviews = await prisma.review.findMany({
    where: {
      pullRequest: {
        repositoryId: repoId as string,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      pullRequest: {
        select: {
          number: true,
          title: true,
        },
      },
    },
  });

  res.json(new ApiResponse(true, "Review history retrieved", reviews));
});

// GET /api/reports/:id
export const getReport = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const review = await prisma.review.findUnique({
    where: { id: id as string },
    include: {
      pullRequest: {
        include: {
          repository: true,
        },
      },
    },
  });

  if (!review) {
    throw new ApiError(404, "Report not found");
  }

  res.json(new ApiResponse(true, "Review report retrieved", review));
});

// POST /api/reports/export
export const exportReport = asyncHandler(async (req: Request, res: Response) => {
  const { id, format } = req.body;

  if (!id || !format) {
    throw new ApiError(400, "Review report id and format (json or markdown) are required");
  }

  const review = await prisma.review.findUnique({
    where: { id: id as string },
    include: {
      pullRequest: {
        include: {
          repository: true,
        },
      },
    },
  });

  if (!review) {
    throw new ApiError(404, "Review report not found");
  }

  let parsedReport: any = {};
  try {
    parsedReport = JSON.parse(review.summary);
  } catch (err) {
    parsedReport = { summary: review.summary };
  }

  if (format === "json") {
    res.json(new ApiResponse(true, "JSON report formatted", parsedReport));
    return;
  }

  if (format === "markdown") {
    const repoName = review.pullRequest.repository.fullName;
    const dateStr = review.createdAt.toLocaleDateString();

    let md = `# AI Code Review Report: ${repoName}\n`;
    md += `*Generated on: ${dateStr}*\n\n`;
    md += `## Overall Code Quality Score: ${review.score}/10\n`;
    md += `**Repository Health:** ${review.repositoryHealth || "Good"}\n\n`;
    md += `---\n\n`;
    md += `### Executive Summary\n`;
    md += `${parsedReport.summary || "No executive summary available."}\n\n`;

    if (parsedReport.strengths && parsedReport.strengths.length > 0) {
      md += `### Key Strengths\n`;
      parsedReport.strengths.forEach((str: string) => {
        md += `- ${str}\n`;
      });
      md += `\n`;
    }

    if (parsedReport.improvements && parsedReport.improvements.length > 0) {
      md += `### Areas for Improvement\n`;
      parsedReport.improvements.forEach((imp: string) => {
        md += `- ${imp}\n`;
      });
      md += `\n`;
    }

    if (parsedReport.bugs && parsedReport.bugs.length > 0) {
      md += `### Detected Bugs & Defects (${parsedReport.bugs.length})\n`;
      parsedReport.bugs.forEach((bug: any) => {
        md += `- **[${bug.severity || "Medium"} Risk]** ${bug.file}${bug.line ? ` (Line ${bug.line})` : ""}: ${bug.description}\n`;
      });
      md += `\n`;
    }

    if (parsedReport.security && parsedReport.security.length > 0) {
      md += `### Security Vulnerability Scans (${parsedReport.security.length})\n`;
      parsedReport.security.forEach((sec: any) => {
        md += `- **[${sec.severity || "High"} Risk]** ${sec.file}: ${sec.description}\n`;
      });
      md += `\n`;
    }

    if (parsedReport.performance && parsedReport.performance.length > 0) {
      md += `### Performance Optimization Suggestions\n`;
      parsedReport.performance.forEach((perf: any) => {
        md += `- **${perf.file}**: ${perf.description}\n  *Suggestion:* ${perf.suggestion}\n`;
      });
      md += `\n`;
    }

    res.json(new ApiResponse(true, "Markdown report formatted", { content: md }));
    return;
  }

  throw new ApiError(400, "Invalid format type. Only 'json' and 'markdown' are supported.");
});

// GET /api/notifications
export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  const repos = await prisma.repository.findMany({
    where: { ownerId: user.id as string },
    orderBy: { createdAt: "desc" },
  });

  const repoIds = repos.map((r) => r.id);

  const reviews = await prisma.review.findMany({
    where: {
      pullRequest: {
        repositoryId: { in: repoIds },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      pullRequest: {
        include: {
          repository: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  const timeline = [];

  // Log imports
  for (const repo of repos) {
    timeline.push({
      id: `import-${repo.id}`,
      type: "repo_imported",
      message: `Repository ${repo.fullName} successfully imported.`,
      timestamp: repo.createdAt,
      repoName: repo.name,
    });
  }

  // Log reviews
  for (const review of reviews) {
    timeline.push({
      id: `review-${review.id}`,
      type: "review_completed",
      message: `AI Review completed for PR #${review.pullRequest.number} with score ${review.score}/10.`,
      timestamp: review.createdAt,
      repoName: review.pullRequest.repository.name,
    });
  }

  // Sort chronological descending
  timeline.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  res.json(new ApiResponse(true, "Notifications timeline retrieved", timeline.slice(0, 15)));
});
