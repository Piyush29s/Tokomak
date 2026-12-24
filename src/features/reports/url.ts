import "server-only";

import { z } from "zod";

import { ApiError } from "@/lib/api";

export function reportLinkBuilder(env = process.env) {
  const production = env.NODE_ENV === "production" || Boolean(env.VERCEL);
  const raw = env.APP_URL ?? (production ? "" : "http://localhost:3000");
  const parsed = z.url({ protocol: /^https?$/ }).safeParse(raw);
  if (!parsed.success) throw new ApiError("unavailable");
  const url = new URL(parsed.data);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (raw !== url.origin && raw !== url.origin + "/") ||
    (local
      ? production
      : url.protocol !== "https:" ||
        !z.hostname().safeParse(url.hostname).success ||
        !url.hostname.includes(".") ||
        z.ipv4().safeParse(url.hostname).success)
  )
    throw new ApiError("unavailable");
  return (id: string) => url.origin + "/report/" + z.uuidv4().parse(id);
}
export function reportUrl(id: string, env = process.env) {
  return reportLinkBuilder(env)(id);
}
