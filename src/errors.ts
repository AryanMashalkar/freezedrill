import { StrKey, type xdr } from "@stellar/stellar-sdk";

/** Error codes of the built-in Stellar Asset Contract (soroban-env-host `ContractError`). */
const SAC_ERRORS: Record<number, string> = {
  1: "InternalError", 2: "OperationNotSupportedError", 3: "AlreadyInitializedError",
  6: "AccountMissingError", 8: "NegativeAmountError", 9: "AllowanceError", 10: "BalanceError",
  11: "BalanceDeauthorizedError", 12: "OverflowError", 13: "TrustlineMissingError",
};

/** A contract error as recorded in the host's diagnostic events. */
export interface RaisedError {
  contractId: string;
  code: number;
  message?: string;
}

export interface ErrorContext {
  assetContract: string;
  contract: string;
  /** Code to name, from the contract's own spec. */
  contractErrors: Record<number, string>;
}

/** Contract errors in the order they were emitted: the first is where it started. */
export function raisedErrors(events: xdr.DiagnosticEvent[]): RaisedError[] {
  const found: RaisedError[] = [];
  for (const { event } of events) {
    if (!event.contractId) continue;
    const [first, second] = event.body.v0.topics;
    if (first?.type !== "scvSymbol" || String(first.sym) !== "error") continue;
    if (second?.type !== "scvError" || second.error.type !== "sceContract") continue;
    const { data } = event.body.v0;
    found.push({
      contractId: StrKey.encodeContract(event.contractId.value),
      code: second.error.contractCode,
      ...(data.type === "scvString" && { message: String(data.str) }),
    });
  }
  return found;
}

/**
 * The asset contract's error code, if the invocation failed because the asset
 * contract refused: it raised the first error and that error is what came out.
 */
export function assetRefusal(raw: string, errors: RaisedError[], assetContract: string): number | undefined {
  const origin = errors[0];
  if (origin?.contractId !== assetContract) return undefined;
  return raw.startsWith(`HostError: Error(Contract, #${origin.code})`) ? origin.code : undefined;
}

/** What the host's own errors (those no contract raised) usually mean. */
const HOST_ERRORS: Record<string, string> = {
  WasmVm: "the contract trapped (panic, failed unwrap or assertion)",
  Budget: "the call exceeds the network's resource limits",
  Storage: "the contract read or wrote a storage entry it could not access",
  Auth: "a required authorization is missing",
  Value: "a value had the wrong type or was out of range",
  Context: "the host refused the call (for example reentrancy or a missing function)",
};

/** `HostError: Error(Type, Code)` plus pages of event log, as one readable line. */
function hostError(raw: string): string {
  const first = raw.split("\n")[0]!.slice(0, 200);
  const match = /^HostError: (Error\((\w+), [#\w]+\))/.exec(first);
  const meaning = match && Object.hasOwn(HOST_ERRORS, match[2]!) ? HOST_ERRORS[match[2]!] : undefined;
  return meaning ? `${meaning}: ${match![1]}` : first;
}

/**
 * Turns a failed invocation into one line. Error codes are per contract (#11
 * means different things to different contracts), so the name is looked up
 * using the contract that raised it first.
 */
export function decodeError(raw: string, errors: RaisedError[], context: ErrorContext): string {
  const origin = errors[0];
  if (!origin) return hostError(raw);
  const { contractId, code, message } = origin;
  const detail = message === undefined ? "" : `: ${message}`;
  if (contractId === context.assetContract) {
    return `asset contract ${SAC_ERRORS[code] ?? "error"} (#${code})${detail}`;
  }
  if (contractId === context.contract) {
    return `contract under test ${context.contractErrors[code] ?? "error"} (#${code})${detail}`;
  }
  return `${contractId} error (#${code})${detail}`;
}
