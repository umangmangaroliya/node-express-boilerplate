import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { PassThrough } from "node:stream";
import { describe, it } from "node:test";
import express from "express";
import pino from "pino";
import { z } from "zod";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { validate } from "../../src/middleware/validate.js";
import { REDACT_PATHS } from "../../src/utils/logger.js";

describe("validate middleware", () => {
  it("stores coerced query defaults and stripped keys in res.locals.validated", async () => {
    const app = express();
    const querySchema = z.object({
      page: z.coerce.number().int().positive().default(1),
    });
    const paramsSchema = z.object({
      id: z.coerce.number().int().positive(),
    });

    app.get(
      "/items/:id",
      validate({ query: querySchema, params: paramsSchema }),
      (_req, res) => {
        res.status(200).json(res.locals.validated);
      },
    );
    app.use(errorHandler);

    const server = app.listen(0);
    const { port } = server.address() as AddressInfo;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/items/42?extra=1`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        query: { page: number };
        params: { id: number };
      };
      assert.deepEqual(body.query, { page: 1 });
      assert.deepEqual(body.params, { id: 42 });
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});

describe("errorHandler", () => {
  it("delegates to next(err) when headers are already sent", () => {
    let forwardedError: unknown = null;
    const req = { method: "GET", originalUrl: "/stream" } as express.Request;
    const res = { headersSent: true } as express.Response;
    const err = new Error("stream failed");

    errorHandler(err, req, res, (nextErr?: unknown) => {
      forwardedError = nextErr;
    });

    assert.equal(forwardedError, err);
  });
});

describe("logger redaction", () => {
  it("redacts authorization and cookie headers", () => {
    const stream = new PassThrough();
    let output = "";
    stream.on("data", (chunk: Buffer) => {
      output += chunk.toString("utf8");
    });

    const testLogger = pino(
      {
        redact: {
          paths: REDACT_PATHS,
          censor: "[REDACTED]",
        },
      },
      stream,
    );

    testLogger.info(
      {
        req: {
          headers: {
            authorization: "Bearer super-secret-token",
            cookie: "session=abc123",
            host: "localhost",
          },
        },
      },
      "request completed",
    );

    const parsed = JSON.parse(output.trim()) as {
      req: { headers: Record<string, string> };
    };
    assert.equal(parsed.req.headers.authorization, "[REDACTED]");
    assert.equal(parsed.req.headers.cookie, "[REDACTED]");
    assert.equal(parsed.req.headers.host, "localhost");
  });
});
