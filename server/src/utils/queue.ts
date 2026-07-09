import prisma from "../config/prisma";
import { getIo } from "../config/socket";

export interface JobPayload {
  id: string;
  type: string;
  userId: string;
  data: any;
}

type JobHandler = (job: JobPayload, updateProgress: (progress: number) => Promise<void>) => Promise<any>;

class TaskQueue {
  private handlers: Map<string, JobHandler> = new Map();
  private activeJobsCount: number = 0;
  private maxConcurrency: number = 3;
  private memoryQueue: JobPayload[] = [];

  // Register worker handler
  public process(jobType: string, handler: JobHandler) {
    this.handlers.set(jobType, handler);
    console.log(`Worker handler registered for job type: ${jobType}`);
  }

  // Add a new job
  public async add(type: string, userId: string, data: any): Promise<any> {
    const jobRecord = await prisma.job.create({
      data: {
        type,
        status: "PENDING",
        progress: 0,
        userId,
      },
    });

    const jobPayload: JobPayload = {
      id: jobRecord.id,
      type,
      userId,
      data,
    };

    this.memoryQueue.push(jobPayload);
    this.processNext();
    return jobRecord;
  }

  private async processNext() {
    if (this.activeJobsCount >= this.maxConcurrency || this.memoryQueue.length === 0) {
      return;
    }

    const job = this.memoryQueue.shift()!;
    this.activeJobsCount++;

    // Process job asynchronously
    this.runJob(job).finally(() => {
      this.activeJobsCount--;
      this.processNext();
    });
  }

  private async runJob(job: JobPayload) {
    const handler = this.handlers.get(job.type);
    if (!handler) {
      console.error(`No worker handler registered for job type: ${job.type}`);
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "FAILED", result: "No worker handler registered." },
      });
      this.broadcast(job.id, 0, "FAILED", { error: "No worker handler registered." });
      return;
    }

    // Update status to PROCESSING
    await prisma.job.update({
      where: { id: job.id },
      data: { status: "PROCESSING", progress: 5 },
    });
    this.broadcast(job.id, 5, "PROCESSING");

    const updateProgress = async (progress: number) => {
      await prisma.job.update({
        where: { id: job.id },
        data: { progress },
      });
      this.broadcast(job.id, progress, "PROCESSING");
    };

    try {
      const result = await handler(job, updateProgress);
      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: "COMPLETED",
          progress: 100,
          result: JSON.stringify(result),
        },
      });
      this.broadcast(job.id, 100, "COMPLETED", result);
    } catch (error: any) {
      console.error(`Error running job ${job.id}:`, error);
      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          result: error.message || "Unknown error occurred",
        },
      });
      this.broadcast(job.id, 0, "FAILED", { error: error.message || "Unknown error occurred" });
    }
  }

  private broadcast(jobId: string, progress: number, status: string, result?: any) {
    const io = getIo();
    if (io) {
      io.emit(`job_update:${jobId}`, { jobId, progress, status, result });
      io.emit("job_progress", { jobId, progress, status });
    }
  }
}

export const taskQueue = new TaskQueue();
export default taskQueue;
