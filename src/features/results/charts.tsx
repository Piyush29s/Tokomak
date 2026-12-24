import {
  ChartColumn,
  Cpu,
  DatabaseZap,
  GitFork,
  Layers3,
  SlidersHorizontal,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import type { DashboardReport as OptimizationReport } from "@/features/reports/snapshot";
import { usd } from "@/lib/format";

import { chartScale, leverNames, technicalLevers } from "./presentation";

function ChartItem({
  children,
  hint,
  className,
}: {
  children: ReactNode;
  hint: string;
  className: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-describedby={id}
      onMouseMove={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      onClick={() => setVisible(true)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setVisible(false);
      }}
    >
      {children}
      <span id={id} role="tooltip" hidden={!visible}>
        {hint}
      </span>
    </button>
  );
}

const leverInfo = {
  "model-selection": [
    Cpu,
    "Credit for moving all requests to an eligible model at a lower list cost.",
  ],
  batch: [Layers3, "Credit for using batch prices on requests that can wait 24 hours."],
  "prompt-caching": [
    DatabaseZap,
    "Credit for repeated prefixes after cache creation, reads and storage.",
  ],
  routing: [
    GitFork,
    "Credit for a hypothetical split between two eligible models. No traffic is routed.",
  ],
} as const;

export function CostComparisonChart({ report }: { report: OptimizationReport }) {
  const prices = [
    ["Current", report.baseline.totalUsd, "At standard list rates before optimization."],
    [
      "Optimized",
      report.recommended.totalUsd,
      "After the selected technical changes, excluding Meterline.",
    ],
    [
      "Meterline¹",
      report.optimizedMonthlyUsd,
      "After the fictional capacity discount on eligible spend.",
    ],
  ] as const;
  return (
    <figure className="panel chart comparison">
      <figcaption>
        <ChartColumn /> Monthly cost comparison
      </figcaption>
      <div className="column-plot">
        <span className="axis-label">USD / month</span>
        {prices.map(([label, value, description]) => (
          <ChartItem
            key={label}
            className="column-item"
            hint={usd(value) + " per month. " + description}
          >
            <span className="bar-space" aria-hidden="true">
              <span
                className="bar"
                style={{ height: chartScale(value, report.baseline.totalUsd) }}
              />
            </span>
            <span className="bar-label">{label}</span>
            <strong>{usd(value, "compact")}</strong>
          </ChartItem>
        ))}
        <span className="zero-axis" aria-hidden="true">
          $0
        </span>
      </div>
      <p>¹ Meterline includes a fictional capacity discount.</p>
    </figure>
  );
}

export function SavingsBreakdownChart({ report }: { report: OptimizationReport }) {
  return (
    <figure className="panel chart breakdown">
      <figcaption>
        <SlidersHorizontal /> Monthly savings by lever
      </figcaption>
      <div className="lever-plot">
        {technicalLevers.map((key) => {
          const [Icon, description] = leverInfo[key];
          const value = report.contributions[key];
          return (
            <ChartItem
              key={key}
              className="lever-item"
              hint={usd(value, "precise") + " per month. " + description}
            >
              <span>
                <Icon />
                {leverNames[key]}
                <strong className={value > 0 ? "positive" : ""}>
                  {usd(value, "compact")}
                </strong>
              </span>
              <span className="track" aria-hidden="true">
                <span
                  style={{ width: chartScale(value, report.technicalSavings.monthlyUsd) }}
                />
              </span>
            </ChartItem>
          );
        })}
      </div>
      <p>
        Share of technical savings from selected plans only. Values round independently.
      </p>
    </figure>
  );
}
