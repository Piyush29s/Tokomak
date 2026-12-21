import Link from "next/link";

export const metadata = {
  title: "Privacy",
  description: "How the manual workload builder handles local drafts and cost estimates.",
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
        <h2>Reports and network use</h2>
        <p>
          Generated results stay in memory and are cleared on refresh. The builder does
          not submit workload values to a server, model provider or database. Loading the
          site still makes ordinary page and asset requests. The provider links on the
          methodology page take you to external sites with their own policies.
        </p>
        <p>
          Database-backed report saving, email delivery and public sharing are planned
          features. None is active in this version.
        </p>
      </section>
    </article>
  );
}
