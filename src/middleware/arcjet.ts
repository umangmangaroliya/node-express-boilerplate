import { isSpoofedBot } from "@arcjet/inspect";
import arcjet, { detectBot, shield, tokenBucket } from "@arcjet/node";
import { loadEnv } from "../config/env.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logger } from "../utils/logger.js";

const env = loadEnv();

const aj = env.arcjetKey
  ? arcjet({
      key: env.arcjetKey,
      rules: [
        shield({ mode: env.arcjetMode }),
        detectBot({
          mode: env.arcjetMode,
          allow: ["CATEGORY:SEARCH_ENGINE"],
        }),
        tokenBucket({
          mode: env.arcjetMode,
          refillRate: 5,
          interval: 10,
          capacity: 10,
        }),
      ],
    })
  : null;

if (!aj && env.nodeEnv !== "test") {
  logger.warn("ARCJET_KEY is not set; Arcjet protection is disabled");
}

/**
 * Protects incoming requests with Arcjet Shield, Bot Detection, and Token Bucket rate limiting.
 * Skips evaluation if `ARCJET_KEY` is not configured.
 */
export const arcjetMiddleware = asyncHandler(async (req, _res, next) => {
  if (!aj) {
    next();
    return;
  }

  const decision = await aj.protect(req, { requested: 1 });

  if (decision.isDenied()) {
    if (decision.reason.isRateLimit()) {
      next(new AppError("Too many requests", 429));
      return;
    }

    if (decision.reason.isBot()) {
      next(new AppError("Forbidden: Bot access denied", 403));
      return;
    }

    if (decision.reason.isShield()) {
      next(new AppError("Forbidden: Suspicious activity detected", 403));
      return;
    }

    next(new AppError("Access denied", 403));
    return;
  }

  if (decision.results.some(isSpoofedBot)) {
    next(new AppError("Forbidden: Spoofed bot detected", 403));
    return;
  }

  next();
});
