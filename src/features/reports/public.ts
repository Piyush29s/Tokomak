import "server-only";

import type { Metadata } from "next";
import { headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { usd } from "@/lib/format";
import { database, type Rpc } from "@/lib/supabase/server";

import { readPublicReport } from "./repository";
import type { SavedSnapshot } from "./snapshot";
import { reportUrl } from "./url";

export async function readSnapshot(
  id: string,
  request: Pick<Request, "headers">,
  env = process.env,
  rpc: Rpc = database(env),
) {
  if (!z.uuidv4().safeParse(id).success) return { status: "missing" } as const;
  try {
    return {
      status: "ready",
      snapshot: await readPublicReport(id, request, rpc, env),
    } as const;
  } catch (e) {
    if (e instanceof ApiError && e.code === "rate")
      return { status: "rate", retryAfter: e.retryAfter } as const;
    if (
      e instanceof ApiError &&
      (e.code === "missing" || e.code === "unsupported" || e.code === "corrupt")
    )
      return { status: e.code } as const;
    return { status: "unavailable" } as const;
  }
}

// One read for page and metadata within this render. No cross-request cache.
export const loadSnapshot = cache(async (id: string) =>
  readSnapshot(id, { headers: await headers() }),
);

export function socialMetadata(snapshot?: SavedSnapshot, env = process.env): Metadata {
  const base: Metadata = {
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    title: "Optimization report",
  };
  if (!snapshot) return base;
  let url: string;
  try {
    url = reportUrl(snapshot.id, env);
  } catch {
    return base;
  }
  const { technicalSavings, baseline, recommended } = snapshot.report;
  const title =
    usd(technicalSavings.annualUsd) + " estimated annual LLM savings | Tokomak";
  const description =
    "Compare " +
    usd(baseline.totalUsd) +
    " in monthly LLM spend with an estimated " +
    usd(recommended.totalUsd) +
    " after technical optimizations. Explore model choices and assumptions.";
  const image = { url: url + "/preview", width: 1200, height: 630, alt: title };
  return {
    ...base,
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Tokomak",
      url,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
