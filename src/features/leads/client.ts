import { z } from "zod";

import { post } from "@/lib/post";

import { type LeadInput, leadSchema, type MailStatus, mailStatus } from "./schema";

export function submitLead(
  input: LeadInput,
  signal?: AbortSignal,
): Promise<{ stored: boolean; duplicate: boolean; email?: MailStatus }> {
  const receipt = z.object({ stored: z.boolean(), duplicate: z.boolean() });
  if (input.interestType === "report-delivery")
    return post(
      "/api/reports/email",
      leadSchema.parse(input),
      receipt.extend({ email: mailStatus }),
      signal,
    );
  return post("/api/leads", leadSchema.parse(input), receipt, signal);
}
