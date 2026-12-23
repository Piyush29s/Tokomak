import "./optimizer.css";
import "./intake.css";
import "./report.css";

import { WorkloadBuilder } from "@/features/workload/workload-builder";

export const metadata = {
  title: "Workload optimizer",
  description:
    "Enter your LLM workloads and estimate baseline spend and potential savings locally.",
};
export default function Optimizer() {
  return <WorkloadBuilder />;
}
