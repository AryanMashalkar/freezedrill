import assert from "node:assert/strict";
import { test } from "node:test";
import { advise } from "../../src/advice.js";
import type { Report } from "../../src/engine.js";

const flows = [
  { from: "contract", to: "alice", amount: 5n },
  { from: "contract", to: "bob", amount: 3n },
];
const failed = { name: "pay", ok: false, assetError: 11 };
const report = (cells: object[]) =>
  ({ baseline: { steps: [{ name: "pay", ok: true, flows }] }, cells }) as unknown as Report;

test("a batch payment undone by one recipient points at claiming, once for all such cells", () => {
  const cell = (target: string) => ({ target, control: "freeze", verdict: "FUNDS_STUCK", steps: [failed] });
  const [first, second, ...rest] = advise(report([cell("alice"), cell("bob")]));
  assert.match(first!.text, /pays several parties in one transaction/);
  assert.deepEqual(first!.cells, ["freeze alice", "freeze bob"]);
  assert.match(second!.text, /stuck money out/);
  assert.equal(rest.length, 0);
});

test("no advice for harm contract code cannot override, or for no harm", () => {
  const cells = ["INHERENT", "CONTAINED"].map((verdict) => ({ target: "alice", control: "freeze", verdict, steps: [failed] }));
  assert.deepEqual(advise(report(cells)), []);
});
