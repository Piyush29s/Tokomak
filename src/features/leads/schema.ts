import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\p{Cc}]+$/u)
    .optional();
const fields = z.strictObject({
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  companyName: optionalText(120),
  role: optionalText(80),
  spendBand: z.enum(["under-1k", "1k-10k", "10k-100k", "100k-plus"]).optional(),
  interestType: z.enum(["report-delivery", "consultation", "price-drop"]),
  marketingConsent: z.boolean(),
});
const hasConsent = (value: z.infer<typeof fields>) =>
  value.interestType !== "price-drop" || value.marketingConsent;
const consentError = {
  path: ["marketingConsent"],
  message: "Confirm your interest in price-drop messages.",
};
export const contactSchema = fields.refine(hasConsent, consentError);
export const leadSchema = fields
  .extend({ reportId: z.uuidv4() })
  .refine(hasConsent, consentError);
export const mailStatus = z.enum([
  "accepted",
  "failed",
  "test-restricted",
  "unknown",
  "pending",
  "limited",
  "unavailable",
]);
export type MailStatus = z.infer<typeof mailStatus>;
export type LeadInput = z.infer<typeof leadSchema>;
