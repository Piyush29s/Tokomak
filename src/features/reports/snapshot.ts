import { z } from "zod";

import { qualityTierSchema } from "@/schemas/catalogue";
import { workloadSchema } from "@/schemas/workload";

import { reportMetadata } from "./schema";

// Version 1 is an allowlist independent of today's available models and rates.
// Strip unknown keys at every level, including workload names and operational metadata.
const amount = z.number().nonnegative();
const text = z
  .string()
  .max(2048)
  .refine((value) => !value.includes("@") && !/[\r\n]/.test(value));
const id = text.regex(/^[a-z0-9.-]+$/);
const url = z.url({ protocol: /^https$/ }).refine((value) => !value.includes("@"));
const cost = z.object({
  inputUsd: amount,
  outputUsd: amount,
  cacheReadUsd: amount,
  cacheWriteUsd: amount,
  cacheStorageUsd: amount,
  totalUsd: amount,
});
const savings = z.object({
  monthlyUsd: amount,
  annualUsd: amount,
  percent: amount.max(100),
});
const model = z.object({
  modelId: id,
  providerId: id,
  name: text,
  officialId: text,
  quality: qualityTierSchema,
  sources: z.object({ pricing: url, model: url, evidence: url.optional() }),
  band: z.enum(["standard", "aboveThreshold", "peak", "offPeak"]),
  standardRates: z.object({ input: amount, output: amount }),
});
const decision = z.enum(["applied", "not-selected", "unsupported", "not-applicable"]);
const groups = z.array(
  z.object({
    model,
    role: z.enum(["all", "simple", "complex"]),
    service: z.enum(["immediate", "batch"]),
    requests: amount,
    monthlyCost: cost,
    cache: z.object({
      decision,
      repeatedTokens: amount,
      cachedPrefixTokens: amount,
      ordinaryTokensPerRequest: amount,
      writes: amount,
      reads: amount,
      ttlMinutes: amount.nullable(),
      reason: text,
    }),
  }),
);
const lever = z.enum([
  "model-selection",
  "routing",
  "batch",
  "prompt-caching",
  "committed-capacity",
]);
const totals = z.object({
  baseline: cost,
  baselineAnnualUsd: amount,
  recommended: cost,
  optimizedMonthlyUsd: amount,
  optimizedAnnualUsd: amount,
  technicalSavings: savings,
  savings,
  classification: z.enum(["high", "standard", "limited", "already-efficient"]),
  contributions: z.record(lever, amount),
  meterline: z.object({
    fictional: z.literal(true),
    discountPercent: amount,
    eligibleMonthlyUsd: amount,
    discountUsd: amount,
  }),
  assumptions: z.array(
    z.object({ description: text, requiresConfirmation: z.boolean() }),
  ),
  warnings: z.array(text),
});
const workload = z
  .object({
    ...workloadSchema.shape,
    id: text.regex(/^line-[1-9]\d*$/),
    modelId: id,
    providerId: id,
  })
  .omit({ name: true });
const line = totals
  .extend({
    workload,
    usage: z.object({
      monthlyInputTokens: amount,
      monthlyOutputTokens: amount,
      delayableRequests: amount,
    }),
    current: model,
    strategy: z.enum(["retain", "replace", "route", "review"]),
    scenarioMonthlyUsd: z.object({
      retain: amount.nullable(),
      replace: amount.nullable(),
      route: amount.nullable(),
    }),
    reviewRequests: amount,
    batchDecisions: z.array(z.object({ modelId: id, decision, reason: text })),
    groups,
    eligibility: z.array(
      z.object({
        modelId: id,
        quality: qualityTierSchema,
        eligible: z.boolean(),
        reasons: z.array(text),
        warnings: z.array(text),
      }),
    ),
    alternatives: z.array(
      model.extend({
        monthlyCost: cost,
        standardMonthlyUsd: amount,
        standardSavings: savings,
        groups,
        savings,
        extraMonthlyUsd: amount,
        rationale: text,
        tradeOffs: z.array(text),
      }),
    ),
    routing: z.object({
      simplePercent: amount,
      simpleRequests: amount,
      complexRequests: amount,
      simpleDelayableRequests: amount,
      reason: text,
      best: z
        .object({
          model,
          simpleMonthlyUsd: amount,
          complexMonthlyUsd: amount,
          monthlyUsd: amount,
          savings,
          extraMonthlyUsd: amount,
        })
        .nullable(),
    }),
    steps: z.array(
      z.object({
        lever,
        beforeUsd: amount,
        afterUsd: amount,
        savingsUsd: amount,
        increaseUsd: amount,
      }),
    ),
    explanations: z.array(text),
    sources: z.array(url),
  })
  .refine(
    (row) =>
      row.strategy === "review" ||
      (row.groups.length > 0 && (row.strategy !== "route" || row.routing.best !== null)),
  );
export const snapshotV1 = totals.extend({
  catalogueVersion: text,
  verifiedOn: z.iso.date(),
  currency: z.literal("USD"),
  results: z.array(line).min(1).max(50),
});
export const publicSnapshot = reportMetadata
  .extend({ report: snapshotV1 })
  .refine((row) => row.catalogueVersion === row.report.catalogueVersion);
export type SavedSnapshot = z.infer<typeof publicSnapshot>;
export type DashboardReport = SavedSnapshot["report"];
