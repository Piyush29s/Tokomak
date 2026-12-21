import { catalogue } from "@/data/catalogue";
import type { CostBreakdown } from "@/types/optimization";

// Six decimal places in the per-million rate plus four for Meterline basis points.
const rateScale = 1_000_000;
const basisPoints = 10_000n;
const unitsPerUsd = BigInt(catalogue.tokenUnit) * BigInt(rateScale) * basisPoints;
const decimalPlaces = unitsPerUsd.toString().length - 1;

function scaled(value: number, scale: number) {
  const n = Math.round(value * scale);
  if (!Number.isSafeInteger(n) || n < 0 || n / scale !== value)
    throw new RangeError("Unsupported decimal precision or price.");
  return BigInt(n);
}

export function charge(tokens: number, price: number) {
  if (!Number.isSafeInteger(tokens) || tokens < 0 || price <= 0)
    throw new RangeError("Invalid usage or price.");
  return BigInt(tokens) * scaled(price, rateScale) * basisPoints;
}

export function usd(amount: bigint) {
  // All three scale factors are powers of ten. Convert only once at the JSON boundary.
  return Number(`${amount}e-${decimalPlaces}`);
}

export function committedDiscount(eligible: bigint, percent: number) {
  const points = scaled(percent, 100);
  if (points > basisPoints || eligible < 0n)
    throw new RangeError("Invalid Meterline discount.");
  return (eligible * points) / basisPoints;
}

export function charges(
  input: bigint,
  output: bigint,
  read = 0n,
  write = 0n,
  storage = 0n,
) {
  return {
    input,
    output,
    read,
    write,
    storage,
    total: input + output + read + write + storage,
  };
}
export type Charges = ReturnType<typeof charges>;
export function sumCosts(costs: readonly Charges[]) {
  return costs.reduce(
    (a, b) =>
      charges(
        a.input + b.input,
        a.output + b.output,
        a.read + b.read,
        a.write + b.write,
        a.storage + b.storage,
      ),
    charges(0n, 0n),
  );
}
export function breakdown(cost: Charges): CostBreakdown {
  return {
    inputUsd: usd(cost.input),
    outputUsd: usd(cost.output),
    cacheReadUsd: usd(cost.read),
    cacheWriteUsd: usd(cost.write),
    cacheStorageUsd: usd(cost.storage),
    totalUsd: usd(cost.total),
  };
}
