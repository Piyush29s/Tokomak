import { getModelById } from "@/lib/catalogue";
import { limits, submissionSchema } from "@/schemas/workload";
import type { Workload } from "@/types/domain";

// Keep editable strings so clearing a count cannot turn it into zero.
export type Draft = Record<keyof Workload, string>;
export type Field = Exclude<keyof Draft, "id">;
export type Errors = Partial<Record<Field, string>>;

export function createDraft(id: string, data?: Partial<Workload>): Draft {
  return {
    id,
    name: data?.name ?? "",
    providerId: data?.providerId ?? "",
    modelId: data?.modelId ?? "",
    task: data?.task ?? "",
    qualityRequirement: data?.qualityRequirement ?? "",
    monthlyRequests: data?.monthlyRequests?.toString() ?? "",
    averageInputTokens: data?.averageInputTokens?.toString() ?? "",
    averageOutputTokens: data?.averageOutputTokens?.toString() ?? "",
    // Default only new manual rows. Missing fields on restored or extracted rows stay blank.
    repeatedPrefixPercent: data ? (data.repeatedPrefixPercent?.toString() ?? "") : "0",
    delayable24hPercent: data ? (data.delayable24hPercent?.toString() ?? "") : "0",
  };
}

export function appendDraft(rows: Draft[], id: string, copy?: Draft) {
  if (rows.length >= limits.workloads || rows.some((row) => row.id === id)) return rows;
  return [...rows, copy ? { ...copy, id } : createDraft(id)];
}

export function updateDraft(rows: Draft[], id: string, key: Field, value: string) {
  return rows.map((row) => {
    if (row.id !== id) return row;
    const next = { ...row, [key]: value };
    if (key === "providerId" && getModelById(row.modelId)?.providerId !== value)
      next.modelId = "";
    return next;
  });
}

export function removeDraft(rows: Draft[], id: string) {
  return rows.filter((row) => row.id !== id);
}

function numeric(value: string) {
  if (value === "") return undefined;
  // Explicit decimal parsing keeps blank, malformed and non-finite values separate.
  return /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN;
}

export function draftValues(draft: Draft) {
  return {
    id: draft.id,
    name: draft.name || undefined,
    providerId: draft.providerId || undefined,
    modelId: draft.modelId || undefined,
    task: draft.task || undefined,
    qualityRequirement: draft.qualityRequirement || undefined,
    monthlyRequests: numeric(draft.monthlyRequests),
    averageInputTokens: numeric(draft.averageInputTokens),
    averageOutputTokens: numeric(draft.averageOutputTokens),
    repeatedPrefixPercent: numeric(draft.repeatedPrefixPercent),
    delayable24hPercent: numeric(draft.delayable24hPercent),
  };
}

export function validateDrafts(rows: Draft[]) {
  const parsed = submissionSchema.safeParse({ workloads: rows.map(draftValues) });
  const errors = new Map<string, Errors>();
  let message = "";
  for (const issue of parsed.error?.issues ?? []) {
    const [, index, field] = issue.path;
    if (typeof index !== "number" || typeof field !== "string" || field === "id") {
      message ||= issue.message;
      continue;
    }
    const row = rows[index];
    const fields = errors.get(row.id) ?? {};
    fields[field as Field] ??= issue.message;
    errors.set(row.id, fields);
  }
  return { submission: parsed.data, errors, message };
}
