import { Router } from "express";
import os from "os";
import prisma from "../config/prisma";
import { asyncHandler } from "../middlewares/asyncHandler";

const router = Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "API Healthy ✅",
  });
});

router.get(
  "/metrics",
  asyncHandler(async (req, res) => {
    // 1. Verify DB connection and measure latency
    const startDb = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - startDb;

    const memory = process.memoryUsage();
    const cpu = process.cpuUsage();

    res.json({
      success: true,
      message: "Health metrics fetched successfully",
      data: {
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        system: {
          platform: process.platform,
          arch: process.arch,
          totalMemoryGB: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2),
          freeMemoryGB: (os.freemem() / 1024 / 1024 / 1024).toFixed(2),
          cpuLoadAverage: os.loadavg(),
        },
        process: {
          memoryUsageMB: {
            rss: (memory.rss / 1024 / 1024).toFixed(2),
            heapTotal: (memory.heapTotal / 1024 / 1024).toFixed(2),
            heapUsed: (memory.heapUsed / 1024 / 1024).toFixed(2),
            external: (memory.external / 1024 / 1024).toFixed(2),
          },
          cpuUsageTicks: cpu,
        },
        services: {
          database: {
            status: "CONNECTED",
            latencyMs: dbLatencyMs,
          },
        },
      },
    });
  })
);

export default router;
