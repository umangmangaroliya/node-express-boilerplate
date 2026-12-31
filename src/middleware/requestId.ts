import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,128}$/;

/**
 * Ensures every request has a correlation ID (`X-Request-Id`),
 * reusing a valid incoming header (1–128 chars, `[a-zA-Z0-9._-]`) or generating a UUID v4.
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.header("x-request-id")?.trim();
  const requestId =
    incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();

  req.headers["x-request-id"] = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
