import { describe, expect, it } from "vitest";

import { catalogue } from "@/data/catalogue";
import {
  getAllModels,
  getAllProviders,
  getModelById,
  getModelPricing,
  getModelsByProvider,
  getModelsByQualityTier,
  getModelsByTask,
  getProviderById,
  getSupportedTasks,
  isModelSupported,
  supportsBatchProcessing,
  supportsPromptCaching,
  validateProviderModelCombination,
} from "@/lib/catalogue";
import { getRateCards } from "@/lib/rate-cards";
import {
  catalogueSchema,
  modelSchema,
  providerIdSchema,
  taskTypeSchema,
} from "@/schemas/catalogue";
import { rateCardSchema } from "@/schemas/pricing";

const models = getAllModels();
const first = models[0];
const card = getRateCards(first.pricing)[0];

describe("catalogue integrity", () => {
  it("protects shared catalogue references from mutation", () => {
    expect(Object.isFrozen(models)).toBe(true);
    expect(Object.isFrozen(first.quality)).toBe(true);
    expect(Object.isFrozen(card.cache)).toBe(true);
  });
  it("validates every provider, dated source, price band and task classification", () => {
    expect(catalogueSchema.parse(catalogue)).toEqual(catalogue);
    expect(models.length).toBeGreaterThanOrEqual(18);
    expect(
      getAllProviders()
        .map((provider) => provider.id)
        .sort(),
    ).toEqual([...providerIdSchema.options].sort());
    for (const provider of getAllProviders()) {
      expect(getProviderById(provider.id)).toBe(provider);
      expect(getModelsByProvider(provider.id).length).toBeGreaterThanOrEqual(2);
    }
    for (const model of models) {
      expect(Object.keys(model.quality).sort()).toEqual(
        [...taskTypeSchema.options].sort(),
      );
      expect(validateProviderModelCombination(model.providerId, model.id)).toBe(true);
      expect(getModelById(model.id)).toBe(model);
      expect(getModelPricing(model.id)).toBe(model.pricing);
      expect(model.sources.pricing).toBe(getProviderById(model.providerId)?.pricingUrl);
    }
  });

  it("rejects duplicate internal IDs and duplicate API names within a provider", () => {
    for (const clone of [
      { ...first, officialId: "different" },
      { ...first, id: "different" },
    ]) {
      expect(
        catalogueSchema.safeParse({ ...catalogue, models: [...models, clone] }).success,
      ).toBe(false);
    }
    expect(
      catalogueSchema.safeParse({
        ...catalogue,
        providers: [...catalogue.providers, catalogue.providers[0]],
      }).success,
    ).toBe(false);
  });
  it("rejects missing quality cells, invalid sources, mismatched dates and orphaned rows", () => {
    expect(
      modelSchema.safeParse({ ...first, quality: { chat: "frontier" } }).success,
    ).toBe(false);
    expect(
      modelSchema.safeParse({ ...first, sources: { ...first.sources, pricing: "" } })
        .success,
    ).toBe(false);
    for (const patch of [
      { verifiedOn: undefined },
      { verifiedOn: "2000-01-01" },
      { sources: { ...first.sources, pricing: "https://example.com" } },
    ]) {
      expect(
        catalogueSchema.safeParse({ ...catalogue, models: [{ ...first, ...patch }] })
          .success,
      ).toBe(false);
    }
    expect(
      catalogueSchema.safeParse({ ...catalogue, providers: catalogue.providers.slice(1) })
        .success,
    ).toBe(false);
  });
  it.each([0, -1, NaN, Infinity, "1"])(
    "rejects invalid paid rates %s in nested or standard pricing",
    (value) => {
      for (const patch of [
        { input: value },
        { output: value },
        { cache: { ...card.cache, read: value } },
        { batch: { ...card.batch, input: value } },
      ]) {
        expect(rateCardSchema.safeParse({ ...card, ...patch }).success).toBe(false);
      }
    },
  );
  it("preserves distinct prompt and time schedules and metered cache lifetimes", () => {
    const openai = getModelPricing("astra-6.3");
    const deepseek = getModelPricing("v4-pro");
    expect(openai?.kind).toBe("prompt-length");
    expect(deepseek?.kind).toBe("time-of-use");
    if (openai?.kind !== "prompt-length" || deepseek?.kind !== "time-of-use")
      throw new Error("Missing schedules");
    expect(openai.aboveThreshold.output).toBeGreaterThan(openai.standard.output);
    expect(deepseek.peak.input).toBeGreaterThan(deepseek.offPeak.input);
    expect(openai.standard.cache).toMatchObject({
      writes: [{ ttlMinutes: 30 }, { ttlMinutes: 720 }],
    });
    expect(openai.standard.batch).toMatchObject({
      cache: { writes: [{ ttlMinutes: 30 }, { ttlMinutes: 720 }] },
    });
    expect(
      rateCardSchema.safeParse({
        ...card,
        cache: { status: "unavailable", reason: "no cache" },
      }).success,
    ).toBe(false);
  });
});

describe("offline catalogue access", () => {
  it("returns safe negative results for unknown IDs and mismatches", () => {
    expect(getProviderById("missing")).toBeUndefined();
    expect(getModelById("missing")).toBeUndefined();
    expect(getModelPricing("missing")).toBeUndefined();
    expect(getModelsByProvider("missing")).toEqual([]);
    expect(getSupportedTasks("missing")).toEqual([]);
    expect(validateProviderModelCombination("groq", "carbon")).toBe(false);
    for (const check of [
      isModelSupported,
      supportsPromptCaching,
      supportsBatchProcessing,
    ])
      expect(check("missing")).toBe(false);
  });
  it("keeps unsupported prices absent, never free", () => {
    expect(supportsPromptCaching("small-4")).toBe(false);
    expect(supportsBatchProcessing("v4.1-flash")).toBe(false);
    expect(supportsPromptCaching("v4.1-flash")).toBe(true);
    expect(supportsBatchProcessing("oss-20b")).toBe(true);
    expect(getModelPricing("oss-20b")).toMatchObject({
      standard: { batch: { cache: "incompatible" } },
    });
    expect(getModelPricing("large-4")).toMatchObject({
      standard: { batch: { cache: "unverified" } },
    });
    for (const { pricing } of models)
      for (const { cache, batch } of getRateCards(pricing)) {
        if (cache.status !== "available") expect(cache).not.toHaveProperty("read");
        if (batch.status !== "available") expect(batch).not.toHaveProperty("input");
      }
  });
  it("filters by task quality independently of commercial position", () => {
    expect(getSupportedTasks("ministral-3b")).toContain("classification");
    expect(getSupportedTasks("ministral-3b")).not.toContain("agentic");
    for (const task of taskTypeSchema.options) {
      const frontier = getModelsByTask(task, "frontier-only");
      expect(frontier.length).toBeGreaterThan(0);
      expect(frontier).toEqual(getModelsByQualityTier(task, "frontier"));
      expect(getModelsByTask(task, "good-enough")).toEqual(
        models.filter((m) => ["frontier", "standard"].includes(m.quality[task])),
      );
      expect(getModelsByTask(task, "cheapest")).toEqual(
        models.filter((m) => m.quality[task] !== "unsupported"),
      );
    }
  });
});
