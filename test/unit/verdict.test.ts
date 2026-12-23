import assert from "node:assert/strict";
import { test } from "node:test";
import { exitCodeFor } from "../../src/engine.js";
import { judge, worst, type VerdictInput } from "../../src/verdict.js";

// Three parties; the baseline pays alice 50 and bob 50 out of the contract.
const baseline = { payer: 0n, alice: 50n, bob: 50n, contract: 0n };
const claims = [
  { name: "alice claims", benefits: ["alice"] },
  { name: "bob claims", benefits: ["bob"] },
];
const distribute = [{ name: "distribute", benefits: ["alice", "bob"] }];

const run = (input: Partial<VerdictInput>) =>
  judge({ target: "alice", steps: claims, failed: [], baseline, final: baseline, ...input });

test("NO_EFFECT: nothing failed and every balance matches the baseline", () => {
  assert.deepEqual(run({}), { verdict: "NO_EFFECT", harmed: [], stuck: 0n });
});

test("CONTAINED: only the target's own step fails", () => {
  const result = run({ failed: ["alice claims"], final: { payer: 0n, alice: 0n, bob: 50n, contract: 50n } });
  assert.deepEqual(result, { verdict: "CONTAINED", harmed: [], stuck: 0n });
});

test("CONTAINED: a balance changes without any step failing", () => {
  assert.equal(run({ final: { ...baseline, alice: 0n } }).verdict, "CONTAINED");
});

test("FUNDS_STUCK: the contract keeps what others should have received", () => {
  const result = run({
    steps: distribute,
    failed: ["distribute"],
    final: { payer: 0n, alice: 0n, bob: 0n, contract: 100n },
  });
  assert.deepEqual(result, { verdict: "FUNDS_STUCK", harmed: ["bob"], stuck: 50n });
});

test("stuck is capped by how much extra the contract holds", () => {
  const result = run({ final: { payer: 0n, alice: 50n, bob: 0n, contract: 10n } });
  assert.equal(result.stuck, 10n);
});

test("BYSTANDERS_BLOCKED: others are short and the contract holds no extra", () => {
  const result = run({
    target: "contract",
    failed: ["alice claims", "bob claims"],
    final: { payer: 0n, alice: 0n, bob: 0n, contract: 0n },
  });
  assert.deepEqual(result, { verdict: "BYSTANDERS_BLOCKED", harmed: ["alice", "bob"], stuck: 0n });
});

test("BYSTANDERS_BLOCKED: a step serving others fails even if balances match", () => {
  assert.equal(run({ failed: ["bob claims"] }).verdict, "BYSTANDERS_BLOCKED");
});

test("BYSTANDERS_BLOCKED: a bystander is paid less without any failure", () => {
  const result = run({ final: { ...baseline, bob: 25n } });
  assert.deepEqual(result, { verdict: "BYSTANDERS_BLOCKED", harmed: ["bob"], stuck: 0n });
});

test("the worst point of a cell wins; ties go to the larger stuck amount", () => {
  const j = (verdict: "CONTAINED" | "FUNDS_STUCK" | "NOT_EXERCISED", stuck = 0n) => ({ verdict, harmed: [], stuck });
  assert.deepEqual(worst([j("CONTAINED"), j("FUNDS_STUCK", 1n), j("FUNDS_STUCK", 5n)]), j("FUNDS_STUCK", 5n));
  assert.deepEqual(worst([j("NOT_EXERCISED"), j("CONTAINED")]), j("CONTAINED"));
});

test("exit code is 1 for unaccepted harm only", () => {
  assert.equal(exitCodeFor([{ verdict: "CONTAINED" }, { verdict: "NO_EFFECT" }]), 0);
  assert.equal(exitCodeFor([{ verdict: "BYSTANDERS_BLOCKED" }]), 1);
  assert.equal(exitCodeFor([{ verdict: "FUNDS_STUCK" }]), 1);
  assert.equal(exitCodeFor([{ verdict: "FUNDS_STUCK", accepted: "known" }]), 0);
});
