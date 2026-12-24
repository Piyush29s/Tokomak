import "server-only";

import { z } from "zod";

import { type LeadInput, leadSchema, type MailStatus } from "@/features/leads/schema";
import { storeLead } from "@/features/leads/service";
import { findReport } from "@/features/reports/repository";
import type { SavedSnapshot } from "@/features/reports/snapshot";
import { reportUrl } from "@/features/reports/url";
import { ApiError, readJson, respond } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { database, type Rpc } from "@/lib/supabase/server";

import { mailer } from "./resend";

const admission = z.union([
  z.object({ status: z.literal("claimed"), id: z.uuidv4() }),
  z.object({ status: z.enum(["pending", "accepted", "unknown", "limited"]) }),
]);

async function dispatch(
  rpc: Rpc,
  env: NodeJS.ProcessEnv,
  lead: LeadInput,
  snapshot: SavedSnapshot,
): Promise<MailStatus> {
  const send = mailer(env);
  if (!send) return "unavailable";
  const url = reportUrl(snapshot.id, env);
  const claim = admission.parse(
    await rpc("tokomak_claim_email", { p_report: snapshot.id, p_email: lead.email }),
  );
  if (claim.status !== "claimed") return claim.status;
  const result = await send(lead.email, snapshot, url, claim.id);
  const recorded = await rpc("tokomak_finish_email", {
    p_id: claim.id,
    p_status: result.status,
    p_provider_id: result.status === "accepted" ? result.providerId : null,
  });
  if (recorded !== true) return "unknown";
  if (result.status === "failed" && result.testRestricted) return "test-restricted";
  return result.status;
}

export function requestEmail(
  request: Request,
  env = process.env,
  rpc: Rpc = database(env),
) {
  return respond(async () => {
    await rateLimit(request, "leads", rpc, env);
    const lead = leadSchema.parse(await readJson(request, 4096));
    if (lead.interestType !== "report-delivery") throw new ApiError("invalid");
    const snapshot = await findReport(rpc, lead.reportId);
    const contact = await storeLead(rpc, lead);
    // A partial success is meaningful. Never repeat a dispatch on an uncertain receipt.
    const email = await dispatch(rpc, env, lead, snapshot).catch(
      () => "unknown" as const,
    );
    return { ...contact, email };
  });
}
