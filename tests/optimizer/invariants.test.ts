import { expect, it } from "vitest";

import { acceptableTiers } from "@/data/taxonomy";
import { generateOptimizationReport } from "@/features/optimizer";
import { getAllModels } from "@/lib/catalogue";
import { qualityRequirementSchema, taskTypeSchema } from "@/schemas/catalogue";
import type { Totals } from "@/types/optimization";

function verifyTotals(row: Totals) {
  const {
    baseline,
    recommended,
    optimizedMonthlyUsd,
    contributions,
    technicalSavings,
    savings,
  } = row;
  for (const cost of [baseline.totalUsd, recommended.totalUsd, optimizedMonthlyUsd]) {
    expect(Number.isFinite(cost)).toBe(true);
    expect(cost).toBeGreaterThanOrEqual(0);
  }
  expect(recommended.totalUsd).toBeLessThanOrEqual(baseline.totalUsd);
  expect(optimizedMonthlyUsd).toBeLessThanOrEqual(recommended.totalUsd);
  expect(technicalSavings.monthlyUsd).toBeCloseTo(
    baseline.totalUsd - recommended.totalUsd,
    6,
  );
  expect(savings.monthlyUsd).toBeCloseTo(baseline.totalUsd - optimizedMonthlyUsd, 6);
  expect(savings.annualUsd).toBeCloseTo(savings.monthlyUsd * 12, 6);
  expect(savings.percent).toBeGreaterThanOrEqual(0);
  expect(savings.percent).toBeLessThanOrEqual(100);
  const credit = Object.values(contributions);
  expect(credit.every((value) => value >= 0)).toBe(true);
  expect(credit.reduce((a, b) => a + b, 0)).toBeCloseTo(savings.monthlyUsd, 6);
}

it("reconciles every active catalogue baseline across all tasks and quality requirements", () => {
  for (const task of taskTypeSchema.options)
    for (const qualityRequirement of qualityRequirementSchema.options) {
      const workloads = getAllModels()
        .filter((m) => m.availability === "available")
        .map((model, i) => ({
          id: "line-" + i,
          providerId: model.providerId,
          modelId: model.id,
          monthlyRequests: 12345 + i,
          averageInputTokens: 8000,
          averageOutputTokens: 300,
          task,
          qualityRequirement,
          repeatedPrefixPercent: 67.7,
          delayable24hPercent: 33.3,
        }));
      const report = generateOptimizationReport({ workloads });
      verifyTotals(report);
      for (const row of report.results) {
        verifyTotals(row);
        const { groups, usage, workload, strategy, alternatives } = row;
        const allocated = groups.reduce((n, g) => n + g.requests, 0);
        expect(allocated + row.reviewRequests).toBe(workload.monthlyRequests);
        if (strategy !== "review") {
          expect(row.reviewRequests).toBe(0);
          const costs = Object.values(row.scenarioMonthlyUsd).filter((n) => n !== null);
          expect(row.recommended.totalUsd).toBe(Math.min(...costs));
        }
        expect(
          groups.reduce((n, g) => n + (g.service === "batch" ? g.requests : 0), 0),
        ).toBeLessThanOrEqual(usage.delayableRequests);
        if (strategy !== "review")
          expect(groups.reduce((n, g) => n + g.monthlyCost.totalUsd, 0)).toBeCloseTo(
            row.recommended.totalUsd,
            9,
          );
        for (const target of [...groups.map((g) => g.model), ...alternatives]) {
          expect(acceptableTiers[qualityRequirement]).toContain(target.quality);
          expect(
            row.eligibility.find((x) => x.modelId === target.modelId)?.eligible,
          ).toBe(true);
        }
        expect(alternatives.some((m) => m.modelId === workload.modelId)).toBe(false);
        if (strategy !== "route") expect(row.contributions.routing).toBe(0);
        if (strategy !== "replace") expect(row.contributions["model-selection"]).toBe(0);
      }
    }
}, 15000);

it("returns identical JSON for the same snapshot, workloads and policy", () => {
  const model = getAllModels()[0];
  const input = {
    workloads: [
      {
        id: "repeat",
        modelId: model.id,
        providerId: model.providerId,
        monthlyRequests: 100,
        averageInputTokens: 4096,
        averageOutputTokens: 32,
        task: "chat",
        qualityRequirement: "cheapest",
        repeatedPrefixPercent: 100,
        delayable24hPercent: 20,
      },
    ],
  };
  const before = JSON.stringify(input);
  const first = JSON.stringify(generateOptimizationReport(input));
  expect(JSON.stringify(generateOptimizationReport(input))).toBe(first);
  expect(JSON.stringify(input)).toBe(before);
});
