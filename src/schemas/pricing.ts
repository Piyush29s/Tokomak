import { z } from "zod";

// Only paid text-token rates belong here. Missing rates cannot become a free tier.
const price = z.number().positive("Enter a positive USD price per million tokens.");
const count = z.int().positive();
const unavailable = z.strictObject({
  status: z.enum(["unavailable", "unverified"]),
  reason: z.string().trim().min(1),
});

const writes = z
  .array(z.strictObject({ ttlMinutes: count, price }))
  .min(1)
  .refine(
    (rows) => new Set(rows.map((row) => row.ttlMinutes)).size === rows.length,
    "Cache write lifetimes must be distinct.",
  );

const cache = z.union([
  unavailable,
  z.strictObject({
    status: z.literal("available"),
    minPrefixTokens: count.nullable(),
    blockTokens: count.optional(),
    eligibility: z.string().trim().min(1),
    // A cached input and a cache read are the same billing event.
    read: price,
    writes: z.union([writes, z.literal("input-rate")]),
    storagePerMillionTokenHours: price.optional(),
  }),
]);

const batch = z.union([
  unavailable,
  z.strictObject({
    status: z.literal("available"),
    input: price,
    output: price,
    cache: z.union([
      z.enum(["incompatible", "unverified", "unavailable"]),
      z.strictObject({ read: price, writes: z.union([writes, z.literal("input-rate")]) }),
    ]),
  }),
]);

export const rateCardSchema = z
  .strictObject({
    input: price,
    output: price,
    cache,
    batch,
  })
  .superRefine(({ cache, batch }, ctx) => {
    if (batch.status !== "available" || typeof batch.cache === "string") return;
    if (cache.status !== "available") {
      ctx.addIssue({
        code: "custom",
        path: ["batch", "cache"],
        message: "Combined rates require verified caching.",
      });
      return;
    }
    const lifetimes = (values: typeof cache.writes) =>
      values === "input-rate"
        ? values
        : values
            .map((x) => x.ttlMinutes)
            .sort((a, b) => a - b)
            .join(",");
    if (lifetimes(cache.writes) !== lifetimes(batch.cache.writes)) {
      ctx.addIssue({
        code: "custom",
        path: ["batch", "cache"],
        message: "Match the documented cache write lifetimes.",
      });
    }
  });

export const modelPricingSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("flat"), standard: rateCardSchema }),
  z.strictObject({
    kind: z.literal("prompt-length"),
    thresholdInputTokens: count,
    standard: rateCardSchema,
    aboveThreshold: rateCardSchema,
  }),
  z.strictObject({
    kind: z.literal("time-of-use"),
    peakScheduleUtc: z.string().trim().min(1),
    peak: rateCardSchema,
    offPeak: rateCardSchema,
  }),
]);
