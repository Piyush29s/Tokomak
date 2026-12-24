import "server-only";

import { z } from "zod";

import { getModelById } from "@/lib/catalogue";

import { IntakeError, intakeLimits } from "./contract";

const bounded = (max: number) =>
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().max(max))
    .default(max);
// Decimal string to millionths without binary floating point arithmetic.
function micros(text: string) {
  const [whole, fraction = ""] = text.split(".");
  if (!/^\d+(\.\d{1,6})?$/.test(text)) throw new IntakeError("unavailable");
  return Number(whole + fraction.padEnd(6, "0"));
}
const configuration = z.object({
  GEMINI_API_KEY: z.string().trim().min(1),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  LLM_DAILY_SPEND_LIMIT_USD: z
    .string()
    .regex(/^\d(\.\d{1,6})?$/)
    .default("2")
    .transform(micros)
    .pipe(z.int().positive().max(5_000_000)),
  LLM_MAX_INPUT_CHARACTERS: bounded(intakeLimits.characters),
  LLM_MAX_BODY_BYTES: bounded(intakeLimits.bytes),
  LLM_MAX_WORKLOADS: bounded(intakeLimits.workloads),
  LLM_MAX_INPUT_TOKENS: bounded(intakeLimits.inputTokens),
  LLM_MAX_OUTPUT_TOKENS: bounded(intakeLimits.outputTokens),
  LLM_REQUEST_TIMEOUT_MS: bounded(intakeLimits.timeoutMs),
});

export function intakeConfig(env: NodeJS.ProcessEnv) {
  if (env.AI_INTAKE_ENABLED !== "true") throw new IntakeError("disabled");
  const parsed = configuration.safeParse(env);
  const model = getModelById("flash-lite-3.5");
  if (
    !parsed.success ||
    !model ||
    model.availability !== "available" ||
    parsed.data.GEMINI_MODEL !== model.officialId ||
    model.officialId !== "gemini-3.5-flash-lite" ||
    model.pricing.kind !== "flat" ||
    model.contextScope !== "input-only" ||
    !model.maxOutputTokens
  )
    throw new IntakeError("unavailable");
  const { input, output } = model.pricing.standard;
  // One USD per million tokens equals one microdollar per token.
  const inputUnits = BigInt(micros(String(input))),
    outputUnits = BigInt(micros(String(output)));
  if (inputUnits <= 0n || outputUnits <= 0n) throw new IntakeError("unavailable");
  const cost = (prompt: number, generated: number) =>
    Number(
      (BigInt(prompt) * inputUnits + BigInt(generated) * outputUnits + 999999n) /
        1000000n,
    );
  return {
    ...parsed.data,
    dailyMicros: parsed.data.LLM_DAILY_SPEND_LIMIT_USD,
    // Reserve full documented model limits even if token estimates are imperfect.
    worstMicros: cost(model.contextWindow, model.maxOutputTokens),
    cost,
  };
}
export type Config = ReturnType<typeof intakeConfig>;
