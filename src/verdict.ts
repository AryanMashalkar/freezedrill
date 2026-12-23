import { CONTRACT } from "./scenario.js";

export type Verdict = "FUNDS_STUCK" | "BYSTANDERS_BLOCKED" | "CONTAINED" | "NO_EFFECT" | "NOT_EXERCISED";

/** Token balances in stroops, keyed by party name and `contract`. */
export type Balances = Record<string, bigint>;

export interface VerdictInput {
  target: string;
  steps: { name: string; benefits: string[] }[];
  /** Names of the steps that failed in this cell (all succeed in the baseline). */
  failed: string[];
  baseline: Balances;
  final: Balances;
}

export interface Judgement {
  verdict: Verdict;
  /** Non-targeted parties that lose out. */
  harmed: string[];
  /** Stroops still held by the contract that the baseline paid to non-targeted parties. */
  stuck: bigint;
}

/**
 * A party other than the target is harmed if it benefits from a failed step, or
 * ends with less than in the baseline.
 *
 * - FUNDS_STUCK: the contract holds more than in the baseline AND declared
 *   beneficiaries other than the target are short. stuck = min(excess, shortfall).
 * - BYSTANDERS_BLOCKED: not stuck, but someone other than the target is harmed.
 * - CONTAINED: a step failed or a balance changed, but only the target is affected.
 * - NO_EFFECT: no step failed and every balance equals the baseline.
 */
/** Worst first. NOT_EXERCISED is what a cell is when there is nothing to rank. */
const SEVERITY: Verdict[] = ["FUNDS_STUCK", "BYSTANDERS_BLOCKED", "CONTAINED", "NO_EFFECT", "NOT_EXERCISED"];

/** The worst of several judgements of one cell; ties go to more stuck, more harmed, then the earliest. */
export function worst<T extends Judgement>(judgements: T[]): T | undefined {
  const rank = (j: Judgement) => SEVERITY.indexOf(j.verdict);
  return [...judgements].sort(
    (a, b) => rank(a) - rank(b) || Number(b.stuck - a.stuck) || b.harmed.length - a.harmed.length,
  )[0];
}

export const isHarm = (verdict: Verdict) => verdict === "FUNDS_STUCK" || verdict === "BYSTANDERS_BLOCKED";

export function judge({ target, steps, failed, baseline, final }: VerdictInput): Judgement {
  const beneficiaries = new Set(steps.flatMap((s) => s.benefits));
  beneficiaries.delete(target);

  const shortfall = (name: string): bigint => {
    const missing = (baseline[name] ?? 0n) - (final[name] ?? 0n);
    return missing > 0n ? missing : 0n;
  };

  const harmed = new Set(
    steps.filter((s) => failed.includes(s.name)).flatMap((s) => s.benefits),
  );
  harmed.delete(target);
  for (const name of Object.keys(baseline)) {
    if (name !== target && name !== CONTRACT && shortfall(name) > 0n) harmed.add(name);
  }

  const excess = (final[CONTRACT] ?? 0n) - (baseline[CONTRACT] ?? 0n);
  const owed = [...beneficiaries].reduce((sum, name) => sum + shortfall(name), 0n);
  let stuck = excess < owed ? excess : owed;
  if (stuck < 0n) stuck = 0n;

  const changed = Object.keys(baseline).some((name) => baseline[name] !== final[name]);
  const verdict: Verdict =
    stuck > 0n ? "FUNDS_STUCK"
    : harmed.size > 0 ? "BYSTANDERS_BLOCKED"
    : failed.length > 0 || changed ? "CONTAINED"
    : "NO_EFFECT";

  return { verdict, harmed: [...harmed].sort(), stuck };
}
