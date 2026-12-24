import { ApiError, readJson } from "@/lib/api";

import { intakeConfig } from "./config";
import { failures, IntakeError, intakeLimits, requestSchema } from "./contract";
import { buildRequest, gemini, type IntakeProvider } from "./gemini";
import { deploymentGuard, type SpendingGuard } from "./guard";
import { normalizeExtraction } from "./normalize";

async function readDescription(request: Request, maxBytes: number) {
  try {
    const parsed = requestSchema.safeParse(await readJson(request, maxBytes));
    if (!parsed.success)
      throw new IntakeError(
        parsed.error.issues.some((i) => i.code === "too_big") ? "size" : "invalid",
      );
    return parsed.data.description;
  } catch (e) {
    if (e instanceof ApiError)
      throw new IntakeError(
        e.code === "size" || e.code === "timeout" ? e.code : "invalid",
      );
    throw e;
  }
}

type Services = {
  env: NodeJS.ProcessEnv;
  guard: (request: Request, env: NodeJS.ProcessEnv) => SpendingGuard;
  provider: IntakeProvider;
};

async function extract(request: Request, { env, guard, provider }: Services) {
  const byteLimit = Number(env.LLM_MAX_BODY_BYTES);
  const description = await readDescription(
    request,
    byteLimit > 0 && byteLimit < intakeLimits.bytes ? byteLimit : intakeLimits.bytes,
  );
  const config = intakeConfig(env);
  if (description.length > config.LLM_MAX_INPUT_CHARACTERS) throw new IntakeError("size");
  const body = buildRequest(description, config);
  // The ledger closes admission one minute before UTC midnight. A delayed
  // receipt must not start a new generation outside that protected interval.
  const admissionStarted = Date.now();
  let reservation;
  try {
    reservation = await guard(request, env).reserve(
      config.worstMicros,
      config.dailyMicros,
    );
    if (typeof reservation?.settle !== "function") throw new IntakeError("unavailable");
  } catch (e) {
    throw e instanceof IntakeError ? e : new IntakeError("unavailable");
  }
  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(config.LLM_REQUEST_TIMEOUT_MS),
  ]);
  const keepHold = () => console.warn("Intake reconciliation incomplete");
  const elapsed = Date.now() - admissionStarted;
  if (signal.aborted || elapsed < 0 || elapsed + config.LLM_REQUEST_TIMEOUT_MS >= 60000) {
    await reservation.release().catch(keepHold);
    throw new IntakeError("timeout");
  }
  let reply;
  try {
    reply = await provider(body, config, signal);
    signal.throwIfAborted();
  } catch (e) {
    await reservation.uncertain().catch(keepHold);
    if (signal.aborted || (e instanceof Error && e.name === "TimeoutError"))
      throw new IntakeError("timeout");
    throw e instanceof IntakeError ? e : new IntakeError("unavailable");
  }
  const actual = reply.actualMicros;
  if (
    actual !== undefined &&
    Number.isSafeInteger(actual) &&
    actual > 0 &&
    actual <= config.worstMicros
  ) {
    // Lost settlement leaves the conservative reservation in place. Never retry generation.
    await reservation.settle(actual).catch(keepHold);
  } else await reservation.uncertain().catch(keepHold);
  return normalizeExtraction(reply.output, description, config.LLM_MAX_WORKLOADS);
}

export async function handleIntake(
  request: Request,
  services: Services = { env: process.env, guard: deploymentGuard, provider: gemini },
) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  try {
    return Response.json(await extract(request, services), { headers });
  } catch (e) {
    const code = e instanceof IntakeError ? e.code : "internal";
    if (e instanceof IntakeError && e.retryAfter)
      headers.set("Retry-After", String(e.retryAfter));
    const [status, message] = failures[code];
    return Response.json({ error: { code, message } }, { status, headers });
  }
}
