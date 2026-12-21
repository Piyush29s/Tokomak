import type {
  CalculationStep,
  OptimizationLever,
  Savings,
  SavingsClass,
  Strategy,
} from "@/types/optimization";

import type { Charges } from "./money";
import { breakdown, committedDiscount, usd } from "./money";

export function savings(baseline: bigint, cost: bigint): Savings {
  const saved = baseline > cost ? baseline - cost : 0n;
  return {
    monthlyUsd: usd(saved),
    annualUsd: usd(saved * 12n),
    percent: baseline === 0n ? 0 : 100 * (Number(saved) / Number(baseline)),
  };
}

export function classifySavings(monthlyUsd: number): SavingsClass {
  if (!Number.isFinite(monthlyUsd) || monthlyUsd < 0)
    throw new RangeError("Invalid technical savings.");
  if (monthlyUsd === 0) return "already-efficient";
  if (monthlyUsd < 50) return "limited";
  return monthlyUsd <= 1000 ? "standard" : "high";
}

export type Ledger = {
  baseline: Charges;
  technical: Charges;
  eligible: bigint;
  discount: bigint;
  credits: Record<OptimizationLever, bigint>;
};

export function emptyCredits(): Ledger["credits"] {
  return {
    "model-selection": 0n,
    routing: 0n,
    batch: 0n,
    "prompt-caching": 0n,
    "committed-capacity": 0n,
  };
}

export function account(
  baseline: Charges,
  plan: { strategy: Strategy; list: Charges; afterBatch: Charges; cost: Charges },
  discountPercent: number,
) {
  const technical = plan.cost;
  const eligible = plan.strategy === "review" ? 0n : technical.total - technical.storage;
  const discount = committedDiscount(eligible, discountPercent);
  const credits = emptyCredits();
  const steps: CalculationStep[] = [];
  let previous = baseline.total;
  let lowest = previous;
  function step(lever: OptimizationLever, next: bigint) {
    // Pay back any intermediate premium before recognizing new savings.
    const credit = lowest > next ? lowest - next : 0n;
    credits[lever] = credit;
    steps.push({
      lever,
      beforeUsd: usd(previous),
      afterUsd: usd(next),
      savingsUsd: usd(credit),
      increaseUsd: usd(next > previous ? next - previous : 0n),
    });
    lowest -= credit;
    previous = next;
  }
  if (plan.strategy === "replace" || plan.strategy === "route")
    step(plan.strategy === "route" ? "routing" : "model-selection", plan.list.total);
  step("batch", plan.afterBatch.total);
  step("prompt-caching", technical.total);
  step("committed-capacity", technical.total - discount);
  return { ledger: { baseline, technical, eligible, discount, credits }, steps };
}

export function totals(ledger: Ledger, discountPercent: number) {
  const { baseline, technical, discount, eligible, credits } = ledger;
  const final = technical.total - discount;
  const credited = Object.values(credits).reduce((a, b) => a + b, 0n);
  if (
    final < 0n ||
    technical.total > baseline.total ||
    discount > eligible ||
    credited !== baseline.total - final ||
    credits["committed-capacity"] !== discount
  )
    throw new Error("Optimization costs do not reconcile.");
  const technicalSavings = savings(baseline.total, technical.total);
  const contributions = {
    "model-selection": usd(credits["model-selection"]),
    routing: usd(credits.routing),
    batch: usd(credits.batch),
    "prompt-caching": usd(credits["prompt-caching"]),
    "committed-capacity": usd(credits["committed-capacity"]),
  };
  return {
    baseline: breakdown(baseline),
    baselineAnnualUsd: usd(baseline.total * 12n),
    recommended: breakdown(technical),
    optimizedMonthlyUsd: usd(final),
    optimizedAnnualUsd: usd(final * 12n),
    technicalSavings,
    savings: savings(baseline.total, final),
    classification: classifySavings(technicalSavings.monthlyUsd),
    contributions,
    meterline: {
      fictional: true as const,
      discountPercent,
      eligibleMonthlyUsd: usd(eligible),
      discountUsd: usd(discount),
    },
  };
}
