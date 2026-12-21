import { z } from "zod";

import { getRateCards } from "@/lib/rate-cards";

import { modelPricingSchema } from "./pricing";

export const providerIdSchema = z.enum(
  ["openai", "anthropic", "google", "mistral", "deepseek", "groq"],
  { error: "Select a supported provider." },
);
export const taskTypeSchema = z.enum(
  ["chat", "classification", "summarisation", "code", "rag", "agentic"],
  { error: "Select one of the six task types." },
);
export const qualityRequirementSchema = z.enum(
  ["frontier-only", "good-enough", "cheapest"],
  { error: "Select a quality requirement." },
);
export const qualityTierSchema = z.enum([
  "frontier",
  "standard",
  "economy",
  "unsupported",
]);

const name = z.string().trim().min(1);
const url = z.url({ protocol: /^https$/ });
const tokens = z.int().positive();

export const providerSchema = z.strictObject({
  id: providerIdSchema,
  name,
  website: url,
  pricingUrl: url,
  cacheUrl: url,
  batchUrl: url.nullable(),
  verifiedOn: z.iso.date(),
});

export const modelSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9][a-z0-9.-]*$/),
    providerId: providerIdSchema,
    officialId: name,
    name,
    family: name,
    tier: z.enum(["flagship", "mid-tier", "smallest"]),
    contextWindow: tokens,
    contextScope: z.enum(["combined", "input-only"]),
    maxInputTokens: tokens.nullable(),
    maxOutputTokens: tokens.nullable(),
    defaultOutputTokens: tokens.optional(),
    availability: z.enum(["available", "retired"]),
    quality: z.record(taskTypeSchema, qualityTierSchema),
    pricing: modelPricingSchema,
    sources: z.strictObject({ pricing: url, model: url, evidence: url.optional() }),
    verifiedOn: z.iso.date(),
  })
  .superRefine((model, ctx) => {
    const {
      contextWindow,
      contextScope,
      maxInputTokens,
      maxOutputTokens,
      defaultOutputTokens,
      pricing,
    } = model;
    if (
      (maxInputTokens && maxInputTokens > contextWindow) ||
      (contextScope === "combined" &&
        maxOutputTokens &&
        maxOutputTokens > contextWindow) ||
      (defaultOutputTokens && (!maxOutputTokens || defaultOutputTokens > maxOutputTokens))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["contextWindow"],
        message: "Check model input, output and context limits.",
      });
    }
    if (
      pricing.kind === "prompt-length" &&
      pricing.thresholdInputTokens >= (maxInputTokens ?? contextWindow)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["pricing", "thresholdInputTokens"],
        message: "Long prompt rates must be reachable.",
      });
    }
  });

export const catalogueSchema = z
  .strictObject({
    version: name,
    verifiedOn: z.iso.date(),
    currency: z.literal("USD"),
    tokenUnit: z.literal(1_000_000),
    providers: z.array(providerSchema).min(1),
    models: z.array(modelSchema).min(1),
  })
  .superRefine(({ providers, models, verifiedOn }, ctx) => {
    const byProvider = new Map(providers.map((p) => [p.id, p]));
    if (byProvider.size !== providers.length)
      ctx.addIssue({
        code: "custom",
        path: ["providers"],
        message: "Duplicate provider ID.",
      });
    const ids = new Set<string>();
    const apiIds = new Set<string>();
    for (const [i, model] of models.entries()) {
      const provider = byProvider.get(model.providerId);
      const apiKey = model.providerId + ":" + model.officialId;
      if (ids.has(model.id) || apiIds.has(apiKey))
        ctx.addIssue({
          code: "custom",
          path: ["models", i, "id"],
          message: "Duplicate model ID or provider API ID.",
        });
      ids.add(model.id);
      apiIds.add(apiKey);
      if (
        !provider ||
        provider.pricingUrl !== model.sources.pricing ||
        provider.verifiedOn !== verifiedOn ||
        model.verifiedOn !== verifiedOn
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["models", i, "sources"],
          message: "Match the provider pricing source and snapshot date.",
        });
      }
      const cards = getRateCards(model.pricing);
      if (
        !provider?.batchUrl &&
        cards.some((card) => card.batch.status === "available")
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["models", i, "pricing"],
          message: "Batch pricing requires an official source.",
        });
      }
    }
  });
