import pino from "pino";
import { loadEnv } from "../config/env.js";

const env = loadEnv();

export const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
];

/**
 * Application-wide structured logger.
 * Uses `pino-pretty` in development and JSON output in production/test.
 */
export const logger = pino({
  name: env.appName,
  level: env.logLevel,
  redact: {
    paths: REDACT_PATHS,
    censor: "[REDACTED]",
  },
  ...(env.nodeEnv === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});
