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
docker run -d --name stellar -p 8000:8000 stellar/quickstart:latest --local --enable rpc,horizon
# wait until the network is up (under a minute or two), then:
npm ci && npm run demo
```

The demo drills two payout contracts and writes reports to `reports/`:

- `batch-payout` pays all recipients in one transaction. Freezing one recipient leaves
  everyone else's money in the contract: **FAIL**.
- `claim-payout` lets each recipient claim. A frozen recipient blocks only itself: **PASS**.

```
TARGET    CONTROL   VERDICT                        HARMED           STUCK  FAILED STEPS
contract  freeze    FUNDS_STUCK (accepted)         alice,bob,carol  100    distribute: asset contract BalanceDeauthorizedError (#11)
alice     freeze    FUNDS_STUCK                    bob,carol        50     distribute: asset contract BalanceDeauthorizedError (#11)
```

(two of the ten `batch-payout` rows)

## Use it

```sh
npm run build
node dist/src/cli.js run scenarios/claim-payout.json --md report.md --json report.json
node dist/src/cli.js run scenarios/claim-payout.json --at "bob claims"   # apply the control mid-scenario
node dist/src/cli.js inspect CODE:ISSUER                                 # read-only, mainnet by default
```

`--network` is `local` (default) or `testnet` for `run`. `run` refuses the mainnet passphrase.

Exit codes: `0` nobody but the target is harmed, `1` bystanders blocked or funds stuck,
`2` tool error (bad scenario, failing baseline, network trouble). Use it as a CI step.

## How a drill works

For the baseline and then for every cell, FreezeDrill creates a new issuer, asset
(with the scenario's flags), Stellar Asset Contract, funded parties and contract instance.
The baseline runs without any control and every step must succeed. The matrix is every
party **and the contract's own balance**, times every control the flags allow:

- **freeze**: `set_authorized(target, false)` on the asset contract
- **clawback**: `clawback(target, <entire balance>)`. If the target holds nothing at that
  moment there is nothing to take, and the report says so.

The control is applied after setup and before the first step, or before the step named by
`--at`. Clawback of a recipient usually only means something with `--at`, after they were paid.

## Verdicts

A party other than the target is **harmed** if it is listed in `benefits` of a step that
failed, or ends with fewer tokens than in the baseline.

| Verdict | Meaning (first match wins) |
| --- | --- |
| `FUNDS_STUCK` | The contract holds more than in the baseline and declared beneficiaries other than the target are short. Stuck amount = the smaller of the two differences. |
| `BYSTANDERS_BLOCKED` | Not stuck, but someone other than the target is harmed. |
| `CONTAINED` | A step failed or a balance changed, and only the target is affected. |
| `NO_EFFECT` | No step failed and every balance matches the baseline. |

A step that serves the target *and* others (like `distribute`) counts against the others
when it fails.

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
| `steps` | `name`, `call`, `signer`, `args`, `benefits` (who loses if it fails) |
| `acceptedRisks` | `target`, `control`, `reason`: still run and shown, not counted in the exit code |

Arguments are `"@party"`, `"@asset"`, `"@contract"`, arrays, or one typed value:
`{"amount": "12.5"}` (token units as i128), `{"i128": "1"}`, `{"u32": 1}`, `{"bool": true}`,
`{"symbol": "x"}`, `{"string": "x"}`.

### Accepted risks

Both sample scenarios accept the two cells that target the contract's own balance. No
contract can pay out tokens that are frozen in it or already removed, so those cells fail for
`claim-payout` too. They are printed with their real verdict and marked `(accepted)`.
Delete `acceptedRisks` and both samples exit `1`.

## What is verified

Against `stellar/quickstart` run locally with the command above (protocol 30):

- `npm run demo`: results as described.
- `npm run test:integration`: full verdict matrix of both samples, `--at`, failing
  baseline, exit code 2, and `inspect` on a local asset.
- `npm test`: verdict rules, scenario validation, error naming, mainnet refusal (no network).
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
- One control on one target per cell; no combinations, no later unfreeze.
- Only the drilled asset's balances are compared. At most 19 parties.
- A failed step is usually rejected in simulation, so it has no transaction hash.

## Contracts

`contracts/batch-payout` is intentionally fragile; `contracts/claim-payout` is the pull-based
version. Neither has an admin withdrawal: a share whose recipient stays frozen stays in the
contract. Rebuilding the wasm needs [stellar-cli](https://github.com/stellar/stellar-cli)
v30 or newer: `npm run build:contracts`.

MIT license.
