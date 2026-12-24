import { z } from "zod";

import { intakeSchema } from "@/schemas/workload";

export const intakeLimits = {
  characters: 3000,
  bytes: 16384,
  workloads: 5,
  inputTokens: 16384,
  outputTokens: 4096,
  timeoutMs: 20000,
} as const;

export const requestSchema = z.strictObject({
  description: z.string().max(intakeLimits.characters).trim().min(1),
});

export const extractionSchema = z.strictObject({
  drafts: intakeSchema.refine((data) => data.workloads.length <= intakeLimits.workloads),
  summary: z.strictObject({
    inferred: z.int().nonnegative(),
    unresolved: z.int().nonnegative(),
  }),
  warnings: z.array(z.string().min(1).max(300)).max(intakeLimits.workloads),
});
export type Extraction = z.infer<typeof extractionSchema>;

export const failures = {
  invalid: [400, "Enter a workload description in the expected format."],
  size: [
    413,
    "The description is too long for this service. Shorten it or split the workloads.",
  ],
  disabled: [503, "AI intake is disabled. Manual configuration is available."],
  unavailable: [
    503,
    "AI extraction is currently unavailable. Try again later or continue manually.",
  ],
  rate: [429, "Too many extraction requests. Wait a minute before trying again."],
  budget: [
    429,
    "The daily AI budget has no room for this request. Continue manually or try another day.",
  ],
  empty: [
    422,
    "No workloads were identified. Describe a task and its usage, then try again.",
  ],
  output: [
    502,
    "The extraction could not be validated. Try a shorter, more specific description.",
  ],
  timeout: [504, "Extraction timed out. Try again or continue manually."],
  internal: [500, "Extraction failed. Your manual workloads are unchanged."],
} as const;

export class IntakeError extends Error {
  constructor(
    readonly code: keyof typeof failures,
    readonly retryAfter?: number,
  ) {
    super(failures[code][1]);
  }
}
