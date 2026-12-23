import { StrKey } from "@stellar/stellar-sdk";
import { NETWORKS, ToolError } from "./network.js";

export type InspectNetwork = "mainnet" | "testnet" | "local";

const HORIZON: Record<InspectNetwork, string> = {
  mainnet: "https://horizon.stellar.org",
  testnet: "https://horizon-testnet.stellar.org",
  local: new URL(NETWORKS.local.rpcUrl).origin,
};

export interface IssuerFlags {
  auth_required: boolean;
  auth_revocable: boolean;
  auth_immutable: boolean;
  auth_clawback_enabled: boolean;
}

export function parseAsset(value: string): { code: string; issuer: string } {
  const [code, issuer, extra] = value.split(":");
  if (!code || !issuer || extra !== undefined || !/^[a-zA-Z0-9]{1,12}$/.test(code) || !StrKey.isValidEd25519PublicKey(issuer)) {
    throw new ToolError(`expected CODE:ISSUER, got "${value}"`);
  }
  return { code, issuer };
}

export function describeFlags(flags: IssuerFlags): string[] {
  const lines = [
    `freeze:   ${flags.auth_revocable ? "APPLIES (issuer can deauthorize any holder, including contracts)" : "not enabled"}`,
    `clawback: ${flags.auth_clawback_enabled ? "APPLIES (to balances created while the flag was set)" : "not enabled"}`,
  ];
  lines.push(
    flags.auth_immutable
      ? "flags are immutable: the issuer cannot change them"
      : "flags are NOT immutable: the issuer can turn controls on later",
  );
  if (flags.auth_required) lines.push("auth_required: holders need approval; FreezeDrill does not simulate that flow");
  return lines;
}

/** Read-only: fetches the issuer's flags from Horizon. Sends no transaction. */
export async function inspect(asset: string, network: InspectNetwork, timeoutMs = 15_000): Promise<string> {
  const { code, issuer } = parseAsset(asset);
  const url = `${HORIZON[network]}/assets?asset_code=${code}&asset_issuer=${issuer}`;
  let body: { _embedded: { records: { flags: IssuerFlags }[] } };
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    body = (await response.json()) as typeof body;
  } catch (error) {
    throw new ToolError(`Horizon request failed (${url}): ${(error as Error).message}`);
  }
  const record = body._embedded.records[0];
  if (!record) throw new ToolError(`asset ${asset} not found on ${network}`);
  return [`${code}:${issuer} on ${network}`, ...describeFlags(record.flags)].join("\n");
}
