import {
  Account, BASE_FEE, Keypair, Networks, TransactionBuilder, rpc, scValToNative,
  type Operation, type Transaction, type xdr,
} from "@stellar/stellar-sdk";
import { raisedErrors, type RaisedError } from "./errors.js";

export type NetworkName = "local" | "testnet";

export interface NetworkConfig {
  name: NetworkName;
  rpcUrl: string;
  friendbotUrl: string;
  passphrase: string;
}

export const NETWORKS: Record<NetworkName, NetworkConfig> = {
  local: {
    name: "local",
    rpcUrl: "http://localhost:8000/rpc",
    friendbotUrl: "http://localhost:8000/friendbot",
    passphrase: Networks.STANDALONE,
  },
  testnet: {
    name: "testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    friendbotUrl: "https://friendbot.stellar.org",
    passphrase: Networks.TESTNET,
  },
};

/** Something went wrong with the tool or network, as opposed to with the contract. */
export class ToolError extends Error {}

export function assertNotMainnet(passphrase: string): void {
  if (passphrase === Networks.PUBLIC) {
    throw new ToolError("refusing to send transactions to Stellar mainnet");
  }
}

/** The contract invocation itself failed (in simulation or on chain). */
export class InvocationError extends Error {
  constructor(
    message: string,
    readonly errors: RaisedError[] = [],
    /** Set when the asset contract's refusal is what failed the call. */
    readonly assetError?: number,
  ) {
    super(message);
  }
}

export interface Submitted {
  hash: string;
  returnValue: xdr.ScVal | undefined;
  events: xdr.ContractEvent[];
}

export const onChainFailure = (hash: string) =>
  `transaction ${hash} failed on chain after it simulated successfully ` +
  "(footprint or resource mismatch, or a nondeterministic contract); no verdict can be given";

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** How long to wait before asking friendbot again; it rate limits (HTTP 429). */
export function friendbotDelay(attempt: number, status?: number, retryAfter?: string | null): number {
  if (status !== 429) return 1000 * (attempt + 1);
  const seconds = Number(retryAfter);
  return Math.min(60_000, seconds > 0 ? seconds * 1000 : 5000 * 2 ** attempt);
}

/**
 * A public RPC is many servers, some a ledger behind. Answers older than our own
 * last confirmed transaction would show a state from before it, which would look
 * like a failing step or a wrong balance, so they are asked for again.
 */
export async function upToDate<T extends { latestLedger: number }>(
  atLeast: number,
  ask: () => Promise<T>,
  wait = () => sleep(1000),
): Promise<T> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const answer = await ask();
    if (answer.latestLedger >= atLeast) return answer;
    await wait();
  }
  throw new ToolError(`the RPC server stayed behind ledger ${atLeast}`);
}

export class Chain {
  /** Ledger of the newest transaction of ours that was confirmed. */
  private ledger = 0;
  /** Last sequence number used by each source, in case the RPC lags behind it. */
  private readonly sequences = new Map<string, bigint>();

  private constructor(
    readonly config: NetworkConfig,
    readonly server: rpc.Server,
  ) {}

  static async connect(config: NetworkConfig): Promise<Chain> {
    assertNotMainnet(config.passphrase);
    const server = new rpc.Server(config.rpcUrl, { allowHttp: config.name === "local" });
    let actual: string;
    try {
      actual = (await server.getNetwork()).passphrase;
    } catch (error) {
      throw new ToolError(`cannot reach ${config.name} RPC at ${config.rpcUrl}: ${(error as Error).message}`);
    }
    assertNotMainnet(actual);
    if (actual !== config.passphrase) {
      throw new ToolError(`${config.rpcUrl} is on "${actual}", expected "${config.passphrase}"`);
    }
    return new Chain(config, server);
  }

  async friendbot(address: string): Promise<void> {
    let last = "";
    for (let attempt = 0; attempt < 8; attempt++) {
      let status: number | undefined;
      let retryAfter: string | null = null;
      try {
        const url = `${this.config.friendbotUrl}?addr=${address}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (response.ok) return;
        status = response.status;
        retryAfter = response.headers.get("retry-after");
        const body = await response.text();
        // An earlier attempt that timed out on our side did go through.
        if (/already (funded|exist)|op_already_exists/i.test(body)) return;
        last = `HTTP ${status} ${body.slice(0, 200)}`;
      } catch (error) {
        last = (error as Error).message;
      }
      await sleep(friendbotDelay(attempt, status, retryAfter));
    }
    throw new ToolError(`friendbot could not fund ${address}: ${last}`);
  }

  /** The source account; a just-created one may take a moment to show up. */
  private async account(source: string): Promise<Account> {
    for (let attempt = 0; ; attempt++) {
      try {
        const account = await this.server.getAccount(source);
        const used = this.sequences.get(source);
        return used !== undefined && used > BigInt(account.sequenceNumber())
          ? new Account(source, used.toString())
          : account;
      } catch (error) {
        if (attempt === 20) throw new ToolError(`cannot load account ${source}: ${(error as Error).message}`);
        await sleep(1000);
      }
    }
  }

  private async build(source: string, operations: xdr.Operation[] | Operation[]): Promise<Transaction> {
    const builder = new TransactionBuilder(await this.account(source), {
      fee: String(Number(BASE_FEE) * 100),
      networkPassphrase: this.config.passphrase,
    });
    for (const operation of operations as xdr.Operation[]) builder.addOperation(operation);
    return builder.setTimeout(120).build();
  }

  private simulate(tx: Transaction) {
    return upToDate(this.ledger, () => this.server.simulateTransaction(tx));
  }

  private async send(tx: Transaction): Promise<Submitted> {
    let sent = await this.server.sendTransaction(tx);
    for (let attempt = 0; sent.status === "TRY_AGAIN_LATER" && attempt < 5; attempt++) {
      await sleep(1000);
      sent = await this.server.sendTransaction(tx);
    }
    if (sent.status !== "PENDING" && sent.status !== "DUPLICATE") {
      const code = sent.errorResult?.result.type ?? "";
      throw new ToolError(`transaction ${sent.hash} rejected: ${sent.status} ${code}`);
    }
    const result = await this.server.pollTransaction(sent.hash, { attempts: 60, sleepStrategy: () => 500 });
    if (result.status === "SUCCESS") {
      this.ledger = Math.max(this.ledger, result.ledger);
      this.sequences.set(tx.source, BigInt(tx.sequence));
      const events = result.events?.contractEventsXdr?.flat() ?? [];
      return { hash: sent.hash, returnValue: result.returnValue, events };
    }
    // Every transaction here was built from a simulation that succeeded (or is a
    // classic setup transaction), so a failure now says nothing about the control
    // being drilled: footprint or resource mismatch, or a nondeterministic contract.
    if (result.status === "FAILED") throw new ToolError(onChainFailure(sent.hash));
    throw new ToolError(`transaction ${sent.hash} not confirmed in time`);
  }

  /** Classic (non-Soroban) operations; the first signer is the source. */
  async classic(signers: [Keypair, ...Keypair[]], operations: xdr.Operation[]): Promise<Submitted> {
    const tx = await this.build(signers[0].publicKey(), operations);
    tx.sign(...signers);
    return this.send(tx);
  }

  /** One Soroban operation: simulate, then sign with the source and submit. */
  async soroban(source: Keypair, operation: xdr.Operation): Promise<Submitted> {
    const tx = await this.build(source.publicKey(), [operation]);
    const simulation = await this.simulate(tx);
    if (rpc.Api.isSimulationError(simulation)) {
      throw new InvocationError(simulation.error, raisedErrors(simulation.events));
    }
    if (rpc.Api.isSimulationRestore(simulation)) throw new ToolError("ledger entries are archived");
    const foreign = simulation.result?.auth.some((a) => a.credentials.type !== "sorobanCredentialsSourceAccount");
    if (foreign) {
      throw new ToolError("this call needs authorization from an address other than its signer, which is not supported");
    }
    const prepared = rpc.assembleTransaction(tx, simulation).build();
    prepared.sign(source);
    return this.send(prepared);
  }

  /** Read-only call: simulated, never submitted. */
  async read(source: string, operation: xdr.Operation): Promise<unknown> {
    const tx = await this.build(source, [operation]);
    const simulation = await this.simulate(tx);
    if (rpc.Api.isSimulationError(simulation) || !simulation.result) {
      throw new ToolError(`read call failed: ${"error" in simulation ? simulation.error : "no result"}`);
    }
    return scValToNative(simulation.result.retval);
  }
}
