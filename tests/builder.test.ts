import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { generateOptimizationReport } from "@/features/optimizer";
import {
  appendDraft,
  createDraft,
  removeDraft,
  updateDraft,
  validateDrafts,
} from "@/features/workload/drafts";
import { draftKey, restoreDrafts, saveDrafts } from "@/features/workload/persistence";
import { summarize } from "@/features/workload/summary";
import { getModelById, getModelsByProvider } from "@/lib/catalogue";
import { limits } from "@/schemas/workload";

const complete = createDraft("analysis", {
  name: "Summaries",
  providerId: "openai",
  modelId: "astra-6.3",
  monthlyRequests: 100000,
  averageInputTokens: 4096,
  averageOutputTokens: 256,
  task: "summarisation",
  qualityRequirement: "good-enough",
  repeatedPrefixPercent: 50.25,
  delayable24hPercent: 25,
});

describe("manual workloads", () => {
  it("adds blank and independent duplicate rows and preserves siblings on edit and removal", () => {
    const first = appendDraft([complete], "other", complete);
    const rows = appendDraft(first, "blank");
    expect(rows[2].monthlyRequests).toBe("");
    expect(rows[1]).toEqual({ ...complete, id: "other" });
    const edited = updateDraft(rows, "other", "monthlyRequests", "0");
    expect(edited[0]).toBe(complete);
    expect(edited[1].monthlyRequests).toBe("0");
    expect(removeDraft(edited, "other")).toEqual([complete, createDraft("blank")]);
    expect(removeDraft([complete], complete.id)).toEqual([]);
  });
  it("refuses duplicate IDs and additions at the submission limit", () => {
    const rows = Array.from({ length: limits.workloads }, (_, i) =>
      createDraft(String(i)),
    );
    expect(appendDraft([complete], complete.id)).toEqual([complete]);
    expect(appendDraft(rows, "extra")).toBe(rows);
    expect(validateDrafts([complete, complete]).submission).toBeUndefined();
  });
  it("clears incompatible models and rejects mismatches submitted directly", () => {
    const next = updateDraft([complete], complete.id, "providerId", "groq");
    expect(next[0].modelId).toBe("");
    expect(
      validateDrafts([{ ...complete, providerId: "groq" }]).errors.get(complete.id)
        ?.modelId,
    ).toBeTruthy();
    const valid = updateDraft(
      next,
      complete.id,
      "modelId",
      getModelsByProvider("groq")[0].id,
    );
    expect(validateDrafts(valid).submission).toBeDefined();
  });
  it("distinguishes blank and invalid values from zero and preserves decimal percentages", () => {
    for (const value of ["", " ", "-1", "1.5", "0x20", "2 tokens", "Infinity"]) {
      const rejected = validateDrafts([{ ...complete, monthlyRequests: value }]);
      expect(rejected.errors.get(complete.id)?.monthlyRequests).toBeTruthy();
      expect(rejected.submission).toBeUndefined();
    }
    const accepted = validateDrafts([{ ...complete, monthlyRequests: "0" }]);
    expect(accepted.submission?.workloads[0]).toMatchObject({
      monthlyRequests: 0,
      repeatedPrefixPercent: 50.25,
    });
  });
  it("attributes percentage, missing task and quality errors to the right card", () => {
    const other = {
      ...complete,
      id: "other",
      task: "",
      qualityRequirement: "",
      repeatedPrefixPercent: "-5",
      delayable24hPercent: "101",
    };
    const result = validateDrafts([complete, other]);
    expect(result.errors.size).toBe(1);
    expect(Object.keys(result.errors.get("other") ?? {}).sort()).toEqual([
      "delayable24hPercent",
      "qualityRequirement",
      "repeatedPrefixPercent",
      "task",
    ]);
  });
  it("uses the selected deployment's output cap", () => {
    const model = getModelById(complete.modelId)!;
    const invalid = {
      ...complete,
      averageOutputTokens: String(model.maxOutputTokens! + 1),
    };
    expect(
      validateDrafts([invalid]).errors.get(complete.id)?.averageOutputTokens,
    ).toContain(model.name);
  });
  it("feeds validated manual values to the same report engine as the live baseline", () => {
    const { submission } = validateDrafts(appendDraft([complete], "second", complete));
    expect(submission).toBeDefined();
    const totals = summarize(submission!);
    const report = generateOptimizationReport(submission);
    expect(totals).toMatchObject({
      requests: 200000,
      input: 819200000n,
      output: 51200000n,
    });
    expect(totals.monthly).toBeCloseTo(report.baseline.totalUsd, 8);
    expect(report.technicalSavings.monthlyUsd).toBeCloseTo(
      totals.monthly - report.recommended.totalUsd,
      8,
    );
  });
});

describe("local draft persistence", () => {
  const values = new Map<string, string>();
  beforeEach(() => {
    values.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  it("round-trips complete and unfinished rows without saving reports or extra properties", () => {
    const partial = {
      ...createDraft("unfinished"),
      name: "Another line",
      providerId: "groq",
    };
    expect(saveDrafts([{ ...complete, ...{ secret: "unexpected" } }, partial])).toBe(
      "saved",
    );
    const stored = JSON.parse(values.get(draftKey)!);
    expect(Object.keys(stored).sort()).toEqual(["version", "workloads"]);
    expect(stored.workloads[0]).not.toHaveProperty("secret");
    expect(restoreDrafts()).toEqual({ status: "saved", rows: [complete, partial] });
  });
  it("preserves a deliberately cleared percentage across reload and still requires confirmation", () => {
    const row = { ...complete, repeatedPrefixPercent: "", delayable24hPercent: "0" };
    expect(saveDrafts([row])).toBe("saved");
    const { rows } = restoreDrafts();
    expect(rows).toEqual([row]);
    expect(validateDrafts(rows).submission).toBeUndefined();
  });
  it("fails safely on corrupt, obsolete, incompatible and duplicate stored rows", () => {
    for (const value of [
      "{",
      "null",
      JSON.stringify({ version: 0, workloads: [{ id: "old" }] }),
      JSON.stringify({
        version: 1,
        workloads: [{ id: "a", providerId: "google", modelId: complete.modelId }],
      }),
      JSON.stringify({ version: 1, workloads: [{ id: "a", monthlyRequests: -3 }] }),
      JSON.stringify({ version: 1, workloads: [{ id: "a" }, { id: "a" }] }),
    ]) {
      values.set(draftKey, value);
      expect(restoreDrafts()).toEqual({
        status: "invalid",
        rows: [createDraft("initial")],
      });
      expect(values.get(draftKey)).toBe(value);
    }
  });
  it("keeps the last restorable draft during invalid edits and removes only this app's key on reset", () => {
    values.set("other", "untouched");
    saveDrafts([complete]);
    expect(saveDrafts([{ ...complete, repeatedPrefixPercent: "150" }])).toBe("editing");
    expect(restoreDrafts().rows).toEqual([complete]);
    expect(saveDrafts([])).toBe("empty");
    expect(values.has(draftKey)).toBe(false);
    expect(values.get("other")).toBe("untouched");
    expect(restoreDrafts().rows).toEqual([createDraft("initial")]);
  });
  it("continues without storage access", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("blocked");
      },
    });
    expect(restoreDrafts().status).toBe("unavailable");
    expect(saveDrafts([complete])).toBe("unavailable");
    expect(saveDrafts([])).toBe("unavailable");
  });
});
