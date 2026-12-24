"use client";

import { ArrowUpRight, Copy, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LeadForm } from "@/features/leads/lead-form";
import { ResultsDashboard } from "@/features/results/results-dashboard";
import type { OptimizationReport } from "@/types/optimization";

import { publicationSession } from "./publication";
import type { PublishedReport } from "./schema";

function ShareLink({ url }: { url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback("Copy the selected link manually using your device’s Copy command.");
    }
  }
  return (
    <section id="share-link" className="panel share-link" tabIndex={-1}>
      <div className="field">
        <label htmlFor="report-url">Saved · Public report link</label>
        <input
          ref={input}
          readOnly
          id="report-url"
          value={url}
          onFocus={(e) => e.target.select()}
        />
      </div>
      <button type="button" className="button" onClick={copy}>
        <Copy size={16} />
        Copy link
      </button>
      <a className="button" href={url} target="_blank" rel="noopener noreferrer">
        Open report <ArrowUpRight size={16} />
      </a>
      <p className="basis-full" role="status">
        {feedback || "Anyone with the link can view these usage and cost estimates."}
      </p>
    </section>
  );
}

type Props = {
  report: OptimizationReport;
  generatedAt: string;
  onEdit: () => void;
  onRecalculate: () => void;
};
export function InteractiveReport(props: Props) {
  // Recalculation retains the same rows. Returning to the editor unmounts this session.
  const [save] = useState(() => publicationSession(props.report));
  const [record, setRecord] = useState<PublishedReport>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function publish() {
    if (record) return record;
    if (
      pending.current ||
      !window.confirm(
        "Publish this fixed report? Anyone with the link can view workload volumes, models and estimated expenses. Names and contact details are excluded. Editing later will not change the public report.",
      )
    )
      return null;
    const controller = new AbortController();
    pending.current = controller;
    setSaving(true);
    setError("");
    try {
      const saved = await save(controller.signal);
      if (controller.signal.aborted) return null;
      setRecord(saved);
      return saved;
    } catch (e) {
      if (controller.signal.aborted) return null;
      setError(
        e instanceof Error ? e.message : "Could not confirm publication. Try again.",
      );
      throw e;
    } finally {
      pending.current = null;
      setSaving(false);
    }
  }
  async function share() {
    try {
      if (await publish())
        requestAnimationFrame(() => document.getElementById("share-link")?.focus());
    } catch {
      /* The shared error panel reports the failure. */
    }
  }
  const common = { record, saving, publish };
  return (
    <ResultsDashboard
      {...props}
      saveAction={
        <button className="button" type="button" disabled={saving} onClick={share}>
          <Share2 size={16} />
          {saving
            ? "Saving…"
            : error
              ? "Retry save"
              : record
                ? "Show link"
                : "Share report"}
        </button>
      }
      shareSlot={
        record ? (
          <ShareLink url={record.url} />
        ) : error ? (
          <p className="notice" role="alert">
            {error}
          </p>
        ) : null
      }
      contactSlot={<LeadForm {...common} interest="report-delivery" />}
      capacitySlot={<LeadForm {...common} interest="consultation" />}
      priceAlertSlot={<LeadForm {...common} interest="price-drop" />}
    />
  );
}
