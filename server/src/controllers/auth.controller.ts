import { Request, Response } from "express";
import { ENV } from "../config/env";
import { generateToken } from "../utils/jwt";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";

// Redirect to GitHub Login
export const loginWithGithub = (req: Request, res: Response) => {
  const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${ENV.GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(
    ENV.GITHUB_CALLBACK_URL
  )}&scope=user:email,repo`;

  res.redirect(githubAuthUrl);
};

// GitHub OAuth Callback Handler
export const githubCallback = async (req: Request, res: Response) => {
  const { code } = req.query;

  if (!code) {
    return res.redirect(`${ENV.CLIENT_URL}/login?error=no_code`);
  }

  try {
    // 1. Exchange code for GitHub access token
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: ENV.GITHUB_CLIENT_ID,
        client_secret: ENV.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: ENV.GITHUB_CALLBACK_URL,
      }),
    });

    const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string };

    if (tokenData.error || !tokenData.access_token) {
      console.error("GitHub access token exchange error:", tokenData);
      return res.redirect(`${ENV.CLIENT_URL}/login?error=token_exchange_failed`);
    }

    const accessToken = tokenData.access_token;

    // 2. Fetch User Info from GitHub
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "ai-github-code-review-platform",
      },
    });

    const userData = (await userResponse.json()) as {
      id: number;
      login: string;
      name: string | null;
      avatar_url: string;
      email: string | null;
    };

    // 3. Fetch User Emails (to ensure we get the primary email even if set to private)
    const emailsResponse = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "ai-github-code-review-platform",
      },
    });

    let primaryEmail = userData.email;
    if (emailsResponse.ok) {
      const emails = (await emailsResponse.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primaryEmailObj = emails.find((e) => e.primary);
      if (primaryEmailObj) {
        primaryEmail = primaryEmailObj.email;
      }
    }

    if (!primaryEmail) {
      return res.redirect(`${ENV.CLIENT_URL}/login?error=email_not_found`);
    }

    // 4. Upsert User in database
    const user = await prisma.user.upsert({
      where: { email: primaryEmail },
      update: {
        name: userData.name || userData.login,
        avatar: userData.avatar_url,
        githubId: String(userData.id),
        githubToken: accessToken,
      },
      create: {
        email: primaryEmail,
        name: userData.name || userData.login,
        avatar: userData.avatar_url,
        githubId: String(userData.id),
        githubToken: accessToken,
      },
    });

    // 5. Generate session token
    const token = generateToken({ userId: user.id });

    // 6. Set HTTP-only Cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: ENV.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // 7. Redirect back to client Dashboard
    res.redirect(`${ENV.CLIENT_URL}/dashboard`);
  } catch (error) {
    console.error("OAuth callback execution error:", error);
    res.redirect(`${ENV.CLIENT_URL}/login?error=auth_failed`);
  }
};

// Get current user profile
export const getCurrentUser = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, "Not authenticated");
  }

  res.json(new ApiResponse(true, "User fetched successfully", req.user));
};

// Logout User
export const logout = (req: Request, res: Response) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: ENV.NODE_ENV === "production",
    sameSite: "lax",
  });

  res.json(new ApiResponse(true, "Logged out successfully"));
};
