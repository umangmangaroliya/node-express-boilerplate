import { rateLimit } from "express-rate-limit";
import { loadEnv } from "../config/env.js";

const env = loadEnv();

/**
 * Global HTTP rate limiter middleware.
 */
export const rateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      message: "Too many requests, please try again later.",
      statusCode: 429,
    },
  },
});
