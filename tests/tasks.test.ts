import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db/database.js";
import type { Task } from "../src/services/task.service.js";

describe("Tasks CRUD (/api/v1/tasks)", () => {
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

  it("supports create, read, update, and delete", async () => {
    // Create
    const createRes = await fetch(`${baseUrl}/api/v1/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Write CRUD tests",
        description: "Verify node:sqlite integration",
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = (await createRes.json()) as { data: Task };
    const created = createdBody.data;
    assert.equal(created.title, "Write CRUD tests");
    assert.equal(created.description, "Verify node:sqlite integration");
    assert.equal(created.completed, false);
    assert.ok(created.id > 0);

    // List
    const listRes = await fetch(`${baseUrl}/api/v1/tasks`);
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as { data: Task[] };
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.data[0]?.id, created.id);

    // Get by ID
    const getRes = await fetch(`${baseUrl}/api/v1/tasks/${created.id}`);
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as { data: Task };
    assert.equal(getBody.data.id, created.id);

    // Update
    const patchRes = await fetch(`${baseUrl}/api/v1/tasks/${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as { data: Task };
    assert.equal(patchBody.data.completed, true);
    assert.equal(patchBody.data.title, "Write CRUD tests");

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/v1/tasks/${created.id}`, {
      method: "DELETE",
    });
    assert.equal(deleteRes.status, 204);

    // Verify 404 after delete
    const afterDeleteRes = await fetch(`${baseUrl}/api/v1/tasks/${created.id}`);
    assert.equal(afterDeleteRes.status, 404);
  });

  it("returns 400 for invalid task payloads and invalid IDs", async () => {
    const invalidCreate = await fetch(`${baseUrl}/api/v1/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    });
    assert.equal(invalidCreate.status, 400);

    const invalidId = await fetch(`${baseUrl}/api/v1/tasks/abc`);
    assert.equal(invalidId.status, 400);
  });
});
