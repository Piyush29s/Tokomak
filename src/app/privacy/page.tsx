import Link from "next/link";

export const metadata = {
  title: "Privacy",
  description:
    "How Tokomak handles local drafts, optional AI extraction and cost estimates.",
};
export default function Privacy() {
  return (
    <article className="document shell">
      <p className="eyebrow">Data handling</p>
      <h1>Privacy</h1>
      <p>
        Tokomak runs the manual cost calculation in your browser. You do not need an
        account or API key. Use descriptive workload names and keep secrets, personal
        information and prompt content out of the builder.
      </p>
      <section>
        <h2>What stays on your device</h2>
        <p>
          When browser storage is available, the builder saves a local draft with workload
          identifiers, optional names, model and task selections, quality requirements,
          usage and percentages. It can restore unfinished workloads. Invalid edits may
          leave the last valid draft in place.
        </p>
        <p>
          Anyone using the same browser profile on this device may see that draft. Open
          the <Link href="/optimizer">workload builder</Link> and confirm Reset to clear
          it, or remove this site’s data in your browser settings.
        </p>
      </section>
      <section>
        <h2>Optional AI intake</h2>
        <p>
          Extract Workloads sends your description to Tokomak. When enabled and permitted
          by the usage limits, Tokomak sends the description to Google Gemini for
          extraction. Leave out secrets, confidential prompts and personal information.
          Google’s data policies apply to those requests.
        </p>
        <p>
          The application keeps the description and review notes out of local storage.
          Accepted workload fields become part of your local draft. The protected service
          uses a keyed digest of your IP address for rate limiting. PostgreSQL stores
          request counters and spending reservations separately from reports.
        </p>
      </section>
      <section>
        <h2>Reports and network use</h2>
        <p>
          Unsaved results stay in memory and are cleared on refresh. Manual editing does
          not submit workload values to a server, model provider or database. Loading the
          site still makes ordinary page and asset requests. The provider links on the
          methodology page take you to external sites with their own policies.
        </p>
        <p>
          Confirming publication sends workload settings to the server. Supabase
          PostgreSQL stores a fixed report including usage, models, costs and assumptions.
          The snapshot excludes original names, draft IDs and AI descriptions. Anyone with
          the link can access the report without a login. Social platforms may fetch and
          cache financial previews. Reset only clears your local draft.
        </p>
      </section>
      <section>
        <h2>Contact and email</h2>
        <p>
          Requesting an email or registering interest also requires a public report. We
          store your email address, optional business details, interest and consent
          separately from the public snapshot. Resend processes your address, report link
          and estimated totals for transactional delivery. Marketing is optional and
          separate. Price-drop registration records interest only. Automated alerts are
          inactive. Meterline consultations are fictional.
        </p>
        <p>
          We store delivery attempts, submission status and provider identifiers to limit
          abuse and prevent duplicates. Protected requests use rate counters keyed by an
          IP digest. These records are excluded from public reports.
        </p>
      </section>
    </article>
  );
}
