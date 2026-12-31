import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError.js";
import { logger } from "../utils/logger.js";

interface HttpClientError {
  status?: unknown;
  statusCode?: unknown;
  expose?: unknown;
  message?: unknown;
}

function getClientError(
  err: unknown,
): { statusCode: number; message: string } | null {
  if (typeof err !== "object" || err === null) {
    return null;
  }

  const candidate = err as HttpClientError;
  if (candidate.expose === false) {
    return null;
  }

  const rawStatus =
    typeof candidate.statusCode === "number"
      ? candidate.statusCode
      : typeof candidate.status === "number"
        ? candidate.status
        : null;

  if (rawStatus !== null && rawStatus >= 400 && rawStatus < 500) {
    const message =
      typeof candidate.message === "string" && candidate.message.length > 0
        ? candidate.message
        : "Bad Request";
    return { statusCode: rawStatus, message };
  }

  return null;
}

/**
 * Centralized Express error handler.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const clientError =
    err instanceof AppError
      ? { statusCode: err.statusCode, message: err.message }
      : getClientError(err);

  const statusCode = clientError ? clientError.statusCode : 500;
  const message = clientError ? clientError.message : "Internal Server Error";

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
