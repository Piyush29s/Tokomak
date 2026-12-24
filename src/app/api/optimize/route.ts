import { optimize } from "@/features/reports/service";
export function POST(request: Request) {
  return optimize(request);
}
