import "@/app/optimizer/report.css";

import Link from "next/link";
import { notFound } from "next/navigation";

import { loadSnapshot, socialMetadata } from "@/features/reports/public";
import { ResultsDashboard } from "@/features/results/results-dashboard";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const result = await loadSnapshot((await params).id);
  return socialMetadata(result.status === "ready" ? result.snapshot : undefined);
}

export default async function ReportPage({ params }: Props) {
  const result = await loadSnapshot((await params).id);
  if (result.status === "missing") notFound();
  if (result.status === "ready") {
    const { report, createdAt } = result.snapshot;
    return <ResultsDashboard report={report} generatedAt={createdAt} />;
  }
  const message = {
    rate: "Too many report views. Wait a minute, then refresh this page.",
    unavailable: "We couldn’t load the saved report. Try refreshing in a moment.",
    unsupported: "This report uses a version that this viewer cannot display.",
    corrupt: "The saved data could not be validated. We’ve withheld the figures.",
  };
  return (
    <article className="document shell">
      <p className="eyebrow">Tokomak · Saved analysis</p>
      <h1>Report unavailable</h1>
      <p>{message[result.status]}</p>
      <Link className="button" href="/optimizer">
        Create a new report
      </Link>
    </article>
  );
}
