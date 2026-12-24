import "server-only";

import { z } from "zod";

import type { Config } from "./config";
import { IntakeError } from "./contract";
import { responseSchema, systemPrompt } from "./prompt";

const usageSchema = z.object({
  // Text-only requests never authorize tools. Unexpected categories keep the full hold.
  total_tool_use_tokens: z.literal(0).optional(),
  grounding_tool_count: z.array(z.unknown()).max(0).optional(),
  total_tokens: z.int().positive(),
  total_input_tokens: z.int().positive(),
  total_output_tokens: z.int().positive(),
  total_thought_tokens: z.int().nonnegative().default(0),
});

function reportedCharge(usage: unknown, config: Config) {
  const parsed = usageSchema.safeParse(usage);
  if (!parsed.success) return;
  const {
    total_tokens: total,
    total_input_tokens: input,
    total_output_tokens: output,
    total_thought_tokens: thought,
  } = parsed.data;
  if (
    total !== input + output + thought ||
    input > config.LLM_MAX_INPUT_TOKENS ||
    output + thought > config.LLM_MAX_OUTPUT_TOKENS
  )
    return;
  return config.cost(input, output + thought);
}

export type IntakeProvider = (
  body: string,
  config: Config,
  signal: AbortSignal,
) => Promise<{ output: unknown; actualMicros?: number }>;

export function buildRequest(description: string, config: Config) {
  const body = JSON.stringify({
    model: config.GEMINI_MODEL,
    store: false,
    system_instruction: systemPrompt(config.LLM_MAX_WORKLOADS),
    input: JSON.stringify({ description }),
    generation_config: { max_output_tokens: config.LLM_MAX_OUTPUT_TOKENS },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: responseSchema(config.LLM_MAX_WORKLOADS),
    },
  });
  // Conservative admission estimate includes the catalogue, schema and framing.
  if (Buffer.byteLength(body) + 512 > config.LLM_MAX_INPUT_TOKENS)
    throw new IntakeError("size");
  return body;
}

const interaction = z.object({
  status: z.literal("completed"),
  steps: z.array(z.object({ type: z.string(), content: z.unknown().optional() })),
  usage: z.unknown().optional(),
});
const textParts = z.array(z.object({ type: z.literal("text"), text: z.string() })).min(1);

// One official REST request, no SDK retries, redirects, tools or stored conversation.
export const gemini: IntakeProvider = async (body, config, signal) => {
  const result = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.GEMINI_API_KEY,
        "Api-Revision": "2026-05-20",
      },
      body,
    },
  );
  if (!result.ok)
    throw new IntakeError(
      result.status === 429 ? "rate" : result.status === 504 ? "timeout" : "unavailable",
    );
  try {
    const data = interaction.parse(await result.json());
    const outputs = data.steps.filter((step) => step.type === "model_output");
    if (outputs.length !== 1) throw new IntakeError("output");
    const text = textParts
      .parse(outputs[0].content)
      .map((p) => p.text)
      .join("");
    return { output: JSON.parse(text), actualMicros: reportedCharge(data.usage, config) };
  } catch {
    throw new IntakeError(signal.aborted ? "timeout" : "output");
  }
};
