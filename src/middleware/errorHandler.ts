import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError.js";
import { logger } from "../utils/logger.js";

/**
 * Centralized Express error handler.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    err instanceof AppError ? err.message : "Internal Server Error";

  if (statusCode >= 500) {
    logger.error(
      { err, method: req.method, path: req.originalUrl },
      "Unhandled request error",
    );
  } else {
    logger.warn(
      { statusCode, method: req.method, path: req.originalUrl, message },
      "Request error",
    );
  }

  res.status(statusCode).json({
    error: {
      message,
      statusCode,
    },
  });
}
