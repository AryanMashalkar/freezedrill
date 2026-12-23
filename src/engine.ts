import { readFile } from "node:fs/promises";
import { contract } from "@stellar/stellar-sdk";
import { assertSameOutcome } from "./determinism.js";
import { Chain, NETWORKS, ToolError, type NetworkName } from "./network.js";
import { CONTRACT, controlsFor, type Control, type Scenario } from "./scenario.js";
import { judge, type Judgement } from "./verdict.js";
import { World, type ContractBinary, type Run } from "./world.js";

export interface Cell extends Run, Judgement {
  target: string;
  control: Control;
  /** Reason from the scenario's acceptedRisks, if this cell is listed there. */
  accepted?: string;
}

export interface Report {
  scenario: string;
  network: NetworkName;
  /** Name of the step before which each control was applied. */
  appliedBefore: string;
  stepDefs: { name: string; signer: string; benefits: string[] }[];
  baseline: Run;
  cells: Cell[];
  exitCode: 0 | 1;
}

export interface DrillOptions {
  network: NetworkName;
  /** Step name to apply the control before. Defaults to the first step. */
  at?: string;
  onProgress?: (message: string) => void;
}

const CONCURRENCY = 4;

export async function loadContract(path: string): Promise<ContractBinary> {
  let wasm: Uint8Array;
  try {
    wasm = await readFile(path);
  } catch (error) {
    throw new ToolError(`cannot read wasm: ${(error as Error).message}`);
  }
  const errors = Object.fromEntries(
    contract.Spec.fromWasm(wasm).errorCases().map((c) => [c.value, c.name.toString()]),
  );
  return { wasm, errors };
}

export function exitCodeFor(cells: Pick<Cell, "verdict" | "accepted">[]): 0 | 1 {
  const bad = cells.some(
    (c) => c.accepted === undefined && (c.verdict === "FUNDS_STUCK" || c.verdict === "BYSTANDERS_BLOCKED"),
  );
  return bad ? 1 : 0;
}

async function pool<T, R>(items: T[], worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  let failed = false;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (!failed && next < items.length) {
        const i = next++;
        results[i] = await worker(items[i]!).catch((error) => {
          failed = true;
          throw error;
        });
      }
    }),
  );
  return results;
}

/** Baseline first, then every target x control, each in its own fresh world. */
export async function drill(scenario: Scenario, options: DrillOptions): Promise<Report> {
  const say = options.onProgress ?? (() => {});
  const at = options.at === undefined ? 0 : scenario.steps.findIndex((s) => s.name === options.at);
  if (at < 0) {
    throw new ToolError(`--at: no step named "${options.at}" (steps: ${scenario.steps.map((s) => s.name).join(", ")})`);
  }
  const binary = await loadContract(scenario.contract.wasm);
  const chain = await Chain.connect(NETWORKS[options.network]);

  say(`${scenario.name}: baseline, twice`);
  const [baseline, again] = await pool([0, 1], async () => (await World.create(chain, scenario, binary)).run());
  if (!baseline || !again) throw new ToolError("baseline did not run");
  assertSameOutcome("baseline run twice", baseline, again);
  const broken = baseline.steps.find((s) => !s.ok);
  if (broken) throw new ToolError(`baseline failed at step "${broken.name}": ${broken.error}`);

  const matrix = [CONTRACT, ...scenario.parties].flatMap((target) =>
    controlsFor(scenario.asset).map((control) => ({ target, control })),
  );
  const cells = await pool(matrix, async ({ target, control }): Promise<Cell> => {
    const world = await World.create(chain, scenario, binary);
    const run = await world.run({ target, control, at });
    // Nothing was disturbed, so anything but the baseline is the contract's (or network's) own noise.
    if (run.controlTx === undefined) assertSameOutcome(`${control} ${target} with no control applied`, baseline, run);
    const judgement = judge({
      target,
      steps: scenario.steps,
      failed: run.steps.filter((s) => !s.ok).map((s) => s.name),
      baseline: baseline.balances,
      final: run.balances,
    });
    say(`${scenario.name}: ${control} ${target} -> ${judgement.verdict}`);
    const accepted = scenario.acceptedRisks.find((r) => r.target === target && r.control === control)?.reason;
    return { target, control, ...run, ...judgement, ...(accepted !== undefined && { accepted }) };
  });

  return {
    scenario: scenario.name,
    network: options.network,
    appliedBefore: scenario.steps[at]!.name,
    stepDefs: scenario.steps.map(({ name, signer, benefits }) => ({ name, signer, benefits })),
    baseline,
    cells,
    exitCode: exitCodeFor(cells),
  };
}
