import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSameOutcome } from "../../src/determinism.js";
import { ToolError } from "../../src/network.js";

const run = (ok: boolean, alice: bigint, error?: string) => ({
  steps: [{ name: "draw", ok, ...(error && { error }) }],
  balances: { alice, contract: 0n },
});

test("identical outcomes pass, even if error details differ", () => {
  assertSameOutcome("x", run(true, 5n), run(true, 5n));
  assertSameOutcome("x", run(false, 0n, "asset contract E (#10): a"), run(false, 0n, "asset contract E (#10): b"));
});

test("a different balance or step result is a tool error", () => {
  assert.throws(() => assertSameOutcome("x", run(true, 5n), run(true, 6n)), ToolError);
  assert.throws(() => assertSameOutcome("x", run(true, 5n), run(false, 5n, "e")), /not deterministic/);
});

test("a prefix comparison ignores what happens later", () => {
  assertSameOutcome("x", run(true, 5n), run(false, 0n, "e"), 0);
});
