"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  CircleAlert,
  Clock3,
  Coins,
  Database,
  FlaskConical,
  Layers,
  PencilLine,
  RefreshCw,
  TrendingDown,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { DashboardReport as OptimizationReport } from "@/features/reports/snapshot";
import { percent, usd, volume } from "@/lib/format";

import { CostComparisonChart, SavingsBreakdownChart } from "./charts";
import { leverNames, technicalLevers } from "./presentation";
import { WorkloadResultCard } from "./workload-result";

type Props = {
  report: OptimizationReport;
  generatedAt?: string;
  onEdit?: () => void;
  onRecalculate?: () => void;
  saveAction?: ReactNode;
  shareSlot?: ReactNode;
  contactSlot?: ReactNode;
  capacitySlot?: ReactNode;
  priceAlertSlot?: ReactNode;
};

function FinancialOverview({ report }: { report: OptimizationReport }) {
  const { baseline, recommended, technicalSavings: savings } = report;
  const metrics = [
    ["Current monthly spend", baseline.totalUsd, Wallet],
    ["Optimized monthly spend", recommended.totalUsd, ChartNoAxesCombined],
    ["Monthly savings", savings.monthlyUsd, Coins],
    ["Annual savings", savings.annualUsd, CalendarDays],
  ] as const;
  const largest = technicalLevers.reduce((a, b) =>
    report.contributions[b] > report.contributions[a] ? b : a,
  );
  const review = report.results.filter((row) => row.strategy === "review").length;
  const classification = {
    high: "High savings",
    standard: "Standard savings",
    limited: "Limited savings",
    "already-efficient": "Already efficient",
  };
  const caption =
    baseline.totalUsd === 0
      ? "No current spend to reduce."
      : savings.monthlyUsd > 0
        ? `${leverNames[largest]} contributes the most at ${usd(report.contributions[largest])} per month.`
        : review
          ? "No qualifying lower-cost plan was found."
          : "Your current configuration appears efficient under these assumptions.";
  return (
    <section aria-label="Technical savings" className="overview">
      <p className="basis">
        Technical estimates in USD · Excludes the fictional Meterline discount
      </p>
      <dl className="metric-grid">
        {metrics.map(([label, value, Icon], i) => (
          <div className={i >= 2 && value > 0 ? "panel positive" : "panel"} key={label}>
            <dt>
              <Icon size={18} />
              {label}
            </dt>
            <dd className={usd(value).length > 12 ? "long-value" : ""}>{usd(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="reduction panel">
        <div className="reduction-label">
          <TrendingDown size={19} /> Cost reduction
          <strong className={savings.percent > 0 ? "positive" : ""}>
            {baseline.totalUsd > 0 ? percent(savings.percent) : "N/A"}
          </strong>
        </div>
        <div className="reduction-track" aria-hidden="true">
          <span style={{ width: savings.percent + "%" }} />
        </div>
        <div className="reduction-values">
          {usd(baseline.totalUsd, "compact")} <ArrowDownRight size={16} />
          {usd(recommended.totalUsd, "compact")}
        </div>
      </div>
      <div className="reading">
        <strong>
          {review && savings.monthlyUsd === 0
            ? "Review required"
            : baseline.totalUsd === 0
              ? "Zero baseline"
              : classification[report.classification]}
        </strong>
        <span>{caption}</span>
        {report.classification === "high" && (
          <a href="#capacity">
            Meterline estimate · {usd(report.meterline.discountUsd, "compact")} extra / mo{" "}
            <ArrowDownRight size={15} />
          </a>
        )}
      </div>
      {review > 0 && (
        <p className="notice">
          <CircleAlert size={19} />
          {review} {review === 1 ? "workload has" : "workloads have"} no qualifying plan
          within budget. Baseline spend is unchanged for those requests.
        </p>
      )}
    </section>
  );
}

function CommittedCapacity({
  report,
  children,
}: {
  report: OptimizationReport;
  children?: ReactNode;
}) {
  const { meterline, classification } = report;
  return (
    <section id="capacity" className={"capacity panel " + classification}>
      <div className="section-title">
        <FlaskConical />
        <h2>Meterline capacity</h2>
        <span className="tag caution">Hypothetical</span>
      </div>
      <p>
        Meterline is fictional. The assignment assumes an extra{" "}
        {percent(meterline.discountPercent)} off eligible token spend. No commercial rate
        is verified or guaranteed.
      </p>
      <dl className="capacity-grid">
        <div>
          <dt>Technical cost / mo</dt>
          <dd>{usd(report.recommended.totalUsd)}</dd>
        </div>
        <div>
          <dt>Extra savings / mo</dt>
          <dd>{usd(meterline.discountUsd)}</dd>
        </div>
        <div>
          <dt>Hypothetical cost / mo</dt>
          <dd>{usd(report.optimizedMonthlyUsd)}</dd>
        </div>
        <div>
          <dt>Combined annual savings</dt>
          <dd>{usd(report.savings.annualUsd)}</dd>
        </div>
      </dl>
      {classification === "high" && children}
    </section>
  );
}

function Assumptions({ report }: { report: OptimizationReport }) {
  return (
    <details className="panel report-disclosure assumptions">
      <summary>
        Assumptions and calculation order
        <ChevronDown />
      </summary>
      <div>
        <p>
          Catalogue {report.catalogueVersion} uses published pricing verified on{" "}
          {report.verifiedOn}. Task ratings combine provider evidence and engineering
          judgment. Validate performance on representative requests before switching.
        </p>
        <p>
          Each workload uses one plan. Replacement and routing are mutually exclusive. We
          price batches on eligible traffic, then cache each group only where compatible.
          An intermediate cost increase must be recovered before any additional savings
          receive credit. Meterline applies once, after technical optimization.
        </p>
        <table className="report-amounts">
          <caption>Monthly amounts before display rounding (USD)</caption>
          <tbody>
            <tr>
              <th scope="row">Current cost</th>
              <td>{usd(report.baseline.totalUsd, "precise")}</td>
            </tr>
            {technicalLevers.map((key) => (
              <tr key={key}>
                <th scope="row">{leverNames[key]}</th>
                <td>{usd(report.contributions[key], "precise")}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">Total technical savings</th>
              <td>{usd(report.technicalSavings.monthlyUsd, "precise")}</td>
            </tr>
            <tr>
              <th scope="row">Optimized cost</th>
              <td>{usd(report.recommended.totalUsd, "precise")}</td>
            </tr>
            <tr className="caution">
              <th scope="row">Fictional discount</th>
              <td>{usd(report.meterline.discountUsd, "precise")}</td>
            </tr>
            <tr className="caution">
              <th scope="row">Hypothetical cost</th>
              <td>{usd(report.optimizedMonthlyUsd, "precise")}</td>
            </tr>
          </tbody>
        </table>
        <ul>
          {report.assumptions.map((a) => (
            <li key={a.description}>{a.description}</li>
          ))}
        </ul>
        <Link href="/methodology" className="text-link">
          Read the methodology <ArrowUpRight size={16} />
        </Link>
      </div>
    </details>
  );
}

export function ResultsDashboard({
  report,
  generatedAt,
  onEdit,
  onRecalculate,
  saveAction,
  shareSlot,
  contactSlot,
  capacitySlot,
  priceAlertSlot,
}: Props) {
  const count = report.results.length;
  const edit = onEdit && (
    <button type="button" className="button" onClick={onEdit}>
      <PencilLine size={16} /> Edit workloads
    </button>
  );
  if (!count)
    return (
      <section className="shell dashboard">
        <h1 id="result" tabIndex={-1}>
          No workloads to analyze
        </h1>
        <p>Add a valid workload to calculate an estimate.</p>
        {edit}
      </section>
    );
  return (
    <div className="shell dashboard">
      <header className="report-header">
        <div>
          <p className="eyebrow">Cost analytics</p>
          <h1 id="result" tabIndex={-1}>
            Optimization report
          </h1>
          <div className="report-meta">
            <span>
              <Layers />
              {volume(count)} {count === 1 ? "workload" : "workloads"}
            </span>
            <span>
              <Database />
              Pricing verified {report.verifiedOn}
            </span>
            <span>Catalogue {report.catalogueVersion}</span>
            {generatedAt && (
              <span>
                <Clock3 />
                <time dateTime={generatedAt}>
                  Calculated {new Date(generatedAt).toISOString().slice(0, 10)}{" "}
                  {new Date(generatedAt).toLocaleTimeString("en-GB", {
                    hour12: false,
                    timeZone: "UTC",
                  })}{" "}
                  UTC
                </time>
              </span>
            )}
          </div>
        </div>
        <div className="actions">
          {edit}
          {saveAction}
          {onRecalculate && (
            <button type="button" className="button primary" onClick={onRecalculate}>
              <RefreshCw size={16} />
              Recalculate
            </button>
          )}
        </div>
      </header>
      {shareSlot}
      <FinancialOverview report={report} />
      {(report.classification === "limited" ||
        report.classification === "already-efficient") &&
        priceAlertSlot}
      <div className="analysis-layout">
        <section className="report-charts" aria-label="Financial charts">
          <CostComparisonChart report={report} />
          <SavingsBreakdownChart report={report} />
        </section>
        <section className="analysis-list">
          <div className="workload-heading">
            <h2>Workload analysis</h2>
            <span className="technical">
              {volume(count)} {count === 1 ? "workload" : "workloads"}
            </span>
          </div>
          <p>
            Estimates depend on task quality, cache reuse and request timing. Test
            recommendations before switching.
          </p>
          {report.results.map((row, i) => (
            <WorkloadResultCard
              key={row.workload.id}
              row={row}
              number={i + 1}
              expanded={count === 1}
            />
          ))}
        </section>
        <CommittedCapacity report={report}>{capacitySlot}</CommittedCapacity>
      </div>
      <Assumptions report={report} />
      {contactSlot}
    </div>
  );
}
