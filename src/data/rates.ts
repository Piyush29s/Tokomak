import type { RateCard } from "@/types/domain";

// Each row transcribes the price table for one service tier. Writes replace ordinary input.
type WriteRates = [read: number, shortWrite: number, longWrite: number];
type MeteredRow = [input: number, output: number, ...writes: WriteRates];

function meteredCache(
  [read, shortWrite, longWrite]: WriteRates,
  lifetimes: [number, number],
) {
  return {
    read,
    writes: [
      { ttlMinutes: lifetimes[0], price: shortWrite },
      { ttlMinutes: lifetimes[1], price: longWrite },
    ],
  };
}

export function meteredRates(
  provider: "openai" | "anthropic",
  [input, output, ...cache]: MeteredRow,
  [batchInput, batchOutput, ...batchCache]: MeteredRow,
): RateCard {
  const openAI = provider === "openai";
  const lifetimes: [number, number] = openAI ? [30, 720] : [5, 60];
  return {
    input,
    output,
    cache: {
      status: "available",
      minPrefixTokens: openAI ? 1024 : 512,
      eligibility: openAI
        ? "Exact prefix excluding hidden system content. Use Responses for 12-hour writes."
        : "Exact prefix via cache_control or automatic caching. Five-minute default.",
      ...meteredCache(cache, lifetimes),
    },
    batch: {
      status: "available",
      input: batchInput,
      output: batchOutput,
      cache: meteredCache(batchCache, lifetimes),
    },
  };
}

type CachedRow = [input: number, output: number, read: number];

export function geminiRates(
  [input, output, read]: CachedRow,
  [batchInput, batchOutput, batchRead]: CachedRow,
  explicitCache?: { storagePerMillionTokenHours: number },
): RateCard {
  return {
    input,
    output,
    cache: {
      status: "available",
      read,
      writes: "input-rate",
      minPrefixTokens: explicitCache ? null : 4096,
      eligibility: explicitCache
        ? "Confirm the model-specific floor. Explicit storage is billed separately."
        : "Implicit matching of an identical prefix. Recheck write policy on 2027-01-12.",
      ...explicitCache,
    },
    batch: {
      status: "available",
      input: batchInput,
      output: batchOutput,
      cache: { read: batchRead, writes: "input-rate" },
    },
  };
}

export function mistralRates(
  [input, output, read]: [number, number, number | null],
  [batchInput, batchOutput]: [number, number],
): RateCard {
  return {
    input,
    output,
    cache:
      read === null
        ? {
            status: "unavailable",
            reason: "No cached rate in the model-specific API pricing table.",
          }
        : {
            status: "available",
            read,
            writes: "input-rate",
            minPrefixTokens: 64,
            blockTokens: 64,
            eligibility:
              "Exact prefix in complete blocks. A consistent prompt_cache_key improves routing.",
          },
    batch: {
      status: "available",
      input: batchInput,
      output: batchOutput,
      cache: read === null ? "unavailable" : "unverified",
    },
  };
}

export function deepSeekRates([input, output, read]: CachedRow): RateCard {
  return {
    input,
    output,
    cache: {
      status: "available",
      read,
      writes: "input-rate",
      minPrefixTokens: null,
      eligibility: "Match an entire persisted prefix unit. No fixed minimum verified.",
    },
    batch: {
      status: "unavailable",
      reason: "No public batch rates listed for the direct API.",
    },
  };
}

export function groqRates(
  [input, output, read]: CachedRow,
  [batchInput, batchOutput]: [number, number],
): RateCard {
  return {
    input,
    output,
    cache: {
      status: "available",
      read,
      writes: "input-rate",
      minPrefixTokens: null,
      eligibility:
        "Automatic exact prefix. Groq publishes a 128–1024 token range without a per-model floor.",
    },
    batch: {
      status: "available",
      input: batchInput,
      output: batchOutput,
      cache: "incompatible",
    },
  };
}
