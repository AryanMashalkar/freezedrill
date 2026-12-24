import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBaseline, exitCodeFor } from "../../src/engine.js";
import { judge, worst, type VerdictInput } from "../../src/verdict.js";

// Three parties; the baseline pays alice 50 and bob 50 out of the contract.
const baseline = { payer: 0n, alice: 50n, bob: 50n, contract: 0n };
const claims = [
  { name: "alice claims", benefits: ["alice"] },
  { name: "bob claims", benefits: ["bob"] },
];
const distribute = [{ name: "distribute", benefits: ["alice", "bob"] }];

const run = (input: Partial<VerdictInput>) =>
  judge({ target: "alice", control: "freeze", steps: claims, failed: [], baseline, final: baseline, ...input });

test("NO_EFFECT: nothing failed and every balance matches the baseline", () => {
  assert.deepEqual(run({}), { verdict: "NO_EFFECT", harmed: [], stuck: 0n });
});

test("CONTAINED: only the target's own step fails", () => {
  const result = run({ failed: [{ name: "alice claims" }], final: { payer: 0n, alice: 0n, bob: 50n, contract: 50n } });
  assert.deepEqual(result, { verdict: "CONTAINED", harmed: [], stuck: 0n });
});

test("CONTAINED: a balance changes without any step failing", () => {
  assert.equal(run({ final: { ...baseline, alice: 0n } }).verdict, "CONTAINED");
});

test("FUNDS_STUCK: the contract keeps what others should have received", () => {
  const result = run({
    steps: distribute,
    failed: [{ name: "distribute" }],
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
    failed: [{ name: "alice claims" }, { name: "bob claims" }],
    final: { payer: 0n, alice: 0n, bob: 0n, contract: 0n },
  });
  assert.deepEqual(result, { verdict: "BYSTANDERS_BLOCKED", harmed: ["alice", "bob"], stuck: 0n });
});

test("BYSTANDERS_BLOCKED: a step serving others fails even if balances match", () => {
  assert.equal(run({ failed: [{ name: "bob claims" }] }).verdict, "BYSTANDERS_BLOCKED");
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

test("the target's own share left in the contract is not stuck money of others", () => {
  // The contract keeps alice's 50; bob is short for another reason.
  const result = run({ failed: ["alice claims"].map((name) => ({ name })), final: { payer: 50n, alice: 0n, bob: 20n, contract: 50n } });
  assert.deepEqual(result, { verdict: "BYSTANDERS_BLOCKED", harmed: ["bob"], stuck: 0n });
});

test("a clawed amount is not mistaken for the target's share still in the contract", () => {
  const result = run({ control: "clawback", clawed: 50n, final: { payer: 0n, alice: 0n, bob: 0n, contract: 50n } });
  assert.equal(result.stuck, 50n);
});

test("a short party that no step lists in benefits still counts", () => {
  const result = run({ final: { payer: 0n, alice: 50n, bob: 50n, contract: 30n }, baseline: { ...baseline, payer: 30n } });
  assert.deepEqual(result, { verdict: "FUNDS_STUCK", harmed: ["payer"], stuck: 30n });
});

test("an optional step that fails is judged on final balances only", () => {
  const steps = [
    { name: "distribute", benefits: ["alice", "bob"], optional: true },
    { name: "bob claims", benefits: ["bob"], optional: true },
  ];
  const recovered = run({ steps, failed: [{ name: "distribute" }], final: { payer: 0n, alice: 0n, bob: 50n, contract: 50n } });
  assert.deepEqual(recovered, { verdict: "CONTAINED", harmed: [], stuck: 0n });
  const lost = run({ steps, failed: [{ name: "distribute" }], final: { payer: 0n, alice: 0n, bob: 0n, contract: 100n } });
  assert.deepEqual(lost, { verdict: "FUNDS_STUCK", harmed: ["bob"], stuck: 50n });
});

test("only optional steps may fail in the baseline, and not all of them", () => {
  const scenario = { steps: [{ optional: false }, { optional: true }] } as Parameters<typeof checkBaseline>[0];
  const steps = (...ok: boolean[]) => ({ steps: ok.map((o, i) => ({ name: `s${i}`, ok: o })) });
  checkBaseline(scenario, steps(true, false));
  assert.throws(() => checkBaseline(scenario, steps(false, true)), /baseline failed at step "s0"/);
  const allOptional = { steps: [{ optional: true }] } as typeof scenario;
  assert.throws(() => checkBaseline(allOptional, steps(false)), /no step succeeded/);
});

const frozenContract = {
  target: "contract",
  exposed: 100n,
  baseline: { ...baseline, contract: 0n },
  final: { payer: 0n, alice: 0n, bob: 0n, contract: 100n },
};
const flow = (from: string, to: string, amount: bigint) => ({ from, to, amount });
const refused = (name: string, assetError = 11) => ({ name, assetError, flows: [flow("contract", "alice", 50n)] });

test("INHERENT: the asset contract refuses the contract's own frozen or removed balance", () => {
  const result = run({ ...frozenContract, failed: [refused("alice claims"), refused("bob claims")] });
  assert.deepEqual(result, { verdict: "INHERENT", harmed: ["alice", "bob"], stuck: 100n });
  const clawed = run({
    ...frozenContract,
    control: "clawback",
    failed: [refused("alice claims", 10)],
    final: { payer: 0n, alice: 0n, bob: 50n, contract: 0n },
  });
  assert.equal(clawed.verdict, "INHERENT");
});

test("not INHERENT when anything else failed, or more is lost than was exposed", () => {
  const other = run({ ...frozenContract, failed: [refused("alice claims"), { name: "bob claims" }] });
  assert.equal(other.verdict, "FUNDS_STUCK");
  const more = run({ ...frozenContract, exposed: 50n, failed: [refused("alice claims"), refused("bob claims")] });
  assert.equal(more.verdict, "FUNDS_STUCK");
  const party = run({ target: "alice", exposed: 100n, failed: [refused("bob claims")] });
  assert.equal(party.verdict, "BYSTANDERS_BLOCKED");
});

test("not INHERENT when money was only routed through the contract, whatever the amount", () => {
  // Same contract, same step: alice pays bob through the contract, which also holds 100.
  for (const amount of [10n, 150n]) {
    const result = run({
      target: "contract",
      exposed: 100n,
      failed: [{ name: "pay", assetError: 11, flows: [flow("alice", "contract", amount), flow("contract", "bob", amount)] }],
      steps: [{ name: "pay", benefits: ["bob"] }],
      baseline: { alice: amount, bob: 0n, contract: 100n },
      final: { alice: amount, bob: 0n, contract: 100n },
    });
    assert.notEqual(result.verdict, "INHERENT", `amount ${amount}`);
    assert.equal(result.verdict, "BYSTANDERS_BLOCKED");
  }
});

test("not INHERENT when others lose more than the failed steps paid from the contract's balance", () => {
  const flows = [flow("payer", "contract", 90n), flow("contract", "alice", 50n), flow("contract", "bob", 50n)];
  const result = run({ ...frozenContract, failed: [{ name: "distribute", assetError: 11, flows }], steps: distribute });
  assert.equal(result.verdict, "FUNDS_STUCK");
});

// claim-payout with its funding listed as a step.
const fundThenClaim = {
  baseline: { payer: 0n, alice: 50n, bob: 50n, contract: 0n },
  final: { payer: 100n, alice: 0n, bob: 0n, contract: 0n },
  steps: [{ name: "fund", benefits: ["alice", "bob"] }, ...claims],
};
const fund = { name: "fund", assetError: 11, flows: [flow("payer", "contract", 100n)] };
const unfunded = (name: string) => ({ name, flows: [flow("contract", name.split(" ")[0]!, 50n)] });
const allFailed = [fund, unfunded("alice claims"), unfunded("bob claims")];

test("INHERENT: refused funding and the payouts it starves, whoever of the two was targeted", () => {
  // Nothing had reached the contract, so nothing was "exposed".
  for (const target of ["payer", "contract"]) {
    const result = run({ ...fundThenClaim, target, exposed: 0n, failed: allFailed });
    assert.equal(result.verdict, "INHERENT", target);
    assert.deepEqual(result.harmed, ["alice", "bob"]);
  }
});

test("not INHERENT when refused funding leaves earlier money stuck, or explains too little", () => {
  // alice's share was in the contract already and cannot be claimed either.
  const stuck = run({
    ...fundThenClaim, target: "payer", failed: allFailed,
    final: { payer: 50n, alice: 0n, bob: 0n, contract: 50n },
  });
  assert.equal(stuck.verdict, "FUNDS_STUCK");
  const small = { ...fund, flows: [flow("payer", "contract", 10n)] };
  assert.notEqual(run({ ...fundThenClaim, target: "payer", failed: [small, unfunded("bob claims")] }).verdict, "INHERENT");
});

test("not INHERENT when one pay-in pools two sources, or fails for the contract's own reason", () => {
  const pooled = { ...fund, flows: [flow("payer", "contract", 50n), flow("carol", "contract", 50n)] };
  assert.notEqual(run({ ...fundThenClaim, target: "payer", failed: [pooled] }).verdict, "INHERENT");
  const own = { ...fund, assetError: undefined as unknown as number };
  assert.notEqual(run({ ...fundThenClaim, target: "payer", failed: [own] }).verdict, "INHERENT");
});

test("a frozen payer's routed payment is INHERENT; through a frozen contract it is not", () => {
  const flows = [flow("payer", "contract", 50n), flow("contract", "alice", 50n)];
  const input = {
    failed: [{ name: "pay", assetError: 11, flows }],
    steps: [{ name: "pay", benefits: ["alice"] }],
    baseline: { payer: 0n, alice: 50n, contract: 0n },
    final: { payer: 50n, alice: 0n, contract: 0n },
  };
  assert.equal(run({ ...input, target: "payer" }).verdict, "INHERENT");
  assert.equal(run({ ...input, target: "contract", exposed: 100n }).verdict, "BYSTANDERS_BLOCKED");
});

test("exit code is 1 for avoidable harm only", () => {
  assert.equal(exitCodeFor([{ verdict: "CONTAINED" }, { verdict: "INHERENT" }, { verdict: "NOT_EXERCISED" }]), 0);
  assert.equal(exitCodeFor([{ verdict: "BYSTANDERS_BLOCKED" }]), 1);
  assert.equal(exitCodeFor([{ verdict: "FUNDS_STUCK" }]), 1);
});

test("a frozen pool keeping one deposit and refusing the next is inherent", () => {
  // Found by drilling Blend: alice had supplied 60, bob's 40 was refused.
  const flow = (from: string, to: string, amount: bigint) => [{ from, to, amount }];
  const result = judge({
    target: "contract",
    control: "freeze",
    steps: [
      { name: "bob supplies", benefits: ["bob"] },
      { name: "alice withdraws", benefits: ["alice"] },
      { name: "bob withdraws", benefits: ["bob"] },
    ],
    failed: [
      { name: "bob supplies", assetError: 11, flows: flow("bob", "contract", 40n) },
      { name: "alice withdraws", assetError: 11, flows: flow("contract", "alice", 60n) },
      { name: "bob withdraws", flows: flow("contract", "bob", 40n) },
    ],
    exposed: 100n,
    baseline: { alice: 100n, bob: 100n, contract: 0n },
    final: { alice: 40n, bob: 100n, contract: 60n },
  });
  assert.equal(result.verdict, "INHERENT");
});
