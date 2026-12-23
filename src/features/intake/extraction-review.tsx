import { CheckCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";

import {
  type Draft,
  removeDraft,
  updateDraft,
  validateDrafts,
} from "@/features/workload/drafts";
import { WorkloadCard } from "@/features/workload/workload-card";
import { limits } from "@/schemas/workload";
import type { IntakeLine } from "@/types/domain";

import type { Extraction } from "./contract";
import { hasConfiguration, reviewDraft } from "./review";

export type ReviewProps = {
  current: Draft[];
  result: Extraction;
  description: string;
  onAccept: (rows: Draft[], lines: IntakeLine[], mode: "append" | "replace") => boolean;
  onBack: () => void;
  onCancel: () => void;
};

export function ExtractionReview({
  current,
  result,
  description,
  onAccept,
  onBack,
  onCancel,
}: ReviewProps) {
  const {
    drafts: { workloads },
    summary,
    warnings,
  } = result;
  const [rows, setRows] = useState(() => workloads.map(reviewDraft));
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [attempted, setAttempted] = useState(false);
  // A choice to replace a draft expires if the user edits that draft in manual mode.
  const [choice, choose] = useState<{ mode: "append" | "replace"; target: Draft[] }>();
  const mode = choice?.target === current ? choice.mode : undefined;
  const [error, setError] = useState("");
  const existing = hasConfiguration(current);
  const overLimit = rows.length + current.length > limits.workloads;
  const validation = validateDrafts(rows);
  function submit() {
    setAttempted(true);
    if (!validation.submission) {
      setCollapsed([]);
      setError("Complete the highlighted fields before accepting.");
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>('.intake-review [aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }
    const action = existing ? mode : "replace";
    if (!action || (action === "append" && overLimit)) {
      setError("Choose how to apply these workloads.");
      return;
    }
    if (!onAccept(rows, workloads, action))
      setError(
        "The workloads could not be merged. Check the workload limit or restart extraction.",
      );
  }
  return (
    <section className="intake-review" aria-labelledby="review-title">
      <h2 id="review-title" tabIndex={-1}>
        Review extraction
      </h2>
      <p role="status">
        Found {workloads.length} {workloads.length === 1 ? "workload" : "workloads"} ·{" "}
        {summary.inferred} inferred fields · {summary.unresolved} unresolved
      </p>
      <details>
        <summary>Original description and extraction notes</summary>
        <p>{description}</p>
        {warnings.map((w, index) => (
          <p className="warning" key={index}>
            {w}
          </p>
        ))}
      </details>
      <div className="builder-grid">
        <div className="workloads">
          {rows.map((row, i) => (
            <WorkloadCard
              key={row.id}
              row={row}
              number={i + 1}
              origin={workloads.find((line) => line.id === row.id)}
              attempted={attempted}
              errors={validation.errors.get(row.id)}
              atLimit={false}
              collapsed={collapsed.includes(row.id)}
              onToggle={() =>
                setCollapsed(
                  collapsed.includes(row.id)
                    ? collapsed.filter((id) => id !== row.id)
                    : [...collapsed, row.id],
                )
              }
              onEdit={(key, value) => {
                setRows(updateDraft(rows, row.id, key, value));
                setError("");
              }}
              onRemove={() => {
                if (rows.length === 1) return onBack();
                setRows(removeDraft(rows, row.id));
                setError("");
              }}
            />
          ))}
        </div>
        <aside className="summary">
          <div className="panel">
            <h2>
              <CheckCheck size={20} />
              Confirm {rows.length} {rows.length === 1 ? "workload" : "workloads"}
            </h2>
            <p className="review-help">
              Check each value against your description. Accepting confirms the estimates
              and opens the manual editor.
            </p>
            {validation.errors.size > 0 && (
              <p className="notice" role="status">
                <TriangleAlert size={18} />
                Complete or correct {validation.errors.size}{" "}
                {validation.errors.size === 1 ? "workload" : "workloads"} to continue.
              </p>
            )}
            {existing && (
              <fieldset>
                <legend>Keep your existing configuration?</legend>
                <label>
                  <input
                    type="radio"
                    name="merge"
                    checked={mode === "append"}
                    onChange={() => {
                      choose({ mode: "append", target: current });
                      setError("");
                    }}
                    disabled={overLimit}
                  />
                  Add to existing workloads ({current.length})
                </label>
                {overLimit && (
                  <p className="hint warning">
                    Adding these exceeds the {limits.workloads}-workload limit.
                  </p>
                )}
                <label>
                  <input
                    type="radio"
                    name="merge"
                    checked={mode === "replace"}
                    onChange={() => {
                      choose({ mode: "replace", target: current });
                      setError("");
                    }}
                  />
                  Replace existing workloads ({current.length})
                </label>
                {mode === "replace" && (
                  <p className="hint warning">
                    Accepting will discard your current manual configuration.
                  </p>
                )}
              </fieldset>
            )}
            {error && (
              <p role="alert" className="intake-error">
                {error}
              </p>
            )}
            <button type="button" className="button primary" onClick={submit}>
              {existing && mode === "replace" ? "Accept and replace" : "Accept workloads"}
            </button>
            <button type="button" className="button" onClick={onCancel}>
              Cancel and keep manual draft
            </button>
            <button type="button" className="text-link" onClick={onBack}>
              Discard review and edit text
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
