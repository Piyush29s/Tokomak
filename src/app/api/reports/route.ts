import { createReport } from "@/features/reports/service";
export function POST(request: Request) {
  return createReport(request);
}
