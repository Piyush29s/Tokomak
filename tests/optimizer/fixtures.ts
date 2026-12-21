import type { AIModel, ModelId, ModelPricing, RateCard, Workload } from "@/types/domain";

// Entirely synthetic deployments. Only internal ID spellings are shared with the app.
const unavailable = {
  status: "unavailable",
  reason: "Fixture has no verified price.",
} as const;
export function rates(input = 10, output = 20): RateCard {
  return { input, output, cache: unavailable, batch: unavailable };
}
export function model(
  id: ModelId,
  pricing: ModelPricing,
  overrides: Partial<AIModel> = {},
): AIModel {
  return {
    id,
    name: "Fixture " + id,
    officialId: "test-" + id,
    providerId: "openai",
    family: "Synthetic",
    tier: "smallest",
    availability: "available",
    contextScope: "combined",
    contextWindow: 1_000_000,
    maxInputTokens: null,
    maxOutputTokens: 150000,
    quality: {
      chat: "unsupported",
      classification: "standard",
      summarisation: "unsupported",
      code: "unsupported",
      rag: "unsupported",
      agentic: "unsupported",
    },
    pricing,
    sources: {
      model: "https://example.com/model",
      pricing: "https://example.com/prices",
    },
    verifiedOn: "2026-01-01",
    ...overrides,
  };
}
export const base: Workload = {
  id: "example",
  providerId: "openai",
  modelId: "astra-6.3",
  monthlyRequests: 1000,
  averageInputTokens: 1000,
  averageOutputTokens: 100,
  task: "chat",
  qualityRequirement: "good-enough",
  repeatedPrefixPercent: 0,
  delayable24hPercent: 0,
};
export const sample = { ...base, repeatedPrefixPercent: 50, delayable24hPercent: 50 };
export const cache = {
  status: "available",
  minPrefixTokens: 500,
  eligibility: "Identical test prefix.",
  read: 1,
  writes: "input-rate",
} as const;
export const current = model(
  "astra-6.3",
  { kind: "flat", standard: { ...rates(), cache } },
  {
    tier: "flagship",
    quality: {
      chat: "frontier",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
  },
);
export const replacementCard: RateCard = {
  input: 6,
  output: 10,
  cache: {
    ...cache,
    writes: [
      { ttlMinutes: 60, price: 12 },
      { ttlMinutes: 5, price: 8 },
    ],
  },
  batch: {
    status: "available",
    input: 2,
    output: 6,
    cache: {
      read: 0.5,
      writes: [
        { ttlMinutes: 5, price: 3 },
        { ttlMinutes: 60, price: 4 },
      ],
    },
  },
};
const replacement = model(
  "sol-6.2",
  { kind: "flat", standard: replacementCard },
  {
    providerId: "google",
    tier: "mid-tier",
    quality: {
      ...current.quality,
      chat: "standard",
      rag: "unsupported",
      agentic: "unsupported",
      code: "unsupported",
      summarisation: "economy",
    },
  },
);
const route = model(
  "luna-6",
  {
    kind: "flat",
    standard: {
      ...rates(8, 12),
      batch: { status: "available", input: 1, output: 2, cache: "unavailable" },
    },
  },
  {
    quality: {
      ...replacement.quality,
      rag: "standard",
      chat: "economy",
      summarisation: "unsupported",
    },
  },
);
const premium = model(
  "carbon",
  {
    kind: "flat",
    standard: {
      ...rates(12, 20),
      batch: { status: "available", input: 4, output: 5, cache: "unavailable" },
    },
  },
  {
    quality: {
      ...replacement.quality,
      code: "standard",
      chat: "unsupported",
      summarisation: "unsupported",
    },
  },
);
const timed = model("v4-pro", {
  kind: "time-of-use",
  peak: rates(5, 12),
  offPeak: rates(2, 6),
  peakScheduleUtc: "Fixture peak hours",
});
const long = model("terra-6.1", {
  kind: "prompt-length",
  thresholdInputTokens: 1000,
  standard: rates(5, 12),
  aboveThreshold: rates(9, 16),
});
export const fixtureCatalogue = {
  version: "test-v1",
  verifiedOn: "2026-01-01",
  currency: "USD",
  tokenUnit: 1_000_000,
  providers: [],
  models: [current, replacement, route, premium, timed, long],
};
