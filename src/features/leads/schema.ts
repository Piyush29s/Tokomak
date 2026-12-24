import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\p{Cc}]+$/u)
    .optional();
export const leadSchema = z.strictObject({
  reportId: z.uuidv4(),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  companyName: optionalText(120),
  role: optionalText(80),
  spendBand: z.enum(["under-1k", "1k-10k", "10k-100k", "100k-plus"]).optional(),
  interestType: z.enum(["report-delivery", "consultation", "price-drop"]),
  marketingConsent: z.boolean(),
});
export type LeadInput = z.infer<typeof leadSchema>;
