import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";

describe("Express app", () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("returns 200 on GET /health with Helmet and Request-Id, bypassing rate limiter", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("x-request-id"));
    assert.equal(res.headers.get("ratelimit-policy"), null);

    const body = (await res.json()) as { status: string };
    assert.deepEqual(body, { status: "ok" });
  });

  it("echoes valid X-Request-Id and replaces invalid X-Request-Id", async () => {
    const customId = "req-test_123.abc";
    const validRes = await fetch(`${baseUrl}/health`, {
      headers: { "X-Request-Id": customId },
    });
    assert.equal(validRes.status, 200);
    assert.equal(validRes.headers.get("x-request-id"), customId);

    const invalidId = "bad id with spaces and $pecial!";
    const invalidRes = await fetch(`${baseUrl}/health`, {
      headers: { "X-Request-Id": invalidId },
    });
    assert.equal(invalidRes.status, 200);
    const returnedId = invalidRes.headers.get("x-request-id");
    assert.ok(returnedId);
    assert.notEqual(returnedId, invalidId);
    assert.match(returnedId, /^[0-9a-f-]{36}$/i);

    const tooLongId = "a".repeat(129);
    const longRes = await fetch(`${baseUrl}/health`, {
      headers: { "X-Request-Id": tooLongId },
    });
    assert.equal(longRes.status, 200);
    assert.notEqual(longRes.headers.get("x-request-id"), tooLongId);
  });

  it("returns 200, rate-limit headers, and wildcard CORS without credentials on GET /api/v1", async () => {
    const res = await fetch(`${baseUrl}/api/v1`, {
      headers: { Origin: "https://example.com" },
    });
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("ratelimit-policy"));
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.equal(res.headers.get("access-control-allow-credentials"), null);

    const body = (await res.json()) as { message: string };
    assert.deepEqual(body, { message: "API v1 ready" });
  });

  it("returns 400 for malformed JSON bodies instead of 500", async () => {
    const res = await fetch(`${baseUrl}/api/v1`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ invalid json",
    });
    assert.equal(res.status, 400);

    const body = (await res.json()) as {
      error: { message: string; statusCode: number };
    };
    assert.equal(body.error.statusCode, 400);
  });

  it("returns 413 for oversized payloads instead of 500", async () => {
    const largePayload = JSON.stringify({ data: "x".repeat(150_000) });
    const res = await fetch(`${baseUrl}/api/v1`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: largePayload,
    });
    assert.equal(res.status, 413);

    const body = (await res.json()) as {
      error: { message: string; statusCode: number };
    };
    assert.equal(body.error.statusCode, 413);
  });

  it("returns 404 JSON for unknown routes", async () => {
    const res = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(res.status, 404);

    const body = (await res.json()) as {
      error: { message: string; statusCode: number };
    };
    assert.equal(body.error.statusCode, 404);
    assert.match(body.error.message, /Route not found/);
  });
});
