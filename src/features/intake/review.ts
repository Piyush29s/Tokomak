import {
  createDraft,
  type Draft,
  type Field,
  validateDrafts,
} from "@/features/workload/drafts";
import { limits } from "@/schemas/workload";
import type { IntakeLine } from "@/types/domain";

export function reviewDraft({ id, values }: IntakeLine): Draft {
  return {
    ...createDraft(id, values),
    repeatedPrefixPercent: values.repeatedPrefixPercent?.toString() ?? "",
    delayable24hPercent: values.delayable24hPercent?.toString() ?? "",
  };
}

export function provenance(line: IntakeLine, row: Draft, key: Field, confirmed: boolean) {
  const source = line.metadata[key];
  if (!source || source.status === "explicit") return;
  if (row[key] !== String(line.values[key] ?? "")) return;
  if (source.status === "inferred" || source.status === "assumption")
    return {
      label: confirmed ? "Confirmed estimate" : "Inferred",
      reason: source.reason,
    };
  if (!confirmed && key !== "name")
    return {
      label: "Unresolved",
      reason: source.status === "unresolved" ? source.reason : "Enter a value.",
    };
}

export function hasConfiguration(rows: Draft[]) {
  if (rows.length !== 1) return !!rows.length;
  const blank = createDraft(rows[0].id);
  return (Object.keys(blank) as (keyof Draft)[]).some((k) => rows[0][k] !== blank[k]);
}

export function applyReview(
  current: Draft[],
  incoming: Draft[],
  mode: "append" | "replace",
) {
  if (!validateDrafts(incoming).submission) return;
  const rows = mode === "append" ? [...current, ...incoming] : incoming;
  if (
    rows.length > limits.workloads ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    return;
  return rows;
}
