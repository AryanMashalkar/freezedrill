import { netOutflow, type Flow } from "./flows.js";
import { CONTRACT, type Control } from "./scenario.js";

export type Verdict = "FUNDS_STUCK" | "BYSTANDERS_BLOCKED" | "INHERENT" | "CONTAINED" | "NO_EFFECT" | "NOT_EXERCISED";

/** Token balances in stroops, keyed by party name and `contract`. */
export type Balances = Record<string, bigint>;

export interface VerdictInput {
  target: string;
  steps: { name: string; benefits: string[]; optional?: boolean }[];
  control: Control;
  /** The steps that failed in this cell and succeeded in the baseline. */
  failed: { name: string; assetError?: number; /** What the step moved in the baseline. */ flows?: Flow[] }[];
  /**
   * For the contract as target: the most of its own balance the control could
   * take out of use (the amount clawed, or the most it holds in the baseline
   * from the freeze onwards).
   */
  exposed?: bigint;
  /** Stroops a clawback removed from the target: gone, not sitting in the contract. */
  clawed?: bigint;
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

/** The asset contract's refusal to move a frozen (#11) or missing (#10) balance. */
const REFUSAL: Record<Control, number> = { freeze: 11, clawback: 10 };

/**
 * A party other than the target is harmed if it benefits from a failed step that
 * is not optional, or ends with less than in the baseline.
 *
 * - FUNDS_STUCK: the contract holds more than in the baseline, beyond the
 *   target's own unpaid share, AND parties other than the target are short.
 *   stuck = min(that excess, their shortfall). A short party counts whether or
 *   not a step lists it in `benefits`.
 * - BYSTANDERS_BLOCKED: not stuck, but someone other than the target is harmed.
 * - INHERENT: harm from targeting the contract's own balance that its code
 *   cannot override: every failed step failed because the asset contract
 *   refused the frozen or removed balance, every one of them paid out of that
 *   balance in the baseline (more left the contract than came in), and the
 *   others lose no more than those steps paid, nor more than `exposed`. Money
 *   merely routed through the contract does not count: it could have gone
 *   directly. Any other failure or loss keeps the verdicts above.
 * - CONTAINED: a step failed or a balance changed, but only the target is affected.
 * - NO_EFFECT: no step failed and every balance equals the baseline.
 */
/** Worst first. NOT_EXERCISED is what a cell is when there is nothing to rank. */
const SEVERITY: Verdict[] = ["FUNDS_STUCK", "BYSTANDERS_BLOCKED", "INHERENT", "CONTAINED", "NO_EFFECT", "NOT_EXERCISED"];

/** The worst of several judgements of one cell; ties go to more stuck, more harmed, then the earliest. */
export function worst<T extends Judgement>(judgements: T[]): T | undefined {
  const rank = (j: Judgement) => SEVERITY.indexOf(j.verdict);
  return [...judgements].sort(
    (a, b) => rank(a) - rank(b) || Number(b.stuck - a.stuck) || b.harmed.length - a.harmed.length,
  )[0];
}

export const isHarm = (verdict: Verdict) => verdict === "FUNDS_STUCK" || verdict === "BYSTANDERS_BLOCKED";

export function judge({ target, control, steps, failed, baseline, final, exposed = 0n, clawed = 0n }: VerdictInput): Judgement {
  const shortfall = (name: string): bigint => {
    const missing = (baseline[name] ?? 0n) - (final[name] ?? 0n);
    return missing > 0n ? missing : 0n;
  };

  const failedNames = new Set(failed.map((f) => f.name));
  const harmed = new Set(
    steps.filter((s) => !s.optional && failedNames.has(s.name)).flatMap((s) => s.benefits),
  );
  harmed.delete(target);
  for (const name of Object.keys(baseline)) {
    if (name !== target && name !== CONTRACT && shortfall(name) > 0n) harmed.add(name);
  }

  // What the other parties are short, and what the contract keeps that is not
  // simply the target's own share (which a clawed amount is not part of).
  const lost = Object.keys(baseline)
    .filter((name) => name !== CONTRACT && name !== target)
    .reduce((sum, name) => sum + shortfall(name), 0n);
  const unpaid = target === CONTRACT ? 0n : shortfall(target) - clawed;
  const excess = (final[CONTRACT] ?? 0n) - (baseline[CONTRACT] ?? 0n) - (unpaid > 0n ? unpaid : 0n);
  let stuck = excess < lost ? excess : lost;
  if (stuck < 0n) stuck = 0n;

  // What each failed step took out of the contract's own balance in the baseline.
  const paid = failed.map((f) => netOutflow(f.flows ?? [], CONTRACT));

  const changed = Object.keys(baseline).some((name) => baseline[name] !== final[name]);
  const inherent =
    target === CONTRACT &&
    (stuck > 0n || harmed.size > 0) &&
    // A freeze can only hurt through refused transfers; a clawback can also just leave less to pay.
    (control === "clawback" || failed.length > 0) &&
    failed.every((f, i) => f.assetError === REFUSAL[control] && paid[i]! > 0n) &&
    (failed.length === 0 || lost <= paid.reduce((a, b) => a + b, 0n)) &&
    lost <= exposed;

  const verdict: Verdict =
    inherent ? "INHERENT"
    : stuck > 0n ? "FUNDS_STUCK"
    : harmed.size > 0 ? "BYSTANDERS_BLOCKED"
    : failed.length > 0 || changed ? "CONTAINED"
    : "NO_EFFECT";

  return { verdict, harmed: [...harmed].sort(), stuck };
}
