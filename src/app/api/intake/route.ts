import "server-only";

import { handleIntake } from "@/features/intake/service";

export function POST(request: Request) {
  return handleIntake(request);
}
