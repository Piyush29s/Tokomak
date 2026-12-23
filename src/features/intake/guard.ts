import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";

import { IntakeError } from "./contract";

export interface SpendingGuard {
  reserve(
    worstMicros: number,
    dailyMicros: number,
  ): Promise<{ settle: (actualMicros: number) => Promise<void> }>;
}

// KEYS share a Redis hash slot. Reject clock disagreement at UTC rollover.
// Reserve and record the receipt in the same write. No refund for expired receipts.
export const reserveScript = `
local day = math.floor(tonumber(redis.call('TIME')[1]) / 86400)
if day ~= tonumber(ARGV[1]) then return 'clock' end
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 60) end
if count > 5 then return 'rate' end
local total = tonumber(redis.call('HGET', KEYS[2], 'total') or '0')
local nextTotal = total + tonumber(ARGV[2])
if nextTotal > tonumber(ARGV[3]) then return 'budget' end
if redis.call('HEXISTS', KEYS[2], ARGV[4]) == 1 then return 'duplicate' end
redis.call('HSET', KEYS[2], 'total', nextTotal, ARGV[4], ARGV[2])
redis.call('EXPIRE', KEYS[2], 172800)
return ARGV[4]`;

export const settleScript = `
local held = tonumber(redis.call('HGET', KEYS[1], ARGV[1]))
local actual = tonumber(ARGV[2])
if not held or actual <= 0 or actual > held then return 0 end
redis.call('HDEL', KEYS[1], ARGV[1])
redis.call('HINCRBY', KEYS[1], 'total', actual - held)
return 1`;

export function deploymentGuard(request: Request, env: NodeJS.ProcessEnv): SpendingGuard {
  const ip = request.headers.get("x-vercel-forwarded-for");
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (
    env.VERCEL !== "1" ||
    env.VERCEL_ENV !== "production" ||
    env.AI_INTAKE_GUARD_VERIFIED !== "true" ||
    !ip ||
    !isIP(ip) ||
    !url ||
    !/^https:\/\/[\w-]+\.upstash\.io\/?$/.test(url) ||
    !token?.trim()
  )
    throw new IntakeError("unavailable");

  const hash = createHmac("sha256", token).update(ip).digest("hex");
  async function evaluate(script: string, keys: string[], ...args: (number | string)[]) {
    const response = await fetch(url!, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", script, keys.length, ...keys, ...args]),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(2500)]),
    });
    if (!response.ok) throw new IntakeError("unavailable");
    const reply = await response.json();
    if (reply.error) throw new IntakeError("unavailable");
    return reply.result;
  }
  return {
    async reserve(worst, daily) {
      const day = Math.floor(Date.now() / 86400000);
      const ledger = "{tokomak}:spend:" + day;
      const receipt = randomUUID();
      const result = await evaluate(
        reserveScript,
        ["{tokomak}:rate:" + hash, ledger],
        day,
        worst,
        daily,
        receipt,
      );
      if (result === "rate" || result === "budget") throw new IntakeError(result);
      if (result !== receipt) throw new IntakeError("unavailable");
      return {
        async settle(actual) {
          await evaluate(settleScript, [ledger], receipt, actual);
        },
      };
    },
  };
}
