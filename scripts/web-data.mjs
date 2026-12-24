// Builds web/data.js from the testnet reports, so the page only shows recorded results.
import { readFileSync, writeFileSync } from "node:fs";

const reports = ["batch-payout", "claim-payout", "timelock"].map((name) =>
  JSON.parse(readFileSync(new URL(`../docs/sample-reports/${name}.json`, import.meta.url), "utf8")),
);
writeFileSync(new URL("../web/data.js", import.meta.url), `window.REPORTS = ${JSON.stringify(reports)};\n`);
