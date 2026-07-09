import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";
import { ENV } from "../config/env";

// Helper to check repository ownership and get token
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

// POST /api/chat/index/:id
export const indexRepository = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { branch } = req.body;
  const { repo, token } = await getRepoAndToken(id as string, req.user.id as string);

  try {
    // 1. Fetch entire repository tree to find files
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
    const allowedExtensions = [".js", ".ts", ".tsx", ".py", ".java", ".json", ".html", ".css", ".go", ".md"];
    const ignoredPatterns = ["node_modules/", ".git/", "dist/", "build/", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"];

    const filesToEmbed = treeData.tree.filter((file) => {
      if (file.type !== "blob") return false;
      const isIgnored = ignoredPatterns.some((pattern) => file.path.includes(pattern));
      const hasAllowedExt = allowedExtensions.some((ext) => file.path.endsWith(ext));
      return !isIgnored && hasAllowedExt;
    });

    if (filesToEmbed.length === 0) {
      throw new ApiError(400, "No supported source files found in this repository to index.");
    }

    // 2. Fetch contents of up to 40 files for indexing
    const indexedFiles = [];
    for (const file of filesToEmbed.slice(0, 40)) {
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
        indexedFiles.push({
          path: file.path,
          content,
        });
      }
    }

    // 3. Send indexing payload to Python FastAPI service
    const indexResponse = await fetch(`${ENV.AI_SERVICE_URL}/index`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        repository_id: repo.id,
        files: indexedFiles,
      }),
    });

    if (!indexResponse.ok) {
      const errText = await indexResponse.text();
      console.error("AI indexing error:", errText);
      throw new ApiError(500, "AI indexing service failed to respond");
    }

    const indexResult = await indexResponse.json();

    res.json(new ApiResponse(true, "Repository indexed successfully", indexResult));
  } catch (error: any) {
    console.error("Error running repository indexing:", error);
    throw new ApiError(error.statusCode || 500, error.message || "Failed to complete indexing");
  }
});

// POST /api/chat
export const createChat = asyncHandler(async (req: Request, res: Response) => {
  const { repositoryId, title } = req.body;

  if (!repositoryId) {
    throw new ApiError(400, "repositoryId is required");
  }

  const chat = await prisma.chat.create({
    data: {
      title: title || "New Chat session",
      repositoryId,
      userId: req.user.id as string,
    },
  });

  res.status(201).json(new ApiResponse(true, "Chat session created", chat));
});

// POST /api/chat/:chatId/message
export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const { chatId } = req.params;
  const { message } = req.body;

  if (!message || !message.trim()) {
    throw new ApiError(400, "Message content is required");
  }

  const chat = await prisma.chat.findUnique({
    where: { id: chatId as string },
  });

  if (!chat) {
    throw new ApiError(404, "Chat session not found");
  }

  if (chat.userId !== req.user.id) {
    throw new ApiError(403, "You do not own this chat session");
  }

  // Fetch previous messages for history
  const previousMessages = await prisma.message.findMany({
    where: { chatId: chat.id },
    orderBy: { createdAt: "asc" },
  });

  const history = previousMessages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  try {
    // 1. Call FastAPI chat endpoint
    const aiResponse = await fetch(`${ENV.AI_SERVICE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        repository_id: chat.repositoryId,
        query: message,
        history,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI chat error:", errText);
      throw new ApiError(500, "AI chat assistant failed to respond");
    }

    const result = (await aiResponse.json()) as { answer: string; sources: string[] };

    // 2. Save User message to database
    await prisma.message.create({
      data: {
        role: "user",
        content: message,
        chatId: chat.id,
      },
    });

    // 3. Save Assistant message to database
    const assistantMessage = await prisma.message.create({
      data: {
        role: "assistant",
        content: result.answer,
        chatId: chat.id,
      },
    });

    res.status(201).json(new ApiResponse(true, "Message sent and answered", {
      message: assistantMessage,
      sources: result.sources,
    }));
  } catch (error: any) {
    console.error("Error in AI chat:", error);
    throw new ApiError(error.statusCode || 500, error.message || "Failed to process chat message");
  }
});

// GET /api/chat/repository/:id
export const getChats = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params; // Repository ID

  const chats = await prisma.chat.findMany({
    where: {
      repositoryId: id as string,
      userId: req.user.id as string,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  res.json(new ApiResponse(true, "Repository chats retrieved", chats));
});

// GET /api/chat/:chatId/messages
export const getChatMessages = asyncHandler(async (req: Request, res: Response) => {
  const { chatId } = req.params;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId as string },
  });

  if (!chat) {
    throw new ApiError(404, "Chat session not found");
  }

  if (chat.userId !== req.user.id) {
    throw new ApiError(403, "You do not own this chat session");
  }

  const messages = await prisma.message.findMany({
    where: {
      chatId: chat.id,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  res.json(new ApiResponse(true, "Chat messages retrieved", messages));
});
