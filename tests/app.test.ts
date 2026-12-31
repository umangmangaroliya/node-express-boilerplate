import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db/database.js";

describe("Express app", () => {
  let db: DatabaseSync;
  let server: Server;
  let baseUrl: string;

  before(async () => {
    db = createDatabase(":memory:");
    const app = createApp(db);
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
    db.close();
  });

  it("returns 200, Helmet, Request-Id, and rate-limit headers on GET /health", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("x-request-id"));
    assert.ok(res.headers.get("ratelimit-policy"));

    const body = (await res.json()) as { status: string };
    assert.deepEqual(body, { status: "ok" });
  });

  it("echoes incoming X-Request-Id header", async () => {
    const customId = "req-test-123";
    const res = await fetch(`${baseUrl}/health`, {
      headers: { "X-Request-Id": customId },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-request-id"), customId);
  });

  it("returns 200 on GET /api/v1", async () => {
    const res = await fetch(`${baseUrl}/api/v1`);
    assert.equal(res.status, 200);

    const body = (await res.json()) as { message: string };
    assert.deepEqual(body, { message: "API v1 ready" });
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
