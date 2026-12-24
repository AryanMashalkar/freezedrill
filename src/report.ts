import { advise } from "./advice.js";
import type { Cell, Report } from "./engine.js";
import { fromStroops } from "./scenario.js";
import { isHarm } from "./verdict.js";
import { formatBalances, type Run } from "./world.js";

function failures(cell: Cell): string {
  const failed = cell.steps.filter((s) => !s.ok);
  if (failed.length === 0) return "-";
  return failed.map((s) => `${s.name}: ${s.error}`).join("; ");
}

/** Terminal version: steps grouped by error, without the host's message. */
export function shortFailures(cell: Cell): string {
  const byError = new Map<string, string[]>();
  for (const step of cell.steps.filter((s) => !s.ok)) {
    const error = step.error!.replace(/(\(#\d+\)).*$/, "$1");
    byError.set(error, [...(byError.get(error) ?? []), step.name]);
  }
  const failed = [...byError].map(([error, names]) => `${names.join(", ")}: ${error}`).join("; ");
  if (failed) return failed;
  return cell.verdict === "NOT_EXERCISED" ? "- (nothing to claw back at any tested point)" : "-";
}

function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
  const line = (r: string[]) => r.map((v, i) => v.padEnd(widths[i]!)).join("  ").trimEnd();
  const [head, ...body] = rows;
  return [line(head!), widths.map((w) => "-".repeat(w)).join("  "), ...body.map(line)].join("\n");
}

const cellName = (c: Cell) => `${c.control} ${c.target}`;

export function summary(report: Report): string {
  const total = report.cells.length;
  const bad = report.cells.filter((c) => isHarm(c.verdict));
  const skipped = report.cells.filter((c) => c.verdict === "NOT_EXERCISED");
  const inherent = report.cells.filter((c) => c.verdict === "INHERENT");
  const notes = [
    bad.length
      ? `FAIL: ${bad.length} of ${total} cells harm someone other than the target`
      : `PASS: no avoidable harm beyond the target in the ${total - skipped.length} of ${total} cells exercised`,
  ];
  if (inherent.length) {
    notes.push(
      `${inherent.length} INHERENT, others DO lose out, but the asset contract refused the target's own money and contract code cannot override that: ${inherent.map(cellName).join(", ")}`,
    );
  }
  if (skipped.length) {
    notes.push(`${skipped.length} NOT_EXERCISED, so not covered by this result: ${skipped.map(cellName).join(", ")}`);
  }
  return notes.join("\n");
}

export function toTable(report: Report): string {
  const rows = [["TARGET", "CONTROL", "VERDICT", "BEFORE STEP", "HARMED", "STUCK", "FAILED STEPS"]];
  for (const c of report.cells) {
    const at = c.appliedBefore ?? "-";
    rows.push([c.target, c.control, c.verdict, at, c.harmed.join(",") || "-", fromStroops(c.stuck), shortFailures(c)]);
  }
  return [
    `${report.scenario} on ${report.network}; baseline ok twice; each control tried before: ${report.testedPoints.join(", ")}`,
    "Each row shows the worst of those points.",
    "",
    table(rows),
    "",
    summary(report),
    ...advise(report).flatMap((a, i) => [...(i ? [] : ["", "Where to look (suggestions, not proven fixes):"]), `- ${a.cells.join(", ")}: ${a.text}`]),
  ].join("\n");
}

export function toJson(report: Report): string {
  const run = <T extends Run>(r: T) => ({
    ...r,
    ...(r.clawed !== undefined && { clawed: fromStroops(r.clawed) }),
    steps: r.steps.map((s) => ({
      ...s,
      ...(s.flows && { flows: s.flows.map((f) => ({ ...f, amount: fromStroops(f.amount) })) }),
    })),
    balances: formatBalances(r.balances),
  });
  return JSON.stringify(
    {
      ...report,
      baseline: run(report.baseline),
      cells: report.cells.map((c) => ({
        ...run(c),
        stuck: fromStroops(c.stuck),
        points: c.points.map((p) => ({ ...p, stuck: fromStroops(p.stuck) })),
      })),
    },
    null,
    2,
  );
}

const escape = (value: string) => value.replaceAll("|", "\\|").replaceAll("\n", " ");

type Linker = (kind: "account" | "contract" | "tx", id: string) => string;

/** On testnet, addresses and hashes link to a public explorer; a local network has none. */
const linker = (network: Report["network"]): Linker => (kind, id) =>
  network === "testnet" ? `[\`${id}\`](https://stellar.expert/explorer/testnet/${kind}/${id})` : `\`${id}\``;

function runSection(link: Linker, title: string, run: Run & { note?: string }): string {
  const balances = Object.entries(formatBalances(run.balances)).map(([k, v]) => `${k} ${v}`).join(", ");
  return [
    `### ${title}`,
    "",
    `- issuer: ${link("account", run.issuer)}`,
    `- asset contract: ${link("contract", run.assetContract)}`,
    `- contract under test: ${link("contract", run.contractId)}`,
    ...Object.entries(run.parties).map(([name, address]) => `- party ${name}: ${link("account", address)}`),
    ...run.setupTxs.map((tx) => `- setup tx: ${link("tx", tx)}`),
    ...(run.controlTx ? [`- control tx: ${link("tx", run.controlTx)}`] : []),
    ...(run.note ? [`- ${run.note}`] : []),
    ...run.steps.map((s) => {
      const tx = s.txHash ? ` tx ${link("tx", s.txHash)}` : " (failed in simulation, no transaction)";
      return `- ${s.name}: ${s.ok ? "ok" : `FAILED, ${s.error}`}${tx}`;
    }),
    `- final balances: ${balances}`,
    "",
  ].join("\n");
}

export function toMarkdown(report: Report): string {
  const link = linker(report.network);
  return [
    `# FreezeDrill: ${report.scenario}`,
    "",
    `Network: ${report.network}. Each control was tried before: ${report.testedPoints.map((p) => `\`${p}\``).join(", ")}.`,
    "Each row and run shows the worst of those points.",
    "",
    ...summary(report).split("\n").map((line) => `**${line}**  `),
    "",
    "| Target | Control | Verdict | Before step | Harmed | Stuck | Failed steps |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...report.cells.map((c) =>
      `| ${[c.target, c.control, c.verdict, escape(c.appliedBefore ?? "-"), c.harmed.join(", ") || "-", fromStroops(c.stuck), escape(failures(c))].join(" | ")} |`,
    ),
    "",
    ...advise(report).flatMap((a, i) => [
      ...(i ? [] : ["## Where to look", "", "Suggestions drawn from what failed, not proven fixes.", ""]),
      `- **${a.cells.join(", ")}**: ${a.text}`,
    ]),
    "",
    "## Runs",
    "",
    runSection(link, "baseline", report.baseline),
    ...report.cells.map((c) => {
      const note =
        c.verdict === "NOT_EXERCISED"
          ? "no control applied: the target held no tokens at any tested point, so there was nothing to claw back"
          : `every point: ${c.points.map((p) => `before ${p.appliedBefore}: ${p.verdict}`).join("; ")}`;
      return runSection(link, cellName(c), { ...c, note });
    }),
  ].join("\n");
}
