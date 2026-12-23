import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export type Control = "freeze" | "clawback";
/** Name of the matrix target that stands for the contract's own token balance. */
export const CONTRACT = "contract";
/** Classic transactions allow 20 signatures: the issuer plus one per party. */
const MAX_PARTIES = 19;

export type Arg =
  | string // "@party", "@asset" or "@contract"
  | { amount: string } // token units, sent as i128 stroops
  | { i128: string }
  | { u32: number }
  | { bool: boolean }
  | { symbol: string }
  | { string: string }
  | Arg[];

export interface Call {
  call: string;
  signer: string;
  args: Arg[];
}

export interface Step extends Call {
  name: string;
  /** Parties that lose out if this step fails. */
  benefits: string[];
}

export interface AcceptedRisk {
  target: string;
  control: Control;
  reason: string;
}

export interface Scenario {
  name: string;
  asset: { revocable: boolean; clawback: boolean };
  parties: string[];
  /** Token units minted to each party before setup. */
  mint: Record<string, string>;
  contract: { wasm: string; constructor: Arg[] };
  setup: Call[];
  steps: Step[];
  /** Cells that are still run and shown, but do not affect the exit code. */
  acceptedRisks: AcceptedRisk[];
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
    "name", "asset", "parties", "mint", "contract", "setup", "steps", "acceptedRisks",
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

  const checkArg = (value: unknown, path: string, inConstructor: boolean): Arg => {
    if (Array.isArray(value)) return value.map((v, i) => checkArg(v, `${path}[${i}]`, inConstructor));
    if (typeof value === "string") {
      const name = value.startsWith("@") ? value.slice(1) : undefined;
      if (name === undefined) fail(path, `"${value}" is not a reference; use "@name" or {"string": "..."}`);
      if (name === CONTRACT && inConstructor) fail(path, "@contract does not exist yet in the constructor");
      if (name !== CONTRACT && name !== "asset" && !parties.includes(name)) fail(path, `unknown reference "${value}"`);
      return value;
    }
    const entry = object(value, path, ["amount", "i128", "u32", "bool", "symbol", "string"]);
    if (Object.keys(entry).length !== 1) fail(path, "a typed value needs exactly one key");
    const [type, v] = Object.entries(entry)[0]!;
    if (type === "amount") toStroops(text(v, `${path}.amount`));
    else if (type === "i128" && !(typeof v === "string" && /^-?\d+$/.test(v))) fail(path, "i128 must be an integer string");
    else if (type === "u32" && !(Number.isInteger(v) && (v as number) >= 0 && (v as number) < 2 ** 32)) fail(path, "u32 out of range");
    else if (type === "bool") bool(v, `${path}.bool`);
    else if (type === "symbol" || type === "string") text(v, `${path}.${type}`);
    return entry as Arg;
  };
  const args = (value: unknown, path: string, inConstructor = false): Arg[] =>
    array(value ?? [], path).map((v, i) => checkArg(v, `${path}[${i}]`, inConstructor));

  const mintInput = object(root.mint ?? {}, "mint", parties);
  const mint: Record<string, string> = {};
  for (const [name, value] of Object.entries(mintInput)) {
    mint[name] = text(value, `mint.${name}`);
    if (toStroops(mint[name]) === 0n) fail(`mint.${name}`, "must be greater than zero");
  }

  const contract = object(root.contract, "contract", ["wasm", "constructor"]);

  const call = (value: Record<string, unknown>, path: string): Call => ({
    call: text(value.call, `${path}.call`),
    signer: party(value.signer, `${path}.signer`),
    args: args(value.args, `${path}.args`),
  });
  const setup = array(root.setup ?? [], "setup").map((v, i) =>
    call(object(v, `setup[${i}]`, ["call", "signer", "args"]), `setup[${i}]`),
  );
  const steps = array(root.steps, "steps").map((v, i): Step => {
    const path = `steps[${i}]`;
    const entry = object(v, path, ["name", "call", "signer", "args", "benefits"]);
    const benefits = array(entry.benefits, `${path}.benefits`).map((b, j) => party(b, `${path}.benefits[${j}]`));
    if (benefits.length === 0) fail(`${path}.benefits`, "name at least one party that this step serves");
    return { name: text(entry.name, `${path}.name`), ...call(entry, path), benefits };
  });
  if (steps.length === 0) fail("steps", "need at least one step");
  steps.forEach((s, i) => {
    if (steps.findIndex((other) => other.name === s.name) !== i) fail(`steps[${i}].name`, `duplicate step "${s.name}"`);
  });

  const acceptedRisks = array(root.acceptedRisks ?? [], "acceptedRisks").map((v, i): AcceptedRisk => {
    const path = `acceptedRisks[${i}]`;
    const entry = object(v, path, ["target", "control", "reason"]);
    const target = entry.target === CONTRACT ? CONTRACT : party(entry.target, `${path}.target`);
    const control = text(entry.control, `${path}.control`) as Control;
    if (!controlsFor(asset).includes(control)) fail(`${path}.control`, `must be one of: ${controlsFor(asset).join(", ")}`);
    return { target, control, reason: text(entry.reason, `${path}.reason`) };
  });

  return {
    name: text(root.name, "name"),
    asset,
    parties,
    mint,
    contract: {
      wasm: text(contract.wasm, "contract.wasm"),
      constructor: args(contract.constructor, "contract.constructor", true),
    },
    setup,
    steps,
    acceptedRisks,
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
