import { intakeConfig } from "./config";
import { failures, IntakeError, intakeLimits, requestSchema } from "./contract";
import { buildRequest, gemini, type IntakeProvider } from "./gemini";
import { deploymentGuard, type SpendingGuard } from "./guard";
import { normalizeExtraction } from "./normalize";

async function readDescription(request: Request, maxBytes: number) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    !request.body
  )
    throw new IntakeError("invalid");
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new IntakeError("size");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const deadline = AbortSignal.timeout(5000);
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  deadline.addEventListener("abort", cancel);
  try {
    let bytes = 0,
      body = "";
    while (true) {
      const { done, value } = await reader.read();
      if (deadline.aborted) throw new IntakeError("timeout");
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        cancel();
        throw new IntakeError("size");
      }
      body += decoder.decode(value, { stream: true });
    }
    const parsed = requestSchema.safeParse(JSON.parse(body + decoder.decode()));
    if (!parsed.success)
      throw new IntakeError(
        parsed.error.issues.some((i) => i.code === "too_big") ? "size" : "invalid",
      );
    return parsed.data.description;
  } catch (e) {
    throw e instanceof IntakeError ? e : new IntakeError("invalid");
  } finally {
    deadline.removeEventListener("abort", cancel);
    reader.releaseLock();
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
  let reply;
  try {
    signal.throwIfAborted();
    reply = await provider(body, config, signal);
    signal.throwIfAborted();
  } catch (e) {
    if (signal.aborted || (e instanceof Error && e.name === "TimeoutError"))
      throw new IntakeError("timeout");
    throw e instanceof IntakeError ? e : new IntakeError("unavailable");
  }
  const extraction = normalizeExtraction(
    reply.output,
    description,
    config.LLM_MAX_WORKLOADS,
  );
  const actual = reply.actualMicros;
  if (
    actual !== undefined &&
    Number.isSafeInteger(actual) &&
    actual > 0 &&
    actual <= config.worstMicros
  ) {
    // Lost settlement leaves the conservative reservation in place. Never retry generation.
    await reservation.settle(actual).catch(() => {});
  }
  return extraction;
}

export async function handleIntake(
  request: Request,
  services: Services = { env: process.env, guard: deploymentGuard, provider: gemini },
) {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await extract(request, services), { headers });
  } catch (e) {
    const code = e instanceof IntakeError ? e.code : "internal";
    const [status, message] = failures[code];
    return Response.json({ error: { code, message } }, { status, headers });
  }
}
