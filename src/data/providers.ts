import type { Provider, ProviderId } from "@/types/domain";

export const verifiedOn = "2026-12-21";

export const providers = {
  openai: {
    id: "openai",
    name: "OpenAI",
    website: "https://openai.com",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    cacheUrl: "https://developers.openai.com/api/docs/guides/prompt-caching",
    batchUrl: "https://developers.openai.com/api/docs/guides/batch",
    verifiedOn,
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    website: "https://www.anthropic.com",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    cacheUrl: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
    batchUrl: "https://platform.claude.com/docs/en/build-with-claude/batch-processing",
    verifiedOn,
  },
  google: {
    id: "google",
    name: "Google Gemini",
    website: "https://ai.google.dev",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    cacheUrl: "https://ai.google.dev/gemini-api/docs/caching",
    batchUrl: "https://ai.google.dev/gemini-api/docs/batch-api",
    verifiedOn,
  },
  mistral: {
    id: "mistral",
    name: "Mistral AI",
    website: "https://mistral.ai",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    cacheUrl: "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
    batchUrl: "https://docs.mistral.ai/inference/batch-processing",
    verifiedOn,
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    website: "https://www.deepseek.com",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    cacheUrl: "https://api-docs.deepseek.com/guides/kv_cache/",
    batchUrl: null,
    verifiedOn,
  },
  groq: {
    id: "groq",
    name: "Groq",
    website: "https://groq.com",
    pricingUrl: "https://console.groq.com/docs/models",
    cacheUrl: "https://console.groq.com/docs/prompt-caching",
    batchUrl: "https://console.groq.com/docs/batch",
    verifiedOn,
  },
} as const satisfies Record<ProviderId, Provider>;
