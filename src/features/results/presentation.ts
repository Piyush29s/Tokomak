import type { DashboardReport } from "@/features/reports/snapshot";
import { getProviderById } from "@/lib/catalogue";
import type { Decision, OptimizationLever, Strategy } from "@/types/optimization";

export type WorkloadOptimizationResult = DashboardReport["results"][number];
export type ModelSummary = WorkloadOptimizationResult["current"];
export const strategies: Record<Strategy, string> = {
  retain: "Keep current model",
  replace: "Replace model",
  route: "Split traffic",
  review: "Review required",
};
export const decisions: Record<Decision, string> = {
  applied: "Applied",
  "not-selected": "Evaluated, not selected",
  unsupported: "Unsupported or unverified",
  "not-applicable": "Not applicable",
};
export const leverNames: Record<OptimizationLever, string> = {
  "model-selection": "Model replacement",
  routing: "Intelligent routing",
  batch: "Batch processing",
  "prompt-caching": "Prompt caching",
  "committed-capacity": "Meterline (fictional)",
};
export const technicalLevers = [
  "model-selection",
  "batch",
  "prompt-caching",
  "routing",
] as const;

export function provider(model: ModelSummary) {
  return getProviderById(model.providerId)?.name ?? model.providerId;
}

export function selectedModels(row: WorkloadOptimizationResult) {
  return Array.from(
    new Map(row.groups.map((group) => [group.model.modelId, group.model])).values(),
  );
}

export function recommendation(row: WorkloadOptimizationResult) {
  if (row.strategy === "review") return "No qualifying plan within budget";
  if (row.strategy === "retain") return "Keep " + row.current.name;
  const names = selectedModels(row).map((model) => model.name);
  return row.strategy === "route"
    ? "Split between " + names.join(" and ")
    : "Switch to " + names[0];
}

export function chartScale(value: number, maximum: number) {
  return maximum > 0 ? (value / maximum) * 100 + "%" : "0%";
}
