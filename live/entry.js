// The drill engine of the command line tool, bundled for the website: a real run on testnet, from the visitor's browser.
import batch from "../scenarios/batch-payout.json";
import claim from "../scenarios/claim-payout.json";
import { advise } from "../dist/src/advice.js";
import { drill } from "../dist/src/engine.js";
import { toJson } from "../dist/src/report.js";
import { parseScenario } from "../dist/src/scenario.js";

const SCENARIOS = { "batch-payout": batch, "claim-payout": claim };

/** Resolves to the report in the shape of docs/sample-reports, plus where to look when it fails. */
export async function runLive(name, onProgress) {
  const report = await drill(parseScenario(SCENARIOS[name]), { network: "testnet", onProgress });
  return { ...JSON.parse(toJson(report)), advice: advise(report).map((a) => a.text.replaceAll("`", "")) };
}
