import type { RawLine } from "@/features/intake/prompt";

export const description =
  "Support chat uses OpenAI gpt-6.3-astra for 40,000 chats per month with 1,200 input and 250 output tokens. Good enough is fine. 40% shared prefix and 0% delayable. A GPT-class nightly job classifies 700 tickets per week.";

export const explicit = <T>(value: T, note = String(value)) => ({
  value,
  note,
  basis: "explicit" as const,
});
export const support: RawLine = {
  name: explicit("Support"),
  providerId: "OpenAI",
  modelId: "gpt-6.3-astra",
  monthlyRequests: explicit(40000, "40,000"),
  period: "month",
  averageInputTokens: explicit(1200, "1,200"),
  averageOutputTokens: explicit(250),
  task: explicit("chat"),
  qualityRequirement: explicit("good-enough", "Good enough is fine"),
  repeatedPrefixPercent: explicit(40, "40%"),
  delayable24hPercent: explicit(0, "0%"),
};
export const tickets: RawLine = {
  name: {
    value: "Ticket classifier",
    basis: "inferred",
    note: "Named for the nightly job.",
  },
  providerId: null,
  modelId: "GPT-class",
  monthlyRequests: explicit(700),
  period: "week",
  averageInputTokens: null,
  averageOutputTokens: null,
  task: {
    value: "classification",
    basis: "inferred",
    note: "The job classifies tickets.",
  },
  qualityRequirement: null,
  repeatedPrefixPercent: null,
  delayable24hPercent: null,
};
