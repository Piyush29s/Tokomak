import { z } from "zod";

import { limits } from "@/schemas/workload";
import type { AIModel, Workload } from "@/types/domain";

import { charge, charges } from "./money";

export const optionsSchema = z.strictObject({
  timeBand: z.enum(["peak", "offPeak"]).default("peak"),
  requestsPerCacheWrite: z.int().min(1).max(limits.monthlyRequests).default(4),
  routingSimplePercent: z.number().min(0).lt(100).optional(),
  committedDiscountPercent: z
    .number()
    .min(0)
    .max(100)
    .refine(
      (value) => Math.round(value * 100) / 100 === value,
      "Use at most two decimal places.",
    )
    .default(20),
});
export type OptimizerOptions = z.input<typeof optionsSchema>;
export type Policy = z.output<typeof optionsSchema>;

// Take whole tokens/requests without rounding a binary percentage across an integer.
export function wholeShare(count: number, percent: number) {
  const [mantissa, exponent = "0"] = percent.toString().split("e");
  const [integer, fraction = ""] = mantissa.split(".");
  const denominator = 10n ** BigInt(2 + fraction.length - Number(exponent));
  return Number((BigInt(count) * BigInt(integer + fraction)) / denominator);
}

export function tokenUsage(w: Workload) {
  return {
    monthlyInputTokens: w.monthlyRequests * w.averageInputTokens,
    monthlyOutputTokens: w.monthlyRequests * w.averageOutputTokens,
    delayableRequests: wholeShare(w.monthlyRequests, w.delayable24hPercent),
  };
}

export function resolveRates(model: AIModel, w: Workload, policy: Policy) {
  const p = model.pricing;
  if (p.kind === "time-of-use")
    return { band: policy.timeBand, card: p[policy.timeBand] };
  if (p.kind === "prompt-length" && w.averageInputTokens > p.thresholdInputTokens)
    return { band: "aboveThreshold" as const, card: p.aboveThreshold };
  return { band: "standard" as const, card: p.standard };
}

export function listCost(
  w: Workload,
  requests: number,
  rates: { input: number; output: number },
) {
  return charges(
    charge(requests * w.averageInputTokens, rates.input),
    charge(requests * w.averageOutputTokens, rates.output),
  );
}
