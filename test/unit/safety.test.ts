import assert from "node:assert/strict";
import { test } from "node:test";
import { Networks } from "@stellar/stellar-sdk";
import { assetRefusal, decodeError } from "../../src/errors.js";
import { describeFlags, inspect, parseAsset } from "../../src/inspect.js";
import { Chain, NETWORKS, assertNotMainnet } from "../../src/network.js";

test("refuses the mainnet passphrase", async () => {
  assert.throws(() => assertNotMainnet(Networks.PUBLIC), /mainnet/);
  await assert.rejects(Chain.connect({ ...NETWORKS.testnet, passphrase: Networks.PUBLIC }), /mainnet/);
});

test("names an error after the contract that raised it", () => {
  const context = { assetContract: "CASSET", contract: "CTEST", contractErrors: { 11: "MyError" } };
  const raised = (contractId: string) => [{ contractId, code: 11 }];
  assert.equal(decodeError("x", raised("CASSET"), context), "asset contract BalanceDeauthorizedError (#11)");
  assert.equal(decodeError("x", raised("CTEST"), context), "contract under test MyError (#11)");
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
