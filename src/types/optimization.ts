import type { AIModel, ModelId, ProviderId, QualityTier, Workload } from "./domain";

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
  "model-selection" | "routing" | "batch" | "prompt-caching" | "committed-capacity";
export type SavingsClass = "high" | "standard" | "limited" | "already-efficient";
export type Savings = { monthlyUsd: number; annualUsd: number; percent: number };
export type ModelSummary = {
  modelId: ModelId;
  providerId: ProviderId;
  name: string;
  officialId: string;
  quality: QualityTier;
  sources: AIModel["sources"];
  band: "standard" | "aboveThreshold" | "peak" | "offPeak";
  standardRates: { input: number; output: number };
};
export type Eligibility = {
  modelId: ModelId;
  quality: QualityTier;
  eligible: boolean;
  reasons: string[];
  warnings: string[];
};
export type ModelAlternative = ModelSummary & {
  monthlyCost: CostBreakdown;
  standardMonthlyUsd: number;
  standardSavings: Savings;
  groups: TrafficGroup[];
  savings: Savings;
  extraMonthlyUsd: number;
  rationale: string;
  tradeOffs: string[];
};
export type Decision = "applied" | "not-selected" | "unsupported" | "not-applicable";
export type TrafficGroup = {
  model: ModelSummary;
  role: "all" | "simple" | "complex";
  service: "immediate" | "batch";
  requests: number;
  monthlyCost: CostBreakdown;
  cache: {
    decision: Decision;
    repeatedTokens: number;
    cachedPrefixTokens: number;
    ordinaryTokensPerRequest: number;
    writes: number;
    reads: number;
    ttlMinutes: number | null;
    reason: string;
  };
};
export type Strategy = "retain" | "replace" | "route" | "review";
export type CalculationStep = {
  lever: OptimizationLever;
  beforeUsd: number;
  afterUsd: number;
  savingsUsd: number;
  increaseUsd: number;
};
export type Totals = {
  baseline: CostBreakdown;
  baselineAnnualUsd: number;
  recommended: CostBreakdown;
  optimizedMonthlyUsd: number;
  optimizedAnnualUsd: number;
  technicalSavings: Savings;
  savings: Savings;
  classification: SavingsClass;
  contributions: Record<OptimizationLever, number>;
  meterline: {
    fictional: true;
    discountPercent: number;
    eligibleMonthlyUsd: number;
    discountUsd: number;
  };
  assumptions: CalculationAssumption[];
  warnings: string[];
};
export type WorkloadOptimizationResult = Totals & {
  workload: Workload;
  usage: {
    monthlyInputTokens: number;
    monthlyOutputTokens: number;
    delayableRequests: number;
  };
  current: ModelSummary;
  strategy: Strategy;
  scenarioMonthlyUsd: Record<Exclude<Strategy, "review">, number | null>;
  reviewRequests: number;
  batchDecisions: { modelId: ModelId; decision: Decision; reason: string }[];
  groups: TrafficGroup[];
  eligibility: Eligibility[];
  alternatives: ModelAlternative[];
  routing: {
    simplePercent: number;
    simpleRequests: number;
    complexRequests: number;
    simpleDelayableRequests: number;
    reason: string;
    best: RoutingEstimate | null;
  };
  steps: CalculationStep[];
  explanations: string[];
  sources: string[];
};
export type RoutingEstimate = {
  model: ModelSummary;
  simpleMonthlyUsd: number;
  complexMonthlyUsd: number;
  monthlyUsd: number;
  savings: Savings;
  extraMonthlyUsd: number;
};
export type OptimizationReport = Totals & {
  catalogueVersion: CatalogueVersion;
  verifiedOn: string;
  currency: "USD";
  results: WorkloadOptimizationResult[];
};
