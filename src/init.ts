import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { StrKey, contract, rpc, type xdr } from "@stellar/stellar-sdk";
import { NETWORKS, ToolError, type NetworkName } from "./network.js";
import { parseScenario, type Arg } from "./scenario.js";

/** Stands for a choice only the user can make; the scenario does not load until it is replaced. */
const TODO = "@TODO";
const PARTIES = ["payer", "alice", "bob"];

function address(name: string): string {
  if (/token|asset|sac|currency/i.test(name)) return "@asset";
  if (/payer|from|sender|admin|owner|depositor|funder|buyer|issuer/i.test(name)) return "@payer";
  if (/^to$|recipient|beneficiar|claim|seller|payee|user|account|winner/i.test(name)) return "@alice";
  return TODO;
}

/** A starting value of the declared type. Amounts and times are placeholders to review. */
function sample(spec: contract.Spec, type: xdr.ScSpecTypeDef, name: string, depth = 0): Arg {
  if (depth > 6) throw new ToolError(`argument "${name}" nests too deeply to fill in`);
  const inner = (t: xdr.ScSpecTypeDef, n = name) => sample(spec, t, n, depth + 1);
  switch (type.type) {
    case "scSpecTypeAddress":
    case "scSpecTypeMuxedAddress":
      return address(name);
    case "scSpecTypeI128":
      return { amount: "10" };
    case "scSpecTypeI64":
      return { i64: "0" };
    case "scSpecTypeU64":
    case "scSpecTypeTimepoint":
    case "scSpecTypeDuration":
      return { u64: "0" };
    case "scSpecTypeU32":
      return { u32: 0 };
    case "scSpecTypeBool":
      return { bool: false };
    case "scSpecTypeSymbol":
      return { symbol: "x" };
    case "scSpecTypeString":
      return { string: "x" };
    case "scSpecTypeBytes":
      return { bytes: "" };
    case "scSpecTypeBytesN":
      return { bytes: "00".repeat(type.bytesN.n) };
    case "scSpecTypeOption":
      return { void: true };
    case "scSpecTypeMap":
      return { map: [] };
    case "scSpecTypeVec": {
      const element = type.vec.elementType;
      return element.type === "scSpecTypeAddress" ? ["@alice", "@bob"] : [inner(element)];
    }
    case "scSpecTypeTuple":
      return type.tuple.valueTypes.map((t) => inner(t));
    case "scSpecTypeUdt": {
      const entry = spec.findEntry(type.udt.name.toString());
      if (entry.type === "scSpecEntryUdtStructV0") {
        const { fields } = entry.udtStructV0;
        // A tuple struct names its fields 0, 1, ... and is passed as a list.
        if (fields.every((f) => /^\d+$/.test(f.name.toString()))) return fields.map((f) => inner(f.type));
        return { struct: Object.fromEntries(fields.map((f) => [f.name.toString(), inner(f.type, f.name.toString())])) };
      }
      if (entry.type === "scSpecEntryUdtEnumV0") return { u32: entry.udtEnumV0.cases[0]!.value };
      if (entry.type === "scSpecEntryUdtUnionV0") {
        const first = entry.udtUnionV0.cases[0]!;
        if (first.type === "scSpecUdtUnionCaseVoidV0") return { enum: first.voidCase.name.toString() };
        return { enum: [first.tupleCase.name.toString(), ...first.tupleCase.type.map((t) => inner(t))] };
      }
      break;
    }
  }
  throw new ToolError(`argument "${name}" has a type the starter cannot fill in (${type.type})`);
}

/** A first draft of a scenario for a contract, from the interface the contract publishes. */
export function draftScenario(wasm: Uint8Array, name: string) {
  const spec = contract.Spec.fromWasm(wasm);
  const functions = spec.funcs();
  const args = (f: (typeof functions)[number]) => f.inputs.map((i) => sample(spec, i.type, i.name.toString()));
  const constructorFn = functions.find((f) => f.name.toString() === "__constructor");
  const steps = functions
    .filter((f) => !f.name.toString().startsWith("__"))
    .map((f) => {
      const values = args(f);
      const signer = values.find((v): v is string => typeof v === "string" && PARTIES.includes(v.slice(1)));
      return {
        name: f.name.toString(),
        call: f.name.toString(),
        signer: signer?.slice(1) ?? "payer",
        args: values,
        benefits: ["alice"],
      };
    });
  if (steps.length === 0) throw new ToolError("the contract publishes no functions to drill");
  return {
    name,
    asset: { revocable: true, clawback: true },
    parties: PARTIES,
    mint: { payer: "100" },
    contract: { wasm: "contract.wasm", constructor: constructorFn ? args(constructorFn) : [] },
    steps,
  };
}

async function fetchWasm(source: string, network: NetworkName): Promise<Uint8Array> {
  if (!StrKey.isValidContract(source)) {
    return readFile(source).catch((error: Error) => {
      throw new ToolError(`"${source}" is neither a contract ID nor a readable wasm file: ${error.message}`);
    });
  }
  const server = new rpc.Server(NETWORKS[network].rpcUrl, { allowHttp: network === "local" });
  try {
    return await server.getContractWasmByContractId(source);
  } catch (error) {
    const reason = (error as { message?: string }).message ?? JSON.stringify(error);
    throw new ToolError(`cannot fetch the code of ${source} from ${network}: ${reason}`);
  }
}

/** Writes `contract.wasm` and `scenario.json` into `directory` and says what to do next. */
export async function init(source: string, network: NetworkName, directory: string): Promise<string> {
  const wasm = await fetchWasm(source, network);
  const draft = draftScenario(wasm, StrKey.isValidContract(source) ? source.slice(0, 8) : "my-contract");
  const scenario = join(directory, "scenario.json");
  await mkdir(directory, { recursive: true });
  const fresh = (file: string, content: string | Uint8Array) =>
    writeFile(file, content, { flag: "wx" }).catch((error: NodeJS.ErrnoException) => {
      throw new ToolError(error.code === "EEXIST" ? `${file} already exists, not overwriting it` : error.message);
    });
  await fresh(join(directory, "contract.wasm"), wasm);
  await fresh(scenario, `${JSON.stringify(draft, null, 2)}\n`);

  let problem: string | undefined;
  try {
    parseScenario(draft);
  } catch (error) {
    problem = (error as Error).message;
  }
  return [
    `wrote ${scenario} with ${draft.steps.length} steps, one per contract function`,
    "",
    "It is a draft. The interface does not say what the contract is for, so before running it:",
    "  1. delete read-only functions and put the steps in the order they really happen",
    '  2. move funding into "setup", and name in "benefits" who loses if each step fails',
    "  3. check every amount, time and address",
    ...(problem ? [`  4. replace each "${TODO}" (first problem: ${problem})`] : []),
    "",
    `then: freezedrill run ${scenario}`,
  ].join("\n");
}
