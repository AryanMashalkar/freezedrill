// The browser has no files: the contracts a live run needs are bundled into it.
import batch from "../../contracts/wasm/batch_payout.wasm";
import claim from "../../contracts/wasm/claim_payout.wasm";

const FILES = { "batch_payout.wasm": batch, "claim_payout.wasm": claim };

export async function readFile(path) {
  const bytes = FILES[path.split("/").pop()];
  if (!bytes) throw new Error(`${path} is not bundled`);
  return bytes;
}
export const writeFile = readFile;
export const mkdir = readFile;
