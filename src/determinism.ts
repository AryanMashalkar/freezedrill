import { ToolError } from "./network.js";
import type { Run } from "./world.js";

/** What must be identical between two runs of the same thing (addresses and hashes differ). */
export function outcome(run: Pick<Run, "steps" | "balances">, steps = run.steps.length): string[] {
  return [
    ...run.steps.slice(0, steps).map((s) => {
      const error = s.error?.replace(/(\(#\d+\)).*$/s, "$1");
      const moved = s.flows?.map((f) => `${f.from}>${f.to} ${f.amount}`).join(", ");
      return `step "${s.name}" ${s.ok ? `ok${moved ? `, moved ${moved}` : ""}` : `failed (${error})`}`;
    }),
    ...(steps === run.steps.length ? Object.entries(run.balances).map(([name, v]) => `${name} holds ${v} stroops`) : []),
  ];
}

/**
 * Throws unless both runs did the same. Verdicts compare runs with the baseline,
 * so a difference not caused by a control makes every verdict meaningless.
 * `steps` limits the comparison to the first n steps (without balances).
 */
export function assertSameOutcome(
  what: string,
  expected: Pick<Run, "steps" | "balances">,
  actual: Pick<Run, "steps" | "balances">,
  steps?: number,
): void {
  const want = outcome(expected, steps);
  const got = outcome(actual, steps);
  const i = want.findIndex((line, index) => line !== got[index]);
  if (i >= 0) {
    throw new ToolError(`${what}: not deterministic, so no verdict can be given (${want[i]}; then ${got[i]})`);
  }
}
