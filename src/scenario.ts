import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { StrKey } from "@stellar/stellar-sdk";

export type Control = "freeze" | "clawback";
/** Name of the matrix target that stands for the contract's own token balance. */
export const CONTRACT = "contract";
/** Classic transactions allow 20 signatures: the issuer plus one per party. */
const MAX_PARTIES = 19;

export type Arg =
  | string // "@party", "@asset", "@contract", or "$name" of an earlier setup result
  | { address: string } // an existing account or contract on the network
  | { amount: string } // token units, sent as i128 stroops
  | { i128: string }
  | { i64: string }
  | { u64: string }
  | { u32: number }
  | { bool: boolean }
  | { symbol: string }
  | { string: string }
  | { bytes: string } // hex
  | { void: true } // Option::None or ()
  | { map: [Arg, Arg][] }
  | { struct: Record<string, Arg> }
  | { enum: string | [string, ...Arg[]] } // contract enum variant; integer enums are {"u32": n}
  | Arg[]; // Vec or tuple

export interface Call {
  call: string;
  signer: string;
  /** Other parties whose authorization the call needs, besides the signer. */
  cosigners?: string[];
  args: Arg[];
  /** Setup only: name under which later calls can pass what this one returned. */
  as?: string;
}

export interface Step extends Call {
  name: string;
  /** Parties that lose out if this step fails. */
  benefits: string[];
  /**
   * A step that is one of several ways to get paid (or a fallback). It may fail
   * in the baseline, and its failure alone harms nobody: final balances decide.
   */
  optional: boolean;
}

export interface Scenario {
  name: string;
  asset: { revocable: boolean; clawback: boolean };
  parties: string[];
  /** Token units minted to each party before setup. */
  mint: Record<string, string>;
  contract: { wasm: string; constructor: Arg[]; /** Party that deploys; the issuer otherwise. */ deployer?: string };
  setup: Call[];
  steps: Step[];
}

export class ScenarioError extends Error {}

const DECIMALS = 7;

export function toStroops(value: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(value);
  if (!match) throw new ScenarioError(`"${value}" is not an amount with at most ${DECIMALS} decimals`);
  return BigInt(match[1]!) * 10n ** BigInt(DECIMALS) + BigInt((match[2] ?? "").padEnd(DECIMALS, "0"));
}

export function fromStroops(value: bigint): string {
  const sign = value < 0n ? "-" : "";
  const abs = value < 0n ? -value : value;
  const unit = 10n ** BigInt(DECIMALS);
  const fraction = (abs % unit).toString().padStart(DECIMALS, "0").replace(/0+$/, "");
  return `${sign}${abs / unit}${fraction && `.${fraction}`}`;
}

export function controlsFor(asset: Scenario["asset"]): Control[] {
  const controls: Control[] = [];
  if (asset.revocable) controls.push("freeze");
  if (asset.clawback) controls.push("clawback");
  return controls;
}

function fail(path: string, message: string): never {
  throw new ScenarioError(`${path}: ${message}`);
}

function object(value: unknown, path: string, keys: string[]): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path, "must be an object");
  const unknown = Object.keys(value).find((key) => !keys.includes(key));
  if (unknown !== undefined) fail(`${path}.${unknown}`, `unknown field (expected one of: ${keys.join(", ")})`);
  return value as Record<string, unknown>;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(path, "must be an array");
  return value;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value === "") fail(path, "must be a non-empty string");
  return value;
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") fail(path, "must be true or false");
  return value;
}

export function parseScenario(input: unknown): Scenario {
  const root = object(input, "scenario", [
    "name", "asset", "parties", "mint", "contract", "setup", "steps",
  ]);

  const flags = object(root.asset, "asset", ["revocable", "clawback"]);
  const asset = { revocable: bool(flags.revocable, "asset.revocable"), clawback: bool(flags.clawback, "asset.clawback") };
  if (asset.clawback && !asset.revocable) fail("asset", "Stellar requires revocable when clawback is enabled");
  if (!asset.revocable) fail("asset", "no controls to test: set revocable (and optionally clawback)");

  const parties = array(root.parties, "parties").map((p, i) => text(p, `parties[${i}]`));
  if (parties.length === 0 || parties.length > MAX_PARTIES) fail("parties", `need 1 to ${MAX_PARTIES} parties`);
  parties.forEach((p, i) => {
    if (!/^[a-z][a-z0-9_-]*$/i.test(p)) fail(`parties[${i}]`, "use letters, digits, _ or -");
    if ([CONTRACT, "asset", "issuer"].includes(p)) fail(`parties[${i}]`, `"${p}" is a reserved name`);
    if (parties.indexOf(p) !== i) fail(`parties[${i}]`, `duplicate party "${p}"`);
  });
  const party = (value: unknown, path: string): string => {
    const name = text(value, path);
    if (!parties.includes(name)) fail(path, `unknown party "${name}"`);
    return name;
  };

  /** Names setup calls have saved results under, so far. */
  const saved: string[] = [];
  const INTEGERS = { i128: [-(2n ** 127n), 2n ** 127n], i64: [-(2n ** 63n), 2n ** 63n], u64: [0n, 2n ** 64n] } as const;
  const TYPES = ["address", "amount", "i128", "i64", "u64", "u32", "bool", "void", "symbol", "string", "bytes", "map", "struct", "enum"];

  const checkArg = (value: unknown, path: string, inConstructor: boolean): Arg => {
    const inner = (v: unknown, at: string) => checkArg(v, at, inConstructor);
    if (Array.isArray(value)) return value.map((v, i) => inner(v, `${path}[${i}]`));
    if (typeof value === "string") {
      const name = value.slice(1);
      if (value.startsWith("$")) {
        if (!saved.includes(name)) fail(path, `"${value}": no earlier setup call saved a result as "${name}"`);
        return value;
      }
      if (!value.startsWith("@")) fail(path, `"${value}" is not a reference; use "@name" or {"string": "..."}`);
      if (name === CONTRACT && inConstructor) fail(path, "@contract does not exist yet in the constructor");
      if (name !== CONTRACT && name !== "asset" && !parties.includes(name)) fail(path, `unknown reference "${value}"`);
      return value;
    }
    const entry = object(value, path, TYPES);
    if (Object.keys(entry).length !== 1) fail(path, "a typed value needs exactly one key");
    const [type, v] = Object.entries(entry)[0]!;
    const at = `${path}.${type}`;
    if (type === "address") {
      if (!(typeof v === "string" && (StrKey.isValidContract(v) || StrKey.isValidEd25519PublicKey(v)))) {
        fail(at, "must be a contract or account address");
      }
    } else if (type === "amount") toStroops(text(v, at));
    else if (type === "i128" || type === "i64" || type === "u64") {
      const [min, end] = INTEGERS[type];
      if (!(typeof v === "string" && /^-?\d+$/.test(v))) fail(path, `${type} must be an integer string`);
      if (BigInt(v) < min || BigInt(v) >= end) fail(path, `${type} out of range`);
    } else if (type === "u32") {
      if (!(Number.isInteger(v) && (v as number) >= 0 && (v as number) < 2 ** 32)) fail(path, "u32 out of range");
    } else if (type === "bool") bool(v, at);
    else if (type === "void") {
      if (v !== true) fail(at, 'write {"void": true}');
    } else if (type === "symbol") text(v, at);
    else if (type === "string") {
      // Contracts do store empty strings, for a field nobody has filled in yet.
      if (typeof v !== "string") fail(at, "must be a string");
    }
    else if (type === "bytes") {
      if (!(typeof v === "string" && /^([0-9a-f]{2})*$/i.test(v))) fail(path, "bytes must be a hex string");
    } else if (type === "map") {
      array(v, at).forEach((pair, i) => {
        if (array(pair, `${at}[${i}]`).length !== 2) fail(`${at}[${i}]`, "must be a [key, value] pair");
        (pair as unknown[]).forEach((part, j) => inner(part, `${at}[${i}][${j}]`));
      });
    } else if (type === "struct") {
      const fields = object(v, at, Object.keys(Object(v)));
      for (const [field, part] of Object.entries(fields)) inner(part, `${at}.${field}`);
    } else if (Array.isArray(v)) {
      text(v[0], `${at}[0]`);
      v.slice(1).forEach((part, i) => inner(part, `${at}[${i + 1}]`));
    } else text(v, at);
    return entry as Arg;
  };
  const args = (value: unknown, path: string, inConstructor = false): Arg[] =>
    array(value ?? [], path).map((v, i) => checkArg(v, `${path}[${i}]`, inConstructor));
  // Parsed first: the constructor runs before any setup result exists.
  const contract = object(root.contract, "contract", ["wasm", "constructor", "deployer"]);
  // hasOwn: every object inherits a `constructor`.
  const constructorArgs = args(
    Object.hasOwn(contract, "constructor") ? contract.constructor : [],
    "contract.constructor",
    true,
  );

  const mintInput = object(root.mint ?? {}, "mint", parties);
  const mint: Record<string, string> = {};
  for (const [name, value] of Object.entries(mintInput)) {
    mint[name] = text(value, `mint.${name}`);
    if (toStroops(mint[name]) === 0n) fail(`mint.${name}`, "must be greater than zero");
  }

  const call = (value: Record<string, unknown>, path: string): Call => {
    const signer = party(value.signer, `${path}.signer`);
    const cosigners = array(value.cosigners ?? [], `${path}.cosigners`).map((c, i) => party(c, `${path}.cosigners[${i}]`));
    cosigners.forEach((c, i) => {
      if (c === signer || cosigners.indexOf(c) !== i) fail(`${path}.cosigners[${i}]`, `"${c}" already signs this call`);
    });
    return {
      call: text(value.call, `${path}.call`),
      signer,
      ...(cosigners.length > 0 && { cosigners }),
      args: args(value.args, `${path}.args`),
    };
  };
  const setup = array(root.setup ?? [], "setup").map((v, i): Call => {
    const path = `setup[${i}]`;
    const entry = object(v, path, ["call", "signer", "cosigners", "args", "as"]);
    const parsed = call(entry, path);
    if (entry.as === undefined) return parsed;
    const name = text(entry.as, `${path}.as`);
    if (!/^[a-z][a-z0-9_-]*$/i.test(name)) fail(`${path}.as`, "use letters, digits, _ or -");
    if (saved.includes(name)) fail(`${path}.as`, `duplicate result name "${name}"`);
    saved.push(name);
    return { ...parsed, as: name };
  });
  const steps = array(root.steps, "steps").map((v, i): Step => {
    const path = `steps[${i}]`;
    const entry = object(v, path, ["name", "call", "signer", "cosigners", "args", "benefits", "optional"]);
    const benefits = array(entry.benefits, `${path}.benefits`).map((b, j) => party(b, `${path}.benefits[${j}]`));
    if (benefits.length === 0) fail(`${path}.benefits`, "name at least one party that this step serves");
    const optional = bool(entry.optional ?? false, `${path}.optional`);
    return { name: text(entry.name, `${path}.name`), ...call(entry, path), benefits, optional };
  });
  if (steps.length === 0) fail("steps", "need at least one step");
  steps.forEach((s, i) => {
    if (steps.findIndex((other) => other.name === s.name) !== i) fail(`steps[${i}].name`, `duplicate step "${s.name}"`);
  });

  return {
    name: text(root.name, "name"),
    asset,
    parties,
    mint,
    contract: {
      wasm: text(contract.wasm, "contract.wasm"),
      constructor: constructorArgs,
      ...(contract.deployer !== undefined && { deployer: party(contract.deployer, "contract.deployer") }),
    },
    setup,
    steps,
  };
}

/** Reads a scenario file; `contract.wasm` is resolved relative to that file. */
export async function loadScenario(file: string): Promise<Scenario> {
  let json: unknown;
  try {
    json = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    throw new ScenarioError(`cannot read scenario ${file}: ${(error as Error).message}`);
  }
  const scenario = parseScenario(json);
  scenario.contract.wasm = resolve(dirname(file), scenario.contract.wasm);
  return scenario;
}
