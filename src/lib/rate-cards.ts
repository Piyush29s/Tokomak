import type { ModelPricing } from "@/types/domain";

export function getRateCards(pricing: ModelPricing) {
  switch (pricing.kind) {
    case "flat":
      return [pricing.standard];
    case "prompt-length":
      return [pricing.standard, pricing.aboveThreshold];
    case "time-of-use":
      return [pricing.peak, pricing.offPeak];
  }
}
