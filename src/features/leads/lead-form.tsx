"use client";

import { ArrowUpRight, ChevronDown, Mail } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useId, useRef, useState } from "react";

import type { PublishedReport } from "@/features/reports/schema";

import { submitLead } from "./client";
import { contactSchema, type LeadInput, type MailStatus } from "./schema";

const bands = {
  "under-1k": "Below $1,000",
  "1k-10k": "$1,000 to under $10,000",
  "10k-100k": "$10,000 to under $100,000",
  "100k-plus": "$100,000 or more",
};
export const mailMessages: Record<MailStatus, string> = {
  accepted: "Resend accepted the email for delivery. Check your inbox and spam folder.",
  pending:
    "An email request is already on file. Its outcome is unconfirmed. No second email was sent.",
  unknown: "Email status is unknown. To avoid duplicates, use the saved link instead.",
  "test-restricted":
    "The Resend test sender can only email its account owner. Copy the saved link to share it.",
  failed:
    "The email provider declined the request. Check your address or try again later.",
  unavailable: "Email service is unavailable. Use the saved link or try again later.",
  limited: "The email limit was reached. Use the saved link or try again later.",
};
type Props = {
  interest: LeadInput["interestType"];
  saving: boolean;
  record?: PublishedReport;
  publish: () => Promise<PublishedReport | null>;
};
export function LeadForm({ interest, saving, record, publish }: Props) {
  const email = interest === "report-delivery";
  const price = interest === "price-drop";
  const id = useId();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{
    message: string;
    complete?: boolean;
    error?: boolean;
  }>();
  const label = email
    ? "Save and email report"
    : price
      ? "Register for price drops"
      : "Register interest";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || saving) return;
    const data = new FormData(event.currentTarget);
    const parsed = contactSchema.safeParse({
      email: data.get("email"),
      companyName: data.get("companyName") || undefined,
      role: data.get("role") || undefined,
      spendBand: data.get("spendBand") || undefined,
      marketingConsent: data.has("consent"),
      interestType: interest,
    });
    if (!parsed.success) {
      setOutcome({
        error: true,
        message: "Check your email address, optional fields and consent.",
      });
      return;
    }
    lock.current = true;
    setBusy(true);
    setOutcome(undefined);
    let published = false;
    try {
      const saved = await publish();
      if (!saved) return;
      published = true;
      const result = await submitLead({ ...parsed.data, reportId: saved.id });
      if (result.email) {
        const status = result.email;
        setOutcome({
          message: "Report saved. Contact recorded. " + mailMessages[status],
          complete: ["accepted", "pending", "unknown"].includes(status),
          error: status !== "accepted",
        });
      } else {
        const confirmation = price
          ? "Price-drop interest recorded. Automated alerts are not active."
          : "Demonstration interest recorded. No appointment has been booked.";
        setOutcome({
          complete: true,
          message: result.duplicate
            ? "This interest was already recorded. Your original preferences are unchanged."
            : confirmation,
        });
      }
    } catch (e) {
      setOutcome({
        error: true,
        message:
          (published ? "Report saved. " : "") +
          (e instanceof Error ? e.message : "Unable to confirm your request."),
      });
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  const content = (
    <form method="post" onSubmit={submit} className="lead-form" aria-label={label}>
      <p>
        {email
          ? "Receive a link to this analysis through Resend."
          : price
            ? "Register interest in lower model prices. Automated notifications are not active."
            : "Record interest in a fictional Meterline consultation for this demo. No appointment will be booked."}{" "}
        Your contact details stay out of the public report.{" "}
        <Link className="text-link" href="/privacy">
          Privacy
        </Link>
      </p>
      {!outcome?.complete && (
        <fieldset disabled={busy || saving} className="min-w-0">
          <div className="field">
            <label htmlFor={id}>Email address</label>
            <input
              type="email"
              autoComplete="email"
              required
              id={id}
              name="email"
              maxLength={254}
              placeholder="you@example.com"
            />
          </div>
          {!price && (
            <details>
              <summary>
                Optional business details <ChevronDown size={16} />
              </summary>
              <div className="lead-fields">
                <div className="field">
                  <label htmlFor={id + "-company"}>Company</label>
                  <input
                    autoComplete="organization"
                    id={id + "-company"}
                    name="companyName"
                    maxLength={120}
                  />
                </div>
                <div className="field">
                  <label htmlFor={id + "-role"}>Role</label>
                  <input
                    autoComplete="organization-title"
                    id={id + "-role"}
                    name="role"
                    maxLength={80}
                  />
                </div>
                <div className="field">
                  <label htmlFor={id + "-band"}>Monthly LLM spend</label>
                  <select id={id + "-band"} name="spendBand">
                    <option value="">Prefer not to say</option>
                    {Object.entries(bands).map(([key, value]) => (
                      <option key={key} value={key}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </details>
          )}
          <label className="lead-consent">
            <input type="checkbox" name="consent" required={price} />
            {price
              ? "I agree to receive price-drop emails if alerts become available."
              : "I’d like occasional Tokomak product updates (optional)."}
          </label>
          {!record && (
            <p>
              Requires publishing a report. Anyone with the link can see models, usage and
              estimated costs.
            </p>
          )}
          <button className="button primary" type="submit">
            {email ? <Mail size={17} /> : <ArrowUpRight size={17} />}
            {busy ? (saving ? "Saving…" : "Submitting…") : label}
          </button>
        </fieldset>
      )}
      {outcome && (
        <p
          role={outcome.error ? "alert" : "status"}
          className={outcome.error ? "caution" : "positive"}
        >
          {outcome.message}
        </p>
      )}
      {record && (
        <a
          href={record.url}
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          {outcome?.error ? record.url : "Open saved report"} <ArrowUpRight size={16} />
        </a>
      )}
    </form>
  );
  return email ? (
    <section className="panel contact-panel">
      <div>
        <p className="eyebrow">Report delivery</p>
        <h2>Email your report</h2>
      </div>
      {content}
    </section>
  ) : (
    <details className={price ? "panel interest price" : "interest"}>
      <summary>
        {price ? "Interested in price drops?" : "Register consultation interest"}{" "}
        <ChevronDown size={18} />
      </summary>
      {content}
    </details>
  );
}
