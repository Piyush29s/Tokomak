import type { AIModel, Workload } from "@/types/domain";
import type { Decision, TrafficGroup } from "@/types/optimization";

import { pricePool } from "./caching";
import { describeModel } from "./eligibility";
import { breakdown, sumCosts } from "./money";
import type { Policy } from "./usage";
import { listCost, resolveRates } from "./usage";

export function priceAllocation(
  w: Workload,
  model: AIModel,
  requests: number,
  delayable: number,
  role: TrafficGroup["role"],
  policy: Policy,
) {
  if (delayable < 0 || delayable > requests)
    throw new Error("Invalid delayable request allocation.");
  const { band, card } = resolveRates(model, w, policy);
  const summary = describeModel(model, w, band, card);
  const list = listCost(w, requests, card);
  function pool(count: number, service: TrafficGroup["service"]) {
    const { standard, cost, cache } = pricePool(w, count, card, service, policy);
    const group: TrafficGroup = {
      model: summary,
      role,
      service,
      requests: count,
      monthlyCost: breakdown(cost),
      cache,
    };
    return { standard, cost, group };
  }

  // The unsplit pool can outperform batching when splitting loses prefix reuse.
  const immediate = pool(requests, "immediate");
  const keep = (reason: string, decision: Decision) => ({
    decision,
    list,
    afterBatch: list,
    cost: immediate.cost,
    groups: [immediate.group],
    reason,
  });
  if (!delayable)
    return keep(
      "No whole requests in this allocation can wait 24 hours.",
      "not-applicable",
    );
  if (card.batch.status !== "available") return keep(card.batch.reason, "unsupported");
  const pools = [];
  if (requests > delayable) pools.push(pool(requests - delayable, "immediate"));
  pools.push(pool(delayable, "batch"));
  const cost = sumCosts(pools.map((p) => p.cost));
  if (cost.total >= immediate.cost.total)
    return keep(
      "Batch processing does not reduce the cost of the best synchronous plan.",
      "not-selected",
    );
  return {
    decision: "applied" as const,
    list,
    afterBatch: sumCosts(pools.map((p) => p.standard)),
    cost,
    groups: pools.map((p) => p.group),
    reason: `Batch ${delayable} delayable requests on ${summary.name}. Allow 24 hours and handle late or expired jobs.`,
  };
}
