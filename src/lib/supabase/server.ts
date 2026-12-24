import "server-only";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { ApiError } from "@/lib/api";

const config = z.object({
  SUPABASE_URL: z.string().regex(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/),
  SUPABASE_SECRET_KEY: z
    .string()
    .trim()
    .regex(/^sb_secret_[A-Za-z0-9_-]{16,}$/),
});
function connect(env: NodeJS.ProcessEnv) {
  const parsed = config.safeParse(env);
  if (!parsed.success) throw new ApiError("unavailable");
  return createClient(parsed.data.SUPABASE_URL, parsed.data.SUPABASE_SECRET_KEY, {
    db: { retry: false },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, options) =>
        fetch(url, {
          ...options,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(4500),
        }),
    },
  });
}
let shared: ReturnType<typeof connect> | undefined;
export type Rpc = (name: string, args: Record<string, unknown>) => Promise<unknown>;

export function database(env = process.env): Rpc {
  return async (name, args) => {
    try {
      const client = env === process.env ? (shared ??= connect(env)) : connect(env);
      const { data, error } = await client.rpc(name, args);
      if (error) throw new ApiError("unavailable");
      return data;
    } catch {
      console.warn("Database operation unavailable", name);
      throw new ApiError("unavailable");
    }
  };
}
