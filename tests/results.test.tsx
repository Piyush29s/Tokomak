import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { generateOptimizationReport } from "@/features/optimizer";
import { chartScale } from "@/features/results/presentation";
import { ResultsDashboard } from "@/features/results/results-dashboard";
import { analyze } from "@/features/workload/analysis";
import { percent, usd, volume } from "@/lib/format";
import type { Workload } from "@/types/domain";
import type { OptimizationReport } from "@/types/optimization";

import { base, sample } from "./optimizer/fixtures";

vi.mock("@/data/catalogue", async () => ({
  catalogue: (await import("./optimizer/fixtures")).fixtureCatalogue,
}));

function report(...workloads: Workload[]) {
  return generateOptimizationReport({ workloads });
}
function render(data: OptimizationReport) {
  return renderToStaticMarkup(
    <ResultsDashboard
      report={data}
      capacitySlot="CAPACITY_SLOT"
      priceAlertSlot="ALERT_SLOT"
    />,
  );
}
function text(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("report presentation", () => {
  it("preserves small amounts, bounds percentages, and distinguishes unavailable inputs", () => {
    expect(usd(1234567.456)).toBe("$1,234,567.46");
    expect(usd(0.00003)).toBe("$0.00003");
    expect(usd(0.00000001)).toBe("< $0.000001");
    expect(usd(21460000000, "compact")).toBe("$21.46B");
    expect(usd(0.00000001, "precise")).toBe("$0.00000001");
    expect(usd(0)).toBe("$0.00");
    expect(usd(undefined)).toBe("Unavailable");
    expect(percent(0.0001)).toBe("< 0.01%");
    expect(percent(99.999)).toBe("> 99.99%");
    expect(percent(NaN)).toBe("Unavailable");
    expect(volume(9007199254740993n)).toBe("9,007,199,254,740,993");
    expect(volume(1350000, true)).toBe("1.35M");
    expect(volume(null)).toBe("Unavailable");
  });
  it("renders engine technical metrics separately from Meterline and all three scenario bars", () => {
    const data = report(sample);
    const html = render(data);
    const overview = text(
      html.split('<section aria-label="Technical savings"')[1].split("</section>")[0],
    );
    expect(overview).toContain(
      "Current monthly spend $12.00 Optimized monthly spend $3.77 Monthly savings $8.23 Annual savings $98.78",
    );
    expect(overview).toContain(percent(data.technicalSavings.percent));
    expect(overview).not.toContain(usd(data.optimizedMonthlyUsd));
    const capacity = text(html.split('id="capacity"')[1].split("</section>")[0]);
    expect(capacity).toContain("Meterline is fictional");
    expect(capacity).toContain(usd(data.savings.annualUsd));
    expect(capacity).toContain(usd(data.meterline.discountUsd));
    const heights = [...html.matchAll(/class="bar" style="height:([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(heights).toEqual(
      [data.baseline.totalUsd, data.recommended.totalUsd, data.optimizedMonthlyUsd].map(
        (value) => chartScale(value, data.baseline.totalUsd),
      ),
    );
    const levers = text(
      html.split('class="panel chart breakdown"')[1].split("</figure>")[0],
    );
    expect(levers).toContain("Model replacement $5.00");
    expect(levers).toContain("Intelligent routing $0.00");
    expect(levers).not.toContain("Meterline");
  });
  it("keeps fractional-cent credits in the accessible reconciliation table", () => {
    const data = report(sample);
    const table = text(
      render(data).split('<table class="report-amounts">')[1].split("</table>")[0],
    );
    expect(table).toContain(
      "Model replacement $5.00 Batch processing $2.20 Prompt caching $1.03125 Intelligent routing $0.00",
    );
    expect(table).toContain("Total technical savings $8.23125 Optimized cost $3.76875");
    expect(table).toContain("Fictional discount $0.75375 Hypothetical cost $3.015");
  });
  it("renders separate named and unnamed lines with correct aggregate spend", () => {
    const data = report(
      { ...sample, name: "Review queue" },
      { ...base, id: "another", task: "code" },
    );
    const html = render(data);
    expect(text(html)).toContain("2 workloads");
    expect(text(html)).toContain("Review queue");
    expect(text(html)).toContain("Workload 2");
    expect(text(html)).toContain(usd(data.recommended.totalUsd));
    expect(html.match(/class="workload-result panel"/g)).toHaveLength(2);
    expect(html).not.toContain("Edit workloads");
  });
  it.each([
    [1000, "Limited savings", "ALERT_SLOT"],
    [15000, "Standard savings", ""],
    [300000, "High savings", "CAPACITY_SLOT"],
  ] as const)(
    "renders the engine classification for %i requests",
    (monthlyRequests, label, slot) => {
      const output = text(render(report({ ...base, monthlyRequests })));
      expect(output).toContain(label);
      expect(output.includes("ALERT_SLOT")).toBe(slot === "ALERT_SLOT");
      expect(output.includes("CAPACITY_SLOT")).toBe(slot === "CAPACITY_SLOT");
    },
  );
  it("shows the engine's best three standalone alternatives and highlights only the winner", () => {
    const data = report({ ...base, task: "classification" });
    const html = render(data);
    expect(html.match(/class="chosen"/g)).toHaveLength(1);
    expect(text(html)).toContain("Model alternatives (3)");
    for (const alternative of data.results[0].alternatives) {
      expect(text(html)).toContain(alternative.name);
      expect(text(html)).toContain(alternative.rationale);
      expect(text(html)).toContain(usd(alternative.monthlyCost.totalUsd));
    }
    expect(html).toContain("https://example.com/prices");
  });
  it("retains an efficient deployment and explains when no alternatives qualify", () => {
    const data = report({
      ...base,
      task: "rag",
      qualityRequirement: "frontier-only",
      delayable24hPercent: 50,
    });
    const output = text(render(data));
    expect(output).toContain("Already efficient");
    expect(output).toContain("Keep current model");
    expect(output).toContain("No eligible alternatives");
    expect(output).toContain("Unsupported or unverified. Fixture has no verified price.");
    expect(output).toContain("Not applicable. No whole repeated input tokens.");
  });
  it("keeps an ineligible baseline for review without calling it efficient", () => {
    const html = text(
      render(
        report({
          ...base,
          modelId: "sol-6.2",
          providerId: "google",
          qualityRequirement: "frontier-only",
        }),
      ),
    );
    expect(html).toContain("Review required");
    expect(html).toContain("No qualifying plan within budget");
    expect(html).not.toContain("Already efficient");
  });
  it("describes the selected weighted split and unavailable caching on the batch group", () => {
    const data = generateOptimizationReport(
      {
        workloads: [
          {
            ...base,
            task: "rag",
            averageOutputTokens: 0,
            repeatedPrefixPercent: 100,
            delayable24hPercent: 20,
          },
        ],
      },
      { routingSimplePercent: 20 },
    );
    const html = text(render(data));
    expect(html).toContain("Simple · 200 requests");
    expect(html).toContain("Complex · 800 requests");
    expect(html).toContain("Estimated combined cost $2.80 / mo");
    expect(html).toContain(
      "(batch) · Unsupported or unverified. Fixture has no verified price.",
    );
    expect(html).toContain("Model replacement $0.00");
  });
  it("never invents a reduction for zero usage or a report for an empty collection", () => {
    const data = report({ ...base, monthlyRequests: 0 });
    const html = render(data);
    expect(text(html)).toContain("No current spend to reduce");
    expect(text(html)).toContain("Cost reduction N/A");
    expect(html).not.toMatch(/NaN|Infinity/);
    expect(chartScale(0, 0)).toBe("0%");
    expect(text(render({ ...data, results: [] }))).toContain("No workloads to analyze");
  });
  it("drops the previous report on invalidation, recovers from failure and recalculates with edited volume", () => {
    const first = analyze({ workloads: [sample] });
    expect(first.view).toBe("report");
    expect(analyze()).toEqual({ view: "editor" });
    const failed = analyze({ workloads: [{ ...sample, monthlyRequests: -1 }] });
    expect(failed.view).toBe("error");
    expect(failed).not.toHaveProperty("report");
    const revised = analyze({ workloads: [{ ...sample, monthlyRequests: 2000 }] });
    if (first.view !== "report" || revised.view !== "report")
      throw Error("Missing report");
    expect(first.report.baseline.totalUsd).toBe(12);
    expect(revised.report.baseline.totalUsd).toBe(24);
  });
});
