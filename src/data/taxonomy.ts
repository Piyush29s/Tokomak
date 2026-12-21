import type { QualityRequirement, QualityTier, TaskType } from "@/types/domain";

export const taskLabels = {
  chat: "Chat",
  classification: "Classification and extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG and question answering",
  agentic: "Agentic and multi-step workflows",
} as const satisfies Record<TaskType, string>;

export const qualityLabels = {
  "frontier-only": "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
} as const satisfies Record<QualityRequirement, string>;

export const acceptableTiers: Readonly<
  Record<QualityRequirement, readonly QualityTier[]>
> = {
  "frontier-only": ["frontier"],
  "good-enough": ["frontier", "standard"],
  cheapest: ["frontier", "standard", "economy"],
};
