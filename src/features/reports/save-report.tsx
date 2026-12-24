"use client";

import { Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { post } from "@/lib/post";
import type { OptimizationReport } from "@/types/optimization";

import { type ReportMetadata, reportMetadata } from "./schema";

type State =
  | { status: "idle" | "saving" }
  | { status: "error"; message: string }
  | { status: "saved"; record: ReportMetadata };

export function SaveReport({ report }: { report: OptimizationReport }) {
  const [state, setState] = useState<State>({ status: "idle" });
  const pending = useRef<AbortController | null>(null);
  const requestId = useRef<string | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function save() {
    if (pending.current || state.status === "saved") return;
    if (
      state.status === "idle" &&
      !window.confirm(
        "Save a shareable report? Anyone with its ID can retrieve model choices, usage and costs. Workload names are excluded. The snapshot cannot be edited.",
      )
    )
      return;
    const controller = new AbortController();
    pending.current = controller;
    setState({ status: "saving" });
    try {
      requestId.current ??= crypto.randomUUID();
      const workloads = report.results.map(({ workload }, i) => ({
        ...workload,
        id: "line-" + (i + 1),
        name: undefined,
      }));
      const record = await post(
        "/api/reports",
        {
          workloads,
          catalogueVersion: report.catalogueVersion,
          requestId: requestId.current,
          confirmShare: true,
        },
        reportMetadata,
        controller.signal,
      );
      if (!controller.signal.aborted) setState({ status: "saved", record });
    } catch (error) {
      if (!controller.signal.aborted)
        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "Unable to save. Please retry.",
        });
    } finally {
      pending.current = null;
    }
  }
  if (state.status === "saved")
    return (
      <p role="status" className="positive text-sm">
        Snapshot saved · Report ID <code className="select-all">{state.record.id}</code>
      </p>
    );
  return (
    <>
      <button
        type="button"
        className="button"
        onClick={save}
        disabled={state.status === "saving"}
      >
        <Save size={16} />
        {state.status === "saving"
          ? "Saving…"
          : state.status === "error"
            ? "Retry save"
            : "Save report"}
      </button>
      {state.status === "error" && (
        <p role="alert" className="caution text-sm basis-full">
          {state.message}
        </p>
      )}
    </>
  );
}
