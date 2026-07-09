import dotenv from "dotenv";
dotenv.config();

export const ENV = {
  PORT: process.env.PORT || 5000,
  DATABASE_URL: process.env.DATABASE_URL || "",
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID || "",
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET || "",
  GITHUB_CALLBACK_URL: process.env.GITHUB_CALLBACK_URL || "",
  JWT_SECRET: process.env.JWT_SECRET || "default_jwt_secret",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
  NODE_ENV: process.env.NODE_ENV || "development",
  AI_SERVICE_URL: process.env.AI_SERVICE_URL || "http://localhost:8000",
};

// Validate required values
const requiredEnv = ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GITHUB_CALLBACK_URL"];
requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`WARNING: Missing environment variable: ${key}`);
  }
});
