import { randomBytes } from "node:crypto";
import {
  Address, Asset, AuthClawbackEnabledFlag, AuthRevocableFlag, Keypair, Operation,
  hash, nativeToScVal, type AuthFlag, type xdr,
} from "@stellar/stellar-sdk";
import { toScVal } from "./args.js";
import { assetRefusal, decodeError } from "./errors.js";
import { assetFlows, type Flow } from "./flows.js";
import { Chain, InvocationError, MissingSignature, ToolError } from "./network.js";
import { CONTRACT, fromStroops, type Arg, type Call, type Control, type Scenario } from "./scenario.js";
import type { Balances } from "./verdict.js";

const ASSET_CODE = "DRILL";

export interface ContractBinary {
  wasm: Uint8Array;
  errors: Record<number, string>;
}

export interface StepResult {
  name: string;
  ok: boolean;
  /** Absent when the call failed: it was rejected in simulation, so nothing was submitted. */
  txHash?: string;
  /** Asset movements the call made (successful calls only). */
  flows?: Flow[];
  error?: string;
  /** Asset contract error code, when the asset contract's refusal failed the call. */
  assetError?: number;
}

export interface Disturbance {
  target: string;
  control: Control;
  /** Index of the step before which the control is applied. */
  at: number;
}

export interface Run {
  issuer: string;
  assetContract: string;
  contractId: string;
  /** Party name to account address. */
  parties: Record<string, string>;
  setupTxs: string[];
  /** Absent when there was no control, or nothing to claw back. */
  controlTx?: string;
  /** Stroops the clawback removed from the target. */
  clawed?: bigint;
  steps: StepResult[];
  balances: Balances;
}

const uploads = new WeakMap<Chain, Map<string, Promise<unknown>>>();

/** A brand-new issuer, asset, funded parties and contract instance. */
export class World {
  /** What setup calls returned, by the name they saved it as. */
  private readonly results = new Map<string, xdr.ScVal>();

  private constructor(
    private readonly chain: Chain,
    private readonly scenario: Scenario,
    private readonly binary: ContractBinary,
    private readonly issuer: Keypair,
    private readonly parties: Map<string, Keypair>,
    private readonly asset: Asset,
    private readonly assetContract: string,
    private contractId: string,
  ) {}

  static async create(chain: Chain, scenario: Scenario, binary: ContractBinary): Promise<World> {
    const issuer = Keypair.random();
    const parties = new Map(scenario.parties.map((name) => [name, Keypair.random()]));
    const asset = new Asset(ASSET_CODE, issuer.publicKey());
    await chain.friendbot(issuer.publicKey());

    let flags = 0;
    if (scenario.asset.revocable) flags |= AuthRevocableFlag;
    if (scenario.asset.clawback) flags |= AuthClawbackEnabledFlag;

    // Flags first: trustlines only become clawback-enabled if set before they exist.
    const operations = [Operation.setOptions({ setFlags: flags as AuthFlag })];
    for (const [name, key] of parties) {
      const source = key.publicKey();
      operations.push(
        Operation.createAccount({ destination: source, startingBalance: "50" }),
        Operation.changeTrust({ asset, source }),
      );
      // hasOwn: a party may be called "constructor".
      const amount = Object.hasOwn(scenario.mint, name) ? scenario.mint[name] : undefined;
      if (amount) operations.push(Operation.payment({ destination: source, asset, amount }));
    }
    await chain.classic([issuer, ...parties.values()], operations);

    const assetContract = asset.contractId(chain.config.passphrase);
    await chain.soroban(issuer, Operation.createStellarAssetContract({ asset }));
    const world = new World(chain, scenario, binary, issuer, parties, asset, assetContract, "");
    await world.deploy();
    return world;
  }

  /** The code is the same in every world, so it is uploaded once per connection. */
  private upload(): Promise<unknown> {
    let pending = uploads.get(this.chain);
    if (!pending) uploads.set(this.chain, (pending = new Map()));
    const id = hash(this.binary.wasm).toString();
    let upload = pending.get(id);
    if (!upload) pending.set(id, (upload = this.chain.soroban(this.issuer, Operation.uploadContractWasm({ wasm: this.binary.wasm }))));
    return upload;
  }

  private async deploy(): Promise<void> {
    await this.upload();
    // A constructor that requires a party's authorization needs that party to deploy.
    const name = this.scenario.contract.deployer;
    const deployer = name === undefined ? this.issuer : this.parties.get(name)!;
    const result = await this.chain
      .soroban(
        deployer,
        Operation.createCustomContract({
          address: new Address(deployer.publicKey()),
          wasmHash: hash(this.binary.wasm),
          salt: randomBytes(32),
          constructorArgs: this.scenario.contract.constructor.map((a) => this.toScVal(a)),
        }),
      )
      .catch((error) => {
        if (!(error instanceof InvocationError)) throw error;
        throw new ToolError(`constructor failed: ${error.message.split("\n")[0]}`);
      });
    this.contractId = Address.fromScVal(result.returnValue!).toString();
  }

  private address(name: string): string {
    if (name === CONTRACT) return this.contractId;
    if (name === "asset") return this.assetContract;
    return this.parties.get(name)!.publicKey();
  }

  private nameOf(address: string): string {
    if (address === this.contractId) return CONTRACT;
    return [...this.parties].find(([, key]) => key.publicKey() === address)?.[0] ?? "other";
  }

  private toScVal(arg: Arg): xdr.ScVal {
    return toScVal(arg, {
      address: (name) => this.address(name),
      result: (name) => this.results.get(name)!,
    });
  }

  private assetCall(fn: string, args: xdr.ScVal[]): xdr.Operation {
    return Operation.invokeContractFunction({ contract: this.assetContract, function: fn, args });
  }

  private async invoke(call: Call): Promise<{ txHash: string; flows: Flow[]; returned: xdr.ScVal }> {
    const operation = Operation.invokeContractFunction({
      contract: this.contractId,
      function: call.call,
      args: call.args.map((a) => this.toScVal(a)),
    });
    try {
      const { hash: txHash, events, returnValue } = await this.chain.soroban(
        this.parties.get(call.signer)!,
        operation,
        (call.cosigners ?? []).map((name) => this.parties.get(name)!),
      );
      const flows = assetFlows(events, this.assetContract, (address) => this.nameOf(address));
      return { txHash, flows, returned: returnValue! };
    } catch (error) {
      if (error instanceof MissingSignature) {
        const name = this.nameOf(error.address);
        throw new ToolError(`call "${call.call}" also needs "${name}" to sign: add "cosigners": ["${name}"] to it`);
      }
      if (!(error instanceof InvocationError)) throw error;
      const decoded = decodeError(error.message, error.errors, {
        assetContract: this.assetContract,
        contract: this.contractId,
        contractErrors: this.binary.errors,
      });
      throw new InvocationError(decoded, error.errors, assetRefusal(error.message, error.errors, this.assetContract));
    }
  }

  private async balance(name: string): Promise<bigint> {
    const id = new Address(this.address(name)).toScVal();
    return (await this.chain.read(this.issuer.publicKey(), this.assetCall("balance", [id]))) as bigint;
  }

  async balances(): Promise<Balances> {
    const balances: Balances = {};
    for (const name of [...this.scenario.parties, CONTRACT]) balances[name] = await this.balance(name);
    return balances;
  }

  private async apply({ target, control }: Disturbance): Promise<{ controlTx?: string; clawed?: bigint }> {
    const id = new Address(this.address(target)).toScVal();
    if (control === "freeze") {
      const operation = this.assetCall("set_authorized", [id, nativeToScVal(false)]);
      return { controlTx: (await this.chain.soroban(this.issuer, operation)).hash };
    }
    const amount = await this.balance(target);
    if (amount === 0n) return {};
    const operation = this.assetCall("clawback", [id, nativeToScVal(amount, { type: "i128" })]);
    return { controlTx: (await this.chain.soroban(this.issuer, operation)).hash, clawed: amount };
  }

  async run(disturbance?: Disturbance, beforeStep?: () => Promise<void>): Promise<Run> {
    const setupTxs: string[] = [];
    for (const [i, call] of this.scenario.setup.entries()) {
      try {
        const { txHash, returned } = await this.invoke(call);
        setupTxs.push(txHash);
        if (call.as !== undefined) this.results.set(call.as, returned);
      } catch (error) {
        if (!(error instanceof InvocationError)) throw error;
        throw new ToolError(`setup[${i}] (${call.call}) failed: ${error.message}`);
      }
    }

    let applied: { controlTx?: string; clawed?: bigint } = {};
    const steps: StepResult[] = [];
    for (const [i, step] of this.scenario.steps.entries()) {
      await beforeStep?.();
      if (disturbance?.at === i) applied = await this.apply(disturbance);
      try {
        const { txHash, flows } = await this.invoke(step);
        steps.push({ name: step.name, ok: true, txHash, flows });
      } catch (error) {
        if (!(error instanceof InvocationError)) throw error;
        const { message, assetError } = error;
        steps.push({ name: step.name, ok: false, error: message, ...(assetError !== undefined && { assetError }) });
      }
    }

    const balances = await this.balances();
    return {
      issuer: this.issuer.publicKey(),
      assetContract: this.assetContract,
      contractId: this.contractId,
      parties: Object.fromEntries([...this.parties].map(([name, key]) => [name, key.publicKey()])),
      setupTxs,
      ...applied,
      steps,
      balances,
    };
  }
}

export function formatBalances(balances: Balances): Record<string, string> {
  return Object.fromEntries(Object.entries(balances).map(([name, v]) => [name, fromStroops(v)]));
}
