import type { AIModel, TaskType, Workload } from "@/types/domain";

import type { Policy } from "./usage";
import { wholeShare } from "./usage";

const pilots: Record<TaskType, { percent: number; rationale: string }> = {
  classification: {
    percent: 30,
    rationale: "Bounded labels and fields are relatively easy to check.",
  },
  summarisation: {
    percent: 20,
    rationale: "Use routine summaries first and review factual omissions.",
  },
  chat: {
    percent: 15,
    rationale: "Limit the pilot to routine turns because intent varies.",
  },
  rag: {
    percent: 10,
    rationale: "Only straightforward lookups limit the risk of unsupported answers.",
  },
  code: { percent: 10, rationale: "Limit the pilot to simple edits covered by tests." },
  agentic: {
    percent: 5,
    rationale: "Keep the pilot small because errors can propagate across steps.",
  },
};
const size = { flagship: 3, "mid-tier": 2, smallest: 1 };

export function routingSplit(w: Workload, delayable: number, policy: Policy) {
  const { percent: base, rationale } = pilots[w.task];
  const qualityFactor = { "frontier-only": 0.25, "good-enough": 0.5, cheapest: 1 }[
    w.qualityRequirement
  ];
  const simplePercent = policy.routingSimplePercent ?? base * qualityFactor;
  const simpleRequests = wholeShare(w.monthlyRequests, simplePercent);
  // Prefer retry-tolerant work for the pilot. No new batch permission is created.
  const simpleDelayable = Math.min(simpleRequests, delayable);
  const basis =
    policy.routingSimplePercent !== undefined
      ? "Configured pilot share"
      : `${rationale} Pilot share ${base}% × quality factor ${qualityFactor}`;
  return {
    simplePercent,
    simpleRequests,
    simpleDelayable,
    reason: `${basis}. Assume ${simpleRequests} simple and ${w.monthlyRequests - simpleRequests} complex requests, prioritizing delayable work for retry headroom. This split is hypothetical.`,
  };
}

export function isSmaller(model: AIModel, current: AIModel) {
  return size[model.tier] < size[current.tier];
}
