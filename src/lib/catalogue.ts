import { catalogue } from "@/data/catalogue";
import { acceptableTiers, taskLabels } from "@/data/taxonomy";
import { getRateCards } from "@/lib/rate-cards";
import type {
  AIModel,
  ModelId,
  ModelPricing,
  Provider,
  QualityRequirement,
  QualityTier,
  TaskType,
} from "@/types/domain";

const models: readonly AIModel[] = catalogue.models;
const providers: readonly Readonly<Provider>[] = catalogue.providers;

export function getAllProviders() {
  return providers;
}

export function getProviderById(id: string) {
  return providers.find((provider) => provider.id === id);
}

export function getAllModels() {
  return models;
}

export function getModelById(id: string) {
  return models.find((model) => model.id === id);
}

export function isModelSupported(id: string): id is ModelId {
  return getModelById(id)?.availability === "available";
}

export function validateProviderModelCombination(providerId: string, modelId: string) {
  const model = getModelById(modelId);
  return model?.availability === "available" && model.providerId === providerId;
}

export function getModelsByProvider(providerId: string) {
  return models.filter(
    (model) => model.availability === "available" && model.providerId === providerId,
  );
}

export function getSupportedTasks(modelId: string) {
  const model = getModelById(modelId);
  if (model?.availability !== "available") return [];
  return (Object.keys(taskLabels) as TaskType[]).filter(
    (task) => model.quality[task] !== "unsupported",
  );
}

export function getModelsByTask(
  task: TaskType,
  requirement: QualityRequirement = "cheapest",
) {
  return models.filter(
    (model) =>
      model.availability === "available" &&
      acceptableTiers[requirement].includes(model.quality[task]),
  );
}

export function getModelsByQualityTier(task: TaskType, tier: QualityTier) {
  return models.filter(
    (model) => model.availability === "available" && model.quality[task] === tier,
  );
}

export function getModelPricing(id: string): ModelPricing | undefined {
  return getModelById(id)?.pricing;
}

// A capability requires a verified rate in every band. This does not imply a cache hit.
function hasRates(id: string, feature: "cache" | "batch") {
  const pricing = getModelPricing(id);
  if (!pricing || !isModelSupported(id)) return false;
  return getRateCards(pricing).every((rates) => rates[feature].status === "available");
}

export function supportsPromptCaching(id: string) {
  return hasRates(id, "cache");
}

export function supportsBatchProcessing(id: string) {
  return hasRates(id, "batch");
}
