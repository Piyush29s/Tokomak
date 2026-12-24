import { z } from "zod";

import { post } from "@/lib/post";

import { type LeadInput, leadSchema } from "./schema";

export function submitLead(input: LeadInput, signal?: AbortSignal) {
  return post(
    "/api/leads",
    leadSchema.parse(input),
    z.object({ stored: z.boolean(), duplicate: z.boolean() }),
    signal,
  );
}
