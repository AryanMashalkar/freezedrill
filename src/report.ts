import type { Cell, Report } from "./engine.js";
import { fromStroops } from "./scenario.js";
import { formatBalances, type Run } from "./world.js";

function label(cell: Cell): string {
  return cell.accepted === undefined ? cell.verdict : `${cell.verdict} (accepted)`;
}

function failures(cell: Cell): string {
  const failed = cell.steps.filter((s) => !s.ok);
  if (failed.length === 0) return "-";
  return failed.map((s) => `${s.name}: ${s.error}`).join("; ");
}

/** Terminal version: steps grouped by error, without the host's message. */
function shortFailures(cell: Cell): string {
  if (cell.control === "clawback" && cell.controlTx === undefined) return "- (nothing to claw back at this point)";
  const byError = new Map<string, string[]>();
  for (const step of cell.steps.filter((s) => !s.ok)) {
    const error = step.error!.replace(/(\(#\d+\)).*$/, "$1");
    byError.set(error, [...(byError.get(error) ?? []), step.name]);
  }
  return [...byError].map(([error, names]) => `${names.join(", ")}: ${error}`).join("; ") || "-";
}

function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
  const line = (r: string[]) => r.map((v, i) => v.padEnd(widths[i]!)).join("  ").trimEnd();
  const [head, ...body] = rows;
  return [line(head!), widths.map((w) => "-".repeat(w)).join("  "), ...body.map(line)].join("\n");
}

function summary(report: Report): string {
  const bad = report.cells.filter(
    (c) => c.accepted === undefined && (c.verdict === "FUNDS_STUCK" || c.verdict === "BYSTANDERS_BLOCKED"),
  );
  const accepted = report.cells.filter((c) => c.accepted !== undefined).length;
  const note = accepted ? ` (${accepted} cells are accepted risks and not counted)` : "";
  return bad.length === 0
    ? `PASS: no unaccepted cell harms anyone but the target${note}`
    : `FAIL: ${bad.length} of ${report.cells.length} cells harm someone other than the target${note}`;
}

export function toTable(report: Report): string {
  const rows = [["TARGET", "CONTROL", "VERDICT", "HARMED", "STUCK", "FAILED STEPS"]];
  for (const c of report.cells) {
    rows.push([c.target, c.control, label(c), c.harmed.join(",") || "-", fromStroops(c.stuck), shortFailures(c)]);
  }
  return [
    `${report.scenario} on ${report.network}; control applied before "${report.appliedBefore}"; baseline ok`,
    "",
    table(rows),
    "",
    summary(report),
  ].join("\n");
}

export function toJson(report: Report): string {
  const run = <T extends Run>(r: T) => ({ ...r, balances: formatBalances(r.balances) });
  return JSON.stringify(
    {
      ...report,
      baseline: run(report.baseline),
      cells: report.cells.map((c) => ({ ...run(c), stuck: fromStroops(c.stuck) })),
    },
    null,
    2,
  );
}

const escape = (value: string) => value.replaceAll("|", "\\|").replaceAll("\n", " ");

function runSection(title: string, run: Run & { note?: string }): string {
  const balances = Object.entries(formatBalances(run.balances)).map(([k, v]) => `${k} ${v}`).join(", ");
  return [
    `### ${title}`,
    "",
    `- issuer: \`${run.issuer}\``,
    `- asset contract: \`${run.assetContract}\``,
    `- contract under test: \`${run.contractId}\``,
    ...run.setupTxs.map((tx) => `- setup tx: \`${tx}\``),
    ...(run.controlTx ? [`- control tx: \`${run.controlTx}\``] : []),
    ...(run.note ? [`- ${run.note}`] : []),
    ...run.steps.map((s) => {
      const tx = s.txHash ? ` tx \`${s.txHash}\`` : " (failed in simulation, no transaction)";
      return `- ${s.name}: ${s.ok ? "ok" : `FAILED, ${s.error}`}${tx}`;
    }),
    `- final balances: ${balances}`,
    "",
  ].join("\n");
}

export function toMarkdown(report: Report): string {
  return [
    `# FreezeDrill: ${report.scenario}`,
    "",
    `Network: ${report.network}. Control applied before step \`${report.appliedBefore}\`.`,
    "",
    `**${summary(report)}**`,
    "",
    "| Target | Control | Verdict | Harmed | Stuck | Failed steps |",
    "| --- | --- | --- | --- | --- | --- |",
    ...report.cells.map((c) =>
      `| ${[c.target, c.control, label(c), c.harmed.join(", ") || "-", fromStroops(c.stuck), escape(failures(c))].join(" | ")} |`,
    ),
    "",
    ...report.cells
      .filter((c) => c.accepted !== undefined)
      .map((c) => `Accepted risk, ${c.control} ${c.target}: ${c.accepted}`),
    "",
    "## Runs",
    "",
    runSection("baseline", report.baseline),
    ...report.cells.map((c) =>
      runSection(
        `${c.control} ${c.target}`,
        c.control === "clawback" && c.controlTx === undefined
          ? { ...c, note: "no control applied: the target held no tokens, so there was nothing to claw back" }
          : c,
      ),
    ),
  ].join("\n");
}
