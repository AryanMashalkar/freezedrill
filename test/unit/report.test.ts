import assert from "node:assert/strict";
import { test } from "node:test";
import type { Cell, Report } from "../../src/engine.js";
import { shortFailures, summary, toJson, toMarkdown } from "../../src/report.js";

const cell = (extra: Partial<Cell>) =>
  ({ target: "alice", control: "clawback", verdict: "CONTAINED", steps: [], harmed: [], stuck: 0n, ...extra }) as Cell;

test("failed steps are shown even when no control was applied", () => {
  const steps = [{ name: "pay", ok: false, error: "contract under test E (#1): detail" }];
  assert.equal(shortFailures(cell({ verdict: "NOT_EXERCISED", steps })), "pay: contract under test E (#1)");
  assert.match(shortFailures(cell({ verdict: "NOT_EXERCISED" })), /nothing to claw back/);
});

test("cells that were not exercised are named and not counted as passing", () => {
  const cells = [cell({ verdict: "NOT_EXERCISED" }), cell({ target: "bob" })];
  const text = summary({ cells } as Report);
  assert.match(text, /in the 1 of 2 cells exercised/);
  assert.match(text, /1 NOT_EXERCISED, so not covered by this result: clawback alice/);
});

test("JSON and Markdown list party and contract addresses", () => {
  const run = {
    issuer: "GISSUER", assetContract: "CASSET", contractId: "CTEST", parties: { alice: "GALICE" },
    setupTxs: [], steps: [], balances: { alice: 0n, contract: 0n },
  };
  const report = {
    scenario: "t", network: "local", testedPoints: ["pay"], stepDefs: [], baseline: run,
    cells: [cell({ ...run, verdict: "NO_EFFECT", points: [] })], exitCode: 0,
  } as unknown as Report;
  const json = JSON.parse(toJson(report));
  assert.equal(json.cells[0].parties.alice, "GALICE");
  assert.equal(json.baseline.contractId, "CTEST");
  assert.match(toMarkdown(report), /party alice: `GALICE`/);
  assert.match(toMarkdown(report), /contract under test: `CTEST`/);
  assert.match(toMarkdown({ ...report, network: "testnet" }), /\(https:\/\/stellar\.expert\/explorer\/testnet\/contract\/CTEST\)/);
});
