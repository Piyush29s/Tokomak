import { manualDraftSchema } from "@/schemas/workload";

import type { Draft } from "./drafts";
import { createDraft, draftValues } from "./drafts";

export const draftKey = "tokomak.manual";
export type StorageStatus = "empty" | "saved" | "invalid" | "unavailable" | "editing";

export function restoreDrafts(): { rows: Draft[]; status: StorageStatus } {
  const fallback = [createDraft("initial")];
  let stored;
  try {
    stored = window.localStorage.getItem(draftKey);
  } catch {
    return { rows: fallback, status: "unavailable" };
  }
  if (stored === null) return { rows: fallback, status: "empty" };
  try {
    const { workloads } = manualDraftSchema.parse(JSON.parse(stored));
    return { rows: workloads.map((row) => createDraft(row.id, row)), status: "saved" };
  } catch {
    return { rows: fallback, status: "invalid" };
  }
}

export function saveDrafts(rows: Draft[]): StorageStatus {
  try {
    if (!rows.length) {
      window.localStorage.removeItem(draftKey);
      return "empty";
    }
    const result = manualDraftSchema.safeParse({
      version: 1,
      workloads: rows.map(draftValues),
    });
    if (!result.success) return "editing";
    window.localStorage.setItem(draftKey, JSON.stringify(result.data));
    return "saved";
  } catch {
    return "unavailable";
  }
}
