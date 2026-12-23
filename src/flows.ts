import { scValToNative, StrKey, type xdr } from "@stellar/stellar-sdk";

/** One movement of the drilled asset. Ends are party names, `contract`, `issuer` or `other`. */
export interface Flow {
  from: string;
  to: string;
  /** Stroops. */
  amount: bigint;
}

/** The asset movements one transaction made, read from the asset contract's events. */
export function assetFlows(
  events: xdr.ContractEvent[],
  assetContract: string,
  name: (address: string) => string,
): Flow[] {
  const flows: Flow[] = [];
  for (const event of events) {
    if (!event.contractId || StrKey.encodeContract(event.contractId.value) !== assetContract) continue;
    const { topics, data } = event.body.v0;
    const [kind, ...ends] = topics.map((t) => scValToNative(t) as string);
    const [from, to] =
      kind === "transfer" ? [ends[0], ends[1]]
      : kind === "mint" ? [undefined, ends[0]]
      : kind === "burn" || kind === "clawback" ? [ends[0], undefined]
      : [];
    if (from === undefined && to === undefined) continue;
    const value = scValToNative(data) as bigint | { amount: bigint };
    flows.push({
      from: from === undefined ? "issuer" : name(from),
      to: to === undefined ? "issuer" : name(to),
      amount: typeof value === "bigint" ? value : value.amount,
    });
  }
  return flows;
}

/** What `holder` paid out of its own balance: out minus in, negative if it received more. */
export function netOutflow(flows: Flow[], holder: string): bigint {
  return flows.reduce(
    (net, f) => net + (f.from === holder ? f.amount : 0n) - (f.to === holder ? f.amount : 0n),
    0n,
  );
}
