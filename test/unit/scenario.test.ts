import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fromStroops, loadScenario, parseScenario, toStroops } from "../../src/scenario.js";

const valid = () => ({
  name: "t",
  asset: { revocable: true, clawback: false },
  parties: ["payer", "alice"],
  mint: { payer: "10" },
  contract: { wasm: "x.wasm", constructor: ["@asset", "@payer"] as unknown[] },
  setup: [{ call: "fund", signer: "payer" }],
  steps: [{ name: "pay", call: "pay", signer: "payer", benefits: ["alice"] }],
});

test("accepts a valid scenario and fills defaults", () => {
  const scenario = parseScenario(valid());
  assert.deepEqual(scenario.setup[0]!.args, []);
});

const invalid: [string, (s: any) => void, RegExp][] = [
  ["unknown field", (s) => (s.extra = 1), /scenario\.extra: unknown field/],
  ["clawback without revocable", (s) => (s.asset = { revocable: false, clawback: true }), /requires revocable/],
  ["no controls", (s) => (s.asset = { revocable: false, clawback: false }), /no controls/],
  ["reserved party name", (s) => s.parties.push("contract"), /reserved/],
  ["duplicate party", (s) => s.parties.push("alice"), /duplicate party/],
  ["unknown signer", (s) => (s.steps[0].signer = "eve"), /steps\[0\]\.signer: unknown party "eve"/],
  ["unknown reference", (s) => (s.contract.constructor = ["@eve"]), /unknown reference "@eve"/],
  ["@contract in constructor", (s) => (s.contract.constructor = ["@contract"]), /does not exist yet/],
  ["bare string argument", (s) => (s.contract.constructor = ["alice"]), /not a reference/],
  ["bad amount", (s) => (s.mint.payer = "1.123456789"), /not an amount/],
  ["mint for a stranger", (s) => (s.mint.eve = "1"), /mint\.eve: unknown field/],
  ["step without beneficiaries", (s) => (s.steps[0].benefits = []), /at least one party/],
  ["no steps", (s) => (s.steps = []), /at least one step/],
  ["duplicate step", (s) => s.steps.push({ ...s.steps[0] }), /duplicate step/],
  ["acceptedRisks (removed: harm cannot be waved through)", (s) => (s.acceptedRisks = []), /acceptedRisks: unknown field/],
];

for (const [name, mutate, message] of invalid) {
  test(`rejects ${name}`, () => {
    const scenario = valid();
    mutate(scenario);
    assert.throws(() => parseScenario(scenario), message);
  });
}

test("converts amounts without floating point", () => {
  assert.equal(toStroops("0.0000001"), 1n);
  assert.equal(toStroops("922337203685.4775807"), 9223372036854775807n);
  assert.equal(fromStroops(505_000_000n), "50.5");
});

test("shipped scenarios are valid", async () => {
  for (const name of ["batch-payout", "claim-payout"]) {
    const file = fileURLToPath(new URL(`../../../scenarios/${name}.json`, import.meta.url));
    assert.equal((await loadScenario(file)).name, name);
  }
});

test("a deployer must be a party and a literal address must be well formed", async () => {
  const load = async () => JSON.parse(await readFile(new URL("../../../scenarios/blend-pool.json", import.meta.url), "utf8"));
  assert.equal(parseScenario(await load()).contract.deployer, "admin");
  const stranger = await load();
  stranger.contract.deployer = "mallory";
  assert.throws(() => parseScenario(stranger), /unknown party/);
  const typo = await load();
  typo.contract.constructor[2] = { address: "CNOPE" };
  assert.throws(() => parseScenario(typo), /contract or account address/);
});

test("a string argument may be empty", async () => {
  const scenario = JSON.parse(await readFile(new URL("../../../scenarios/blend-pool.json", import.meta.url), "utf8"));
  scenario.contract.constructor[1] = { string: "" };
  assert.doesNotThrow(() => parseScenario(scenario));
});
