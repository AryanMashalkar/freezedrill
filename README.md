# FreezeDrill

**If the issuer of a Stellar asset freezes or claws back one party, what breaks in my Soroban contract, and who else gets stuck?**

An issuer with `auth_revocable` can deauthorize any holder of its asset, including a
contract. With `auth_clawback_enabled` it can also remove tokens. A contract that pays
several people in one transaction can then fail for everyone because one of them was
targeted. FreezeDrill runs that scenario on a test network before it happens with real money.

It is for teams whose contracts hold an asset someone else issues.

## Run the demo

Needs Node 22.12 or newer and Docker. No Rust: the sample contracts are committed as wasm.

```sh
docker run -d --name stellar -p 8000:8000 stellar/quickstart@sha256:f71acf58972277966ca954ae24c8cec4c028b1dd7e0ee2d588d50e099e6ae14c --local --enable rpc,horizon

# wait until RPC and friendbot answer
until curl -s localhost:8000/rpc -H 'content-type: application/json' \
      -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' | grep -q healthy \
  && curl -s -o /dev/null -w '%{http_code}' 'localhost:8000/friendbot?addr=GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7' \
     | grep -qE '200|400'; do sleep 4; done

npm ci && npm run demo
```

The demo drills two payout contracts and writes reports to `reports/`:

- `batch-payout` pays all recipients in one transaction. Freezing one recipient leaves
  everyone else's money in the contract: **FAIL**.
- `claim-payout` lets each recipient claim. A frozen recipient blocks only itself: **PASS**.

```
TARGET    CONTROL   VERDICT        BEFORE STEP  HARMED           STUCK  FAILED STEPS
contract  freeze    INHERENT       distribute   alice,bob,carol  100    distribute: asset contract BalanceDeauthorizedError (#11)
alice     freeze    FUNDS_STUCK    distribute   bob,carol        50     distribute: asset contract BalanceDeauthorizedError (#11)
```

(two of the ten `batch-payout` rows)

## Use it

```sh
npm run build
node dist/src/cli.js run scenarios/claim-payout.json --md report.md --json report.json
node dist/src/cli.js run scenarios/claim-payout.json --at "bob claims"   # only try the controls before that step
node dist/src/cli.js inspect CODE:ISSUER                                 # read-only, mainnet by default
```

`--network` is `local` (default) or `testnet` for `run`. `run` refuses the mainnet passphrase.

Exit codes:

- `0`: no **avoidable** harm to anyone but the target **in the cells that were exercised**.
  It does not cover `NOT_EXERCISED` cells, and `INHERENT` cells still harm others.
  Both are listed under the table.
- `1`: at least one cell is `FUNDS_STUCK` or `BYSTANDERS_BLOCKED`.
- `2`: tool error, so no verdict: bad scenario, failing baseline, network trouble, or a
  nondeterministic contract.

## How a drill works

Every run is in a new world: issuer, asset (with the scenario's flags), Stellar Asset
Contract, funded parties and contract instance. The baseline runs twice without any control;
both runs must do the same, and every step that is not `optional` must succeed.

The matrix is every party **and the contract's own balance**, times every control the flags
allow, times **every step** (the control is applied after setup, just before that step).
A row shows the worst of those points and names it; `--at <step>` narrows to one.

- **freeze**: `set_authorized(target, false)` on the asset contract
- **clawback**: `clawback(target, <entire balance>)`. Points where the target holds nothing
  in the baseline are skipped. If that is all of them, the cell is `NOT_EXERCISED`.

No point follows the last step, so someone paid only by the last step is never clawed back.

A drill stops with exit code 2, not a verdict, if a transaction fails on chain after
simulating successfully, if the two baselines differ, or if a run differs from the baseline
before its control was applied (or with none applied). This catches randomness that changes
results; it cannot prove that a contract is deterministic.

## Verdicts

A party other than the target is **harmed** if it is listed in `benefits` of a failed step
that is not `optional`, or ends with fewer tokens than in the baseline.

| Verdict | Meaning (worst first) |
| --- | --- |
| `FUNDS_STUCK` | The contract holds more than in the baseline, beyond the target's own unpaid share, and other parties are short. Stuck amount = the smaller of the two. |
| `BYSTANDERS_BLOCKED` | Not stuck, but someone other than the target is harmed. |
| `INHERENT` | The target is the contract's own balance, others are harmed, every failed step is the asset contract refusing that frozen or removed balance, and they lose no more than it held. |
| `CONTAINED` | A step failed or a balance changed, and only the target is affected. |
| `NO_EFFECT` | No step failed and every balance matches the baseline. |
| `NOT_EXERCISED` | The control never had anything to act on, so nothing was tested. |

`INHERENT` means contract code cannot move those tokens, not that nothing is lost, and not
that a design holding less in the contract would lose as much. A single step that moves the
contract's frozen balance and also does unrelated work counts as one refusal. The rule is
otherwise strict: if a later step then fails with the contract's own error (say "not
funded"), the cell is reported as harm.

A step that serves the target *and* others (like `distribute`) counts against the others
when it fails, unless it is `optional`.

## Scenario files

See [`scenarios/`](scenarios/). Fields:

| Field | Meaning |
| --- | --- |
| `asset` | `{ "revocable": bool, "clawback": bool }` |
| `parties` | Names; each gets a funded account and a trustline |
| `mint` | Token amounts given to parties before setup |
| `contract.wasm` | Path relative to the scenario file |
| `contract.constructor` | Constructor arguments |
| `setup` | Calls that must succeed, run before any control |
| `steps` | `name`, `call`, `signer`, `args`, `benefits` (who loses if it fails), `optional` |

Arguments are `"@party"`, `"@asset"`, `"@contract"`, arrays, or one typed value:
`{"amount": "12.5"}` (token units as i128), `{"i128": "1"}`, `{"u32": 1}`, `{"bool": true}`,
`{"symbol": "x"}`, `{"string": "x"}`.

### Recovery paths

To test a fallback, mark the normal step and the fallback steps `"optional": true`. An
optional step may fail in the baseline (there is nothing to recover when all is well), and
its failure alone harms nobody: the final balances decide. So list every way a party can get
paid, for example `distribute`, then `alice claims`, `bob claims`.

Put funding that is not itself under test in `setup`, so controls apply after it.

## What is verified

Against `stellar/quickstart` run locally with the pinned image above (protocol 30):

- `npm run demo`: results as described.
- `npm run test:integration`: full verdict matrix of both samples, `--at`, harm that only
  shows at a later step, a fallback path, random contracts ending in exit 2, a failing
  baseline, and `inspect` on a local asset.
- `npm test`: verdict rules, scenario validation, determinism checks, report contents,
  error naming, request timeout, mainnet refusal (no network).
- `cargo test --manifest-path contracts/Cargo.toml`: both contracts, including freeze and
  clawback with a real Stellar Asset Contract in the Soroban test environment.

**Not verified:** `--network testnet`, `inspect` against testnet or mainnet, and the GitHub
Actions workflow have not been run.

## Limits

- The test asset copies an issuer's flags. It does not touch the real issuer or asset, and
  says nothing about whether or when an issuer would act.
- Only what a scenario describes is tested. A passing drill is not an audit.
- One signer per call, who is also the transaction source. Calls that need another address
  to authorize stop with exit code 2.
- `auth_required` (issuer approval before holding) is not simulated.
- One control on one target per run; no combinations, no later unfreeze.
- A `HostError` without a contract error (a panic, say) is named by its type only.
- Only the drilled asset's balances are compared. At most 19 parties.
- A failed step is rejected in simulation, so it has no transaction hash.

## Contracts

`contracts/batch-payout` is intentionally fragile; `contracts/claim-payout` is the pull-based
version. Neither has an admin withdrawal: a share whose recipient stays frozen stays in the
contract. Rebuilding the wasm needs [stellar-cli](https://github.com/stellar/stellar-cli)
v30 or newer: `npm run build:contracts`. `contracts/drill-fixtures` exists only for the
integration tests (`npm run build:fixtures`).

MIT license.
