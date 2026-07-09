import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";
import { ENV } from "../config/env";

// Helper to check ownership and retrieve GitHub token
const getRepoAndToken = async (repoId: string, userId: string) => {
  const repo = await prisma.repository.findUnique({
    where: { id: repoId },
    include: { owner: true },
  });

  if (!repo) {
    throw new ApiError(404, "Repository not found in our database");
  }

  if (repo.ownerId !== userId) {
    throw new ApiError(403, "You do not own this repository");
  }

  const token = repo.owner.githubToken;
  if (!token) {
    throw new ApiError(400, "Owner GitHub token not found. Please re-authenticate.");
  }

  return { repo, token };
};

// Fetch authenticated user's repositories from GitHub
export const fetchGithubRepos = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  if (!user || !user.githubToken) {
    throw new ApiError(400, "GitHub token not found. Please log in again.");
  }

  try {
    const response = await fetch("https://api.github.com/user/repos?per_page=100&type=owner&sort=updated", {
      headers: {
        Authorization: `Bearer ${user.githubToken}`,
        "User-Agent": "ai-github-code-review-platform",
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to fetch repos from GitHub:", errorText);
      throw new ApiError(response.status, "Failed to retrieve repositories from GitHub");
    }

    const reposData = (await response.json()) as Array<{
      id: number;
      name: string;
      full_name: string;
      description: string | null;
      private: boolean;
      html_url: string;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      open_issues_count: number;
    }>;

    const repos = reposData.map((repo) => ({
      githubRepoId: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      isPrivate: repo.private,
      htmlUrl: repo.html_url,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
    }));

    res.json(new ApiResponse(true, "Repositories fetched from GitHub", repos));
  } catch (error: any) {
    console.error("Error in fetchGithubRepos:", error);
    throw new ApiError(error.statusCode || 500, error.message || "Internal Server Error");
  }
});

// Import a repository
export const importRepo = asyncHandler(async (req: Request, res: Response) => {
  const { githubRepoId, name, fullName, description } = req.body;
  const user = req.user;

  if (!githubRepoId || !name || !fullName) {
    throw new ApiError(400, "githubRepoId, name, and fullName are required");
  }

  const existingRepo = await prisma.repository.findFirst({
    where: {
      githubRepoId: Number(githubRepoId),
      ownerId: user.id,
    },
  });

  if (existingRepo) {
    res.json(new ApiResponse(true, "Repository already imported", existingRepo));
    return;
  }

  const repo = await prisma.repository.create({
    data: {
      githubRepoId: Number(githubRepoId),
      name,
      fullName,
      description,
      ownerId: user.id,
    },
  });

  res.status(201).json(new ApiResponse(true, "Repository imported successfully", repo));
});

// Get imported repositories
export const getImportedRepos = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  const repos = await prisma.repository.findMany({
    where: {
      ownerId: user.id,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  res.json(new ApiResponse(true, "Imported repositories retrieved", repos));
});

// GET /api/repositories/:id/branches
export const getBranches = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    const response = await fetch(`https://api.github.com/repos/${repo.fullName}/branches`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": "ai-github-code-review-platform",
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status, "Failed to fetch branches from GitHub");
    }

    const branches = await response.json();
    res.json(new ApiResponse(true, "Branches fetched successfully", branches));
  } catch (error: any) {
    throw new ApiError(error.statusCode || 500, error.message || "Failed to fetch branches");
  }
});

// GET /api/repositories/:id/commits
export const getCommits = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { branch } = req.query;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo.fullName}/commits?sha=${branch || "main"}&per_page=50`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "ai-github-code-review-platform",
        },
      }
    );

    if (!response.ok) {
      throw new ApiError(response.status, "Failed to fetch commits from GitHub");
    }

    const commits = await response.json();
    res.json(new ApiResponse(true, "Commits fetched successfully", commits));
  } catch (error: any) {
    throw new ApiError(error.statusCode || 500, error.message || "Failed to fetch commits");
  }
});

// GET /api/repositories/:id/pulls
export const getPullRequests = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    const response = await fetch(`https://api.github.com/repos/${repo.fullName}/pulls?state=all&per_page=50`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": "ai-github-code-review-platform",
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status, "Failed to fetch pull requests from GitHub");
    }

    const pulls = await response.json();
    res.json(new ApiResponse(true, "Pull requests fetched successfully", pulls));
  } catch (error: any) {
    throw new ApiError(error.statusCode || 500, error.message || "Failed to fetch pull requests");
  }
});

// GET /api/repositories/:id/contents
export const getFileContents = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { path, branch } = req.query;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    const url = `https://api.github.com/repos/${repo.fullName}/contents/${path || ""}?ref=${branch || "main"}`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": "ai-github-code-review-platform",
      },
    });

    if (!response.ok) {
      throw new ApiError(response.status, "Failed to fetch file contents from GitHub");
    }

    const data = await response.json();

    if (Array.isArray(data)) {
      // It's a directory
      res.json(new ApiResponse(true, "Directory contents fetched", data));
    } else {
      // It's a single file
      const content = Buffer.from(data.content, "base64").toString("utf-8");
      res.json(
        new ApiResponse(true, "File content fetched", {
          name: data.name,
          path: data.path,
          type: data.type,
          size: data.size,
          content,
        })
      );
    }
  } catch (error: any) {
    throw new ApiError(error.statusCode || 500, error.message || "Failed to fetch contents");
  }
});

// POST /api/repositories/:id/review
export const triggerAiReview = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { branch, prNumber, prTitle } = req.body;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    // 1. Fetch entire repository tree to find source files
    const treeResponse = await fetch(
      `https://api.github.com/repos/${repo.fullName}/git/trees/${branch || "main"}?recursive=1`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "ai-github-code-review-platform",
        },
      }
    );

    if (!treeResponse.ok) {
      throw new ApiError(treeResponse.status, "Failed to fetch repository structure from GitHub");
    }

    const treeData = (await treeResponse.json()) as {
      tree?: Array<{ path: string; type: string }>;
    };

    if (!treeData.tree) {
      throw new ApiError(500, "Repository tree is empty or invalid");
    }

    // Filter relevant files: only text files, ignore system folders
    const allowedExtensions = [".js", ".ts", ".tsx", ".py", ".java", ".json", ".html", ".css", ".go"];
    const ignoredPatterns = ["node_modules/", ".git/", "dist/", "build/", "package-lock.json"];

    const filesToReview = treeData.tree.filter((file) => {
      if (file.type !== "blob") return false;
      const isIgnored = ignoredPatterns.some((pattern) => file.path.includes(pattern));
      const hasAllowedExt = allowedExtensions.some((ext) => file.path.endsWith(ext));
      return !isIgnored && hasAllowedExt;
    });

    if (filesToReview.length === 0) {
      throw new ApiError(400, "No supported source files found in this repository to review.");
    }

    // 2. Fetch contents of up to 10 source files and concatenate
    let concatenatedCode = "";
    for (const file of filesToReview.slice(0, 10)) {
      const fileUrl = `https://api.github.com/repos/${repo.fullName}/contents/${file.path}?ref=${branch || "main"}`;
      const fileResponse = await fetch(fileUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "ai-github-code-review-platform",
        },
      });

      if (fileResponse.ok) {
        const fileData = (await fileResponse.json()) as { content: string };
        const content = Buffer.from(fileData.content, "base64").toString("utf-8");
        concatenatedCode += `\n\n=== FILE: ${file.path} ===\n${content}`;
      }
    }

    // 3. Send code to Python FastAPI service for AI analysis
    const aiResponse = await fetch(`${ENV.AI_SERVICE_URL}/review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code: concatenatedCode }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI service error response:", errText);
      throw new ApiError(500, "AI review service failed to respond");
    }

    const aiReport = (await aiResponse.json()) as {
      score: number;
      summary: string;
      health?: string;
    };

    // 4. Save review in database (linking to mock or real Pull Request)
    const targetPrNumber = prNumber ? Number(prNumber) : 0;
    const targetPrTitle = prTitle || `Branch: ${branch || "main"}`;

    let pr = await prisma.pullRequest.findFirst({
      where: {
        repositoryId: repo.id,
        number: targetPrNumber,
      },
    });

    if (!pr) {
      pr = await prisma.pullRequest.create({
        data: {
          repositoryId: repo.id,
          number: targetPrNumber,
          title: targetPrTitle,
        },
      });
    }

    const review = await prisma.review.create({
      data: {
        score: Math.round(aiReport.score),
        summary: JSON.stringify(aiReport), // Save structured report inside summary JSON
        repositoryHealth: aiReport.health || "Good",
        pullRequestId: pr.id,
      },
    });

    res.status(201).json(new ApiResponse(true, "AI code review completed successfully", review));
  } catch (error: any) {
    console.error("Error running AI review:", error);
    throw new ApiError(error.statusCode || 500, error.message || "Failed to complete AI code review");
  }
});
