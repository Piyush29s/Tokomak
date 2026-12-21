import { z } from "zod";

import { catalogue } from "@/data/catalogue";
import { getModelById, isModelSupported } from "@/lib/catalogue";
import type { AIModel } from "@/types/domain";

import { providerIdSchema, qualityRequirementSchema, taskTypeSchema } from "./catalogue";

export const limits = {
  submissionBytes: 65_536,
  workloads: 50,
  monthlyRequests: 1_000_000_000,
  tokensPerRequest: 2_000_000,
  nameLength: 100,
  idLength: 64,
  noteLength: 300,
} as const;

export const modelIdSchema = z
  .enum(
    catalogue.models.map((model) => model.id),
    {
      error: "Choose a model from the supported catalogue.",
    },
  )
  .refine(isModelSupported, "Choose a currently available model.");

const id = z
  .string()
  .max(limits.idLength)
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Use letters, digits, underscores or hyphens for a workload ID.",
  );
const tokenCount = z
  .int({ error: "Enter a finite whole token count." })
  .min(0, "Tokens cannot be negative.")
  .max(limits.tokensPerRequest);
const percentage = z
  .number({ error: "Enter a numeric percentage." })
  .min(0, "Percentage must be at least 0.")
  .max(100, "Percentage cannot exceed 100.");

const fields = z.strictObject({
  name: z
    .string()
    .max(limits.nameLength)
    .trim()
    .min(1, "Provide a workload name or omit it.")
    .optional(),
  providerId: providerIdSchema,
  modelId: modelIdSchema,
  monthlyRequests: z
    .int({ error: "Enter a whole monthly request count." })
    .min(0, "Requests cannot be negative.")
    .max(limits.monthlyRequests),
  averageInputTokens: tokenCount,
  averageOutputTokens: tokenCount,
  task: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPercent: percentage,
  delayable24hPercent: percentage,
});

function checkModel(values: Partial<z.infer<typeof fields>>, ctx: z.RefinementCtx) {
  const {
    providerId,
    modelId,
    averageInputTokens: input,
    averageOutputTokens: output,
  } = values;
  if (!modelId) return;
  const model = getModelById(modelId);
  if (!model) return;
  const issue = (key: keyof typeof values, message: string) =>
    ctx.addIssue({ code: "custom", path: [key], message });
  if (providerId && providerId !== model.providerId)
    issue(
      "modelId",
      `Select a model served by ${providerId} or change the provider to ${model.providerId}.`,
    );
  for (const failure of tokenLimitIssues(model, input, output))
    issue(failure.key, failure.message);
}

export function tokenLimitIssues(model: AIModel, input?: number, output?: number) {
  type Failure = { key: "averageInputTokens" | "averageOutputTokens"; message: string };
  const failures: Failure[] = [];
  const issue = (key: Failure["key"], message: string) => failures.push({ key, message });
  const inputLimit = model.maxInputTokens ?? model.contextWindow;
  if (input !== undefined && input > inputLimit)
    issue("averageInputTokens", `${model.name} allows up to ${inputLimit} input tokens.`);
  if (
    output !== undefined &&
    model.maxOutputTokens !== null &&
    output > model.maxOutputTokens
  )
    issue(
      "averageOutputTokens",
      `${model.name} allows up to ${model.maxOutputTokens} output tokens.`,
    );
  if (
    model.contextScope === "combined" &&
    (input ?? 0) + (output ?? 0) > model.contextWindow
  )
    issue(
      "averageOutputTokens",
      `Input and output together must fit ${model.name}'s ${model.contextWindow}-token context.`,
    );
  return failures;
}

export const workloadSchema = fields.extend({ id }).superRefine(checkModel);

function uniqueIds(lines: { id: string }[], ctx: z.RefinementCtx) {
  const seen = new Set<string>();
  lines.forEach((line, index) => {
    if (seen.has(line.id))
      ctx.addIssue({
        code: "custom",
        path: [index, "id"],
        message: "Give each workload a unique ID.",
      });
    seen.add(line.id);
  });
}

function checkSize(submission: { workloads: unknown[] }, ctx: z.RefinementCtx) {
  if (
    new TextEncoder().encode(JSON.stringify(submission)).byteLength >
    limits.submissionBytes
  )
    ctx.addIssue({
      code: "custom",
      message:
        "Keep the submission under 64 KiB. Shorten notes or split the workload list.",
    });
}

export const submissionSchema = z
  .strictObject({
    workloads: z
      .array(workloadSchema)
      .min(1, "Add at least one workload.")
      .max(limits.workloads)
      .superRefine(uniqueIds),
  })
  .superRefine(checkSize);

// Manual drafts may omit unfinished fields. Any supplied value still has to be valid.
export const manualDraftSchema = z
  .strictObject({
    version: z.literal(1),
    workloads: z
      .array(fields.partial().extend({ id }).superRefine(checkModel))
      .min(1)
      .max(limits.workloads)
      .superRefine(uniqueIds),
  })
  .superRefine(checkSize);

const note = z.string().max(limits.noteLength).trim().min(1);
const provenance = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("explicit") }),
  z.strictObject({ status: z.literal("inferred"), reason: note }),
  z.strictObject({ status: z.literal("missing") }),
  z.strictObject({ status: z.literal("unresolved"), reason: note }),
  z.strictObject({
    status: z.literal("assumption"),
    reason: note,
    requiresConfirmation: z.literal(true),
  }),
]);

// Missing values stay absent. A complete draft still needs review and submission parsing.
const fieldNames = fields.keyof();
export const intakeLineSchema = z
  .strictObject({
    id,
    values: fields.partial().superRefine(checkModel),
    metadata: z.partialRecord(fieldNames, provenance),
  })
  .superRefine(({ values, metadata }, ctx) => {
    for (const key of fieldNames.options) {
      const status = metadata[key]?.status;
      const present = values[key] !== undefined;
      if (key === "name" && !present && !status) continue;
      if (!status)
        ctx.addIssue({
          code: "custom",
          path: ["metadata", key],
          message: "Identify the source of this field or mark it missing.",
        });
      else if (present === (status === "missing" || status === "unresolved"))
        ctx.addIssue({
          code: "custom",
          path: ["values", key],
          message: "Supply a value only for explicit, inferred or assumed fields.",
        });
    }
  });

export const intakeSchema = z
  .strictObject({
    workloads: z
      .array(intakeLineSchema)
      .min(1)
      .max(limits.workloads)
      .superRefine(uniqueIds),
  })
  .superRefine(checkSize);
