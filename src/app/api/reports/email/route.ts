import { requestEmail } from "@/features/email/service";

export function POST(request: Request) {
  return requestEmail(request);
}
