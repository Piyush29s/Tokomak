import { describe, expect, it } from "vitest";

import {
  intakeSchema,
  limits,
  submissionSchema,
  workloadSchema,
} from "@/schemas/workload";
import type { IntakeLine, Workload } from "@/types/domain";

const workload: Workload = {
  id: "support",
  providerId: "openai",
  modelId: "astra-6.3",
  monthlyRequests: 10000,
  averageInputTokens: 2000,
  averageOutputTokens: 150,
  task: "chat",
  qualityRequirement: "good-enough",
  repeatedPrefixPercent: 37.5,
  delayable24hPercent: 0,
};

describe("workload validation", () => {
  it("accepts decimal percentages, endpoints and optional names", () => {
    expect(workloadSchema.parse(workload)).toEqual(workload);
    expect(
      workloadSchema.parse({
        ...workload,
        name: " Support ",
        monthlyRequests: 0,
        averageInputTokens: 0,
        averageOutputTokens: 0,
        delayable24hPercent: 100,
      }).name,
    ).toBe("Support");
  });

  it.each([
    ["providerId", "unknown"],
    ["providerId", "google"],
    ["modelId", "unknown"],
    ["task", "other"],
    ["qualityRequirement", "best"],
    ["monthlyRequests", -1],
    ["monthlyRequests", 1.5],
    ["monthlyRequests", "123"],
    ["monthlyRequests", limits.monthlyRequests + 1],
    ["averageInputTokens", -1],
    ["averageInputTokens", 1.1],
    ["averageOutputTokens", -1],
    ["averageInputTokens", Infinity],
    ["averageOutputTokens", NaN],
    ["averageInputTokens", limits.tokensPerRequest + 1],
    ["delayable24hPercent", 100.01],
    ["repeatedPrefixPercent", -0.1],
    ["repeatedPrefixPercent", Infinity],
    ["name", " "],
    ["name", "a".repeat(limits.nameLength + 1)],
    ["id", ""],
    ["id", "x".repeat(limits.idLength + 1)],
    ["priceOverride", 0],
  ])("rejects %s = %s", (field, value) => {
    expect(workloadSchema.safeParse({ ...workload, [field]: value }).success).toBe(false);
  });

  it("checks individual input and output ceilings", () => {
    for (const field of ["averageInputTokens", "averageOutputTokens"] as const) {
      const max = field === "averageInputTokens" ? 922000 : 128000;
      expect(workloadSchema.safeParse({ ...workload, [field]: max }).success).toBe(true);
      const result = workloadSchema.safeParse({ ...workload, [field]: max + 1 });
      expect(result.error?.issues[0].path).toEqual([field]);
    }
  });
  it("distinguishes shared context from separate input and output budgets", () => {
    const values = {
      ...workload,
      providerId: "google",
      averageInputTokens: 1_048_576,
      averageOutputTokens: 1,
    };
    expect(workloadSchema.safeParse({ ...values, modelId: "carbon" }).success).toBe(
      false,
    );
    expect(
      workloadSchema.safeParse({ ...values, modelId: "flash-lite-3.5" }).success,
    ).toBe(true);
  });
  it("checks combined limits even without a published output cap", () => {
    const values = {
      ...workload,
      providerId: "mistral",
      modelId: "small-4",
      averageInputTokens: 255999,
    };
    expect(workloadSchema.safeParse({ ...values, averageOutputTokens: 1 }).success).toBe(
      true,
    );
    expect(workloadSchema.safeParse({ ...values, averageOutputTokens: 2 }).success).toBe(
      false,
    );
  });
  it("accepts mixed providers and reports duplicate IDs at the offending line", () => {
    const second = { ...workload, id: "agent", providerId: "groq", modelId: "oss-20b" };
    expect(
      submissionSchema.parse({ workloads: [workload, second] }).workloads,
    ).toHaveLength(2);
    expect(
      submissionSchema.safeParse({ workloads: [workload, workload] }).error?.issues[0]
        .path,
    ).toEqual(["workloads", 1, "id"]);
  });
  it("enforces line limits independently of uniqueness", () => {
    const workloads = Array.from({ length: limits.workloads }, (_, i) => ({
      ...workload,
      id: String(i),
    }));
    expect(submissionSchema.safeParse({ workloads }).success).toBe(true);
    expect(submissionSchema.safeParse({ workloads: [] }).success).toBe(false);
    expect(
      submissionSchema.safeParse({ workloads: [...workloads, workload] }).success,
    ).toBe(false);
  });
});

const { id, ...values } = workload;
const draft: IntakeLine = {
  id,
  values,
  metadata: {
    providerId: { status: "explicit" },
    modelId: { status: "explicit" },
    monthlyRequests: { status: "explicit" },
    averageInputTokens: { status: "explicit" },
    averageOutputTokens: { status: "explicit" },
    task: { status: "inferred", reason: "Mentions support conversations." },
    qualityRequirement: {
      status: "assumption",
      requiresConfirmation: true,
      reason: "No quality constraint specified.",
    },
    repeatedPrefixPercent: { status: "explicit" },
    delayable24hPercent: { status: "explicit" },
  },
};
const intake = (line: unknown) => intakeSchema.safeParse({ workloads: [line] });

describe("structured intake", () => {
  it("projects a reviewed line into the manual schema", () => {
    const [line] = intakeSchema.parse({ workloads: [draft] }).workloads;
    expect(workloadSchema.parse({ id: line.id, ...line.values })).toEqual(workload);
  });
  it("keeps missing and ambiguous values out of complete submissions", () => {
    const partial = structuredClone(draft);
    delete partial.values.monthlyRequests;
    delete partial.values.modelId;
    partial.metadata.monthlyRequests = { status: "missing" };
    partial.metadata.modelId = {
      status: "unresolved",
      reason: "No specific model version.",
    };
    expect(intake(partial).success).toBe(true);
    expect(workloadSchema.safeParse({ id, ...partial.values }).success).toBe(false);
  });
  it.each([
    { modelId: "invented" },
    { providerId: "groq" },
    { averageInputTokens: 999999 },
    { monthlyRequests: "5" },
    { task: "unknown" },
  ])("rejects invalid supplied fields %o", (patch) => {
    expect(intake({ ...draft, values: { ...values, ...patch } }).success).toBe(false);
  });
  it("rejects contradictory, incomplete and unconfirmed provenance", () => {
    for (const task of [
      undefined,
      { status: "missing" },
      { status: "inferred" },
      { status: "assumption", reason: "guess", requiresConfirmation: false },
    ]) {
      expect(intake({ ...draft, metadata: { ...draft.metadata, task } }).success).toBe(
        false,
      );
    }
    expect(intakeSchema.safeParse({ workloads: [draft, draft] }).success).toBe(false);
  });
  it("bounds UTF-8 payloads even when individual fields fit", () => {
    const inferred = { status: "inferred", reason: "文".repeat(limits.noteLength) };
    const metadata = Object.fromEntries(
      Object.keys(draft.metadata).map((key) => [key, inferred]),
    );
    const line = { ...draft, metadata };
    expect(intake(line).success).toBe(true);
    const workloads = Array.from({ length: 10 }, (_, i) => ({ ...line, id: String(i) }));
    expect(intakeSchema.safeParse({ workloads }).error?.issues[0].message).toContain(
      "64 KiB",
    );
  });
});
