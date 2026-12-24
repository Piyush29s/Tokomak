import { randomUUID } from "node:crypto";

import { z } from "zod";

import { ApiError } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { database, type Rpc } from "@/lib/supabase/server";

import { IntakeError } from "./contract";

export interface SpendingGuard {
  reserve(
    worstMicros: number,
    dailyMicros: number,
  ): Promise<{
    settle: (actualMicros: number) => Promise<void>;
    uncertain: () => Promise<void>;
    release: () => Promise<void>;
  }>;
}

export function deploymentGuard(
  request: Request,
  env: NodeJS.ProcessEnv,
  rpc: Rpc = database(env),
): SpendingGuard {
  if (
    env.VERCEL !== "1" ||
    env.VERCEL_ENV !== "production" ||
    env.AI_INTAKE_POSTGRES_VERIFIED !== "true"
  )
    throw new IntakeError("unavailable");
  return {
    async reserve(worst, daily) {
      try {
        await rateLimit(request, "intake", rpc, env);
      } catch (error) {
        if (error instanceof ApiError && error.code === "rate")
          throw new IntakeError("rate", error.retryAfter);
        throw new IntakeError("unavailable");
      }
      const id = randomUUID();
      const response = await rpc("tokomak_reserve", {
        p_id: id,
        p_worst: worst,
        p_limit: daily,
      });
      if (response === "budget" || response === "rollover")
        throw new IntakeError(
          "budget",
          Math.ceil((86400000 - (Date.now() % 86400000)) / 1000),
        );
      if (response !== id) throw new IntakeError("unavailable");
      async function finish(
        status: "settled" | "uncertain" | "released",
        actual: number | null,
      ) {
        const ok = await rpc("tokomak_finish", {
          p_id: id,
          p_status: status,
          p_actual: actual,
        });
        if (ok !== true) throw new IntakeError("unavailable");
      }
      return {
        settle: (actual: number) => finish("settled", actual),
        uncertain: () => finish("uncertain", null),
        release: () => finish("released", 0),
      };
    },
  };
}

export async function dailyUsage(rpc: Rpc = database()) {
  const row = await rpc("tokomak_usage", {});
  return z
    .object({
      reserved: z.int().nonnegative(),
      settled: z.int().nonnegative(),
      requests: z.int().nonnegative(),
    })
    .nullable()
    .parse(row);
}
