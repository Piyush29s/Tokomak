import { createLead } from "@/features/leads/service";
export function POST(request: Request) {
  return createLead(request);
}
