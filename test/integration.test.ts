/** Needs the local network: see README. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { drill, exitCodeFor } from "../src/engine.js";
import { inspect } from "../src/inspect.js";
import { ToolError } from "../src/network.js";
import { loadScenario, parseScenario, toStroops } from "../src/scenario.js";

const root = new URL("../../", import.meta.url);
const scenario = (name: string) => loadScenario(fileURLToPath(new URL(`scenarios/${name}.json`, root)));
const verdicts = (cells: { target: string; control: string; verdict: string }[]) =>
  Object.fromEntries(cells.map((c) => [`${c.control} ${c.target}`, c.verdict]));
const untouched = { "freeze payer": "NO_EFFECT", "clawback payer": "NOT_EXERCISED" };
const contractCells = { "freeze contract": "INHERENT", "clawback contract": "INHERENT" };
const each = (verdict: string, control: string) =>
  Object.fromEntries(["alice", "bob", "carol"].map((p) => [`${control} ${p}`, verdict]));

/** A scenario on test/fixtures/drill_fixtures.wasm; recipients are alice, bob and carol. */
function fixture(setup: string[], steps: { name: string; call: string; signer?: string; optional?: boolean }[]) {
  const parsed = parseScenario({
    name: "fixture",
    asset: { revocable: true, clawback: true },
    parties: ["payer", "alice", "bob", "carol"],
    mint: { payer: "100" },
    contract: { wasm: "x", constructor: ["@asset", "@payer", ["@alice", "@bob", "@carol"]] },
    setup: setup.map((call) => ({ call, signer: "payer" })),
    steps: steps.map(({ signer = "payer", ...step }) => ({
      ...step,
      signer,
      args: step.call === "claim" ? [`@${signer}`] : [],
      benefits: step.call === "claim" ? [signer] : ["alice", "bob", "carol"],
    })),
  });
  parsed.contract.wasm = fileURLToPath(new URL("test/fixtures/drill_fixtures.wasm", root));
  return parsed;
}

test("a random recipient is a tool error, never a verdict", async () => {
  const lottery = fixture(["fund"], [{ name: "draw", call: "draw" }]);
  await assert.rejects(drill(lottery, { network: "local" }), (error: Error) => {
    assert.ok(error instanceof ToolError);
    assert.match(error.message, /failed on chain after it simulated successfully|not deterministic/);
    return true;
  });
});

test("a random amount is caught by running the baseline twice", async () => {
  const split = fixture(["fund"], [{ name: "split", call: "split" }]);
  await assert.rejects(drill(split, { network: "local" }), /baseline run twice: not deterministic/);
});

test("harm that only shows at a later step is found and named", async () => {
  const scenario = fixture([], [{ name: "register", call: "register" }, { name: "pay", call: "pay" }]);
  const report = await drill(scenario, { network: "local" });
  const alice = report.cells.find((c) => c.target === "alice" && c.control === "freeze")!;
  assert.equal(alice.verdict, "FUNDS_STUCK");
  assert.equal(alice.appliedBefore, "pay");
  assert.deepEqual(alice.points.map((p) => p.verdict), ["CONTAINED", "FUNDS_STUCK"]);
  assert.equal(report.exitCode, 1);
  const early = await drill(scenario, { network: "local", at: "register" });
  assert.equal(early.cells.find((c) => c.target === "alice" && c.control === "freeze")!.verdict, "CONTAINED");
});

test("a fallback claim rescues the others when the batch payment fails", async () => {
  const claims = ["alice", "bob", "carol"].map((signer) => ({ name: `${signer} claims`, call: "claim", signer, optional: true }));
  const distribute = { name: "distribute", call: "distribute", optional: true };
  const freezeBob = async (steps: Parameters<typeof fixture>[1]) => {
    const report = await drill(fixture(["fund"], steps), { network: "local", at: "distribute" });
    return report.cells.find((c) => c.target === "bob" && c.control === "freeze")!;
  };
  const rescued = await freezeBob([distribute, ...claims]);
  assert.equal(rescued.verdict, "CONTAINED");
  assert.deepEqual(rescued.harmed, []);
  assert.equal((await freezeBob([distribute])).verdict, "FUNDS_STUCK");
});

test("a payment routed through the contract is harm, whatever its size", async () => {
  // The regression: at 10 (less than the 100 held) this was INHERENT, at 150 it was not.
  for (const amount of ["10", "150"]) {
    const router = fixture([], [{ name: "alice pays bob", call: "route", signer: "alice" }]);
    router.parties = ["payer", "alice", "bob", "carol", "dave"];
    router.mint = { dave: "100", alice: amount };
    router.setup = [{ call: "deposit", signer: "dave", args: ["@dave", { amount: "100" }] }];
    router.steps[0]!.args = ["@alice", "@bob", { amount }];
    router.steps[0]!.benefits = ["bob"];
    const report = await drill(router, { network: "local" });
    const held = report.cells.find((c) => c.target === "contract" && c.control === "freeze")!;
    assert.equal(held.verdict, "BYSTANDERS_BLOCKED", `amount ${amount}`);
    assert.equal(report.exitCode, 1);
  }
});

test("a contract's own Error(#11) after try_transfer is not blamed on the asset", async () => {
  for (const call of ["settle", "settle_panic"]) {
    const spoof = fixture([], [{ name: "settle", call, signer: "alice" }]);
    spoof.setup = [{ call: "deposit", signer: "payer", args: ["@payer", { amount: "10" }] }];
    spoof.steps[0]!.args = ["@alice"];
    const report = await drill(spoof, { network: "local" });
    const held = report.cells.find((c) => c.target === "contract" && c.control === "freeze")!;
    assert.equal(held.steps[0]!.error, "contract under test NeedsReview (#11)", call);
    assert.equal(held.steps[0]!.assetError, undefined);
    assert.equal(held.verdict, "FUNDS_STUCK");
  }
});

test("a struct returned by setup, an enum, a map and an option reach the contract", async () => {
  const receipt = fixture([], [{ name: "redeem", call: "redeem", signer: "alice" }]);
  receipt.mint = { alice: "10" };
  receipt.setup = [{ call: "open", signer: "alice", args: ["@alice", { amount: "10" }], as: "receipt" }];
  receipt.steps[0]!.args = [
    "$receipt",
    { enum: ["UpTo", { u32: 3 }] },
    { map: [[{ u64: "2" }, { i64: "2" }], [{ u64: "1" }, { i64: "-1" }]] },
    { void: true },
  ];
  const report = await drill(receipt, { network: "local" });
  assert.equal(report.baseline.steps[0]!.ok, true);
});

test("batch-payout: one frozen recipient strands everyone else's money", async () => {
  const report = await drill(await scenario("batch-payout"), { network: "local" });
  assert.deepEqual(verdicts(report.cells), {
    ...contractCells, ...untouched, ...each("FUNDS_STUCK", "freeze"), ...each("NOT_EXERCISED", "clawback"),
  });
  assert.equal(report.exitCode, 1);
  const alice = report.cells.find((c) => c.target === "alice" && c.control === "freeze")!;
  assert.equal(alice.stuck, toStroops("50"));
  assert.deepEqual(alice.harmed, ["bob", "carol"]);
  assert.match(alice.steps[0]!.error!, /asset contract BalanceDeauthorizedError/);
  assert.match(alice.controlTx!, /^[0-9a-f]{64}$/);
});

test("claim-payout: a frozen recipient only blocks itself, at every point", async () => {
  const report = await drill(await scenario("claim-payout"), { network: "local" });
  assert.deepEqual(verdicts(report.cells), {
    ...contractCells, ...untouched, ...each("CONTAINED", "freeze"),
    // Recipients can be clawed once paid; carol is paid last, so never before a step.
    "clawback alice": "CONTAINED", "clawback bob": "CONTAINED",
    "clawback carol": "NOT_EXERCISED",
  });
  assert.equal(report.exitCode, 0);
  const bob = report.cells.find((c) => c.target === "bob" && c.control === "clawback")!;
  assert.equal(bob.appliedBefore, "carol claims");
});

test("claim-payout with funding listed as a step still passes, and says what is inherent", async () => {
  const funded = await scenario("claim-payout");
  funded.setup = [];
  funded.steps.unshift({ name: "payer funds", call: "fund", signer: "payer", args: [], benefits: ["alice", "bob", "carol"], optional: false });
  const report = await drill(funded, { network: "local" });
  const cell = (name: string) => report.cells.find((c) => `${c.control} ${c.target}` === name)!;
  for (const name of ["freeze payer", "clawback payer", "freeze contract", "clawback contract"]) {
    assert.equal(cell(name).verdict, "INHERENT", name);
  }
  assert.deepEqual(cell("freeze payer").harmed, ["alice", "bob", "carol"]);
  assert.equal(report.exitCode, 0);
});

test("third-party timelock: no avoidable harm, and the second claimant covers a frozen first", async () => {
  const report = await drill(await scenario("timelock"), { network: "local" });
  assert.deepEqual(verdicts(report.cells), {
    "freeze contract": "INHERENT", "clawback contract": "INHERENT",
    "freeze payer": "INHERENT", "clawback payer": "INHERENT",
    "freeze bob": "CONTAINED", "clawback bob": "CONTAINED",
    "freeze carol": "NO_EFFECT", "clawback carol": "NOT_EXERCISED",
  });
  assert.equal(report.exitCode, 0);
});

test("stranded money is not hidden by what the baseline leaves in the contract", async () => {
  const scenario = parseScenario({
      name: "collateral-vault",
      asset: { revocable: true, clawback: true },
      parties: ["buyer", "seller", "c"],
      mint: { buyer: "30", seller: "5" },
      contract: { wasm: "drill_fixtures.wasm", constructor: ["@asset", "@buyer", ["@c"]] },
      setup: [{ call: "deposit", signer: "seller", args: ["@seller", { amount: "5" }] }],
      steps: [
        { name: "buyer_deposit", call: "deposit", signer: "buyer", args: ["@buyer", { amount: "30" }], benefits: ["c"] },
        { name: "distribute", call: "distribute", signer: "seller", args: [], benefits: ["c"] },
      ],
  });
  scenario.contract.wasm = fileURLToPath(new URL("test/fixtures/drill_fixtures.wasm", root));
  const report = await drill(scenario, { network: "local" });
  const cell = report.cells.find((c) => c.target === "buyer" && c.control === "freeze")!;
  assert.equal(cell.verdict, "FUNDS_STUCK");
  assert.equal(exitCodeFor(report.cells), 1);
});

test("a call that needs two signatures runs when the second is named", async () => {
  const joint = fixture(["fund"], [{ name: "joint", call: "joint" }]);
  joint.steps[0]!.args = ["@payer", "@alice"];
  joint.steps[0]!.benefits = ["alice"];
  await assert.rejects(drill(joint, { network: "local" }), /also needs "alice" to sign: add "cosigners"/);
  joint.steps[0]!.cosigners = ["alice"];
  const report = await drill(joint, { network: "local" });
  assert.equal(report.baseline.balances.alice, toStroops("10"));
  assert.equal(report.cells.find((c) => c.target === "alice" && c.control === "freeze")!.verdict, "CONTAINED");
});

test("--at narrows to one point", async () => {
  const report = await drill(await scenario("claim-payout"), { network: "local", at: "carol claims" });
  assert.deepEqual(report.testedPoints, ["carol claims"]);
  const alice = report.cells.find((c) => c.target === "alice" && c.control === "clawback")!;
  assert.equal(alice.verdict, "CONTAINED");
  assert.equal(alice.balances.alice, 0n);
  assert.equal(alice.balances.bob, toStroops("30"));
});

test("a party called constructor is funded like any other", async () => {
  const renamed = await scenario("claim-payout");
  renamed.parties.push("constructor");
  const report = await drill(renamed, { network: "local", at: "alice claims" });
  assert.equal(report.baseline.balances.constructor, 0n);
  assert.match(report.baseline.parties["constructor"]!, /^G/);
});

test("a failing baseline is a tool error", async () => {
  const broken = await scenario("claim-payout");
  broken.steps.push({ ...broken.steps[0]!, name: "alice claims twice" });
  await assert.rejects(drill(broken, { network: "local" }), /baseline failed at step "alice claims twice".*NothingToClaim/);
});

test("CLI exits 2 on a tool error", () => {
  const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));
  const result = spawnSync(process.execPath, [cli, "run", "no-such-file.json"], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /cannot read scenario/);
});

test("inspect reads the flags of an asset on the local network", async () => {
  const report = await drill(await scenario("claim-payout"), { network: "local" });
  const output = await inspect(`DRILL:${report.baseline.issuer}`, "local");
  assert.match(output, /freeze: +APPLIES/);
  assert.match(output, /clawback: +APPLIES/);
});
