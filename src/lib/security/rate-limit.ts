import { createHmac } from "node:crypto";
import { isIP } from "node:net";

import { ApiError } from "@/lib/api";
import type { Rpc } from "@/lib/supabase/server";

const defaults = { intake: 5, reports: 5, leads: 3, optimize: 30 };
type Endpoint = keyof typeof defaults;
export function clientHash(request: Request, env: NodeJS.ProcessEnv) {
  const secret = env.RATE_LIMIT_HASH_SECRET;
  const ip = env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : null;
  // Development callers share one bucket. Never trust caller-supplied forwarding chains.
  const identity =
    env.NODE_ENV === "development" && !env.VERCEL ? "local" : ip && isIP(ip) ? ip : null;
  if (!identity || !secret || secret.trim().length < 32)
    throw new ApiError("unavailable");
  return createHmac("sha256", secret).update(identity).digest("hex");
}

export async function rateLimit(
  request: Request,
  endpoint: Endpoint,
  rpc: Rpc,
  env = process.env,
) {
  const raw = env["RATE_LIMIT_" + endpoint.toUpperCase()];
  const limit = raw === undefined ? defaults[endpoint] : Number(raw);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000)
    throw new ApiError("unavailable");
  const wait = await rpc("tokomak_limit", {
    p_endpoint: endpoint,
    p_hash: clientHash(request, env),
    p_limit: limit,
  });
  if (wait === 0) return;
  if (typeof wait === "number" && Number.isInteger(wait) && wait > 0 && wait <= 60)
    throw new ApiError("rate", wait);
  throw new ApiError("unavailable");
}
