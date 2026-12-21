import { getAllModels, getModelById } from "@/lib/catalogue";
import type { AIModel, Workload } from "@/types/domain";
import type {
  Eligibility,
  ModelAlternative,
  RoutingEstimate,
  Strategy,
} from "@/types/optimization";

import { savings } from "./accounting";
import { priceAllocation } from "./batch";
import { assessEligibility, describeModel } from "./eligibility";
import { breakdown, sumCosts, usd } from "./money";
import { isSmaller, routingSplit } from "./routing";
import type { Policy } from "./usage";
import { listCost, resolveRates, tokenUsage } from "./usage";

type Allocation = ReturnType<typeof priceAllocation>;

function scenario(strategy: Strategy, allocations: Allocation[]) {
  return {
    strategy,
    groups: allocations.flatMap((a) => a.groups),
    list: sumCosts(allocations.map((a) => a.list)),
    afterBatch: sumCosts(allocations.map((a) => a.afterBatch)),
    cost: sumCosts(allocations.map((a) => a.cost)),
    reasons: allocations.map((a) => a.reason),
    batchDecisions: allocations.map(({ groups, decision, reason }) => ({
      modelId: groups[0].model.modelId,
      decision,
      reason,
    })),
  };
}

function alternative(
  plan: Allocation,
  baseline: bigint,
  current: AIModel,
  check: Eligibility,
  w: Workload,
): ModelAlternative {
  const model = plan.groups[0].model;
  const total = plan.cost.total;
  const tradeOffs = [...check.warnings];
  tradeOffs.push(
    `Current task rating is ${current.quality[w.task]}, proposed rating is ${model.quality}. Validate with representative examples.`,
  );
  if (model.providerId !== current.providerId)
    tradeOffs.push("Review provider migration, data handling and integration costs.");
  return {
    ...model,
    monthlyCost: breakdown(plan.cost),
    standardMonthlyUsd: usd(plan.list.total),
    standardSavings: savings(baseline, plan.list.total),
    groups: plan.groups,
    savings: savings(baseline, total),
    extraMonthlyUsd: usd(total > baseline ? total - baseline : 0n),
    tradeOffs,
    rationale: `${check.reasons[0]} ${total < baseline ? "Lower monthly cost" : total === baseline ? "Same monthly cost" : "Higher monthly cost"} after eligible processing discounts.`,
  };
}

export function evaluateScenarios(w: Workload, policy: Policy) {
  const current = getModelById(w.modelId);
  if (!current) throw new Error("Missing baseline deployment.");
  const { card, band } = resolveRates(current, w, policy);
  const baseline = listCost(w, w.monthlyRequests, card);
  const usage = tokenUsage(w);
  const split = routingSplit(w, usage.delayableRequests, policy);
  const candidates = getAllModels().map((model) => ({
    model,
    check: assessEligibility(w, model),
  }));
  const currentCheck = assessEligibility(w, current);
  const allocation = (model: AIModel) =>
    priceAllocation(w, model, w.monthlyRequests, usage.delayableRequests, "all", policy);

  const replacements = candidates
    .filter(({ model, check }) => model.id !== current.id && check.eligible)
    .map(({ model, check }) => ({ model, check, plan: allocation(model) }))
    .sort((a, b) => {
      if (a.plan.cost.total !== b.plan.cost.total)
        return a.plan.cost.total < b.plan.cost.total ? -1 : 1;
      return a.model.id === b.model.id ? 0 : a.model.id < b.model.id ? -1 : 1;
    });

  const alternatives = replacements
    .slice(0, 3)
    .map(({ plan, check }) => alternative(plan, baseline.total, current, check, w));
  const retained = currentCheck.eligible
    ? scenario("retain", [allocation(current)])
    : null;
  const replacement = replacements.length
    ? scenario("replace", [replacements[0].plan])
    : null;
  let routed: ReturnType<typeof scenario> | null = null;
  let best: RoutingEstimate | null = null;
  if (currentCheck.eligible && split.simpleRequests > 0) {
    const complex = priceAllocation(
      w,
      current,
      w.monthlyRequests - split.simpleRequests,
      usage.delayableRequests - split.simpleDelayable,
      "complex",
      policy,
    );
    for (const { model, plan } of replacements) {
      if (!isSmaller(model, current) || plan.list.total >= baseline.total) continue;
      const simple = priceAllocation(
        w,
        model,
        split.simpleRequests,
        split.simpleDelayable,
        "simple",
        policy,
      );
      const route = scenario("route", [complex, simple]);
      const total = route.cost.total;
      if (routed && total >= routed.cost.total) continue;
      routed = route;
      best = {
        model: simple.groups[0].model,
        simpleMonthlyUsd: usd(simple.cost.total),
        complexMonthlyUsd: usd(complex.cost.total),
        monthlyUsd: usd(total),
        savings: savings(baseline.total, total),
        extraMonthlyUsd: usd(total > baseline.total ? total - baseline.total : 0n),
      };
    }
  }
  let reason = split.reason;
  if (!currentCheck.eligible)
    reason += " The current model fails the required quality floor.";
  else if (!split.simpleRequests) reason += " No whole requests allocated to routing.";
  else if (!best)
    reason += " No eligible lower commercial tier has a cheaper standard cost.";

  // Stable ties favor the original deployment, then a single replacement over routing.
  let selected = retained;
  for (const option of [replacement, routed]) {
    if (
      option &&
      option.cost.total <= baseline.total &&
      (!selected || option.cost.total < selected.cost.total)
    )
      selected = option;
  }
  const plan = selected ?? {
    ...scenario("review", []),
    list: baseline,
    afterBatch: baseline,
    cost: baseline,
  };
  const count = plan.groups.reduce((sum, g) => sum + g.requests, 0);
  const batchCount = plan.groups.reduce(
    (sum, g) => sum + (g.service === "batch" ? g.requests : 0),
    0,
  );
  const reviewRequests = selected ? 0 : w.monthlyRequests;
  if (
    count + reviewRequests !== w.monthlyRequests ||
    batchCount > usage.delayableRequests
  )
    throw new Error("Invalid request allocation.");
  return {
    baseline,
    usage,
    current: describeModel(current, w, band, card),
    reviewRequests,
    scenarioMonthlyUsd: {
      retain: retained ? usd(retained.cost.total) : null,
      replace: replacement ? usd(replacement.cost.total) : null,
      route: best?.monthlyUsd ?? null,
    },
    plan,
    alternatives,
    eligibility: candidates.map((c) => c.check),
    routing: {
      simplePercent: split.simplePercent,
      simpleRequests: split.simpleRequests,
      complexRequests: w.monthlyRequests - split.simpleRequests,
      simpleDelayableRequests: split.simpleDelayable,
      reason,
      best,
    },
  };
}
