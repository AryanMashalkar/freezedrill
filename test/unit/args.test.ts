import assert from "node:assert/strict";
import { test } from "node:test";
import { nativeToScVal, scValToNative, xdr } from "@stellar/stellar-sdk";
import { toScVal } from "../../src/args.js";
import { parseScenario, type Arg } from "../../src/scenario.js";

const refs = {
  address: () => "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
  result: (name: string) => nativeToScVal(name === "id" ? 7n : 0n, { type: "u64" }),
};
const encode = (arg: Arg) => toScVal(arg, refs);

test("integers, bytes and void keep their Soroban types", () => {
  assert.equal(encode({ u64: "18446744073709551615" }).type, "scvU64");
  assert.equal(encode({ i64: "-9223372036854775808" }).type, "scvI64");
  assert.equal(encode({ bytes: "00ff" }).type, "scvBytes");
  assert.equal(encode({ void: true }).type, "scvVoid");
  assert.equal(scValToNative(encode("$id")), 7n);
});

test("structs and maps come out in key order; enums are a name and its fields", () => {
  const struct = encode({ struct: { timestamp: { u64: "1" }, kind: { enum: "Before" } } }) as xdr.ScVal & { map: xdr.ScMapEntry[] };
  assert.deepEqual(struct.map.map((e) => scValToNative(e.key)), ["kind", "timestamp"]);
  assert.deepEqual(scValToNative(encode({ map: [[{ u32: 2 }, { u32: 1 }], [{ u32: 1 }, { u32: 0 }]] })), { 1: 0, 2: 1 });
  assert.deepEqual(scValToNative(encode({ enum: ["Some", { u32: 3 }] })), ["Some", 3]);
});

const scenario = (setup: object[], args: unknown[] = []) => ({
  name: "t",
  asset: { revocable: true, clawback: false },
  parties: ["payer"],
  contract: { wasm: "x.wasm", constructor: args },
  setup,
  steps: [{ name: "s", call: "s", signer: "payer", args: ["$id"], benefits: ["payer"] }],
});
const make = { call: "make", signer: "payer", as: "id" };

test("a setup result can be used afterwards, and only afterwards", () => {
  assert.equal(parseScenario(scenario([make])).setup[0]!.as, "id");
  assert.throws(() => parseScenario(scenario([])), /no earlier setup call saved a result as "id"/);
  assert.throws(() => parseScenario(scenario([{ ...make, args: ["$id"] }])), /no earlier setup/);
  assert.throws(() => parseScenario(scenario([make, make])), /duplicate result name/);
  assert.throws(() => parseScenario(scenario([make], ["$id"])), /no earlier setup/);
});

test("rejects values that do not fit their type", () => {
  const bad: [unknown, RegExp][] = [
    [{ u64: "-1" }, /u64 out of range/],
    [{ i64: "9223372036854775808" }, /i64 out of range/],
    [{ u64: 1 }, /integer string/],
    [{ bytes: "abc" }, /hex/],
    [{ map: [[{ u32: 1 }]] }, /pair/],
    [{ struct: { a: "x" } }, /not a reference/],
    [{ void: false }, /void/],
    [{ tuple: [] }, /unknown field/],
  ];
  for (const [arg, message] of bad) assert.throws(() => parseScenario(scenario([make], [arg])), message);
});

test("a contract without a constructor needs no constructor field", () => {
  const input = { ...scenario([make]), contract: { wasm: "x.wasm" } };
  assert.deepEqual(parseScenario(input).contract.constructor, []);
  assert.throws(() => parseScenario(scenario([make], [{ struct: null }])), /must be an object/);
});
