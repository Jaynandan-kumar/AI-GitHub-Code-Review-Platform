import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import healthRoutes from "./routes/health.routes";
import testRoutes from "./routes/test.routes";
import authRoutes from "./routes/auth.routes";
import repositoryRoutes from "./routes/repository.routes";
import chatRoutes from "./routes/chat.routes";
import analyticsRoutes from "./routes/analytics.routes";
import reviewHistoryRoutes from "./routes/reviewHistory.routes";
import reportRoutes from "./routes/report.routes";
import notificationRoutes from "./routes/notification.routes";
import workspaceRoutes from "./routes/workspace.routes";
import securityRoutes from "./routes/security.routes";
import jobRoutes from "./routes/job.routes";
import aiActionRoutes from "./routes/aiAction.routes";
import { errorHandler } from "./middlewares/error.middleware";
import { notFound } from "./middlewares/notFound.middleware";
import { httpLogger } from "./utils/logger";

const app = express();

app.use(cors());
app.use(helmet());
app.use(httpLogger);
app.use(express.json());
app.use(cookieParser());

app.use("/api/health", healthRoutes);
app.use("/api/test", testRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/repositories", repositoryRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/reviews", reviewHistoryRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/security", securityRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/actions", aiActionRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
