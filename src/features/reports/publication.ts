import { post } from "@/lib/post";
import type { OptimizationReport } from "@/types/optimization";

import { type PublishedReport, publishedReport } from "./schema";

// Owned by a single results view. Unmounting to edit discards the request key.
export function publicationSession(report: OptimizationReport) {
  let key: string | undefined;
  let saved: PublishedReport | undefined;
  let pending: Promise<PublishedReport> | undefined;
  return (signal: AbortSignal) => {
    if (saved) return Promise.resolve(saved);
    if (pending) return pending;
    key ??= crypto.randomUUID();
    pending = post(
      "/api/reports",
      {
        workloads: report.results.map(({ workload }, i) => ({
          ...workload,
          id: "line-" + (i + 1),
          name: undefined,
        })),
        catalogueVersion: report.catalogueVersion,
        requestId: key,
        confirmShare: true,
      },
      publishedReport,
      signal,
    )
      .then((record) => {
        if (record.catalogueVersion !== report.catalogueVersion)
          throw new Error("Refresh and recalculate before sharing.");
        saved = record;
        return record;
      })
      .finally(() => {
        pending = undefined;
      });
    return pending;
  };
}
