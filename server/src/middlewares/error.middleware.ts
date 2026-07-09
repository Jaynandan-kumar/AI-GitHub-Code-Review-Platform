import { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError";

export function errorHandler(
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const status =
    err instanceof ApiError ? err.statusCode : 500;

  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
}
