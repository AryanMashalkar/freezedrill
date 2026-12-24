import type { Cell, Report } from "./engine.js";
import { netOutflow } from "./flows.js";
import { CONTRACT } from "./scenario.js";
import { isHarm } from "./verdict.js";

/** Where to look first. A pointer from what the run showed, not a proven fix. */
export interface Advice {
  text: string;
  /** The failing cells it was drawn from, as "control target". */
  cells: string[];
}

function pointers(report: Report, cell: Cell): string[] {
  const found: string[] = [];
  let explained = false;
  for (const [i, step] of cell.steps.entries()) {
    const usual = report.baseline.steps[i];
    if (step.ok || !usual?.ok) continue;
    const flows = usual.flows ?? [];
    const paid = new Set(flows.filter((f) => f.to !== CONTRACT && f.to !== "issuer").map((f) => f.to));
    if (step.assetError === undefined) {
      found.push(
        `\`${step.name}\` failed inside the contract, not on a refused transfer. Check what it assumes: that an earlier step happened, or that a recorded amount still matches the token balance.`,
      );
    } else if (paid.has(cell.target) && paid.size > 1) {
      found.push(
        `\`${step.name}\` pays several parties in one transaction, so one refused transfer undoes all of them. Let each party claim their own share, or skip a recipient for whom the asset contract's \`authorized\` is false and keep that share claimable.`,
      );
    } else if (netOutflow(flows, cell.target) > 0n) {
      found.push(
        `\`${step.name}\` needs money from one party. Give the others a way to be paid, or to get their money back, that does not wait for it.`,
      );
    } else continue;
    explained = true;
  }
  if (!explained && found.length === 0) {
    found.push(
      "No single refused transfer explains this. Compare what the contract records as owed with what it actually holds, and pay out from the real balance.",
    );
  }
  if (cell.verdict === "FUNDS_STUCK") {
    found.push("Add a way to get stuck money out, such as a claim or refund that moves none of the blocked party's tokens.");
  }
  return found;
}

/** Advice for the cells contract code could change: INHERENT ones it cannot. */
export function advise(report: Report): Advice[] {
  const byText = new Map<string, string[]>();
  for (const cell of report.cells.filter((c) => isHarm(c.verdict))) {
    for (const text of new Set(pointers(report, cell))) {
      byText.set(text, [...(byText.get(text) ?? []), `${cell.control} ${cell.target}`]);
    }
  }
  return [...byText].map(([text, cells]) => ({ text, cells }));
}
