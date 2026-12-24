import { Address, nativeToScVal, scvSortedMap, xdr } from "@stellar/stellar-sdk";
import { toStroops, type Arg } from "./scenario.js";

export interface References {
  /** Address of a party, the contract or the asset. */
  address(name: string): string;
  /** What the setup call saved as this name returned. */
  result(name: string): xdr.ScVal;
}

const symbol = (value: string) => nativeToScVal(value, { type: "symbol" });

/** Encodes one scenario argument as the contract will receive it. */
export function toScVal(arg: Arg, refs: References): xdr.ScVal {
  const each = (items: Arg[]) => items.map((item) => toScVal(item, refs));
  const entry = (key: xdr.ScVal, val: xdr.ScVal) => new xdr.ScMapEntry({ key, val });

  if (Array.isArray(arg)) return xdr.ScVal.scvVec(each(arg));
  if (typeof arg === "string") {
    const name = arg.slice(1);
    return arg.startsWith("$") ? refs.result(name) : new Address(refs.address(name)).toScVal();
  }
  if ("address" in arg) return new Address(arg.address).toScVal();
  if ("amount" in arg) return nativeToScVal(toStroops(arg.amount), { type: "i128" });
  if ("i128" in arg) return nativeToScVal(BigInt(arg.i128), { type: "i128" });
  if ("i64" in arg) return nativeToScVal(BigInt(arg.i64), { type: "i64" });
  if ("u64" in arg) return nativeToScVal(BigInt(arg.u64), { type: "u64" });
  if ("u32" in arg) return nativeToScVal(arg.u32, { type: "u32" });
  if ("bool" in arg) return nativeToScVal(arg.bool);
  if ("void" in arg) return xdr.ScVal.scvVoid();
  if ("symbol" in arg) return symbol(arg.symbol);
  if ("string" in arg) return nativeToScVal(arg.string, { type: "string" });
  if ("bytes" in arg) return xdr.ScVal.scvBytes(Buffer.from(arg.bytes, "hex"));
  // Soroban maps and structs must be in the host's key order.
  if ("map" in arg) return scvSortedMap(arg.map.map(([k, v]) => entry(toScVal(k, refs), toScVal(v, refs))));
  if ("struct" in arg) {
    return scvSortedMap(Object.entries(arg.struct).map(([k, v]) => entry(symbol(k), toScVal(v, refs))));
  }
  // A contract enum is the variant's name followed by its fields.
  const [variant, ...fields] = typeof arg.enum === "string" ? [arg.enum] : arg.enum;
  return xdr.ScVal.scvVec([symbol(variant as string), ...each(fields as Arg[])]);
}
