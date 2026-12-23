import { ChevronDown, CircleAlert, Copy, Trash2 } from "lucide-react";
import { useState } from "react";

import { qualityLabels, taskLabels } from "@/data/taxonomy";
import { provenance } from "@/features/intake/review";
import {
  getAllProviders,
  getModelById,
  getModelsByProvider,
  supportsBatchProcessing,
  supportsPromptCaching,
} from "@/lib/catalogue";
import { getRateCards } from "@/lib/rate-cards";
import type { IntakeLine, QualityRequirement } from "@/types/domain";

import type { Draft, Errors, Field } from "./drafts";

const qualityHelp: Record<QualityRequirement, string> = {
  "frontier-only": "Only frontier-rated models qualify for this task.",
  "good-enough": "Include standard and frontier models for this task.",
  cheapest: "Include economy models with evidence for this task.",
};
const controls = [
  [
    "repeatedPrefixPercent",
    "Repeated input prefix",
    "Share of input tokens reused at the start of each request, such as system instructions.",
  ],
  [
    "delayable24hPercent",
    "Requests that can wait 24 hours",
    "Share of independent requests that can run asynchronously in a batch.",
  ],
] as const;

function ModelDetails({ id }: { id: string }) {
  const model = getModelById(id);
  if (!model) return null;
  const unknown = getRateCards(model.pricing).some(
    (card) => card.cache.status === "available" && card.cache.minPrefixTokens === null,
  );
  return (
    <div className="model-info">
      <span>{model.officialId}</span>
      <span>
        {model.contextWindow.toLocaleString("en-US")}{" "}
        {model.contextScope === "combined" ? "context" : "input"} tokens
      </span>
      {model.maxOutputTokens !== null && (
        <span>{model.maxOutputTokens.toLocaleString("en-US")} max output</span>
      )}
      {!supportsPromptCaching(id) ? (
        <span className="warning">No verified cache rate</span>
      ) : (
        unknown && (
          <span className="warning">Unknown cache minimum. No cache credit.</span>
        )
      )}
      {!supportsBatchProcessing(id) && (
        <span className="warning">No verified batch rate</span>
      )}
      {model.pricing.kind === "time-of-use" && (
        <span className="warning">Peak pricing assumed</span>
      )}
    </div>
  );
}

type CardProps = {
  row: Draft;
  number: number;
  errors?: Errors;
  attempted: boolean;
  collapsed: boolean;
  atLimit: boolean;
  onEdit: (key: Field, value: string) => void;
  onRemove: () => void;
  onCopy?: () => void;
  origin?: IntakeLine;
  confirmed?: boolean;
  onToggle: () => void;
};

export function WorkloadCard({
  row,
  number,
  errors = {},
  attempted,
  collapsed,
  atLimit,
  onEdit,
  onRemove,
  onCopy,
  origin,
  confirmed = false,
  onToggle,
}: CardProps) {
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const models = getModelsByProvider(row.providerId);
  const title = row.name.trim() || "Workload " + number;
  const id = (field: string) => row.id + "-" + field;
  const error = (key: Field) => (attempted || touched[key]) && errors[key];
  const note = (key: Field) => origin && provenance(origin, row, key, confirmed);
  function describedBy(key: Field, help?: string) {
    return (
      [help, note(key) && id(key) + "-source", error(key) && id(key) + "-error"]
        .filter(Boolean)
        .join(" ") || undefined
    );
  }
  function props(key: Field, help = false) {
    return {
      id: id(key),
      value: row[key],
      required: key !== "name",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        onEdit(key, e.target.value),
      onBlur: () => setTouched((prev) => ({ ...prev, [key]: true })),
      "aria-invalid": !!error(key),
      "aria-describedby": describedBy(key, help ? id(key) + "-help" : undefined),
    };
  }
  function feedback(key: Field) {
    const source = note(key);
    return (
      <>
        {source && (
          <p className="source-note" id={id(key) + "-source"}>
            <strong>{source.label}</strong> {source.reason}
          </p>
        )}
        {error(key) && (
          <span className="field-error" role="alert" id={id(key) + "-error"}>
            <CircleAlert size={15} />
            {errors[key]}
          </span>
        )}
      </>
    );
  }
  function select(
    key: Field,
    label: string,
    placeholder: string,
    options: [string, string][],
    help?: string,
  ) {
    return (
      <div className="field">
        <label htmlFor={id(key)}>{label}</label>
        <div className="select-wrap">
          <select {...props(key, !!help)} disabled={key === "modelId" && !models.length}>
            <option value="">{placeholder}</option>
            {options.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </div>
        {help && (
          <p className="hint" id={id(key) + "-help"}>
            {help}
          </p>
        )}
        {feedback(key)}
      </div>
    );
  }
  const quality = qualityHelp[row.qualityRequirement as QualityRequirement];
  return (
    <article className="panel workload-card" aria-label={"Workload " + number}>
      <div className="card-bar">
        <button
          type="button"
          id={id("toggle")}
          onClick={onToggle}
          aria-controls={id("body")}
          aria-expanded={!collapsed}
          className="card-toggle"
        >
          <ChevronDown size={18} />
          <span className="truncate">{title}</span>
          {collapsed && attempted && Object.keys(errors).length > 0 && (
            <CircleAlert
              size={17}
              aria-label="Invalid workload"
              className="text-destructive"
            />
          )}
        </button>
        {onCopy && (
          <button
            type="button"
            className="icon-button"
            title="Duplicate workload"
            aria-label={"Duplicate workload " + number}
            disabled={atLimit}
            onClick={onCopy}
          >
            <Copy />
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          title="Remove workload"
          aria-label={"Remove workload " + number}
          onClick={onRemove}
        >
          <Trash2 />
        </button>
      </div>
      <div id={id("body")} hidden={collapsed}>
        <div className="card-fields">
          <div className="field span-row">
            <label htmlFor={id("name")}>
              Workload name <span>(optional)</span>
            </label>
            <input
              {...props("name")}
              placeholder="e.g. Support assistant"
              autoComplete="off"
            />
            {feedback("name")}
          </div>
          {select(
            "providerId",
            "Current provider",
            "Select provider",
            getAllProviders().map((p) => [p.id, p.name]),
          )}
          {select(
            "modelId",
            "Current model",
            row.providerId ? "Select model" : "Choose a provider first",
            models.map((m) => [m.id, m.name]),
          )}
          <ModelDetails id={row.modelId} />
          {select("task", "Task type", "Select task", Object.entries(taskLabels))}
          {select(
            "qualityRequirement",
            "Quality requirement",
            "Select quality",
            Object.entries(qualityLabels),
            quality || "Sets the minimum task-specific quality for alternatives.",
          )}
        </div>
        <fieldset className="field-group">
          <legend className="technical">Usage</legend>
          <div className="counts">
            {(
              [
                ["monthlyRequests", "Monthly requests", "100000"],
                ["averageInputTokens", "Avg. input tokens", "2000"],
                ["averageOutputTokens", "Avg. output tokens", "500"],
              ] as const
            ).map(([key, label, sample]) => (
              <div className="field" key={key}>
                <label htmlFor={id(key)}>{label}</label>
                <input
                  {...props(key)}
                  inputMode="numeric"
                  placeholder={"e.g. " + sample}
                  aria-describedby={describedBy(key, "token-help-" + row.id)}
                />
                {feedback(key)}
              </div>
            ))}
          </div>
          <p className="hint" id={"token-help-" + row.id}>
            Enter token averages per request. Include billable reasoning tokens in the
            output.
          </p>
        </fieldset>
        <fieldset className="field-group">
          <legend className="technical">Optimization inputs</legend>
          {controls.map(([key, label, help]) => (
            <div className="percent field" key={key}>
              <label htmlFor={id(key)}>{label}</label>
              <div className="slider">
                <input
                  type="range"
                  aria-label={label + " slider"}
                  aria-describedby={describedBy(key, id(key) + "-help")}
                  aria-valuetext={!row[key] ? "Unset" : undefined}
                  min={0}
                  max={100}
                  step="any"
                  value={errors[key] ? 0 : row[key]}
                  style={
                    {
                      "--fill": (errors[key] ? "0" : Number(row[key])) + "%",
                    } as React.CSSProperties
                  }
                  onChange={(event) =>
                    onEdit(key, String(Math.round(event.target.valueAsNumber)))
                  }
                />
                <div className="percent-box">
                  <input {...props(key, true)} inputMode="decimal" />
                  <span>%</span>
                </div>
              </div>
              {feedback(key)}
              <p className="hint" id={id(key) + "-help"}>
                {help}
              </p>
            </div>
          ))}
        </fieldset>
      </div>
    </article>
  );
}
