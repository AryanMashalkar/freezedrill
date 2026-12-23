import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFlows } from "../../src/engine.js";
import { netOutflow } from "../../src/flows.js";

test("net outflow is what left the holder's own balance", () => {
  const flows = [
    { from: "alice", to: "contract", amount: 10n },
    { from: "contract", to: "bob", amount: 10n },
  ];
  assert.equal(netOutflow(flows, "contract"), 0n);
  assert.equal(netOutflow(flows, "alice"), 10n);
});

test("events that do not explain the contract's balance are a tool error", () => {
  const steps = [{ name: "pay", ok: true, flows: [] }];
  const balances = { contract: 0n };
  checkFlows({ steps, balances }, [{ contract: 0n }]);
  assert.throws(() => checkFlows({ steps, balances }, [{ contract: 5n }]), /do not add up/);
});
