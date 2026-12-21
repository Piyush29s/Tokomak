import { Activity, ArrowRight, CircleAlert } from "lucide-react";
import Link from "next/link";

import { calculateBaseline } from "@/features/optimizer";
import type { WorkloadSubmission } from "@/types/domain";
import type { OptimizationReport } from "@/types/optimization";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function cost(amount: number) {
  return amount > 0 && amount < 0.01 ? "< $0.01" : dollars.format(amount);
}
export function summarize(submission: WorkloadSubmission) {
  let requests = 0,
    input = 0n,
    output = 0n,
    monthly = 0;
  for (const row of submission.workloads) {
    const baseline = calculateBaseline(row);
    requests += row.monthlyRequests;
    input += BigInt(baseline.usage.monthlyInputTokens);
    output += BigInt(baseline.usage.monthlyOutputTokens);
    monthly += baseline.monthlyCost.totalUsd;
  }
  return { requests, input, output, monthly };
}

export function WorkloadSummary({
  count,
  submission,
  attempted,
  failure,
}: {
  count: number;
  submission?: WorkloadSubmission;
  attempted: boolean;
  failure: string;
}) {
  let stats;
  let issue = "";
  if (submission) {
    try {
      stats = summarize(submission);
    } catch {
      issue = "Baseline unavailable. Check the current model and token counts.";
    }
  } else
    issue = attempted
      ? "Check the highlighted fields before calculating."
      : "Complete all workloads to see your estimate.";
  return (
    <aside className="summary">
      <div className="panel">
        <h2>
          <Activity size={20} />
          Workload summary
        </h2>
        <dl>
          <div>
            <dt>Workloads</dt>
            <dd>{count}</dd>
          </div>
          <div>
            <dt>Monthly requests</dt>
            <dd>{stats?.requests.toLocaleString("en-US") ?? "—"}</dd>
          </div>
          <div>
            <dt>Input tokens / mo</dt>
            <dd>{stats?.input.toLocaleString("en-US") ?? "—"}</dd>
          </div>
          <div>
            <dt>Output tokens / mo</dt>
            <dd>{stats?.output.toLocaleString("en-US") ?? "—"}</dd>
          </div>
        </dl>
        <div className="estimate" aria-live="polite">
          <div className="technical">Estimated monthly spend</div>
          <strong>{stats ? cost(stats.monthly) : "—"}</strong>
          <p className={attempted && issue ? "warning" : "hint"}>
            {issue || "USD at standard rates before optimizations."}
          </p>
        </div>
        <button className="button primary" type="submit" disabled={!count}>
          Calculate Potential Savings <ArrowRight size={17} />
        </button>
        {failure && (
          <p role="alert" id="calculation-error" tabIndex={-1} className="field-error">
            {failure}
          </p>
        )}
      </div>
      <Link href="/methodology" className="text-link">
        How estimates work <ArrowRight size={15} />
      </Link>
    </aside>
  );
}

export function ResultSummary({ report }: { report: OptimizationReport }) {
  const needsReview = report.results.some((row) => row.strategy === "review");
  return (
    <section
      id="result"
      tabIndex={-1}
      className="panel result"
      aria-labelledby="estimate-title"
    >
      <p className="eyebrow">Calculation complete</p>
      <h2 id="estimate-title">Savings estimate</h2>
      <dl>
        <div>
          <dt>Current monthly spend</dt>
          <dd>{cost(report.baseline.totalUsd)}</dd>
        </div>
        <div>
          <dt>Optimized monthly spend</dt>
          <dd>{cost(report.recommended.totalUsd)}</dd>
        </div>
        <div>
          <dt>Estimated annual savings</dt>
          <dd>{cost(report.technicalSavings.annualUsd)}</dd>
        </div>
      </dl>
      <p>
        Technical estimates in USD. Excludes the fictional{" "}
        {report.meterline.discountPercent}% Meterline committed-capacity discount. Actual
        savings may vary.
      </p>
      {needsReview && (
        <p className="notice">
          <CircleAlert size={18} />
          Some workloads have no qualifying model within budget. Their baseline spend is
          unchanged.
        </p>
      )}
    </section>
  );
}
