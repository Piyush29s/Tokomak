import { useEffect, useMemo, useState } from "react";

import { applyReview } from "@/features/intake/review";
import type { IntakeLine } from "@/types/domain";

import { type Analysis, analyze } from "./analysis";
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
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.focus();
    if (id === "result" || id === "builder-title")
      window.scrollTo({ top: 0, behavior: "instant" });
  });
}

function newId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

export function useWorkloads() {
  const [rows, setRows] = useState<Draft[]>([]);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [analysis, setAnalysis] = useState<Analysis>({ view: "editor" });
  const [attempted, setAttempted] = useState(false);
  const [origins, setOrigins] = useState(new Map<string, IntakeLine>());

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
    setAnalysis(analyze());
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
    if (origins.has(id)) {
      const kept = new Map(origins);
      kept.delete(id);
      setOrigins(kept);
    }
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
    setOrigins(new Map());
    setAttempted(false);
    setCollapsed(new Set());
    const id = newId();
    change([createDraft(id)], true);
    focusNext(id + "-name");
  }
  function accept(reviewed: Draft[], lines: IntakeLine[], mode: "append" | "replace") {
    const next = applyReview(rows, reviewed, mode);
    if (!next) return false;
    const sources = new Map(mode === "append" ? origins : []);
    for (const line of lines)
      if (reviewed.some((row) => row.id === line.id)) sources.set(line.id, line);
    setOrigins(sources);
    setAttempted(false);
    setCollapsed(new Set());
    change(next);
    focusNext(reviewed[0].id + "-name");
    return true;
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
    const next = analyze(validation.submission);
    setAnalysis(next);
    focusNext(next.view === "report" ? "result" : "calculation-error");
  }
  function editWorkloads() {
    setAnalysis(analyze());
    setAttempted(false);
    focusNext("builder-title");
  }
  return {
    rows,
    origins,
    accept,
    storage,
    analysis,
    editWorkloads,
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
