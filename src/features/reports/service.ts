import { z } from "zod";

import { catalogue } from "@/data/catalogue";
import { generateOptimizationReport } from "@/features/optimizer";
import { ApiError, readJson, respond } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { database, type Rpc } from "@/lib/supabase/server";
import { limits, submissionSchema } from "@/schemas/workload";

import { readPublicReport, saveReport } from "./repository";
import { createReportSchema } from "./schema";
import { reportLinkBuilder } from "./url";

export function optimize(request: Request, env = process.env, rpc: Rpc = database(env)) {
  return respond(async () => {
    const body = await readJson(request, limits.submissionBytes);
    // Standalone calculation remains available without any database configuration.
    if (env.SUPABASE_URL || env.SUPABASE_SECRET_KEY || env.RATE_LIMIT_HASH_SECRET)
      await rateLimit(request, "optimize", rpc, env);
    return generateOptimizationReport(submissionSchema.parse(body));
  });
}

export function createReport(
  request: Request,
  env = process.env,
  rpc: Rpc = database(env),
) {
  return respond(async () => {
    const body = await readJson(request, limits.submissionBytes);
    await rateLimit(request, "reports", rpc, env);
    const input = createReportSchema.parse(body);
    if (input.catalogueVersion !== catalogue.version) throw new ApiError("version");
    const workloads = input.workloads.map((w, index) => ({
      ...w,
      id: "line-" + (index + 1),
      name: undefined,
    }));
    // Reject an invalid deployment origin before committing the snapshot.
    const reportUrl = reportLinkBuilder(env);
    const record = await saveReport(
      rpc,
      input.requestId,
      generateOptimizationReport({ workloads }),
    );
    return { ...record, url: reportUrl(record.id) };
  });
}
export function getReport(
  id: string,
  request: Request,
  env = process.env,
  rpc: Rpc = database(env),
) {
  return respond(() => readPublicReport(z.uuidv4().parse(id), request, rpc, env));
}
