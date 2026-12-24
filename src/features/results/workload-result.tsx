import { ArrowUpRight, ChevronDown, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { qualityLabels, taskLabels } from "@/data/taxonomy";
import { getProviderById } from "@/lib/catalogue";
import { percent, usd, volume } from "@/lib/format";

import type { ModelSummary, WorkloadOptimizationResult as Line } from "./presentation";
import {
  decisions,
  leverNames,
  provider,
  recommendation,
  selectedModels,
  strategies,
} from "./presentation";

function Model({ model }: { model: ModelSummary }) {
  return (
    <div className="model">
      <strong>{model.name}</strong>
      <span>
        {provider(model)} ·{" "}
        {model.quality === "unsupported"
          ? "Insufficient task evidence"
          : model.quality + " quality"}
      </span>
      <code>{model.officialId}</code>
    </div>
  );
}

function Recommendation({ row }: { row: Line }) {
  const { routing, technicalSavings, baseline, workload } = row;
  const routed = row.strategy === "route" ? routing.best : null;
  return (
    <section className="recommendation">
      <h3>{strategies[row.strategy]}</h3>
      <p>{row.explanations[0]}</p>
      <div className="model-plan">
        <div>
          <h4>Current model</h4>
          <Model model={row.current} />
          <b>{usd(baseline.totalUsd)} / mo</b>
        </div>
        {routed ? (
          <>
            <div>
              <h4>Simple · {volume(routing.simpleRequests)} requests</h4>
              <Model model={routed.model} />
              <b>{usd(routed.simpleMonthlyUsd)} / mo</b>
            </div>
            <div>
              <h4>Complex · {volume(routing.complexRequests)} requests</h4>
              <Model model={row.current} />
              <b>{usd(routed.complexMonthlyUsd)} / mo</b>
            </div>
          </>
        ) : (
          row.strategy !== "review" && (
            <div>
              <h4>Recommended plan</h4>
              <Model model={row.groups[0].model} />
              <b>{usd(row.recommended.totalUsd)} / mo</b>
            </div>
          )
        )}
      </div>
      <dl className="line-totals">
        <div>
          <dt>Optimized / mo</dt>
          <dd>{usd(row.recommended.totalUsd)}</dd>
        </div>
        <div>
          <dt>Monthly savings</dt>
          <dd>{usd(technicalSavings.monthlyUsd)}</dd>
        </div>
        <div>
          <dt>Annual savings</dt>
          <dd>{usd(technicalSavings.annualUsd)}</dd>
        </div>
        <div>
          <dt>Cost reduction</dt>
          <dd>{baseline.totalUsd > 0 ? percent(technicalSavings.percent) : "N/A"}</dd>
        </div>
      </dl>
      <p>
        {qualityLabels[workload.qualityRequirement]} ·{" "}
        {volume(row.usage.monthlyInputTokens)} input and{" "}
        {volume(row.usage.monthlyOutputTokens)} output tokens / mo
      </p>
      {routed && (
        <p className="caution">
          Hypothetical allocation only. Tokomak does not route requests.
        </p>
      )}
      {row.strategy === "replace" && (
        <p>
          Check the proposed model on representative tasks
          {row.current.providerId !== row.groups[0].model.providerId
            ? " and review migration costs and data policies"
            : ""}
          .
        </p>
      )}
      {row.steps.some((step) => step.increaseUsd > 0) && (
        <p className="notice">
          <TriangleAlert size={17} />
          An intermediate step costs more. The savings depend on the processing discounts
          below.
        </p>
      )}
    </section>
  );
}

function ModelComparison({ row }: { row: Line }) {
  const { alternatives } = row;
  const excluded = row.eligibility.filter(
    (e) => !e.eligible && e.modelId !== row.current.modelId,
  );
  return (
    <details className="report-disclosure">
      <summary>
        Model alternatives ({alternatives.length})<ChevronDown />
      </summary>
      <div>
        <p>
          Each option covers the entire workload. Monthly cost includes eligible batch and
          cache pricing. Savings use the current {usd(row.baseline.totalUsd)} baseline and
          exclude Meterline.
        </p>
        <div className="alternatives">
          {alternatives.map((alt, i) => {
            const selected =
              row.strategy === "replace" && alt.modelId === row.groups[0].model.modelId;
            return (
              <article key={alt.modelId} className={selected ? "chosen" : ""}>
                <div className="rank">
                  0{i + 1} {selected && <span className="tag">Recommended</span>}
                </div>
                <Model model={alt} />
                <dl>
                  <div>
                    <dt>List cost / mo</dt>
                    <dd>{usd(alt.standardMonthlyUsd)}</dd>
                  </div>
                  <div>
                    <dt>Plan cost / mo</dt>
                    <dd>{usd(alt.monthlyCost.totalUsd)}</dd>
                  </div>
                  {alt.extraMonthlyUsd > 0 ? (
                    <div>
                      <dt>Extra cost / mo</dt>
                      <dd className="caution">{usd(alt.extraMonthlyUsd)}</dd>
                    </div>
                  ) : (
                    <div>
                      <dt>Savings / mo</dt>
                      <dd className={alt.savings.monthlyUsd > 0 ? "positive" : ""}>
                        {usd(alt.savings.monthlyUsd)}
                      </dd>
                    </div>
                  )}
                </dl>
                <p>{alt.rationale}</p>
                <p>{alt.tradeOffs.join(" ")}</p>
              </article>
            );
          })}
        </div>
        {alternatives.length < 3 && (
          <>
            <p>
              {alternatives.length === 0
                ? "No eligible alternatives."
                : "Fewer than three alternatives qualify."}{" "}
              We exclude the current model and check availability, task quality and token
              limits.
            </p>
            {excluded.length > 0 && (
              <details className="exclusions">
                <summary>Excluded models ({excluded.length})</summary>
                <ul>
                  {excluded.map((check) => (
                    <li key={check.modelId}>
                      <code>{check.modelId}</code> · {check.reasons.join(" ")}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
    </details>
  );
}

function LeverDetails({ row }: { row: Line }) {
  const {
    strategy,
    workload: w,
    contributions: credit,
    routing,
    groups,
    batchDecisions,
  } = row;
  const best = routing.best;
  const replacement = row.alternatives[0];
  return (
    <details className="report-disclosure">
      <summary>
        Optimization levers and cost steps
        <ChevronDown />
      </summary>
      <div>
        <p>
          Only credited monthly savings from the selected plan count toward the total.
          Competing estimates are shown for context.
        </p>
        <div className="lever-details">
          <section>
            <h4>
              Model replacement <b>{usd(credit["model-selection"])}</b>
            </h4>
            <p>
              {strategy === "replace"
                ? "Applied"
                : replacement
                  ? "Evaluated, not selected"
                  : "No eligible replacement"}
              {replacement &&
                ` · ${row.current.name} (${row.current.quality}) to ${replacement.name} (${replacement.quality}). ${replacement.tradeOffs.join(" ")}`}
            </p>
          </section>
          <section>
            <h4>
              Intelligent routing <b>{usd(credit.routing)}</b>
            </h4>
            <p>
              {strategy === "route"
                ? "Applied"
                : best
                  ? "Evaluated, not selected"
                  : "Not applicable"}{" "}
              · {percent(routing.simplePercent)} assumed simple. {routing.reason}
            </p>
            {best && (
              <p>
                Simple requests on {best.model.name}, complex requests on{" "}
                {row.current.name}. Estimated combined cost {usd(best.monthlyUsd)} / mo.
                Both must meet the same quality floor. No live routing.
              </p>
            )}
          </section>
          <section>
            <h4>
              Batch processing <b>{usd(credit.batch)}</b>
            </h4>
            <p>
              {percent(w.delayable24hPercent)} can wait 24 hours (
              {volume(row.usage.delayableRequests)} requests).
            </p>
            {batchDecisions.map((item) => (
              <p key={item.modelId}>
                {groups.find((g) => g.model.modelId === item.modelId)?.model.name} ·{" "}
                {decisions[item.decision]}. {item.reason}
              </p>
            ))}
            {!groups.length && <p>Not applicable during review.</p>}
          </section>
          <section>
            <h4>
              Prompt caching <b>{usd(credit["prompt-caching"])}</b>
            </h4>
            <p>
              {percent(w.repeatedPrefixPercent)} repeated prefix. Each model and service
              pays for its own cache creation.
            </p>
            {groups.map(({ model, service, cache, monthlyCost }) => (
              <p key={model.modelId + service}>
                {model.name} ({service}) · {decisions[cache.decision]}. {cache.reason}
                {cache.decision === "applied" &&
                  ` Reads ${usd(monthlyCost.cacheReadUsd)}, writes ${usd(monthlyCost.cacheWriteUsd)}, storage ${usd(monthlyCost.cacheStorageUsd)}.`}
              </p>
            ))}
            {!groups.length && <p>Not applicable during review.</p>}
          </section>
        </div>
        <h4>Monthly cost after each step</h4>
        <ol className="cost-steps">
          {row.steps.map((step) => (
            <li
              key={step.lever}
              className={step.lever === "committed-capacity" ? "caution" : ""}
            >
              <span>
                {leverNames[step.lever]}{" "}
                {step.increaseUsd > 0 && `(increase of ${usd(step.increaseUsd)})`}
              </span>
              <b>
                {usd(step.beforeUsd)} → {usd(step.afterUsd)}
              </b>
            </li>
          ))}
        </ol>
        <p>
          Fictional Meterline scenario · {percent(row.meterline.discountPercent)} off
          eligible spend would save an additional {usd(row.meterline.discountUsd)} per
          month.
        </p>
      </div>
    </details>
  );
}

function Sources({ row }: { row: Line }) {
  const models = [row.current, ...selectedModels(row), ...row.alternatives];
  if (row.routing.best) models.push(row.routing.best.model);
  const citations = new Map<string, string>();
  for (const model of models) {
    const company = getProviderById(model.providerId);
    const add = (url: string | undefined | null, label: string) => {
      if (url && row.sources.includes(url) && !citations.has(url))
        citations.set(url, label);
    };
    add(model.sources.pricing, provider(model) + " pricing");
    add(company?.cacheUrl, provider(model) + " caching");
    add(company?.batchUrl, provider(model) + " batch");
    add(model.sources.model, model.name + " specifications");
    add(model.sources.evidence, model.name + " evaluation evidence");
  }
  return (
    <details className="report-disclosure">
      <summary>
        Assumptions, warnings and sources
        <ChevronDown />
      </summary>
      <div>
        {row.warnings.length > 0 && (
          <ul className="caution">
            {row.warnings.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        )}
        <ul>
          {row.assumptions.map((a) => (
            <li key={a.description}>{a.description}</li>
          ))}
        </ul>
        <h4>Pricing and quality evidence</h4>
        <p>
          Task ratings are engineering judgments informed by documentation and available
          evaluations. Benchmarks across providers may use different settings.
        </p>
        <div className="citations">
          {row.sources.map((url) => (
            <a
              key={url}
              className="text-link"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {citations.get(url) ?? url}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}

export function WorkloadResultCard({
  row,
  number,
  expanded,
}: {
  row: Line;
  number: number;
  expanded: boolean;
}) {
  const [open, setOpen] = useState(expanded);
  const w: Line["workload"] & { name?: string } = row.workload;
  return (
    <article className="workload-result panel">
      <h3>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={"analysis-" + w.id}
        >
          <span className="line-index">{String(number).padStart(2, "0")}</span>
          <span className="line-title">
            <strong>{w.name || "Workload " + number}</strong>
            <small>
              {taskLabels[w.task]} · {volume(w.monthlyRequests)} requests / mo
            </small>
          </span>
          <span className="line-choice">
            <strong>{recommendation(row)}</strong>
            <small>
              Current · {provider(row.current)} / {row.current.name}
            </small>
          </span>
          <span className="line-credit">
            <strong className={row.technicalSavings.monthlyUsd > 0 ? "positive" : ""}>
              {usd(row.technicalSavings.monthlyUsd)}
            </strong>
            <small>Monthly savings</small>
          </span>
          <ChevronDown size={19} />
        </button>
      </h3>
      <div id={"analysis-" + w.id} hidden={!open}>
        {open && (
          <>
            <Recommendation row={row} />
            <ModelComparison row={row} />
            <LeverDetails row={row} />
            <Sources row={row} />
          </>
        )}
      </div>
    </article>
  );
}
