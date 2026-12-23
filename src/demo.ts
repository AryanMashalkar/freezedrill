import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { drill } from "./engine.js";
import { toJson, toMarkdown, toTable } from "./report.js";
import { loadScenario } from "./scenario.js";

const DEMOS = [
  { file: "batch-payout", expected: 1 },
  { file: "claim-payout", expected: 0 },
  // A public Soroban example we did not write: contracts/third-party/timelock.
  { file: "timelock", expected: 0 },
] as const;

const root = new URL("../../", import.meta.url);

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { network: { type: "string", default: "local" } } });
  const network = values.network;
  if (network !== "local" && network !== "testnet") throw new Error("--network must be local or testnet");

  await mkdir(new URL("reports/", root), { recursive: true });
  let surprised = false;
  for (const { file, expected } of DEMOS) {
    const scenario = await loadScenario(fileURLToPath(new URL(`scenarios/${file}.json`, root)));
    const report = await drill(scenario, { network, onProgress: (m) => console.error(m) });
    await writeFile(new URL(`reports/${file}.json`, root), `${toJson(report)}\n`);
    await writeFile(new URL(`reports/${file}.md`, root), `${toMarkdown(report)}\n`);
    console.log(`\n${toTable(report)}\n\n(exit code of "freezedrill run" would be ${report.exitCode})`);
    surprised ||= report.exitCode !== expected;
  }
  console.log("\nFull reports with contract IDs and transaction hashes are in reports/.");
  if (surprised) throw new Error("results differ from the expected demo outcome");
}

main().catch((error: unknown) => {
  console.error(`demo: ${error instanceof Error ? error.message : error}`);
  process.exit(2);
});
