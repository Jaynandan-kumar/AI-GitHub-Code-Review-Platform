import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";

// GET /api/workspaces
export const getWorkspaces = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user;

  // Retrieve workspaces where the user is a member
  const members = await prisma.workspaceMember.findMany({
    where: { userId: user.id as string },
    include: {
      workspace: {
        include: {
          owner: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  const workspaces = members.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    role: m.role,
    owner: m.workspace.owner,
    createdAt: m.workspace.createdAt,
  }));

  res.json(new ApiResponse(true, "Workspaces retrieved successfully", workspaces));
});

// POST /api/workspaces
export const createWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const { name } = req.body;
  const user = req.user;

  if (!name || !name.trim()) {
    throw new ApiError(400, "Workspace name is required");
  }

  // Create workspace and add owner as member in a transaction
  const workspace = await prisma.workspace.create({
    data: {
      name,
      ownerId: user.id as string,
      members: {
        create: {
          userId: user.id as string,
          role: "OWNER",
        },
      },
    },
  });

  res.status(201).json(new ApiResponse(true, "Workspace created successfully", workspace));
});

// POST /api/workspaces/invite
export const inviteMember = asyncHandler(async (req: Request, res: Response) => {
  const { workspaceId, email, role } = req.body;
  const user = req.user;

  if (!workspaceId || !email || !role) {
    throw new ApiError(400, "workspaceId, email, and role are required");
  }

  // Check if current user is Owner or Admin in the workspace
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      userId: user.id as string,
      role: { in: ["OWNER", "ADMIN"] },
    },
  });

  if (!membership) {
    throw new ApiError(403, "You do not have permissions to invite members to this workspace");
  }

  // Find user to invite
  const invitedUser = await prisma.user.findUnique({
    where: { email },
  });

  if (!invitedUser) {
    throw new ApiError(404, "Invited user account not found in our platform");
  }

  // Check if already a member
  const existingMember = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      userId: invitedUser.id,
    },
  });

  if (existingMember) {
    throw new ApiError(400, "User is already a member of this workspace");
  }

  // Add user to workspace
  const newMember = await prisma.workspaceMember.create({
    data: {
      workspaceId,
      userId: invitedUser.id,
      role,
    },
  });

  res.status(201).json(new ApiResponse(true, "Member invited successfully", newMember));
});

// POST /api/repositories/:id/pulls/:prNumber/comments
export const addPRComment = asyncHandler(async (req: Request, res: Response) => {
  const { id, prNumber } = req.params;
  const { content } = req.body;
  const user = req.user;

  if (!content || !content.trim()) {
    throw new ApiError(400, "Comment content cannot be empty");
  }

  // Find or create PR record in DB
  let pr = await prisma.pullRequest.findFirst({
    where: {
      repositoryId: id as string,
      number: Number(prNumber),
    },
  });

  if (!pr) {
    pr = await prisma.pullRequest.create({
      data: {
        repositoryId: id as string,
        number: Number(prNumber),
        title: `Pull Request #${prNumber}`,
      },
    });
  }

  const comment = await prisma.comment.create({
    data: {
      content,
      pullRequestId: pr.id,
      userId: user.id as string,
    },
    include: {
      user: {
        select: {
          name: true,
          avatar: true,
        },
      },
    },
  });

  res.status(201).json(new ApiResponse(true, "PR Comment added successfully", comment));
});

// GET /api/repositories/:id/pulls/:prNumber/comments
export const getPRComments = asyncHandler(async (req: Request, res: Response) => {
  const { id, prNumber } = req.params;

  const pr = await prisma.pullRequest.findFirst({
    where: {
      repositoryId: id as string,
      number: Number(prNumber),
    },
  });

  if (!pr) {
    res.json(new ApiResponse(true, "No comments found", []));
    return;
  }

  const comments = await prisma.comment.findMany({
    where: {
      pullRequestId: pr.id,
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      user: {
        select: {
          name: true,
          avatar: true,
        },
      },
    },
  });

  res.json(new ApiResponse(true, "PR Comments retrieved successfully", comments));
});
