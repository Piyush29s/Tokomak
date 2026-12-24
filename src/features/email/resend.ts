import "server-only";

import { Resend } from "resend";
import { z } from "zod";

import type { SavedSnapshot } from "@/features/reports/snapshot";

import { reportEmail } from "./template";

const configuration = z.object({
  RESEND_API_KEY: z.string().regex(/^re_[A-Za-z0-9_-]{16,}$/),
  EMAIL_FROM: z.email().max(254),
});
type Submission =
  | { status: "accepted"; providerId: string }
  | { status: "failed"; testRestricted?: boolean }
  | { status: "unknown" };
export function mailer(env: NodeJS.ProcessEnv) {
  const config = configuration.safeParse(env);
  if (!config.success) return null;
  const { RESEND_API_KEY, EMAIL_FROM } = config.data;
  return async (
    to: string,
    snapshot: SavedSnapshot,
    url: string,
    id: string,
  ): Promise<Submission> => {
    try {
      const { data, error } = await new Resend(RESEND_API_KEY).emails.send(
        { from: "Tokomak <" + EMAIL_FROM + ">", to, ...reportEmail(snapshot, url) },
        { idempotencyKey: "report/" + id, signal: AbortSignal.timeout(6500) },
      );
      if (data?.id && !error) return { status: "accepted", providerId: data.id };
      // Only explicit refusals are safe to retry. A timeout or 5xx may follow acceptance.
      if (error?.statusCode && [400, 401, 403, 422, 429].includes(error.statusCode))
        return {
          status: "failed",
          testRestricted:
            error.statusCode === 403 && EMAIL_FROM.toLowerCase().endsWith("@resend.dev"),
        };
    } catch {
      /* No raw provider errors or recipient data in logs. */
    }
    return { status: "unknown" };
  };
}
