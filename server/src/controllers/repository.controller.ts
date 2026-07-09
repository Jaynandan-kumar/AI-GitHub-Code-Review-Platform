import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";

// Fetch authenticated user's repositories from GitHub
export const fetchGithubRepos = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  if (!user || !user.githubToken) {
    throw new ApiError(400, "GitHub token not found. Please log in again.");
  }

  try {
    // Fetch owner repos from GitHub API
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

    // Filter and map fields to return a clean payload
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

  // Check if repository already imported by this user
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

  // Create repository record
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
