import { taskLabels } from "@/data/taxonomy";
import { getModelById, getProviderById } from "@/lib/catalogue";
import type { Workload } from "@/types/domain";
import type {
  CalculationAssumption,
  ModelSummary,
  OptimizationLever,
  WorkloadOptimizationResult,
} from "@/types/optimization";

import type { evaluateScenarios } from "./scenarios";
import type { Policy } from "./usage";

type Evaluation = ReturnType<typeof evaluateScenarios>;

const labels: Record<OptimizationLever, string> = {
  "model-selection": "Model replacement",
  "prompt-caching": "Prompt caching",
  batch: "Batch processing",
  routing: "Mixed-model routing",
  "committed-capacity": "The fictional Meterline discount",
};

export function assumptions(policy: Policy): CalculationAssumption[] {
  return [
    {
      description:
        "Standard uncached text prices apply to all baseline requests. Every request has the supplied average billable token counts, including reasoning. Split mixed prompt lengths into separate workloads.",
      requiresConfirmation: true,
    },
    {
      description: `Time-of-use prices use the ${policy.timeBand} band throughout. Split traffic by schedule before estimating mixed usage.`,
      requiresConfirmation: true,
    },
    {
      description: `Assume a cold write every ${policy.requestsPerCacheWrite} requests sharing a prefix within each model and service. Reuse must occur within the shortest listed lifetime or before implicit eviction. Explicit storage, if eligible, assumes one hour per creation.`,
      requiresConfirmation: true,
    },
    {
      description:
        "Assume delayable requests are independent and can use a 24-hour batch. Confirm provider access and quotas. Batch timing and cache reuse are not guaranteed.",
      requiresConfirmation: true,
    },
    {
      description:
        "Routing assigns simple requests to delayable work first. Token lengths stay constant. Router fees, retries, tool fees, taxes and migration costs are excluded.",
      requiresConfirmation: true,
    },
    {
      description: `Meterline is fictional. Its assumed ${policy.committedDiscountPercent}% discount covers only remaining eligible token spend. Storage and review-only workloads are excluded.`,
      requiresConfirmation: true,
    },
    {
      description:
        "Annual figures assume twelve identical months. Quality ratings are heuristic and require workload-specific evaluation.",
      requiresConfirmation: false,
    },
  ];
}

export function references(models: ModelSummary[]) {
  const urls = new Set<string>();
  for (const model of models) {
    const provider = getProviderById(model.providerId);
    for (const url of [
      model.sources.pricing,
      model.sources.model,
      model.sources.evidence,
      provider?.cacheUrl,
      provider?.batchUrl,
    ]) {
      if (url) urls.add(url);
    }
  }
  return [...urls];
}

export function explain(
  w: Workload,
  evaluation: Evaluation,
  steps: WorkloadOptimizationResult["steps"],
) {
  const { current, plan, alternatives, routing, eligibility } = evaluation;
  const warnings = new Set<string>();
  const selected = new Map(plan.groups.map((g) => [g.model.modelId, g.model]));
  const explanations: string[] = [];
  const task = taskLabels[w.task];
  switch (plan.strategy) {
    case "retain":
      explanations.push(
        `Keep ${current.name}. No compliant switch or split beats its best processing plan.`,
      );
      break;
    case "replace": {
      const target = plan.groups[0].model;
      explanations.push(
        `Move all requests to ${target.name}. Its ${target.quality} rating meets the quality floor for ${task} at the lowest eligible cost. The baseline rating is ${current.quality}.`,
      );
      break;
    }
    case "route":
      explanations.push(
        `Pilot ${routing.best?.model.name} for simple requests and keep ${current.name} for complex work. Both pass the ${task} filter. ${routing.reason}`,
      );
      warnings.add(
        "Validate the routing rule, fallback behavior and added latency before switching traffic.",
      );
      break;
    case "review":
      explanations.push(
        "No qualifying deployment is within the current budget. Keep this baseline for review without recommending a model or discount.",
      );
  }
  if (alternatives.length < 3)
    explanations.push(
      `Found ${alternatives.length} eligible alternatives. See eligibility for availability, task, quality and token checks.`,
    );
  if (plan.strategy !== "route")
    explanations.push(
      routing.reason +
        (routing.best ? " Routing does not improve the selected plan." : ""),
    );
  if (plan.cost.total === evaluation.baseline.total)
    explanations.push("No technical savings identified.");
  if (plan.list.total > evaluation.baseline.total)
    warnings.add(
      "The replacement costs more at list rates. Savings depend on achieving the modeled processing discounts.",
    );
  for (const step of steps) {
    if (step.increaseUsd > 0)
      warnings.add(
        `${labels[step.lever]} increases intermediate spend by USD ${step.increaseUsd} per month. This must be recovered before crediting savings.`,
      );
    if (step.savingsUsd > 0)
      explanations.push(
        `${labels[step.lever]} contributes USD ${step.savingsUsd} per month.`,
      );
  }
  explanations.push(...plan.reasons);
  for (const group of plan.groups)
    explanations.push(`${group.model.name} (${group.service}): ${group.cache.reason}`);
  if ([...selected.values()].some((model) => model.providerId !== current.providerId))
    warnings.add("Check provider migration costs and data policies.");
  if (plan.strategy === "route" || plan.strategy === "replace")
    warnings.add(
      "Compare quality on representative tasks before moving production traffic.",
    );
  for (const check of eligibility) {
    if (check.modelId === current.modelId && !check.eligible)
      warnings.add(
        "The baseline fails the requested quality or capability requirements.",
      );
    if (check.modelId === current.modelId || selected.has(check.modelId))
      for (const warning of check.warnings) warnings.add(warning);
  }
  const compared = [current, ...selected.values(), ...alternatives];
  if (routing.best) compared.push(routing.best.model);
  for (const model of compared) {
    const p = getModelById(model.modelId)?.pricing;
    if (p?.kind === "time-of-use")
      warnings.add(
        `Confirm ${model.band} timing for ${model.name}. Peak schedule: ${p.peakScheduleUtc}`,
      );
    if (p?.kind === "prompt-length")
      warnings.add(
        `${model.name} uses the ${model.band} band for the entire request. The higher band starts above ${p.thresholdInputTokens} input tokens.`,
      );
  }
  return { explanations, warnings: [...warnings], sources: references(compared) };
}
