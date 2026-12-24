import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { generateOptimizationReport } from "@/features/optimizer";
import { readSnapshot as readPublic, socialMetadata } from "@/features/reports/public";
import { publicationSession } from "@/features/reports/publication";
import { InteractiveReport } from "@/features/reports/save-report";
import { reportUrl } from "@/features/reports/url";
import { ResultsDashboard } from "@/features/results/results-dashboard";
import { usd } from "@/lib/format";

import { sample } from "./optimizer/fixtures";

vi.mock("server-only", () => ({}));
vi.mock("@/data/catalogue", async () => ({
  catalogue: (await import("./optimizer/fixtures")).fixtureCatalogue,
}));
const env: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  APP_URL: "https://tokomak.example",
};
const id = "06d83a33-149a-466b-ae62-a7e86c673d1b";
const viewer = { headers: new Headers() };
const local: NodeJS.ProcessEnv = {
  NODE_ENV: "development",
  RATE_LIMIT_HASH_SECRET: "x".repeat(32),
};
const readSnapshot = (id: string, lookup: () => Promise<unknown>) =>
  readPublic(id, viewer, local, async (name) =>
    name === "tokomak_limit" ? 0 : lookup(),
  );
const url = env.APP_URL + "/report/" + id;
const report = generateOptimizationReport({
  workloads: [{ ...sample, id: "line-1", name: "secret@example.org" }],
});
const metadata = {
  id,
  createdAt: "2026-12-24T01:00:00Z",
  catalogueVersion: report.catalogueVersion,
  schemaVersion: 1,
  methodologyVersion: "optimizer-v1",
};
afterEach(() => vi.unstubAllGlobals());

describe("publication", () => {
  it("coalesces saves, recovers with the same request ID and resets after editing", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementation(async () => Response.json({ data: { ...metadata, url } }));
    vi.stubGlobal("fetch", fetch);
    const save = publicationSession(report);
    const signal = new AbortController().signal;
    await expect(save(signal)).rejects.toThrow("confirm storage");
    const a = save(signal);
    expect(save(signal)).toBe(a);
    expect((await a).url).toBe(url);
    expect((await save(signal)).id).toBe(id);
    expect(fetch).toHaveBeenCalledTimes(2);
    await publicationSession(report)(signal);
    const requests = fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
    expect(requests[0]).toEqual(requests[1]);
    expect(requests[2].requestId).not.toEqual(requests[0].requestId);
    expect(JSON.stringify(requests)).not.toMatch(/secret|totalUsd/);
  });
  it.each([
    "",
    "http://tokomak.example",
    "https://someone@tokomak.example",
    "https://localhost",
    "https://tokomak.example/path",
    "https://tokomak.example?x=1",
  ])("rejects invalid production origin %s", (APP_URL) => {
    expect(() => reportUrl(id, { ...env, APP_URL })).toThrow();
  });
  it("renders the historical snapshot and financial metadata without contact data or actions", async () => {
    const historical = structuredClone(report);
    historical.catalogueVersion = "old";
    const row = {
      ...metadata,
      catalogueVersion: "old",
      report: historical,
      lead: { email: "lead@example.org", company: "Private" },
    };
    const result = await readSnapshot(id, async () => row);
    if (result.status !== "ready") throw Error(result.status);
    const html = renderToStaticMarkup(
      <ResultsDashboard
        report={result.snapshot.report}
        generatedAt={result.snapshot.createdAt}
      />,
    );
    const meta = socialMetadata(result.snapshot, env);
    expect(meta.alternates?.canonical).toBe(url);
    expect(meta.openGraph).toMatchObject({
      url,
      images: [{ url: url + "/preview", width: 1200, height: 630 }],
    });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(meta.openGraph?.title).toContain(usd(report.technicalSavings.annualUsd));
    expect(meta.description).toContain(usd(report.recommended.totalUsd));
    expect(html).toContain("Catalogue old");
    expect(html).toContain("Workload 1");
    expect(JSON.stringify(result) + html + JSON.stringify(meta)).not.toMatch(
      /@example.org|Private|Share report|Edit workloads/,
    );
  });
  it("distinguishes missing, unsupported, malformed, sensitive and unreachable rows", async () => {
    const rpc = vi.fn(async () => null);
    expect((await readSnapshot("bad", rpc)).status).toBe("missing");
    expect(rpc).not.toHaveBeenCalled();
    expect((await readSnapshot(id, rpc)).status).toBe("missing");
    expect((await readSnapshot(id, async () => ({ schemaVersion: 55 }))).status).toBe(
      "unsupported",
    );
    expect((await readSnapshot(id, async () => metadata)).status).toBe("corrupt");
    expect(
      (
        await readSnapshot(id, async () => ({
          ...metadata,
          methodologyVersion: "user@example.org",
          report,
        }))
      ).status,
    ).toBe("corrupt");
    const contaminated = { ...report, warnings: ["someone@example.org"] };
    expect(
      (await readSnapshot(id, async () => ({ ...metadata, report: contaminated })))
        .status,
    ).toBe("corrupt");
    expect(
      (
        await readSnapshot(id, async () => {
          throw Error("sensitive");
        })
      ).status,
    ).toBe("unavailable");
    expect(socialMetadata().openGraph).toBeUndefined();
  });
  it.each([
    [0, "price"],
    [1000, "price"],
    [15000, "neither"],
    [300000, "consultation"],
  ] as const)(
    "shows appropriate optional interest controls after results for %i",
    (monthlyRequests, expected) => {
      const data = generateOptimizationReport({
        workloads: [{ ...sample, monthlyRequests }],
      });
      const output = renderToStaticMarkup(
        <InteractiveReport
          report={data}
          generatedAt={metadata.createdAt}
          onEdit={vi.fn()}
          onRecalculate={vi.fn()}
        />,
      );
      expect(output.indexOf("Current monthly spend")).toBeLessThan(
        output.indexOf("Email your report"),
      );
      expect(output.includes("Interested in price drops?")).toBe(expected === "price");
      expect(output.includes("Register consultation interest")).toBe(
        expected === "consultation",
      );
      expect(output).not.toMatch(/checked=""|report-url/);
    },
  );
});
it("withholds shared pages and previews when read quotas are exhausted", async () => {
  const rpc = vi.fn(async () => 18);
  expect(await readPublic(id, viewer, local, rpc)).toEqual({
    status: "rate",
    retryAfter: 18,
  });
  expect(rpc).toHaveBeenCalledTimes(1);
});
