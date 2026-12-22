import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError.js";

/**
 * Forwards unmatched routes as a 404 AppError.
 */
export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}
