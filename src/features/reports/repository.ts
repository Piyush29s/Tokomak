import { ApiError } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import type { Rpc } from "@/lib/supabase/server";
import type { OptimizationReport } from "@/types/optimization";

import { reportMetadata } from "./schema";
import { publicSnapshot, snapshotV1 } from "./snapshot";

export async function saveReport(
  rpc: Rpc,
  requestId: string,
  report: OptimizationReport,
) {
  const result = snapshotV1.safeParse(report);
  if (!result.success) throw new ApiError("internal");
  const row = await rpc("tokomak_save", {
    p_request: requestId,
    p_workloads: result.data.results.map((line) => line.workload),
    p_result: result.data,
    p_catalogue: report.catalogueVersion,
    p_method: "optimizer-v1",
  });
  if (row && typeof row === "object" && "conflict" in row && row.conflict === true)
    throw new ApiError("conflict");
  const saved = reportMetadata.safeParse(row);
  if (!saved.success || saved.data.catalogueVersion !== report.catalogueVersion)
    throw new ApiError("unavailable");
  return saved.data;
}

export async function findReport(rpc: Rpc, id: string) {
  const row = await rpc("tokomak_report", { p_id: id });
  if (row === null) throw new ApiError("missing");
  if (typeof row === "object" && "schemaVersion" in row && row.schemaVersion !== 1)
    throw new ApiError("unsupported");
  const parsed = publicSnapshot.safeParse(row);
  if (!parsed.success || parsed.data.id !== id.toLowerCase())
    throw new ApiError("corrupt");
  return parsed.data;
}

export async function readPublicReport(
  id: string,
  request: Pick<Request, "headers">,
  rpc: Rpc,
  env: NodeJS.ProcessEnv,
) {
  await rateLimit(request, "report_reads", rpc, env);
  return findReport(rpc, id);
}
