import { readFile } from "node:fs/promises";
import { contract } from "@stellar/stellar-sdk";
import { assertSameOutcome } from "./determinism.js";
import { netOutflow } from "./flows.js";
import { Chain, NETWORKS, ToolError, type NetworkName } from "./network.js";
import { CONTRACT, controlsFor, type Control, type Scenario } from "./scenario.js";
import { isHarm, judge, worst, type Balances, type Judgement } from "./verdict.js";
import { World, type ContractBinary, type Run } from "./world.js";

/** The outcome of applying one control before one step. */
export interface Point extends Judgement {
  appliedBefore: string;
}

/**
 * One target and control. The run, verdict, harmed and stuck are those of the
 * worst point; `points` lists every point at which the control did something.
 */
export interface Cell extends Run, Judgement {
  target: string;
  control: Control;
  /** Absent when NOT_EXERCISED. */
  appliedBefore?: string;
  points: Point[];
}

export interface Report {
  scenario: string;
  network: NetworkName;
  /** Names of the steps before which each control was tried. */
  testedPoints: string[];
  stepDefs: { name: string; signer: string; benefits: string[]; optional: boolean }[];
  baseline: Run;
  cells: Cell[];
  exitCode: 0 | 1;
}

export interface DrillOptions {
  network: NetworkName;
  /** Only apply controls before this step. Defaults to trying every step. */
  at?: string;
  onProgress?: (message: string) => void;
}

/** Public testnet services rate limit, so drill fewer worlds at once there. */
const CONCURRENCY: Record<NetworkName, number> = { local: 8, testnet: Number(process.env.FREEZEDRILL_CONCURRENCY ?? 8) };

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

export function exitCodeFor(cells: Pick<Cell, "verdict">[]): 0 | 1 {
  return cells.some((c) => isHarm(c.verdict)) ? 1 : 0;
}

async function pool<T, R>(concurrency: number, items: T[], worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  let failed = false;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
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

/** Every step must work in the baseline, except optional ones; at least one must. */
export function checkBaseline(scenario: Pick<Scenario, "steps">, baseline: Pick<Run, "steps">): void {
  const broken = baseline.steps.find((s, i) => !s.ok && !scenario.steps[i]!.optional);
  if (broken) throw new ToolError(`baseline failed at step "${broken.name}": ${broken.error}`);
  if (baseline.steps.every((s) => !s.ok)) throw new ToolError("baseline: no step succeeded, so there is nothing to drill");
}

/**
 * The asset events of each step must explain how the contract's balance changed,
 * or verdicts that depend on what a step paid would rest on nothing.
 */
export function checkFlows(baseline: Pick<Run, "steps" | "balances">, holdings: Balances[]): void {
  baseline.steps.forEach((step, i) => {
    const after = holdings[i + 1] ?? baseline.balances;
    const change = after[CONTRACT]! - holdings[i]![CONTRACT]!;
    if (change !== -netOutflow(step.flows ?? [], CONTRACT)) {
      throw new ToolError(`step "${step.name}": the RPC's asset events do not add up to the contract's balance change`);
    }
  });
}

/** Baseline (twice), then every target x control x step, each in its own fresh world. */
export async function drill(scenario: Scenario, options: DrillOptions): Promise<Report> {
  const say = options.onProgress ?? (() => {});
  const names = scenario.steps.map((s) => s.name);
  if (options.at !== undefined && !names.includes(options.at)) {
    throw new ToolError(`--at: no step named "${options.at}" (steps: ${names.join(", ")})`);
  }
  const indices = options.at === undefined ? names.map((_, i) => i) : [names.indexOf(options.at)];
  const binary = await loadContract(scenario.contract.wasm);
  const chain = await Chain.connect(NETWORKS[options.network]);

  say(`${scenario.name}: baseline, twice`);
  /** Balances before each step of the first baseline run. */
  const holdings: Balances[] = [];
  const [baseline, again] = await pool(2, [true, false], async (trace) => {
    const world = await World.create(chain, scenario, binary);
    return world.run(undefined, trace ? async () => void holdings.push(await world.balances()) : undefined);
  });
  if (!baseline || !again) throw new ToolError("baseline did not run");
  assertSameOutcome("baseline run twice", baseline, again);
  checkBaseline(scenario, baseline);
  checkFlows(baseline, holdings);

  const matrix = [CONTRACT, ...scenario.parties].flatMap((target) =>
    controlsFor(scenario.asset).map((control) => {
      // Up to the control a run is the baseline, so a clawback of an empty
      // balance is known in advance to change nothing and is not run.
      const live = indices.filter((i) => control !== "clawback" || holdings[i]![target]! > 0n);
      return { target, control, live };
    }),
  );
  // A cell with no live point still gets one world, to check it equals the baseline.
  const jobs = matrix.flatMap(({ target, control, live }) =>
    (live.length ? live : indices.slice(0, 1)).map((at) => ({ target, control, at, live: live.length > 0 })),
  );

  const results = await pool(CONCURRENCY[options.network], jobs, async ({ target, control, at, live }) => {
    const world = await World.create(chain, scenario, binary);
    const run = await world.run({ target, control, at });
    const what = `${control} ${target} before "${names[at]}"`;
    assertSameOutcome(`${what}, steps before the control`, baseline, run, at);
    const expected = control === "clawback" && live ? holdings[at]![target] : undefined;
    if (run.clawed !== expected) {
      throw new ToolError(`${what}: balance differs from the baseline's, so no verdict can be given`);
    }
    if (!live) {
      assertSameOutcome(`${what}, with no control applied`, baseline, run);
      return { run, judgement: { verdict: "NOT_EXERCISED" as const, harmed: [], stuck: 0n } };
    }
    const later = [...holdings.slice(at).map((h) => h[CONTRACT]!), baseline.balances[CONTRACT]!];
    const judgement = judge({
      target,
      control,
      exposed: control === "clawback" ? (run.clawed ?? 0n) : later.reduce((a, b) => (a > b ? a : b)),
      ...(run.clawed !== undefined && { clawed: run.clawed }),
      steps: scenario.steps,
      failed: run.steps.flatMap((s, i) => {
        const before = baseline.steps[i]!;
        return !s.ok && before.ok ? [{ ...s, ...(before.flows && { flows: before.flows }) }] : [];
      }),
      baseline: baseline.balances,
      final: run.balances,
    });
    say(`${scenario.name}: ${what} -> ${judgement.verdict}`);
    return { run, judgement };
  });

  const cells = matrix.map(({ target, control }): Cell => {
    const tried = jobs.flatMap((job, i) =>
      job.target === target && job.control === control
        ? [{ ...results[i]!.judgement, appliedBefore: names[job.at]!, run: results[i]!.run }]
        : [],
    );
    const { run, appliedBefore, ...judgement } = worst(tried)!;
    const exercised = judgement.verdict !== "NOT_EXERCISED";
    return {
      target,
      control,
      ...run,
      ...judgement,
      ...(exercised && { appliedBefore }),
      points: exercised ? tried.map(({ run: _, ...point }) => point) : [],
    };
  });

  return {
    scenario: scenario.name,
    network: options.network,
    testedPoints: indices.map((i) => names[i]!),
    stepDefs: scenario.steps.map(({ name, signer, benefits, optional }) => ({ name, signer, benefits, optional })),
    baseline,
    cells,
    exitCode: exitCodeFor(cells),
  };
}
