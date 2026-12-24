import { z } from "zod";

const issues = {
  invalid: [400, "Check the submitted fields and try again."],
  size: [413, "Shorten the request or split the workloads."],
  unsupported: [503, "Unsupported report version."],
  corrupt: [503, "Stored report validation failed."],
  missing: [404, "Report not found."],
  version: [409, "Pricing changed. Refresh and recalculate before saving."],
  conflict: [
    409,
    "This save attempt belongs to another report. Recalculate and try again.",
  ],
  rate: [429, "Too many requests. Please wait before retrying."],
  unavailable: [503, "This service is unavailable. Your local calculation is unchanged."],
  timeout: [504, "The request timed out. Please try again."],
  internal: [500, "Unable to complete this request."],
} as const;

export class ApiError extends Error {
  constructor(
    readonly code: keyof typeof issues,
    readonly retryAfter?: number,
  ) {
    super(issues[code][1]);
  }
}

export async function respond<T>(operation: () => Promise<T>) {
  const headers = new Headers({ "cache-control": "no-store" });
  try {
    return Response.json({ data: await operation() }, { headers });
  } catch (error) {
    const validation = error instanceof z.ZodError;
    const failure =
      error instanceof ApiError
        ? error
        : new ApiError(validation ? "invalid" : "internal");
    if (failure.retryAfter) headers.set("Retry-After", String(failure.retryAfter));
    if (failure.code === "internal") console.error("Unhandled Tokomak API failure");
    const fields = validation
      ? error.issues.slice(0, 12).map((i) => ({
          field: i.path.join("."),
          message:
            i.code === "unrecognized_keys" ? "Remove unexpected fields." : i.message,
        }))
      : undefined;
    return Response.json(
      { error: { code: failure.code, message: failure.message, fields } },
      { status: issues[failure.code][0], headers },
    );
  }
}

export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    !request.body
  )
    throw new ApiError("invalid");
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new ApiError("size");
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
      if (deadline.aborted) throw new ApiError("timeout");
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        cancel();
        throw new ApiError("size");
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError("invalid");
  } finally {
    deadline.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}
