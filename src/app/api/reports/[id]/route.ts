import { getReport } from "@/features/reports/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return getReport((await params).id);
}
