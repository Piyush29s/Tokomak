import type { RateCard, Workload } from "@/types/domain";
import type { Decision, TrafficGroup } from "@/types/optimization";

import { charge, charges } from "./money";
import type { Policy } from "./usage";
import { listCost, wholeShare } from "./usage";

export function pricePool(
  w: Workload,
  requests: number,
  card: RateCard,
  service: TrafficGroup["service"],
  policy: Policy,
) {
  if (service === "batch" && card.batch.status !== "available")
    throw new Error("Cannot price an unavailable batch.");
  const batch =
    service === "batch" && card.batch.status === "available" ? card.batch : null;
  const rate = batch ?? card;
  const standard = listCost(w, requests, rate);
  const input = w.averageInputTokens;
  const repeatedTokens = wholeShare(input, w.repeatedPrefixPercent);
  function skip(reason: string, decision: Decision = "not-applicable") {
    return {
      standard,
      cost: standard,
      cache: {
        decision,
        repeatedTokens,
        cachedPrefixTokens: 0,
        ordinaryTokensPerRequest: input,
        writes: 0,
        reads: 0,
        ttlMinutes: null,
        reason,
      },
    };
  }

  const rule = card.cache;
  if (!repeatedTokens) return skip("No whole repeated input tokens.");
  if (rule.status !== "available") return skip(rule.reason, "unsupported");
  const prices = batch ? batch.cache : rule;
  if (typeof prices === "string")
    return skip(`Combined batch and cache pricing is ${prices}.`, "unsupported");
  if (rule.minPrefixTokens === null)
    return skip(`No verified cache minimum. ${rule.eligibility}`, "unsupported");
  const block = rule.blockTokens ?? 1;
  const prefix = Math.floor(repeatedTokens / block) * block;
  if (prefix < rule.minPrefixTokens)
    return skip(`Only ${prefix} eligible tokens. Minimum is ${rule.minPrefixTokens}.`);

  // Each model/service pool pays for its own cold start, including a partial last cycle.
  const writes = Math.ceil(requests / policy.requestsPerCacheWrite);
  const reads = requests - writes;
  if (!reads) return skip("No reuse after cache creation in this traffic group.");
  const write =
    prices.writes === "input-rate"
      ? null
      : prices.writes.reduce((a, b) => (a.ttlMinutes <= b.ttlMinutes ? a : b));
  const ttlMinutes = write?.ttlMinutes ?? null;
  const cost = charges(
    charge((input - prefix) * requests, rate.input),
    standard.output,
    charge(prefix * reads, prices.read),
    charge(prefix * writes, write?.price ?? rate.input),
    rule.storagePerMillionTokenHours === undefined
      ? 0n
      : charge(prefix * writes, rule.storagePerMillionTokenHours),
  );
  if (cost.total >= standard.total)
    return skip(
      "Cache reads do not offset creation and any storage charges.",
      "not-selected",
    );
  const retention =
    ttlMinutes === null ? "before eviction" : `within ${ttlMinutes} minutes`;
  return {
    standard,
    cost,
    cache: {
      decision: "applied" as const,
      repeatedTokens,
      cachedPrefixTokens: prefix,
      ordinaryTokensPerRequest: input - prefix,
      writes,
      reads,
      ttlMinutes,
      reason: `${prefix} tokens meet the ${rule.minPrefixTokens}-token minimum. Assume ${reads} reads after ${writes} creations, with reuse ${retention}. ${rule.eligibility}`,
    },
  };
}
