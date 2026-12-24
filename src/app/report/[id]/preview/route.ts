import { reportImage } from "@/features/reports/image";
import { loadSnapshot } from "@/features/reports/public";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const result = await loadSnapshot((await params).id);
  if (result.status !== "ready")
    return new Response("Report unavailable", {
      status: result.status === "missing" ? 404 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  return reportImage(result.snapshot.report);
}
