import "./optimizer.css";

import { WorkloadBuilder } from "@/features/workload/workload-builder";

export const metadata = {
  title: "Workload builder",
  description:
    "Enter your LLM workloads and estimate baseline spend and potential savings locally.",
};
export default function Optimizer() {
  return (
    <div className="builder shell">
      <p className="eyebrow">LLM Cost Optimizer</p>
      <h1>Workload builder</h1>
      <p className="builder-intro">
        Add one workload per model and task. Use your average monthly usage.
      </p>
      <WorkloadBuilder />
    </div>
  );
}
