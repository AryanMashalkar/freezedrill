# FreezeDrill

![A contract pays three people in one transaction. The issuer freezes one wallet, and the whole payment fails.](docs/clip.webp)

**An issuer can freeze one wallet. Does your contract then lock up everyone else's money?**
FreezeDrill runs your compiled Soroban contract on a test network, freezes or claws back each
party before each step, and tells you who else gets hurt.

- **Run it in your browser, on testnet:** [live site](https://aryanmashalkar.github.io/freezedrill/), then "Run it live on testnet" (no wallet, about 2 minutes)
- **Proof on testnet:** [the freeze of Bob](https://stellar.expert/explorer/testnet/tx/8f80b0af515981de148557d614933d6e6f87194bd164a1bf455b8cb2a67686c6) that leaves 70 tokens of others' money stuck in [this contract](https://stellar.expert/explorer/testnet/contract/CAZ3T42SBZS47D4YBNOWIRDOZUR3MDELWRR2EQFKN2LFNXMCZWFAUJ4N)
- **Full reports:** [docs/sample-reports](docs/sample-reports/), including a run against [Blend's lending pool code](docs/sample-reports/blend-pool.md)
- **Why it matters:** [real assets on Stellar that can be frozen](docs/real-assets.md), USDC among them

In detail: an issuer with `auth_revocable` can deauthorize any holder of its asset, including a
contract. With `auth_clawback_enabled` it can also remove tokens. A contract that pays several
people in one transaction can then fail for everyone because one of them was targeted.

## Who it is for

Developers whose Soroban contract holds or moves a stablecoin or another issued asset for
other people: escrow, payroll, payment splitting, lending and vaults. Run it before mainnet, or
as a GitHub check on every change.

## How to run

Node 22.12 or newer. One command, on Stellar testnet, no Docker, no Rust, no keys:

```sh
npm ci && node dist/src/cli.js run scenarios/batch-payout.json --network testnet
```

It takes about 2 minutes and exits with code 1: `batch-payout` is meant to fail. Exit code 2 means
the tool or the public network failed and there is no verdict: run it again.
`npm run demo -- --network testnet` runs three sample scenarios and took about 7 minutes here.

No environment variables or secrets are needed. Two are optional: `NODE_USE_ENV_PROXY=1`
behind an HTTP proxy (Node 22.21+), and `FREEZEDRILL_CONCURRENCY` to lower how many testnet
cells run at once (default 8) if the public endpoints refuse requests.

On a local network the demo took under 2 minutes:

```sh
docker run -d --name stellar -p 8000:8000 stellar/quickstart@sha256:f71acf58972277966ca954ae24c8cec4c028b1dd7e0ee2d588d50e099e6ae14c --local --enable rpc,horizon
# wait until curl -s localhost:8000/rpc -H 'content-type: application/json' \
#   -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' says healthy and friendbot answers
npm ci && npm run demo
```

## Watch and run it in a browser

The [live site](https://aryanmashalkar.github.io/freezedrill/) has three things:

- **Run it live on testnet:** the same engine as the command line, bundled into `web/live.js`, drills
  batch payout or claim payout from your browser. It creates new test accounts, deploys the contract
  and shows each verdict with links to your own transactions. Batch payout took 95 seconds here and
  claim payout 168. Rebuild the bundle with `npm run build:web`.
- **A 3D film and drill:** these animate the recorded testnet runs in `docs/sample-reports/` without
  calling the network. After changing a report, run `node scripts/web-data.mjs`.
- **The demo video.**

The page loads three.js and fonts from a CDN. The live run needs the page served over http(s), for
example `npx http-server web`; opening `web/index.html` directly is enough for the rest.

## Results on testnet

Full reports, with every transaction hash, are in [`docs/sample-reports/`](docs/sample-reports/).
Testnet is reset from time to time, after which the links stop resolving.

| Scenario | Result | Baseline contract |
| --- | --- | --- |
| [`batch-payout`](docs/sample-reports/batch-payout.md): pays everyone in one transaction | **FAIL**: freezing one recipient strands the others' money | [`CBJM7DQEE3PCPXYPDL3ME7BALQTA5UGPZS2G3INE3NVBTSVVZH65WYCB`](https://stellar.expert/explorer/testnet/contract/CBJM7DQEE3PCPXYPDL3ME7BALQTA5UGPZS2G3INE3NVBTSVVZH65WYCB) |
| [`claim-payout`](docs/sample-reports/claim-payout.md): each recipient claims | **PASS** | [`CAC2U7ACID77QGDTGWH36BB5F3GBGLSMVGQW3Z2OVCRA5QIIVKFI6EFY`](https://stellar.expert/explorer/testnet/contract/CAC2U7ACID77QGDTGWH36BB5F3GBGLSMVGQW3Z2OVCRA5QIIVKFI6EFY) |
| [`timelock`](docs/sample-reports/timelock.md): public example we did not write | **PASS** | [`CCWWG6F7P7TDTXQEBPO3PIGFFZESL52L24H62WZMMRL6NPK4LYULNOLD`](https://stellar.expert/explorer/testnet/contract/CCWWG6F7P7TDTXQEBPO3PIGFFZESL52L24H62WZMMRL6NPK4LYULNOLD) |

Each cell of a drill uses its own contract instance; the table lists the baseline's.

`timelock` is the [soroban-examples](contracts/third-party/timelock/ATTRIBUTION.md) claimable
balance, unmodified. Its PASS is narrow: the scenario has two claimants, so a frozen one is
covered by the other. The contract has no refund path, so with a single claimant who stays
frozen the money would stay in it; FreezeDrill calls that `CONTAINED` because only the target
loses.

## Verdicts

Each control is applied to each party and to the contract, before each step.

| Verdict | Meaning |
| --- | --- |
| `FUNDS_STUCK` | the contract keeps money that others should have received |
| `BYSTANDERS_BLOCKED` | someone other than the target loses out, nothing is stuck |
| `INHERENT` | others lose out, but only because the asset contract refused the target's own money, which contract code cannot override |
| `CONTAINED` | only the target is affected |
| `NO_EFFECT` | nothing changed |
| `NOT_EXERCISED` | nothing to claw back at any point, so **not tested** |

`INHERENT` requires every failed step to be one of: a refused payout from the contract's own
balance (money only routed through the contract does not count); a refused payment in from a
single source (the frozen payer, or anyone paying a frozen contract); or a payout left with
nothing to pay after that.

Exit codes: `0` no avoidable harm beyond the target in the cells exercised, `1` at least one
`FUNDS_STUCK` or `BYSTANDERS_BLOCKED`, `2` tool error, so no verdict.

## Run against Blend's lending pool

[`scenarios/blend-pool.json`](scenarios/blend-pool.json) deploys a fresh copy of
[Blend](https://github.com/blend-capital/blend-contracts-v2)'s v2 pool code, adds a
freezable asset to it, and has two lenders deposit and withdraw. It runs on testnet only,
because the pool points at Blend's testnet backstop and mock oracle.

```sh
node dist/src/cli.js run scenarios/blend-pool.json --network testnet
```

Result on 24 December 2026 ([report](docs/sample-reports/blend-pool.md)): freezing or clawing
back one lender never blocks the other. Freezing or clawing back the pool itself stops both,
which no contract code can prevent. **Only deposits and withdrawals were tested**, not
borrowing or liquidations, and this is not an audit of Blend.

This drill also exposed a wrong verdict in FreezeDrill (a frozen pool was reported as
`FUNDS_STUCK` instead of `INHERENT`), which is now fixed and covered by a test.

## Which real assets this applies to

USDC on Stellar can be frozen; PYUSD can be frozen and clawed back. The table, read from
mainnet, is in [docs/real-assets.md](docs/real-assets.md).

## Your own contract

```sh
node dist/src/cli.js run my-scenario.json [--network testnet] [--at <step>] [--md r.md] [--json r.json]
node dist/src/cli.js inspect CODE:ISSUER --network testnet   # read the issuer's flags
```

Have a deployed contract or a wasm file? Get a first draft from its published interface:

```sh
node dist/src/cli.js init CONTRACT_ID_OR_WASM --network testnet --out drill
```

It fills in one step per function. The interface does not say what a contract is for, so put
the steps in their real order and check the values before you run it. You can also start from
a file in [`scenarios/`](scenarios/). Fields:

| Field | Meaning |
| --- | --- |
| `asset` | `{ "revocable": bool, "clawback": bool }` |
| `parties`, `mint` | names, and token amounts given to them before setup |
| `contract` | `wasm` (relative to the file), `constructor` arguments, and optionally the `deployer` party |
| `setup` | calls made before any control; `"as": "id"` saves what one returns |
| `steps` | `name`, `call`, `signer`, `args`, `benefits` (who loses if it fails), `optional` |
| `cosigners` | on a setup call or step: other parties whose authorization it needs |

Arguments: `"@party"`, `"@asset"`, `"@contract"`, `"$id"` (a saved result), arrays (Vec or
tuple), or one typed value: `{"amount": "12.5"}` (i128 in token units), `{"i128": "1"}`,
`{"i64": "1"}`, `{"u64": "1"}`, `{"u32": 1}`, `{"bool": true}`, `{"symbol": "x"}`,
`{"string": "x"}`, `{"bytes": "00ff"}`, `{"map": [[k, v]]}`, `{"struct": {"field": v}}`,
`{"enum": "Name"}` or `{"enum": ["Name", v]}`, `{"void": true}` (`None`),
`{"address": "C..."}` (something already on the network).

Put funding in `setup` unless a freeze before it is part of what you want to test. Mark
alternative ways to get paid `"optional": true`: final balances then decide.

## Check it on every change

Add this to a GitHub workflow. The job fails when a freeze or clawback harms someone other
than its target, and the report appears in the run summary.

```yaml
- uses: actions/checkout@v4
- uses: AryanMashalkar/freezedrill@main
  with:
    scenario: drills/my-contract.json
```

To use the command anywhere without cloning:
`npx github:AryanMashalkar/freezedrill --help`.

## Limits

- The drilled asset is a test asset created by the tool, not real USDC. The Blend run uses
  Blend's testnet mock oracle. The website's film and 3D drill replay recorded runs; only "Run it live" calls testnet.
- The test asset copies an issuer's flags. Nothing is said about the real issuer, or whether
  it would act. Mainnet transactions are refused.
- Only what the scenario describes is tested. A passing drill is not an audit.
- Signatures come from the scenario's own parties (`signer` and `cosigners`); custom account
  contracts cannot sign.
- One control on one target per run; no combinations, no later unfreeze.
- `auth_required` is not simulated. At most 19 parties.
- Only the drilled asset's balances are compared.
- `INHERENT` is a rule over observed transfers and errors, not a proof. A payout that fails for
  its own reason after a refused payment in is counted with it.
- A failed step is rejected in simulation, so it has no transaction hash.

## Tests

```sh
npm test                                                    # no network
npm run test:integration                                    # local network, several minutes
cargo test --manifest-path contracts/Cargo.toml
cargo test --manifest-path contracts/third-party/timelock/Cargo.toml
```

The GitHub Actions workflow and `inspect` against mainnet have not been run. Rebuilding wasm
needs [stellar-cli](https://github.com/stellar/stellar-cli) 30 or newer:
`npm run build:contracts`.

MIT license; `contracts/third-party/` is Apache-2.0.
