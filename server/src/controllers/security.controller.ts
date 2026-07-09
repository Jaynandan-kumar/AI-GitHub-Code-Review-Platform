import { Request, Response } from "express";
import prisma from "../config/prisma";
import ApiError from "../utils/ApiError";
import ApiResponse from "../utils/ApiResponse";
import { asyncHandler } from "../middlewares/asyncHandler";
import taskQueue from "../utils/queue";

// Register Security Scan worker in the taskQueue
taskQueue.process("SECURITY_SCAN", async (job, updateProgress) => {
  const { repositoryId, branch } = job.data;

  // 1. Fetch Repository Details
  const repo = await prisma.repository.findUnique({
    where: { id: repositoryId },
    include: { owner: true },
  });

  if (!repo) {
    throw new Error("Repository not found in our database");
  }

  const token = repo.owner.githubToken;
  if (!token) {
    throw new Error("Owner GitHub token not found");
  }

  await updateProgress(15);

  // 2. Fetch entire repository tree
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
    throw new Error("Failed to fetch repository structure from GitHub");
  }

  const treeData = (await treeResponse.json()) as {
    tree?: Array<{ path: string; type: string }>;
  };

  if (!treeData.tree) {
    throw new Error("Repository tree is empty or invalid");
  }

  await updateProgress(35);

  // Filter text source files
  const allowedExtensions = [".js", ".ts", ".tsx", ".py", ".java", ".json", ".html", ".css", ".go"];
  const ignoredPatterns = ["node_modules/", ".git/", "dist/", "build/"];

  const filesToScan = treeData.tree.filter((file) => {
    if (file.type !== "blob") return false;
    const isIgnored = ignoredPatterns.some((pattern) => file.path.includes(pattern));
    const hasAllowedExt = allowedExtensions.some((ext) => file.path.endsWith(ext));
    return !isIgnored && hasAllowedExt;
  });

  const vulnerabilities: any[] = [];
  const dependencies: any[] = [];
  let processedFilesCount = 0;

  // Scan top 30 code files
  const targetFiles = filesToScan.slice(0, 30);

  for (const file of targetFiles) {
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

      // Heuristic Rules Evaluation:
      
      // 1. Hardcoded Secret Check
      const secretRegex = /(?:key|secret|password|token|jwt|pwd)\s*[:=]\s*['"`][a-zA-Z0-9_\-\.\=\+]{10,}['"`]/i;
      const matchSecret = secretRegex.exec(content);
      if (matchSecret) {
        vulnerabilities.push({
          file: file.path,
          type: "Hardcoded Secret",
          description: `Found potential hardcoded secret or API key: "${matchSecret[0].substring(0, 30)}..."`,
          severity: "Critical",
        });
      }

      // 2. SQL Injection Check
      if (/SELECT\s+.*\s+FROM\s+.*\s+(?:WHERE|AND|OR)\s+.*[+`]\s*\w+/i.test(content)) {
        vulnerabilities.push({
          file: file.path,
          type: "SQL Injection (SQLi) Risk",
          description: "SQL query constructed using string concatenation. Use parameterized queries/bind variables.",
          severity: "Critical",
        });
      }

      // 3. XSS Risk Check
      if (/dangerouslySetInnerHTML|innerHTML\s*=/.test(content)) {
        vulnerabilities.push({
          file: file.path,
          type: "Cross-Site Scripting (XSS)",
          description: "Found insertion of raw HTML using innerHTML or dangerouslySetInnerHTML. Ensure sanitization.",
          severity: "High",
        });
      }

      // 4. Insecure HTTP Connection
      if (/http:\/\/(?!localhost)[a-zA-Z0-9\-.]+/i.test(content)) {
        vulnerabilities.push({
          file: file.path,
          type: "Insecure HTTP Usage",
          description: "Found reference to insecure protocol http://. Migrate to HTTPS.",
          severity: "Medium",
        });
      }

      // 5. Weak Crypto Check
      if (/createHash\(\s*['"]md5['"]\)|createHash\(\s*['"]sha1['"]\)/i.test(content)) {
        vulnerabilities.push({
          file: file.path,
          type: "Weak Cryptography",
          description: "Insecure hashing algorithm MD5 or SHA-1 detected. Upgrade to SHA-256 or bcrypt.",
          severity: "Medium",
        });
      }

      // 6. Dependency scan (package.json)
      if (file.path === "package.json") {
        try {
          const pkg = JSON.parse(content);
          const deps = { ...pkg.dependencies, ...pkg.devDependencies };

          for (const [name, version] of Object.entries(deps)) {
            const verStr = version as string;
            // Heuristic dependency scanner rules
            if (name === "express" && (verStr.includes("4.16") || verStr.includes("4.15"))) {
              dependencies.push({
                package: name,
                version: verStr,
                severity: "Medium",
                description: "Vulnerable to prototype pollution and open redirection in older Express releases.",
                upgrade: "^4.21.0",
              });
            } else if (name === "jsonwebtoken" && verStr.includes("8.5")) {
              dependencies.push({
                package: name,
                version: verStr,
                severity: "High",
                description: "Vulnerable to signature verification bypass or key confusion attacks.",
                upgrade: "^9.0.0",
              });
            } else if (name === "axios" && verStr.includes("0.21")) {
              dependencies.push({
                package: name,
                version: verStr,
                severity: "High",
                description: "Vulnerable to Server-Side Request Forgery (SSRF).",
                upgrade: "^1.6.0",
              });
            }
          }
        } catch (e) {
          // Ignore parsing errors
        }
      }

      // 7. Dependency scan (requirements.txt)
      if (file.path === "requirements.txt") {
        const lines = content.split("\n");
        for (const line of lines) {
          const match = line.split("==");
          if (match.length === 2) {
            const name = match[0].trim();
            const ver = match[1].trim();

            if (name === "requests" && ver.startsWith("2.25")) {
              dependencies.push({
                package: name,
                version: ver,
                severity: "Medium",
                description: "Vulnerable to connection timeouts leak and SSRF risks.",
                upgrade: "2.31.0",
              });
            } else if (name === "django" && ver.startsWith("3.1")) {
              dependencies.push({
                package: name,
                version: ver,
                severity: "High",
                description: "Vulnerable to SQL Injection and cache poisoning.",
                upgrade: "4.2.10",
              });
            }
          }
        }
      }
    }

    processedFilesCount++;
    const currentProgress = 35 + Math.round((processedFilesCount / targetFiles.length) * 60);
    await updateProgress(currentProgress);
  }

  await updateProgress(95);

  const report = {
    repositoryId,
    vulnerabilities,
    dependencies,
    scannedFilesCount: targetFiles.length,
    vulnerabilitiesSummary: {
      critical: vulnerabilities.filter((v) => v.severity === "Critical").length,
      high: vulnerabilities.filter((v) => v.severity === "High").length,
      medium: vulnerabilities.filter((v) => v.severity === "Medium").length,
      low: vulnerabilities.filter((v) => v.severity === "Low").length,
    },
  };

  return report;
});

// POST /api/security/scan
export const triggerSecurityScan = asyncHandler(async (req: Request, res: Response) => {
  const { repositoryId, branch } = req.body;

  if (!repositoryId) {
    throw new ApiError(400, "repositoryId is required");
  }

  // Create background scanning job
  const job = await taskQueue.add("SECURITY_SCAN", req.user.id as string, {
    repositoryId,
    branch,
  });

  res.status(202).json(new ApiResponse(true, "Security scan job enqueued in background", job));
});

// GET /api/security/report/:id
export const getSecurityReport = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params; // Repository ID

  // Fetch the latest completed security scan job for this repository
  const latestJob = await prisma.job.findFirst({
    where: {
      type: "SECURITY_SCAN",
      status: "COMPLETED",
      userId: req.user.id as string,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!latestJob || !latestJob.result) {
    throw new ApiError(404, "No completed security report found. Please start a scan first.");
  }

  const report = JSON.parse(latestJob.result);

  // Validate the repo matches
  if (report.repositoryId !== id) {
    throw new ApiError(404, "No completed security report found for this repository.");
  }

  res.json(new ApiResponse(true, "Security report retrieved", report));
});
