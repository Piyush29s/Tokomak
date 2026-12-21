import { Activity, ArrowRight } from "lucide-react";
import Link from "next/link";

import { calculateBaseline } from "@/features/optimizer";
import { usd, volume } from "@/lib/format";
import type { WorkloadSubmission } from "@/types/domain";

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
            <dd>{stats ? volume(stats.requests) : "—"}</dd>
          </div>
          <div>
            <dt>Input tokens / mo</dt>
            <dd>{stats ? volume(stats.input) : "—"}</dd>
          </div>
          <div>
            <dt>Output tokens / mo</dt>
            <dd>{stats ? volume(stats.output) : "—"}</dd>
          </div>
        </dl>
        <div className="estimate" aria-live="polite">
          <div className="technical">Estimated monthly spend</div>
          <strong>{stats ? usd(stats.monthly) : "—"}</strong>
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
