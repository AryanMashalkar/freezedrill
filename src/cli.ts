#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { drill } from "./engine.js";
import { init } from "./init.js";
import { inspect } from "./inspect.js";
import { toJson, toMarkdown, toTable } from "./report.js";
import { loadScenario } from "./scenario.js";

const USAGE = `usage:
  freezedrill run <scenario.json> [--network local|testnet] [--at <step>] [--json <file>] [--md <file>]
  freezedrill inspect <CODE:ISSUER> [--network mainnet|testnet|local]
  freezedrill init <contract ID | file.wasm> [--network testnet|local] [--out <dir>]

each control is tried before every step; --at narrows that to one step
exit codes: 0 no avoidable harm beyond the target in the cells exercised, 1 bystanders blocked or funds
stuck, 2 tool error. Exit code 0 does not cover NOT_EXERCISED cells (never tested), and INHERENT cells
still harm others: the asset contract refused the target's own money, which contract code cannot override.`;

function choose<T extends string>(value: string, allowed: T[]): T {
  if (!allowed.includes(value as T)) throw new Error(`--network must be one of: ${allowed.join(", ")}`);
  return value as T;
}

async function save(file: string, content: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${content}\n`);
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      network: { type: "string" },
      at: { type: "string" },
      out: { type: "string" },
      json: { type: "string" },
      md: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, subject, ...rest] = positionals;
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (!subject || rest.length > 0) throw new Error(USAGE);

  if (command === "inspect") {
    console.log(await inspect(subject, choose(values.network ?? "mainnet", ["mainnet", "testnet", "local"])));
    return 0;
  }
  if (command === "init") {
    const network = choose(values.network ?? "testnet", ["testnet", "local"]);
    console.log(await init(subject, network, values.out ?? "drill"));
    return 0;
  }
  if (command !== "run") throw new Error(USAGE);

  const report = await drill(await loadScenario(subject), {
    network: choose(values.network ?? "local", ["local", "testnet"]),
    ...(values.at !== undefined && { at: values.at }),
    onProgress: (message) => console.error(message),
  });
  if (values.json) await save(values.json, toJson(report));
  if (values.md) await save(values.md, toMarkdown(report));
  console.log(toTable(report));
  return report.exitCode;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`freezedrill: ${error instanceof Error ? error.message : error}`);
    // Exit at once: other matrix cells may still have requests in flight.
    process.exit(2);
  },
);
