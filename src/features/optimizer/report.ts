import { catalogue } from "@/data/catalogue";
import { getModelById } from "@/lib/catalogue";
import { submissionSchema, workloadSchema } from "@/schemas/workload";
import type { Workload } from "@/types/domain";
import type {
  OptimizationReport,
  WorkloadOptimizationResult,
} from "@/types/optimization";

import type { Ledger } from "./accounting";
import { account, emptyCredits, totals } from "./accounting";
import { assumptions, explain } from "./explanations";
import { breakdown, sumCosts, usd } from "./money";
import { evaluateScenarios } from "./scenarios";
import type { OptimizerOptions, Policy } from "./usage";
import { listCost, optionsSchema, resolveRates, tokenUsage } from "./usage";

export function calculateBaseline(input: unknown, options: OptimizerOptions = {}) {
  const w = workloadSchema.parse(input);
  const model = getModelById(w.modelId);
  if (!model) throw new Error("Missing baseline deployment.");
  const { band, card } = resolveRates(model, w, optionsSchema.parse(options));
  const cost = listCost(w, w.monthlyRequests, card);
  return {
    usage: tokenUsage(w),
    band,
    monthlyCost: breakdown(cost),
    annualUsd: usd(cost.total * 12n),
  };
}

function evaluateLine(workload: Workload, policy: Policy) {
  const evaluation = evaluateScenarios(workload, policy);
  const { baseline, usage, current, plan, eligibility, alternatives, routing } =
    evaluation;
  const { ledger, steps } = account(baseline, plan, policy.committedDiscountPercent);
  const result: WorkloadOptimizationResult = {
    workload,
    usage,
    current,
    strategy: plan.strategy,
    scenarioMonthlyUsd: evaluation.scenarioMonthlyUsd,
    reviewRequests: evaluation.reviewRequests,
    batchDecisions: plan.batchDecisions,
    groups: plan.groups,
    eligibility,
    alternatives,
    routing,
    steps,
    ...totals(ledger, policy.committedDiscountPercent),
    ...explain(workload, evaluation, steps),
    assumptions: assumptions(policy),
  };
  return { result, ledger };
}

export function optimizeWorkload(
  input: unknown,
  options: OptimizerOptions = {},
): WorkloadOptimizationResult {
  return evaluateLine(workloadSchema.parse(input), optionsSchema.parse(options)).result;
}

function aggregate(ledgers: Ledger[]): Ledger {
  const credits = emptyCredits();
  for (const ledger of ledgers) {
    for (const key of Object.keys(credits) as (keyof typeof credits)[])
      credits[key] += ledger.credits[key];
  }
  return {
    baseline: sumCosts(ledgers.map((l) => l.baseline)),
    technical: sumCosts(ledgers.map((l) => l.technical)),
    eligible: ledgers.reduce((sum, l) => sum + l.eligible, 0n),
    discount: ledgers.reduce((sum, l) => sum + l.discount, 0n),
    credits,
  };
}

export function generateOptimizationReport(
  input: unknown,
  options: OptimizerOptions = {},
): OptimizationReport {
  const { workloads } = submissionSchema.parse(input);
  const policy = optionsSchema.parse(options);
  const lines = workloads.map((w) => evaluateLine(w, policy));
  const results = lines.map((line) => line.result);
  return {
    catalogueVersion: catalogue.version,
    verifiedOn: catalogue.verifiedOn,
    currency: catalogue.currency,
    results,
    ...totals(
      aggregate(lines.map((line) => line.ledger)),
      policy.committedDiscountPercent,
    ),
    assumptions: assumptions(policy),
    warnings: [...new Set(results.flatMap((result) => result.warnings))],
  };
}
