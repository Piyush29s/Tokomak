import {
  ArrowRight,
  FileInput,
  ListChecks,
  ScanText,
  ShieldAlert,
  SlidersHorizontal,
  WandSparkles,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { getModelById } from "@/lib/catalogue";

import {
  type Extraction,
  extractionSchema,
  failures,
  intakeLimits,
  requestSchema,
} from "./contract";
import { ExtractionReview, type ReviewProps } from "./extraction-review";

const example =
  "Our support chatbot uses " +
  getModelById("flash-lite-3.5")?.name +
  " for 40,000 chats a month, averaging 1,200 input and 250 output tokens. A shared prefix accounts for 40% of input. No chats can wait 24 hours (0%). Good enough is fine. We also classify 200,000 tickets per month in a nightly job.";

async function requestExtraction(description: string, signal: AbortSignal) {
  const response = await fetch("/api/intake", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
    signal,
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const code = json?.error?.code;
    return typeof code === "string" && Object.hasOwn(failures, code)
      ? failures[code as keyof typeof failures][1]
      : failures.unavailable[1];
  }
  const result = extractionSchema.safeParse(json);
  return result.success ? result.data : failures.output[1];
}

export function IntakePanel({
  current,
  onAccept,
  children,
}: Pick<ReviewProps, "current" | "onAccept"> & { children: ReactNode }) {
  const [active, setActive] = useState(false);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Extraction>();
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function manual() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setActive(false);
    document.getElementById("manual-mode")?.focus();
  }
  function editText(value: string) {
    setDescription(value);
    setError("");
  }
  function returnToText() {
    setResult(undefined);
    requestAnimationFrame(() => document.getElementById("description")?.focus());
  }
  async function submit() {
    if (pending.current) return;
    if (!requestSchema.safeParse({ description }).success) {
      setError(
        description.trim()
          ? failures.size[1]
          : "Describe at least one workload before extracting.",
      );
      document.getElementById("description")?.focus();
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(35000)]);
    try {
      const response = await requestExtraction(description, signal);
      if (controller.signal.aborted) return;
      if (typeof response === "string") setError(response);
      else {
        setResult(response);
        requestAnimationFrame(() => document.getElementById("review-title")?.focus());
      }
    } catch {
      if (!controller.signal.aborted)
        setError(
          signal.aborted
            ? failures.timeout[1]
            : "Could not reach the extraction service. Check your connection or continue manually.",
        );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <>
      <div className="mode-switch" role="group" aria-label="Workload input mode">
        <button id="manual-mode" type="button" aria-pressed={!active} onClick={manual}>
          <SlidersHorizontal size={17} />
          Manual Configuration
        </button>
        <button type="button" aria-pressed={active} onClick={() => setActive(true)}>
          <ScanText size={18} />
          AI-Assisted Intake
        </button>
      </div>
      {!active && children}
      <div className="intake-content" hidden={!active}>
        {result ? (
          <ExtractionReview
            current={current}
            result={result}
            description={description}
            onAccept={(rows, lines, mode) => {
              if (!onAccept(rows, lines, mode)) return false;
              setResult(undefined);
              editText("");
              setActive(false);
              return true;
            }}
            onBack={returnToText}
            onCancel={() => {
              setResult(undefined);
              manual();
            }}
          />
        ) : (
          <div className="builder-grid">
            <form
              className="panel intake-input"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              noValidate
            >
              <h2>
                <label htmlFor="description">Describe your workloads</label>
              </h2>
              <p id="intake-help">
                Use plain language. You’ll review each field before adding anything to the
                builder.
              </p>
              <textarea
                id="description"
                rows={8}
                value={description}
                readOnly={busy}
                required
                onChange={(e) => editText(e.target.value)}
                aria-describedby="intake-help intake-count intake-privacy"
                aria-invalid={
                  !!error && !requestSchema.safeParse({ description }).success
                }
                placeholder="We run a support chatbot and a nightly ticket classifier…"
              />
              <div className="intake-tools">
                <button
                  type="button"
                  className="text-link"
                  disabled={busy || !!description}
                  onClick={() => {
                    editText(example);
                    document.getElementById("description")?.focus();
                  }}
                >
                  <FileInput size={16} />
                  Insert example
                </button>
                <span
                  id="intake-count"
                  className={
                    description.length > intakeLimits.characters ? "warning" : ""
                  }
                >
                  {description.length.toLocaleString("en-US")} /{" "}
                  {intakeLimits.characters.toLocaleString("en-US")}
                </span>
              </div>
              <p className="notice" id="intake-privacy">
                <ShieldAlert size={18} />
                Extraction sends this text to Tokomak and, when enabled, Google Gemini.
                Omit API keys, confidential prompts and personal customer information.
              </p>
              {error && (
                <p className="intake-error" role="alert">
                  {error}
                </p>
              )}
              <div className="actions">
                <button className="button primary" type="submit" disabled={busy}>
                  <WandSparkles size={18} />
                  {busy ? "Extracting workloads…" : "Extract Workloads"}
                </button>
                <button type="button" className="text-link" onClick={manual}>
                  {busy ? "Cancel and continue manually" : "Continue manually"}{" "}
                  <ArrowRight size={16} />
                </button>
              </div>
              <span className="sr-only" role="status">
                {busy ? "Extracting workloads. Please wait." : ""}
              </span>
            </form>
            <aside className="summary intake-guide">
              <div className="panel">
                <h2>
                  <ListChecks size={21} />
                  What to include
                </h2>
                <ul>
                  <li>
                    <strong>Model and task</strong>Provider, exact model name and what
                    each workload does.
                  </li>
                  <li>
                    <strong>Usage and quality</strong>Request count with a time period,
                    average input and output tokens, and quality needs.
                  </li>
                  <li>
                    <strong>Reuse and timing</strong>Repeated system prompt percentage and
                    the share of requests that can wait 24 hours.
                  </li>
                </ul>
                <p className="hint">
                  Describe up to {intakeLimits.workloads} workloads at once. You can fill
                  in missing details during review.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
