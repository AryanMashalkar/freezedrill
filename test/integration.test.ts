/** Needs the local network: see README. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { drill } from "../src/engine.js";
import { inspect } from "../src/inspect.js";
import { loadScenario, toStroops } from "../src/scenario.js";

const root = new URL("../../", import.meta.url);
const scenario = (name: string) => loadScenario(fileURLToPath(new URL(`scenarios/${name}.json`, root)));
const verdicts = (cells: { target: string; control: string; verdict: string }[]) =>
  Object.fromEntries(cells.map((c) => [`${c.control} ${c.target}`, c.verdict]));
const untouched = { "freeze payer": "NO_EFFECT", "clawback payer": "NOT_EXERCISED" };
const contractCells = { "freeze contract": "INHERENT", "clawback contract": "INHERENT" };
const each = (verdict: string, control: string) =>
  Object.fromEntries(["alice", "bob", "carol"].map((p) => [`${control} ${p}`, verdict]));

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
