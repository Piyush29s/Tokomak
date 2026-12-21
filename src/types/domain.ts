import type { z } from "zod";

import type { catalogue } from "@/data/catalogue";
import type {
  modelSchema,
  providerIdSchema,
  providerSchema,
  qualityRequirementSchema,
  qualityTierSchema,
  taskTypeSchema,
} from "@/schemas/catalogue";
import type { modelPricingSchema, rateCardSchema } from "@/schemas/pricing";
import type {
  intakeLineSchema,
  intakeSchema,
  submissionSchema,
  workloadSchema,
} from "@/schemas/workload";

export type ProviderId = z.infer<typeof providerIdSchema>;
export type Provider = z.infer<typeof providerSchema>;
export type TaskType = z.infer<typeof taskTypeSchema>;
export type QualityRequirement = z.infer<typeof qualityRequirementSchema>;
export type QualityTier = z.infer<typeof qualityTierSchema>;
export type ModelPricing = z.infer<typeof modelPricingSchema>;
export type RateCard = z.infer<typeof rateCardSchema>;
export type ModelEntry = z.infer<typeof modelSchema>;
export type ModelId = (typeof catalogue.models)[number]["id"];
export type AIModel = Readonly<ModelEntry & { id: ModelId }>;
export type Workload = z.infer<typeof workloadSchema>;
export type WorkloadSubmission = z.infer<typeof submissionSchema>;
export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeMetadata = IntakeLine["metadata"];
export type IntakeOutput = z.infer<typeof intakeSchema>;
