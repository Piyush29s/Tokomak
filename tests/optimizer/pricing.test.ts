import { describe, expect, it, vi } from "vitest";

import { assessEligibility, calculateBaseline } from "@/features/optimizer";
import { priceAllocation } from "@/features/optimizer/batch";
import { breakdown } from "@/features/optimizer/money";
import { optionsSchema, wholeShare } from "@/features/optimizer/usage";
import type { AIModel, RateCard, Workload } from "@/types/domain";

import { base, cache, current, rates, replacementCard } from "./fixtures";

vi.mock("@/data/catalogue", async () => ({
  catalogue: (await import("./fixtures")).fixtureCatalogue,
}));

function price(card: RateCard, patch: Partial<Workload> = {}, reuse = 4) {
  const w = { ...base, ...patch };
  const model: AIModel = { ...current, pricing: { kind: "flat", standard: card } };
  const plan = priceAllocation(
    w,
    model,
    w.monthlyRequests,
    wholeShare(w.monthlyRequests, w.delayable24hPercent),
    "all",
    optionsSchema.parse({ requestsPerCacheWrite: reuse }),
  );
  return { ...plan, bill: breakdown(plan.cost) };
}

describe("baseline and bands", () => {
  it("prices both token directions in USD and annualizes", () => {
    expect(calculateBaseline(base)).toMatchObject({
      usage: { monthlyInputTokens: 1_000_000, monthlyOutputTokens: 100000 },
      monthlyCost: { inputUsd: 10, outputUsd: 2, totalUsd: 12 },
      annualUsd: 144,
    });
  });
  it("keeps small charges and handles the maximum request volume", () => {
    expect(
      calculateBaseline({
        ...base,
        monthlyRequests: 1,
        averageInputTokens: 1,
        averageOutputTokens: 0,
      }).monthlyCost.totalUsd,
    ).toBe(0.00001);
    expect(
      calculateBaseline({
        ...base,
        monthlyRequests: 1e9,
        averageInputTokens: 850000,
        averageOutputTokens: 150000,
      }).monthlyCost.totalUsd,
    ).toBe(11_500_000_000);
    expect(calculateBaseline({ ...base, monthlyRequests: 0 }).annualUsd).toBe(0);
  });
  it("uses input length before caching and reprices the entire request above the threshold", () => {
    const w = { ...base, repeatedPrefixPercent: 100, modelId: "terra-6.1" };
    expect(calculateBaseline(w).monthlyCost.totalUsd).toBe(6.2);
    expect(calculateBaseline({ ...w, averageInputTokens: 1001 })).toMatchObject({
      band: "aboveThreshold",
      monthlyCost: { inputUsd: 9.009, outputUsd: 1.6, totalUsd: 10.609 },
    });
  });
  it("uses explicit time bands without reading a clock", () => {
    const w = { ...base, modelId: "v4-pro" };
    expect(calculateBaseline(w).monthlyCost.totalUsd).toBe(6.2);
    expect(calculateBaseline(w, { timeBand: "offPeak" }).monthlyCost.totalUsd).toBe(2.6);
  });
  it.each([
    { monthlyRequests: -1 },
    { monthlyRequests: Infinity },
    { averageInputTokens: NaN },
    { averageOutputTokens: 0.1 },
    { modelId: "unlisted" },
    { providerId: "google" },
  ])("rejects malformed inputs %o", (patch) => {
    expect(() => calculateBaseline({ ...base, ...patch })).toThrow();
  });
  it("allocates whole requests without binary rounding at decimal boundaries", () => {
    expect(wholeShare(10000, 0.29)).toBe(29);
    expect(wholeShare(1e9, 1e-7)).toBe(1);
    expect(wholeShare(3, 50)).toBe(1);
  });
});

describe("eligibility", () => {
  it("separates commercial tier from task quality and excludes unsupported and retired models", () => {
    const frontier = { ...base, qualityRequirement: "frontier-only" as const };
    expect(assessEligibility(frontier, { ...current, tier: "smallest" }).eligible).toBe(
      true,
    );
    for (const chat of ["standard", "economy", "unsupported"] as const)
      expect(
        assessEligibility(frontier, { ...current, quality: { ...current.quality, chat } })
          .eligible,
      ).toBe(false);
    expect(
      assessEligibility(
        { ...base, qualityRequirement: "cheapest" },
        { ...current, quality: { ...current.quality, chat: "unsupported" } },
      ).eligible,
    ).toBe(false);
    expect(
      assessEligibility(base, { ...current, availability: "retired" }).eligible,
    ).toBe(false);
  });
  it("applies candidate limits independently of the current deployment", () => {
    for (const patch of [
      { maxInputTokens: 999 },
      { maxOutputTokens: 99 },
      { contextWindow: 1099 },
    ])
      expect(assessEligibility(base, { ...current, ...patch }).eligible).toBe(false);
    expect(
      assessEligibility(base, {
        ...current,
        contextWindow: 1000,
        contextScope: "input-only",
      }).eligible,
    ).toBe(true);
    expect(
      assessEligibility(base, { ...current, defaultOutputTokens: 50 }).warnings,
    ).toHaveLength(1);
  });
});

describe("prefix accounting", () => {
  it("leaves zero, short, unsupported and unknown-minimum prefixes at ordinary rates", () => {
    for (const plan of [
      price({ ...rates(), cache }),
      price({ ...rates(), cache }, { repeatedPrefixPercent: 49.9 }),
      price(rates(), { repeatedPrefixPercent: 100 }),
      price(
        { ...rates(), cache: { ...cache, minPrefixTokens: null } },
        { repeatedPrefixPercent: 100 },
      ),
    ]) {
      expect(plan.bill.totalUsd).toBe(12);
      expect(plan.groups[0].cache.reads).toBe(0);
    }
  });
  it("charges the shortest TTL write instead of additionally charging ordinary prefix input", () => {
    const result = price(replacementCard, { repeatedPrefixPercent: 50 });
    expect(result.groups[0].cache).toMatchObject({
      writes: 250,
      reads: 750,
      cachedPrefixTokens: 500,
      ordinaryTokensPerRequest: 500,
      ttlMinutes: 5,
    });
    expect(result.bill).toEqual({
      inputUsd: 3,
      outputUsd: 1,
      cacheReadUsd: 0.375,
      cacheWriteUsd: 1,
      cacheStorageUsd: 0,
      totalUsd: 5.375,
    });
  });
  it("rounds down to complete cache blocks and includes a final cold start", () => {
    const result = price(
      { ...rates(), cache: { ...cache, blockTokens: 64 } },
      { repeatedPrefixPercent: 55, monthlyRequests: 5 },
    );
    expect(result.groups[0].cache).toMatchObject({
      repeatedTokens: 550,
      cachedPrefixTokens: 512,
      ordinaryTokensPerRequest: 488,
      writes: 2,
      reads: 3,
    });
  });
  it("charges storage when specified and avoids uneconomical writes or no reuse", () => {
    const w = { repeatedPrefixPercent: 100 };
    const storage = price(
      { ...rates(), cache: { ...cache, storagePerMillionTokenHours: 2 } },
      w,
    );
    expect(storage.bill).toMatchObject({
      cacheStorageUsd: 0.5,
      cacheWriteUsd: 2.5,
      cacheReadUsd: 0.75,
      totalUsd: 5.75,
    });
    expect(
      price(
        { ...rates(), cache: { ...cache, writes: [{ price: 100, ttlMinutes: 5 }] } },
        w,
      ).bill.totalUsd,
    ).toBe(12);
    expect(price({ ...rates(), cache }, w, 1).bill.totalUsd).toBe(12);
  });
});

describe("batch pools", () => {
  it.each([
    [0, 7],
    [25, 5.9],
    [100, 2.6],
  ])("prices both directions at %i%% delayability", (delayable24hPercent, expected) => {
    const plan = price(replacementCard, { delayable24hPercent });
    expect(plan.bill.totalUsd).toBe(expected);
    expect(plan.groups.find((g) => g.service === "batch")?.requests ?? 0).toBe(
      delayable24hPercent * 10,
    );
  });
  it("skips missing, equal or more expensive batch prices", () => {
    for (const card of [
      rates(),
      ...[10, 11].map((input) => ({
        ...rates(),
        batch: {
          status: "available" as const,
          input,
          output: 20,
          cache: "unavailable" as const,
        },
      })),
    ]) {
      expect(
        price(card, { delayable24hPercent: 100 }).groups.map((g) => g.service),
      ).toEqual(["immediate"]);
    }
  });
  it.each(["unverified", "incompatible"] as const)(
    "keeps cache reads out of %s batches",
    (status) => {
      const result = price(
        {
          ...rates(),
          cache,
          batch: { status: "available", input: 1, output: 3, cache: status },
        },
        { delayable24hPercent: 50, repeatedPrefixPercent: 100 },
      );
      expect(result.groups.map((g) => g.cache.reads)).toEqual([375, 0]);
      expect(result.bill.totalUsd).toBe(3.275);
    },
  );
  it("prefers unsplit caching when batching sacrifices greater reuse", () => {
    const result = price(
      {
        ...rates(),
        cache,
        batch: { status: "available", input: 9, output: 18, cache: "incompatible" },
      },
      { delayable24hPercent: 100, repeatedPrefixPercent: 100 },
    );
    expect(result.bill.totalUsd).toBe(5.25);
    expect(result.groups[0].service).toBe("immediate");
  });
});
