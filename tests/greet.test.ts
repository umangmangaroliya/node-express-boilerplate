import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { greet } from "../src/utils/greet.js";

describe("greet", () => {
  it("greets the provided name", () => {
    assert.equal(greet("Alice"), "Hello, Alice!");
  });

  it("trims whitespace and falls back to world when empty", () => {
    assert.equal(greet("  Bob  "), "Hello, Bob!");
    assert.equal(greet("   "), "Hello, world!");
  });
});
