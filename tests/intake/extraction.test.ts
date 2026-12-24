import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { intakeLimits } from "@/features/intake/contract";
import { normalizeExtraction } from "@/features/intake/normalize";
import { systemPrompt } from "@/features/intake/prompt";
import {
  applyReview,
  hasConfiguration,
  provenance,
  reviewDraft,
} from "@/features/intake/review";
import { analyze } from "@/features/workload/analysis";
import { createDraft, updateDraft, validateDrafts } from "@/features/workload/drafts";
import { limits } from "@/schemas/workload";

import { description, explicit, support, tickets } from "./fixtures";

const extract = (...workloads: unknown[]) =>
  normalizeExtraction({ workloads }, description);

describe("structured extraction", () => {
  it("keeps the documented system prompt and validated example in sync", () => {
    const record = readFileSync("PROMPTS.md", "utf8").replaceAll("\r\n", "\n");
    expect(record).toContain(systemPrompt(intakeLimits.workloads));
    const examples = [...record.matchAll(/```json\n([\s\S]+?)\n```/g)].map((m) =>
      JSON.parse(m[1]),
    );
    const actual = extract(support, tickets);
    actual.drafts.workloads.forEach((line, i) => {
      line.id = "example-" + (i + 1);
    });
    expect(examples).toEqual([{ description }, actual]);
  });
  it("treats punctuation in quoted evidence literally", () => {
    const named = { ...support, name: explicit("Support{1}") };
    expect(() => extract(named)).toThrow();
    const result = normalizeExtraction(
      { workloads: [named] },
      description.replace("Support", "Support{1}"),
    );
    expect(result.drafts.workloads[0].values.name).toBe("Support{1}");
  });
  it("maps official IDs and preserves explicitly supplied numbers including zero", () => {
    const result = extract(support);
    expect(result.summary).toEqual({ inferred: 0, unresolved: 0 });
    expect(result.drafts.workloads[0]).toMatchObject({
      values: {
        modelId: "astra-6.3",
        providerId: "openai",
        monthlyRequests: 40000,
        averageInputTokens: 1200,
        averageOutputTokens: 250,
        delayable24hPercent: 0,
      },
      metadata: { monthlyRequests: { status: "explicit" } },
    });
  });
  it("keeps separate workloads, assumptions and unresolved fields without zero defaults", () => {
    const { drafts, summary, warnings } = extract(support, tickets);
    const [first, second] = drafts.workloads;
    expect(summary).toEqual({ inferred: 3, unresolved: 7 });
    expect(warnings).toHaveLength(1);
    expect(first.id).not.toBe(second.id);
    expect(second.values).toEqual({
      monthlyRequests: 3000,
      name: "Ticket classifier",
      task: "classification",
    });
    expect(second.metadata.monthlyRequests).toMatchObject({
      status: "inferred",
      reason: expect.stringContaining("30-day"),
    });
    const row = reviewDraft(second);
    expect(row.delayable24hPercent).toBe("");
    expect(row.repeatedPrefixPercent).toBe("");
    expect(provenance(second, row, "modelId", false)?.label).toBe("Unresolved");
    expect(provenance(second, row, "task", false)?.label).toBe("Inferred");
    expect(provenance(second, row, "task", true)?.label).toBe("Confirmed estimate");
    expect(provenance(second, { ...row, task: "chat" }, "task", true)).toBeUndefined();
  });
  it("marks time conversions and implied providers as estimates", () => {
    const raw = {
      ...support,
      modelId: "GPT-6.3 Astra",
      providerId: null,
      monthlyRequests: explicit(1200, "1.2k"),
      period: "day",
    };
    const result = normalizeExtraction(
      { workloads: [raw] },
      description
        .replace("gpt-6.3-astra", "GPT-6.3 Astra")
        .replace("40,000 chats per month", "1.2k chats per day"),
    );
    expect(result.drafts.workloads[0]).toMatchObject({
      values: { providerId: "openai", monthlyRequests: 36000 },
      metadata: {
        providerId: { status: "inferred" },
        monthlyRequests: { status: "inferred" },
      },
    });
  });
  it("accepts slash periods and leaves a guessed 100% share unresolved", () => {
    const guess = { value: 100, basis: "inferred", note: "Nightly job" };
    const raw = { ...tickets, repeatedPrefixPercent: guess, delayable24hPercent: guess };
    const [line] = normalizeExtraction(
      { workloads: [raw] },
      "GPT-class ticket classification 700/week",
    ).drafts.workloads;
    expect(line.values.monthlyRequests).toBe(3000);
    expect(line.metadata.delayable24hPercent?.status).toBe("unresolved");
    expect(line.metadata.repeatedPrefixPercent?.status).toBe("unresolved");
  });
  it.each(["GPT-class", "unknown-v1", "gemini-3.5-flash-lite"])(
    "never resolves an unknown, ambiguous or ungrounded reference %s",
    (modelId) => {
      const line = extract({ ...tickets, modelId }).drafts.workloads[0];
      expect(line.values.modelId).toBeUndefined();
      expect(line.metadata.modelId?.status).toBe("unresolved");
    },
  );
  it("does not convert a bare count of 100 into full batch eligibility", () => {
    const line = { ...tickets, delayable24hPercent: explicit(100) };
    const from = (suffix: string) =>
      normalizeExtraction({ workloads: [line] }, description + suffix).drafts
        .workloads[0];
    expect(from(" Another 100 tickets.").metadata.delayable24hPercent?.status).toBe(
      "unresolved",
    );
    expect(from(" 100% delayable.").values.delayable24hPercent).toBe(100);
  });
  it("requires correction of provider conflicts even with a known model", () => {
    const line = normalizeExtraction(
      { workloads: [{ ...support, providerId: "Groq" }] },
      description.replace("OpenAI", "Groq"),
    ).drafts.workloads[0];
    expect(line.values.providerId).toBe("groq");
    expect(line.values.modelId).toBeUndefined();
    expect(line.metadata.modelId?.status).toBe("unresolved");
  });
  it.each([
    { task: explicit("malware") },
    { qualityRequirement: explicit("lowest") },
    { period: null },
    { averageInputTokens: explicit(-1) },
    { averageOutputTokens: explicit(Infinity) },
    { monthlyRequests: explicit(40, "40,000") },
    { delayable24hPercent: explicit(101) },
    { task: { value: "chat", basis: "inferred", note: "" } },
    { cost: 0 },
    {
      averageOutputTokens: { value: 180000, basis: "inferred", note: "Beyond context." },
    },
  ])("rejects invalid fields, evidence or limits %j", (change) => {
    expect(() => extract({ ...support, ...change })).toThrow();
  });
  it("rejects empty, incomplete and oversized envelopes", () => {
    expect(() => extract()).toThrow();
    expect(() => extract({ task: "chat" })).toThrow();
    expect(() => extract(...Array(6).fill(support))).toThrow();
    expect(() =>
      normalizeExtraction({ workloads: [support, tickets] }, description, 1),
    ).toThrow();
  });
});

describe("confirmed review handoff", () => {
  it("preserves other manual rows, allows replacement and requires explicit recalculation", () => {
    const row = reviewDraft(extract(support).drafts.workloads[0]);
    const current = [{ ...row, id: "old", name: "Manual" }];
    expect(hasConfiguration(current)).toBe(true);
    expect(hasConfiguration([createDraft("blank")])).toBe(false);
    const appended = applyReview(current, [row], "append")!;
    expect(appended).toEqual([...current, row]);
    expect(applyReview(current, [row], "replace")).toEqual([row]);
    expect(analyze(validateDrafts(appended).submission).view).toBe("report");
    const edited = updateDraft(appended, row.id, "monthlyRequests", "");
    expect(edited[0]).toEqual(current[0]);
    expect(analyze(validateDrafts(edited).submission)).toEqual({ view: "editor" });
  });
  it("rejects unfinished lines, colliding IDs and too many rows", () => {
    const [valid, incomplete] = extract(support, tickets).drafts.workloads.map(
      reviewDraft,
    );
    expect(applyReview([valid], [incomplete], "replace")).toBeUndefined();
    expect(applyReview([valid], [valid], "append")).toBeUndefined();
    expect(
      applyReview(
        Array.from({ length: limits.workloads }, (_, i) => createDraft(String(i))),
        [valid],
        "append",
      ),
    ).toBeUndefined();
  });
});
