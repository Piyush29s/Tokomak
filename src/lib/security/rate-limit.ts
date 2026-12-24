import { createHmac } from "node:crypto";
import { isIP } from "node:net";

import { ApiError } from "@/lib/api";
import type { Rpc } from "@/lib/supabase/server";

const defaults = { intake: 5, reports: 5, report_reads: 60, leads: 3, optimize: 30 };
type Endpoint = keyof typeof defaults;
export function clientHash(
  request: Pick<Request, "headers">,
  env: NodeJS.ProcessEnv,
  scope: "" | "read:" = "",
) {
  const secret = env.RATE_LIMIT_HASH_SECRET;
  const ip = env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : null;
  // Development callers share one bucket. Never trust caller-supplied forwarding chains.
  const identity =
    env.NODE_ENV === "development" && !env.VERCEL ? "local" : ip && isIP(ip) ? ip : null;
  if (!identity || identity.includes("%") || !secret || secret.trim().length < 32)
    throw new ApiError("unavailable");
  // Canonicalize equivalent IPv6 spellings before assigning rate buckets.
  const canonical =
    isIP(identity) === 6
      ? new URL("http://[" + identity + "]/").hostname.slice(1, -1)
      : identity;
  return createHmac("sha256", secret)
    .update(scope + canonical)
    .digest("hex");
}

export async function rateLimit(
  request: Pick<Request, "headers">,
  endpoint: Endpoint,
  rpc: Rpc,
  env = process.env,
) {
  const raw = env["RATE_LIMIT_" + endpoint.toUpperCase()];
  const limit = raw === undefined ? defaults[endpoint] : Number(raw);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000)
    throw new ApiError("unavailable");
  const wait = await rpc("tokomak_limit", {
    // Keep the existing SQL endpoint and isolate read quotas from write quotas.
    p_endpoint: endpoint === "report_reads" ? "reports" : endpoint,
    p_hash: clientHash(request, env, endpoint === "report_reads" ? "read:" : ""),
    p_limit: limit,
  });
  if (wait === 0) return;
  if (typeof wait === "number" && Number.isInteger(wait) && wait > 0 && wait <= 60)
    throw new ApiError("rate", wait);
  throw new ApiError("unavailable");
}
