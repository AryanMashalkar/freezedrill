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
 * - FUNDS_STUCK: the contract holds more than in the baseline (less any pay-in
 *   this run refused), beyond the target's own unpaid share, AND parties other than the target are short.
 *   stuck = min(that excess, their shortfall). A short party counts whether or
 *   not a step lists it in `benefits`.
 * - BYSTANDERS_BLOCKED: not stuck, but someone other than the target is harmed.
 * - INHERENT: harm that contract code cannot override, because the asset
 *   contract refused money the target itself holds. Every failed step must be
 *   one of these, as the baseline shows what it moved:
 *     - (contract targeted) a refused step that paid out of the contract's own
 *       balance: more left the contract than came in;
 *     - a refused pay-in: all its money came from one source, the contract added
 *       none of its own, and either that source was targeted, or the contract
 *       was and the step only moved money into it (funding it);
 *     - after a refused pay-in, a payout from the contract that now has nothing
 *       to pay with, whatever error it gives.
 *   The others may lose no more than those first two kinds moved, and nothing
 *   beyond the first kind may be left stuck. Money merely routed through a
 *   frozen contract does not count: it could have gone directly. Any other
 *   failure or loss keeps the verdicts above.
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

const max0 = (n: bigint) => (n > 0n ? n : 0n);

export const isHarm = (verdict: Verdict) => verdict === "FUNDS_STUCK" || verdict === "BYSTANDERS_BLOCKED";

/** Whether all the harm follows from the asset contract refusing the target's own money (see `judge`). */
function unavoidable({ target, control, failed, lost, stuck, exposed }: {
  target: string;
  control: Control;
  failed: VerdictInput["failed"];
  lost: bigint;
  stuck: bigint;
  exposed: bigint;
}): boolean {
  const own = target === CONTRACT;
  // A freeze can only hurt through refused transfers; a clawback can also just leave less to pay.
  if (failed.length === 0) return own && control === "clawback" && lost <= exposed;

  let fromBalance = 0n;
  let neverPaidIn = 0n;
  let starved = false;
  for (const { assetError, flows = [] } of failed) {
    const refused = assetError === REFUSAL[control];
    const paid = netOutflow(flows, CONTRACT);
    const sources = new Set(flows.map((f) => f.from).filter((from) => from !== CONTRACT));
    const [source] = sources;
    const payIn =
      refused &&
      sources.size === 1 &&
      paid <= 0n &&
      (own ? flows.every((f) => f.to === CONTRACT) : source === target);
    if (payIn) {
      neverPaidIn += netOutflow(flows, source!);
      // A refused payment that never touched the contract starves nothing.
      starved ||= flows.some((f) => f.to === CONTRACT);
    } else if (own && refused && paid > 0n) {
      // Checked before `starved`: a frozen contract also refuses money it did receive.
      fromBalance += paid;
    } else if (starved && paid > 0n && sources.size === 0) {
      // Nothing to add: this money is already counted as never paid in.
    } else {
      return false;
    }
  }
  // `exposed` caps harm that comes from the contract's balance alone.
  return stuck <= fromBalance && lost <= fromBalance + neverPaidIn && (starved || lost <= exposed);
}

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
  // Money the baseline was paid in but this run refused was never there to keep:
  // without this, a reserve or collateral would hide what is stranded.
  const refusedIn = failed
    .filter((f) => f.assetError === REFUSAL[control])
    .reduce((sum, f) => sum + max0(-netOutflow(f.flows ?? [], CONTRACT)), 0n);
  const expected = max0((baseline[CONTRACT] ?? 0n) - refusedIn);
  const excess = (final[CONTRACT] ?? 0n) - expected - max0(unpaid);
  let stuck = excess < lost ? excess : lost;
  if (stuck < 0n) stuck = 0n;

  const changed = Object.keys(baseline).some((name) => baseline[name] !== final[name]);
  const inherent =
    (stuck > 0n || harmed.size > 0) &&
    unavoidable({ target, control, failed, lost, stuck, exposed });

  const verdict: Verdict =
    inherent ? "INHERENT"
    : stuck > 0n ? "FUNDS_STUCK"
    : harmed.size > 0 ? "BYSTANDERS_BLOCKED"
    : failed.length > 0 || changed ? "CONTAINED"
    : "NO_EFFECT";

  return { verdict, harmed: [...harmed].sort(), stuck };
}
