import { useEffect, useMemo, useState } from "react";

import { generateOptimizationReport } from "@/features/optimizer";
import type { OptimizationReport } from "@/types/optimization";

import type { Draft, Field } from "./drafts";
import {
  appendDraft,
  createDraft,
  removeDraft,
  updateDraft,
  validateDrafts,
} from "./drafts";
import type { StorageStatus } from "./persistence";
import { restoreDrafts, saveDrafts } from "./persistence";

function focusNext(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function newId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

export function useWorkloads() {
  const [rows, setRows] = useState<Draft[]>([]);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [failure, setFailure] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const validation = useMemo(() => validateDrafts(rows), [rows]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const restored = restoreDrafts();
      setRows(restored.rows);
      setStorage(restored.status);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function change(next: Draft[], clear = false) {
    setReport(null);
    setFailure("");
    setRows(next);
    setStorage(saveDrafts(clear ? [] : next));
  }
  function add(source?: Draft) {
    const id = newId();
    const next = appendDraft(rows, id, source);
    if (next === rows) return;
    change(next);
    focusNext(id + "-name");
  }
  function edit(id: string, key: Field, value: string) {
    change(updateDraft(rows, id, key, value));
  }
  function remove(id: string) {
    const next = removeDraft(rows, id);
    const neighbor = next[rows.findIndex((row) => row.id === id)] ?? next.at(-1);
    change(next);
    focusNext(neighbor ? neighbor.id + "-toggle" : "add-workload");
  }
  function toggle(id: string) {
    const next = new Set(collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsed(next);
  }
  function reset() {
    setAttempted(false);
    setCollapsed(new Set());
    const id = newId();
    change([createDraft(id)], true);
    focusNext(id + "-name");
  }
  function calculate() {
    setAttempted(true);
    if (!validation.submission) {
      setCollapsed(new Set([...collapsed].filter((id) => !validation.errors.has(id))));
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus(),
      );
      return;
    }
    try {
      setReport(generateOptimizationReport(validation.submission));
      setFailure("");
      focusNext("result");
    } catch {
      setFailure(
        "The estimate could not be calculated. Check your model and usage values, then try again.",
      );
      focusNext("calculation-error");
    }
  }
  return {
    rows,
    storage,
    report,
    failure,
    attempted,
    collapsed,
    validation,
    add,
    edit,
    remove,
    toggle,
    reset,
    calculate,
  };
}
