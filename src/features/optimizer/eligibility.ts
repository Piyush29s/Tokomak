import { acceptableTiers, qualityLabels, taskLabels } from "@/data/taxonomy";
import { tokenLimitIssues } from "@/schemas/workload";
import type { AIModel, RateCard, Workload } from "@/types/domain";
import type { Eligibility, ModelSummary } from "@/types/optimization";

export function assessEligibility(w: Workload, model: AIModel): Eligibility {
  const quality = model.quality[w.task];
  const reasons: string[] = [];
  const warnings: string[] = [];
  if (model.availability !== "available") reasons.push("Deployment unavailable.");
  if (quality === "unsupported") reasons.push("Insufficient task evidence.");
  else if (!acceptableTiers[w.qualityRequirement].includes(quality))
    reasons.push(`The ${quality} rating fails “${qualityLabels[w.qualityRequirement]}”.`);
  for (const issue of tokenLimitIssues(
    model,
    w.averageInputTokens,
    w.averageOutputTokens,
  ))
    reasons.push(issue.message);
  if (model.maxOutputTokens === null && w.averageOutputTokens > 0)
    warnings.push(
      `${model.name} has no separate verified output cap. Confirm the required output length.`,
    );
  if (model.defaultOutputTokens && w.averageOutputTokens > model.defaultOutputTokens)
    warnings.push(
      `${model.name} requires a long-output configuration above ${model.defaultOutputTokens} tokens.`,
    );
  const eligible = reasons.length === 0;
  if (eligible)
    reasons.push(
      `${quality} for ${taskLabels[w.task]}. Meets the requested quality floor and published token limits.`,
    );
  return { modelId: model.id, quality, eligible, reasons, warnings };
}

export function describeModel(
  model: AIModel,
  w: Workload,
  band: ModelSummary["band"],
  card: RateCard,
): ModelSummary {
  return {
    modelId: model.id,
    providerId: model.providerId,
    name: model.name,
    officialId: model.officialId,
    quality: model.quality[w.task],
    sources: model.sources,
    band,
    standardRates: { input: card.input, output: card.output },
  };
}
