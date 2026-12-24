import assert from "node:assert/strict";
import { test } from "node:test";
import { Networks } from "@stellar/stellar-sdk";
import { assetRefusal, decodeError } from "../../src/errors.js";
import { describeFlags, inspect, parseAsset } from "../../src/inspect.js";
import { Chain, NETWORKS, assertNotMainnet, friendbotDelay, upToDate, retrying } from "../../src/network.js";

test("refuses the mainnet passphrase", async () => {
  assert.throws(() => assertNotMainnet(Networks.PUBLIC), /mainnet/);
  await assert.rejects(Chain.connect({ ...NETWORKS.testnet, passphrase: Networks.PUBLIC }), /mainnet/);
});

test("names an error after the contract that raised it", () => {
  const context = { assetContract: "CASSET", contract: "CTEST", contractErrors: { 11: "MyError" } };
  const raised = (contractId: string) => [{ contractId, code: 11 }];
  const raw = "HostError: Error(Contract, #11)\n";
  assert.equal(decodeError(raw, raised("CASSET"), context), "asset contract BalanceDeauthorizedError (#11)");
  assert.equal(decodeError(raw, raised("CTEST"), context), "contract under test MyError (#11)");
  assert.equal(
    decodeError("HostError: Error(WasmVm, InvalidAction)\n\nEvent log (newest first):\n ...", [], context),
    "the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction)",
  );
  assert.equal(decodeError("something else\nlog", [], context), "something else");
});

test("tells an asset contract refusal from a contract that failed on its own", () => {
  const errors = [{ contractId: "CASSET", code: 11 }];
  assert.equal(assetRefusal("HostError: Error(Contract, #11)\n", errors, "CASSET"), 11);
  assert.equal(assetRefusal("HostError: Error(WasmVm, InvalidAction)", errors, "CASSET"), undefined);
  assert.equal(assetRefusal("HostError: Error(Contract, #11)", errors, "COTHER"), undefined);
});

test("a caught asset error is not blamed for the contract's own error of the same number", () => {
  const context = { assetContract: "CASSET", contract: "CTEST", contractErrors: { 11: "NeedsReview" } };
  const raw = "HostError: Error(Contract, #11)\n";
  // try_transfer: the asset raises, the caller records it, then fails on its own.
  const spoof = [
    { contractId: "CASSET", code: 11 },
    { contractId: "CTEST", code: 11, relayed: true },
    { contractId: "CTEST", code: 11 },
  ];
  assert.equal(assetRefusal(raw, spoof, "CASSET"), undefined);
  assert.equal(decodeError(raw, spoof, context), "contract under test NeedsReview (#11)");
  // Plain transfer: the caller only passes the asset's error on.
  const propagated = spoof.slice(0, 2);
  assert.equal(assetRefusal(raw, propagated, "CASSET"), 11);
  assert.match(decodeError(raw, propagated, context), /^asset contract BalanceDeauthorizedError/);
  // A trap after a caught refusal is a trap.
  assert.match(decodeError("HostError: Error(WasmVm, InvalidAction)", spoof, context), /contract trapped/);
});

test("backs off when friendbot rate limits", () => {
  assert.equal(friendbotDelay(0, 500), 1000);
  assert.equal(friendbotDelay(0, 429), 5000);
  assert.equal(friendbotDelay(1, 429, "12"), 12_000);
  assert.equal(friendbotDelay(9, 429), 60_000);
});

test("an RPC answer older than our last transaction is asked for again", async () => {
  const ledgers = [4, 4, 5];
  const answer = await upToDate(5, async () => ({ latestLedger: ledgers.shift()! }), async () => {});
  assert.equal(answer.latestLedger, 5);
  await assert.rejects(upToDate(5, async () => ({ latestLedger: 1 }), async () => {}), /stayed behind/);
});

test("parses CODE:ISSUER and explains flags", () => {
  assert.throws(() => parseAsset("USDC"), /CODE:ISSUER/);
  assert.throws(() => parseAsset("USDC:GABC"), /CODE:ISSUER/);
  const lines = describeFlags({
    auth_required: false, auth_revocable: true, auth_immutable: false, auth_clawback_enabled: false,
  }).join("\n");
  assert.match(lines, /freeze: +APPLIES/);
  assert.match(lines, /clawback: +not enabled/);
  assert.match(lines, /NOT immutable/);
});

test("inspect gives up on a Horizon that never answers", async (t) => {
  t.mock.method(globalThis, "fetch", (_url: string, { signal }: RequestInit) => {
    const keepAlive = setInterval(() => {}, 1000);
    return new Promise((_, reject) =>
      signal!.addEventListener("abort", () => {
        clearInterval(keepAlive);
        reject(signal!.reason);
      }),
    );
  });
  const asset = "USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
  await assert.rejects(inspect(asset, "mainnet", 20), /Horizon request failed.*timeout/i);
});

test("a dropped request is asked again, and a dead endpoint is named", async () => {
  const noWait = async () => {};
  let calls = 0;
  const flaky = async () => {
    if (++calls < 3) throw new Error("socket hang up");
    return "ok";
  };
  assert.equal(await retrying("simulation", flaky, noWait), "ok");
  await assert.rejects(retrying("simulation", async () => Promise.reject(new Error("503")), noWait), /simulation failed 5 times: 503/);
});
