import Link from "next/link";

export default function MissingReport() {
  return (
    <article className="document shell">
      <p className="eyebrow">Tokomak · 404</p>
      <h1>Report not found</h1>
      <p>
        Check that the full report link was copied. The link may be invalid or the report
        may no longer exist.
      </p>
      <Link className="button primary" href="/optimizer">
        Create a new report
      </Link>
    </article>
  );
}
