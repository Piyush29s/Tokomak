import type { ModelId, Workload } from "./domain";

export type CatalogueVersion = string;
export type CalculationAssumption = {
  description: string;
  requiresConfirmation: boolean;
};
export type CostBreakdown = {
  inputUsd: number;
  outputUsd: number;
  cacheReadUsd: number;
  cacheWriteUsd: number;
  cacheStorageUsd: number;
  totalUsd: number;
};
export type OptimizationLever =
  "model-selection" | "prompt-caching" | "batch" | "routing" | "committed-capacity";
export type ModelAlternative = {
  modelId: ModelId;
  monthlyCost: CostBreakdown;
  rationale: string;
};
export type WorkloadOptimizationResult = {
  workload: Workload;
  baseline: CostBreakdown;
  recommended: CostBreakdown;
  alternatives: readonly ModelAlternative[];
  levers: readonly OptimizationLever[];
  assumptions: readonly CalculationAssumption[];
};
export type OptimizationReport = {
  catalogueVersion: CatalogueVersion;
  results: readonly WorkloadOptimizationResult[];
  baseline: CostBreakdown;
  recommended: CostBreakdown;
  assumptions: readonly CalculationAssumption[];
};
