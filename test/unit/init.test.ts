import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { draftScenario } from "../../src/init.js";
import { parseScenario } from "../../src/scenario.js";

const root = new URL("../../../", import.meta.url);

for (const [file, steps] of [["contracts/wasm/timelock.wasm", 2], ["test/fixtures/drill_fixtures.wasm", 14]] as const) {
  test(`a draft scenario lists every function of ${file}`, async () => {
    const draft = draftScenario(await readFile(new URL(file, root)), "draft");
    assert.equal(draft.steps.length, steps);
    // It either loads, or stops at a choice left to the user: never at a badly formed value.
    try {
      parseScenario(draft);
    } catch (error) {
      assert.match((error as Error).message, /@TODO/);
    }
  });
}
