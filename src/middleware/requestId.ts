import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * Ensures every request has a correlation ID (`X-Request-Id`),
 * reusing a valid incoming header or generating a UUID v4.
 */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.header("x-request-id")?.trim();
  const requestId = incoming && incoming.length > 0 ? incoming : randomUUID();

  req.headers["x-request-id"] = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
