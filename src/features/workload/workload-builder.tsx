"use client";

import { AlertTriangle, HardDrive, Plus, RotateCcw } from "lucide-react";
import { useRef } from "react";

import { IntakePanel } from "@/features/intake/intake-panel";
import { SaveReport } from "@/features/reports/save-report";
import { ResultsDashboard } from "@/features/results/results-dashboard";
import { limits } from "@/schemas/workload";

import { WorkloadSummary } from "./summary";
import { useWorkloads } from "./use-workloads";
import { WorkloadCard } from "./workload-card";

const messages = {
  saved: "Draft saved in this browser",
  empty: "Drafts stay in this browser",
  invalid: "The saved draft is outdated or unreadable. Start a new draft to replace it.",
  unavailable:
    "Browser storage is unavailable. Changes cannot be saved and any previous draft may remain.",
  editing: "Correct invalid entries to save your latest changes.",
};

export function WorkloadBuilder() {
  const state = useWorkloads();
  const dialog = useRef<HTMLDialogElement>(null);
  const { rows, validation, storage, attempted } = state;
  const full = rows.length >= limits.workloads;
  if (state.analysis.view === "report") {
    return (
      <ResultsDashboard
        report={state.analysis.report}
        generatedAt={state.analysis.generatedAt}
        onEdit={state.editWorkloads}
        onRecalculate={state.calculate}
        saveAction={
          <SaveReport key={state.analysis.generatedAt} report={state.analysis.report} />
        }
      />
    );
  }
  if (!storage)
    return (
      <p className="panel min-h-screen p-6" role="status">
        Checking this browser for a saved draft…
      </p>
    );
  return (
    <div className="builder shell">
      <p className="eyebrow">LLM Cost Optimizer</p>
      <h1 id="builder-title" tabIndex={-1}>
        Workload builder
      </h1>
      <p className="builder-intro">
        Add one workload per model and task. Use your average monthly usage.
      </p>
      <IntakePanel current={rows} onAccept={state.accept}>
        <div className="builder-tools">
          <p
            role="status"
            className={storage === "empty" || storage === "saved" ? "" : "warning"}
          >
            <HardDrive size={16} />
            {messages[storage]}
          </p>
          <button type="button" onClick={() => dialog.current?.showModal()}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <form
          noValidate
          className="builder-grid"
          onSubmit={(event) => {
            event.preventDefault();
            state.calculate();
          }}
        >
          <div className="workloads">
            {rows.map((row, index) => (
              <WorkloadCard
                key={row.id}
                row={row}
                origin={state.origins.get(row.id)}
                confirmed
                number={index + 1}
                errors={validation.errors.get(row.id)}
                attempted={attempted}
                collapsed={state.collapsed.has(row.id)}
                atLimit={full}
                onEdit={(key, value) => state.edit(row.id, key, value)}
                onRemove={() => state.remove(row.id)}
                onToggle={() => state.toggle(row.id)}
                onCopy={() => state.add(row)}
              />
            ))}
            {!rows.length && (
              <p className="panel p-6" role="status">
                No workloads configured. Add a workload to start estimating.
              </p>
            )}
            {attempted && validation.message && rows.length > 0 && (
              <p className="notice" role="alert">
                {validation.message}
              </p>
            )}
            <button
              id="add-workload"
              className="button add"
              type="button"
              disabled={full}
              onClick={() => state.add()}
            >
              <Plus size={18} />
              {full ? `Limit of ${limits.workloads} workloads reached` : "Add workload"}
            </button>
          </div>
          <WorkloadSummary
            count={rows.length}
            submission={validation.submission}
            attempted={attempted}
            failure={state.analysis.view === "error" ? state.analysis.message : ""}
          />
        </form>

        <dialog
          ref={dialog}
          aria-labelledby="reset-title"
          aria-describedby="reset-warning"
        >
          <h2 id="reset-title">Reset workloads?</h2>
          <p id="reset-warning">
            <AlertTriangle size={20} />
            This clears all workloads, the saved draft in this browser and the current
            estimate.
          </p>
          <div className="actions">
            <button
              type="button"
              className="button"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                dialog.current?.close();
                state.reset();
              }}
            >
              Reset all
            </button>
          </div>
        </dialog>
      </IntakePanel>
    </div>
  );
}
