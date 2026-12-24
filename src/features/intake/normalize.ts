import { qualityLabels, taskLabels } from "@/data/taxonomy";
import { getAllModels, getAllProviders } from "@/lib/catalogue";
import type { IntakeLine, IntakeMetadata } from "@/types/domain";

import { extractionSchema, IntakeError, intakeLimits } from "./contract";
import { type RawLine, rawOutput } from "./prompt";

const canonical = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\s_-]+/g, " ")
    .trim();

// Do not match a model suffix, a partial version, or digits inside another number.
function quoted(text: string, value: string, numeric = false) {
  const escaped = value.replace(/[{}.*+?^$()|[\]\\]/g, "\\$&");
  return new RegExp(
    "(?<![\\p{L}\\d_/-]|\\d[.,])" +
      escaped +
      (numeric ? "(?![\\p{L}\\d_-]|[.,]\\d)" : "(?![\\p{L}\\d_/-]|[.,]\\d)"),
    "iu",
  ).test(text);
}

function resolveReferences(
  raw: RawLine,
  text: string,
  values: IntakeLine["values"],
  metadata: IntakeMetadata,
) {
  const providerRef = raw.providerId;
  const provider =
    providerRef && quoted(text, providerRef)
      ? getAllProviders().find((p) =>
          [p.id, p.name, ...(p.id === "google" ? ["Gemini"] : [])].some(
            (s) => canonical(s) === canonical(providerRef),
          ),
        )
      : undefined;
  const modelRef = raw.modelId;
  const matches =
    modelRef && quoted(text, modelRef)
      ? getAllModels().filter(
          (m) =>
            m.availability === "available" &&
            [m.id, m.officialId, m.name].some(
              (s) => canonical(s) === canonical(modelRef),
            ),
        )
      : [];
  const model = matches.length === 1 ? matches[0] : undefined;
  if (provider) {
    values.providerId = provider.id;
    metadata.providerId = { status: "explicit" };
  } else if (model && !raw.providerId) {
    values.providerId = model.providerId;
    metadata.providerId = {
      status: "inferred",
      reason: "Provider taken from the catalogue entry for this model.",
    };
  } else {
    metadata.providerId = {
      status: "unresolved",
      reason: "Choose the provider that serves this workload.",
    };
  }
  if (!model || model.providerId !== values.providerId) {
    metadata.modelId = {
      status: "unresolved",
      reason: model
        ? "The provider and model could not be matched. Check both selections."
        : "Choose an exact supported model. A family or unknown deployment is insufficient.",
    };
  } else {
    values.modelId = model.id;
    metadata.modelId = { status: "explicit" };
  }
}

function verifyNumber(note: string, value: number) {
  const match = /^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*([km]?)%?$/i.exec(note);
  if (!match) return false;
  const scale = match[2].toLowerCase();
  const number = Number(
    match[1].replaceAll(",", "") + "e" + (scale === "k" ? 3 : scale === "m" ? 6 : 0),
  );
  return number === value;
}

const keys = [
  "name",
  "monthlyRequests",
  "averageInputTokens",
  "averageOutputTokens",
  "task",
  "qualityRequirement",
  "repeatedPrefixPercent",
  "delayable24hPercent",
] as const;

function normalizeLine(raw: RawLine, text: string): IntakeLine {
  const metadata: IntakeMetadata = {};
  const values: IntakeLine["values"] = {};
  resolveReferences(raw, text, values, metadata);
  if ((raw.period === null) !== (raw.monthlyRequests === null))
    throw new IntakeError("output");

  for (const key of keys) {
    const field = raw[key];
    if (!field) {
      if (key !== "name")
        metadata[key] = {
          status: "unresolved",
          reason: "No reliable value found. Enter it to continue.",
        };
      continue;
    }
    const { value, basis, note } = field;
    if (
      (key === "repeatedPrefixPercent" || key === "delayable24hPercent") &&
      value === 100 &&
      (basis === "inferred" ||
        !/(?<![\p{L}\d.,-])100(?:\.0+)?\s*(?:%|percent\b)/iu.test(text))
    ) {
      metadata[key] = {
        status: "unresolved",
        reason: "Full eligibility needs an explicit percentage. Check the actual share.",
      };
      continue;
    }
    if (basis === "explicit") {
      if (
        !quoted(text, note, typeof value === "number") ||
        (typeof value === "number" && !verifyNumber(note, value))
      )
        throw new IntakeError("output");
      const label =
        key === "task"
          ? taskLabels[raw.task!.value]
          : key === "qualityRequirement"
            ? qualityLabels[raw.qualityRequirement!.value]
            : String(value);
      metadata[key] =
        typeof value === "string" &&
        ![label, value].some((s) => canonical(s) === canonical(note))
          ? {
              status: "inferred",
              reason: "Interpreted from “" + note + "”. Please check this choice.",
            }
          : { status: "explicit" };
    } else metadata[key] = { status: "inferred", reason: note };
    Object.assign(values, { [key]: value });
  }
  if (raw.monthlyRequests && (raw.period === "day" || raw.period === "week")) {
    const { value, basis, note } = raw.monthlyRequests;
    values.monthlyRequests = Math.round((value * 30) / (raw.period === "week" ? 7 : 1));
    metadata.monthlyRequests = {
      status: "inferred",
      reason:
        value +
        " per " +
        raw.period +
        " converted to a 30-day month, rounded to whole requests." +
        (basis === "inferred" ? " " + note : ""),
    };
  }
  if (!Object.keys(values).length) throw new IntakeError("empty");
  return { id: crypto.randomUUID(), values, metadata };
}

export function normalizeExtraction(
  input: unknown,
  description: string,
  maxLines: number = intakeLimits.workloads,
) {
  const parsed = rawOutput.safeParse(input);
  if (!parsed.success || parsed.data.workloads.length > maxLines)
    throw new IntakeError("output");
  if (!parsed.data.workloads.length) throw new IntakeError("empty");
  const workloads = parsed.data.workloads.map((raw) => normalizeLine(raw, description));
  const fields = workloads.flatMap((w) => Object.values(w.metadata));
  const summary = {
    inferred: fields.filter((f) => f.status === "inferred").length,
    unresolved: fields.filter((f) => f.status === "unresolved").length,
  };
  const warnings = workloads.flatMap((w, i) =>
    w.metadata.modelId?.status === "unresolved"
      ? ["Workload " + (i + 1) + " needs a confirmed provider and model."]
      : [],
  );
  const result = extractionSchema.safeParse({ drafts: { workloads }, summary, warnings });
  if (!result.success) throw new IntakeError("output");
  return result.data;
}
