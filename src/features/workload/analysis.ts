import { generateOptimizationReport } from "@/features/optimizer";
import type { WorkloadSubmission } from "@/types/domain";
import type { OptimizationReport } from "@/types/optimization";

export type Analysis =
  | { view: "editor" }
  | { view: "report"; report: OptimizationReport; generatedAt: string }
  | { view: "error"; message: string };

// An edit, invalid submission or failed calculation can never carry an older report.
export function analyze(submission?: WorkloadSubmission): Analysis {
  if (!submission) return { view: "editor" };
  try {
    return {
      view: "report",
      report: generateOptimizationReport(submission),
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return {
      view: "error",
      message:
        "The estimate could not be calculated. Check the model and usage values, then calculate again.",
    };
  }
}
