import { ApiError, readJson, respond } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { database, type Rpc } from "@/lib/supabase/server";

import { type LeadInput, leadSchema } from "./schema";

export async function storeLead(rpc: Rpc, line: LeadInput) {
  const result = await rpc("tokomak_lead", {
    p_report: line.reportId,
    p_email: line.email,
    p_company: line.companyName ?? null,
    p_role: line.role ?? null,
    p_band: line.spendBand ?? null,
    p_interest: line.interestType,
    p_consent: line.marketingConsent,
  });
  if (result === "missing") throw new ApiError("missing");
  if (result !== "stored" && result !== "duplicate") throw new ApiError("unavailable");
  return { stored: result === "stored", duplicate: result === "duplicate" };
}

export function createLead(
  request: Request,
  env = process.env,
  rpc: Rpc = database(env),
) {
  return respond(async () => {
    await rateLimit(request, "leads", rpc, env);
    return storeLead(rpc, leadSchema.parse(await readJson(request, 4096)));
  });
}
