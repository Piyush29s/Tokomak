import { describe, expect, it, vi } from "vitest";

import {
  classifySavings,
  generateOptimizationReport,
  optimizeWorkload,
} from "@/features/optimizer";
import { account, totals } from "@/features/optimizer/accounting";
import { charge, charges, usd } from "@/features/optimizer/money";

import { base, sample } from "./fixtures";

vi.mock("@/data/catalogue", async () => ({
  catalogue: (await import("./fixtures")).fixtureCatalogue,
}));

describe("whole-plan optimization", () => {
  it("never double-counts replacement, routing, batch, cache or committed capacity", () => {
    const result = optimizeWorkload(sample);
    // Replacement list = 6 + 1. Half synchronous, half batch = 3.5 + 1.3.
    // Independent cold starts in both pools leave 2.6875 + 1.08125 before Meterline.
    expect(result.strategy).toBe("replace");
    expect(
      result.groups.map((g) => [
        g.model.modelId,
        g.service,
        g.requests,
        g.cache.writes,
        g.cache.reads,
        g.monthlyCost.totalUsd,
      ]),
    ).toEqual([
      ["sol-6.2", "immediate", 500, 125, 375, 2.6875],
      ["sol-6.2", "batch", 500, 125, 375, 1.08125],
    ]);
    expect(result.baseline.totalUsd).toBe(12);
    expect(result.steps.map((step) => step.afterUsd)).toEqual([7, 4.8, 3.76875, 3.015]);
    expect(result.contributions).toEqual({
      "model-selection": 5,
      routing: 0,
      batch: 2.2,
      "prompt-caching": 1.03125,
      "committed-capacity": 0.75375,
    });
    expect(result.technicalSavings.monthlyUsd).toBe(8.23125);
    expect(result.savings.monthlyUsd).toBe(8.985);
    expect(result.savings.annualUsd).toBe(107.82);
    expect(result.savings.percent).toBeCloseTo(74.875);
    expect(result.routing.best).not.toBeNull();
  });
  it("retains the baseline on ties and lists unfavorable options without negative savings", () => {
    const line = optimizeWorkload({ ...base, task: "code" });
    expect(line.strategy).toBe("retain");
    expect(line.alternatives).toHaveLength(1);
    expect(line.alternatives[0]).toMatchObject({
      extraMonthlyUsd: 2,
      savings: { monthlyUsd: 0 },
    });
    expect(line.technicalSavings.percent).toBe(0);
    expect(line.classification).toBe("already-efficient");
    expect(line.savings.monthlyUsd).toBe(2.4);
    expect(optimizeWorkload({ ...base, monthlyRequests: 0 }).strategy).toBe("retain");
  });
  it("recovers an intermediate price increase before attributing a net benefit", () => {
    const line = optimizeWorkload({ ...base, task: "code", delayable24hPercent: 100 });
    expect(line.strategy).toBe("replace");
    expect(line.steps[0]).toMatchObject({
      beforeUsd: 12,
      afterUsd: 14,
      increaseUsd: 2,
      savingsUsd: 0,
    });
    expect(line.contributions.batch).toBe(7.5);
    expect(line.contributions["model-selection"]).toBe(0);
    expect(line.recommended.totalUsd).toBe(4.5);
  });
  it("selects routing when the current model wins on immediate traffic and a smaller one wins on batch", () => {
    const line = optimizeWorkload(
      {
        ...base,
        task: "rag",
        averageOutputTokens: 0,
        repeatedPrefixPercent: 100,
        delayable24hPercent: 20,
      },
      { routingSimplePercent: 20 },
    );
    // Retaining costs 3.25 and replacing costs 6.6. The split costs 2.6 + 0.2.
    expect(line.strategy).toBe("route");
    expect(line.alternatives[0].monthlyCost.totalUsd).toBe(6.6);
    expect(line.routing.best).toMatchObject({
      simpleMonthlyUsd: 0.2,
      complexMonthlyUsd: 2.6,
      monthlyUsd: 2.8,
      savings: { monthlyUsd: 7.2, annualUsd: 86.4 },
    });
    expect(
      line.groups.map((g) => [g.role, g.requests, g.service, g.cache.reads]),
    ).toEqual([
      ["complex", 800, "immediate", 600],
      ["simple", 200, "batch", 0],
    ]);
    expect(line.contributions).toEqual({
      "model-selection": 0,
      routing: 0.4,
      batch: 1.4,
      "prompt-caching": 5.4,
      "committed-capacity": 0.56,
    });
  });
  it("does not relax a frontier requirement for routed work and reports when no route exists", () => {
    const line = optimizeWorkload(
      { ...base, task: "rag", qualityRequirement: "frontier-only" },
      { routingSimplePercent: 60 },
    );
    expect(line.strategy).toBe("retain");
    expect(line.routing.best).toBeNull();
    expect(line.routing.reason).toContain("No eligible");
    expect(line.alternatives).toEqual([]);
    expect(line.explanations.join(" ")).toContain("Found 0 eligible alternatives");
    expect(optimizeWorkload(base, { routingSimplePercent: 0 }).routing.best).toBeNull();
  });
  it("uses conservative task and quality defaults with whole requests", () => {
    expect(
      optimizeWorkload({ ...base, monthlyRequests: 101 }).routing.simpleRequests,
    ).toBe(7);
    expect(
      optimizeWorkload({
        ...base,
        task: "classification",
        qualityRequirement: "cheapest",
      }).routing.simpleRequests,
    ).toBe(300);
    expect(
      optimizeWorkload({ ...base, task: "agentic", qualityRequirement: "frontier-only" })
        .routing.simpleRequests,
    ).toBe(12);
  });
  it("ranks only eligible alternatives and breaks exact ties by internal ID", () => {
    const result = optimizeWorkload({ ...base, task: "classification" });
    expect(result.alternatives.map((a) => a.modelId)).toEqual([
      "terra-6.1",
      "v4-pro",
      "sol-6.2",
    ]);
    expect(result.groups[0].model.modelId).toBe("terra-6.1");
    expect(result.alternatives[0].savings.monthlyUsd).toBe(5.8);
    expect(result.sources).toContain("https://example.com/prices");
    expect(
      optimizeWorkload({ ...base, task: "classification" }, { timeBand: "offPeak" })
        .groups[0].model.modelId,
    ).toBe("v4-pro");
  });
  it("keeps an ineligible baseline for review without recommending it or selling a discount", () => {
    const line = optimizeWorkload({
      ...base,
      modelId: "sol-6.2",
      providerId: "google",
      qualityRequirement: "frontier-only",
    });
    expect(line.strategy).toBe("review");
    expect(line.groups).toEqual([]);
    expect(line.meterline.eligibleMonthlyUsd).toBe(0);
    expect(line.savings.monthlyUsd).toBe(0);
    expect(line.warnings.join(" ")).toContain("baseline fails");
  });
});

describe("committed spend and reports", () => {
  it("converts fixed-point totals once and rejects unsupported rate precision", () => {
    expect(usd(charge(1_000_000, 10.976))).toBe(10.976);
    expect(usd(charge(1, 0.000001))).toBe(1e-12);
    expect(() => charge(1, 0.0000001)).toThrow(RangeError);
  });
  it("excludes storage and applies the fictional discount once to the remaining tokens", () => {
    const before = charges(charge(1e6, 10), 0n);
    const cost = charges(charge(1e6, 5), 0n, 0n, 0n, charge(1e6, 2));
    const { ledger } = account(
      before,
      { strategy: "retain", list: before, afterBatch: before, cost },
      20,
    );
    expect(totals(ledger, 20)).toMatchObject({
      optimizedMonthlyUsd: 6,
      meterline: { fictional: true, eligibleMonthlyUsd: 5, discountUsd: 1 },
    });
    const none = optimizeWorkload(sample, { committedDiscountPercent: 0 });
    const custom = optimizeWorkload(sample, { committedDiscountPercent: 12.5 });
    expect(none.optimizedMonthlyUsd).toBe(none.recommended.totalUsd);
    expect(custom.optimizedMonthlyUsd).toBeCloseTo(none.optimizedMonthlyUsd * 0.875);
    expect(custom.technicalSavings).toEqual(none.technicalSavings);
  });
  it("divides aggregate savings by aggregate spend on mixed providers", () => {
    const second = {
      ...base,
      modelId: "sol-6.2",
      providerId: "google",
      id: "second",
      monthlyRequests: 2000,
    };
    const report = generateOptimizationReport({ workloads: [base, second] });
    expect(report.catalogueVersion).toBe("test-v1");
    expect(report.baseline.totalUsd).toBe(26);
    expect(report.recommended.totalUsd).toBe(21);
    expect(report.technicalSavings.percent).toBeCloseTo((100 * 5) / 26);
    expect(report.optimizedMonthlyUsd).toBe(16.8);
    expect(report.savings.percent).toBeCloseTo((100 * 9.2) / 26);
    expect(report.savings.annualUsd).toBe(110.4);
    expect(report.contributions["committed-capacity"]).toBe(4.2);
    expect(Object.values(report.contributions).reduce((a, b) => a + b, 0)).toBeCloseTo(
      9.2,
    );
    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });
  it("guards a zero baseline and never divides by zero", () => {
    const report = generateOptimizationReport({
      workloads: [
        { ...sample, monthlyRequests: 0 },
        { ...base, id: "nothing", averageInputTokens: 0, averageOutputTokens: 0 },
      ],
    });
    expect(report.savings).toEqual({ annualUsd: 0, monthlyUsd: 0, percent: 0 });
    expect(report.technicalSavings).toEqual(report.savings);
    expect(report.classification).toBe("already-efficient");
  });
  it("classifies technical savings at both inclusive boundaries", () => {
    expect([0, 0.001, 49.99, 50, 1000, 1000.01].map(classifySavings)).toEqual([
      "already-efficient",
      "limited",
      "limited",
      "standard",
      "standard",
      "high",
    ]);
    const line = optimizeWorkload({ ...base, monthlyRequests: 9000 });
    expect(line.technicalSavings.monthlyUsd).toBe(45);
    expect(line.savings.monthlyUsd).toBeGreaterThan(50);
    expect(line.classification).toBe("limited");
  });
  it("rejects empty or duplicate workloads and invalid assumptions", () => {
    expect(() => generateOptimizationReport({ workloads: [] })).toThrow();
    expect(() => generateOptimizationReport({ workloads: [base, base] })).toThrow();
    for (const options of [
      { requestsPerCacheWrite: 0 },
      { committedDiscountPercent: 101 },
      { committedDiscountPercent: 0.123 },
      { routingSimplePercent: 100 },
      { routingSimplePercent: NaN },
    ])
      expect(() => optimizeWorkload(base, options)).toThrow();
  });
});
