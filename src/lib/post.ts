import type { z } from "zod";

export async function post<T>(
  url: string,
  body: unknown,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(16000);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  }).catch(() => null);
  const json = await response?.json().catch(() => null);
  if (!response?.ok || !json) {
    throw new Error(
      typeof json?.error?.message === "string"
        ? json.error.message
        : "Unable to confirm storage. Check your connection and retry.",
    );
  }
  const result = schema.safeParse(json.data);
  if (!result.success) throw new Error("Unable to confirm storage. Please retry.");
  return result.data;
}
