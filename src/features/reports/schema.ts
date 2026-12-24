import { z } from "zod";

import { submissionSchema } from "@/schemas/workload";

export const createReportSchema = z.strictObject({
  workloads: submissionSchema.shape.workloads,
  catalogueVersion: z.string().min(1).max(64),
  confirmShare: z.literal(true, { error: "Confirm creation of a shareable snapshot." }),
  requestId: z.uuidv4(),
});
export const reportMetadata = z.object({
  id: z.uuidv4(),
  createdAt: z.iso.datetime({ offset: true }),
  schemaVersion: z.literal(1),
  catalogueVersion: z.string().min(1),
  methodologyVersion: z.string().regex(/^[a-zA-Z0-9._-]{1,64}$/),
});
export const publishedReport = reportMetadata
  .extend({ url: z.url({ protocol: /^https?$/ }) })
  .refine((record) => URL.parse(record.url)?.pathname === "/report/" + record.id);
export type PublishedReport = z.infer<typeof publishedReport>;
