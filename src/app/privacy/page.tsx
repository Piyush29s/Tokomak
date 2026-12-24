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
          Confirming Save report sends usage and model selections to the server. A saved
          snapshot excludes your workload names and original identifiers. Anyone with its
          report ID can retrieve the snapshot. Reset clears only the local draft.
        </p>
        <p>
          The contact API stores submitted email addresses, optional business details,
          interest and marketing consent separately. These details are excluded from
          report responses. Email delivery and public report pages are planned.
        </p>
      </section>
    </article>
  );
}
