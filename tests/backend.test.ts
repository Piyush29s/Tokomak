import { randomUUID } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/models/route";
import { catalogue } from "@/data/catalogue";
import { createLead } from "@/features/leads/service";
import { generateOptimizationReport } from "@/features/optimizer";
import {
  createReport,
  getReport as handleGetReport,
  optimize,
} from "@/features/reports/service";
import { clientHash, rateLimit } from "@/lib/security/rate-limit";
import type { Rpc } from "@/lib/supabase/server";
import type { Workload } from "@/types/domain";

vi.mock("server-only", () => ({}));
const env: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  VERCEL: "1",
  APP_URL: "https://tokomak.example",
  RATE_LIMIT_HASH_SECRET: "x".repeat(32),
};
const workload: Workload = {
  id: "Secret-company",
  name: "someone@example.org",
  modelId: "astra-6.3",
  providerId: "openai",
  task: "chat",
  qualityRequirement: "good-enough",
  monthlyRequests: 40000,
  averageInputTokens: 1200,
  averageOutputTokens: 250,
  repeatedPrefixPercent: 40,
  delayable24hPercent: 0,
};
const input = {
  workloads: [workload],
  requestId: randomUUID(),
  confirmShare: true,
  catalogueVersion: catalogue.version,
};
const metadata = {
  id: randomUUID(),
  createdAt: "2026-12-23T00:00:00+00:00",
  catalogueVersion: catalogue.version,
  schemaVersion: 1,
  methodologyVersion: "optimizer-v1",
};
const lead = {
  reportId: metadata.id,
  email: "  Person@Example.org ",
  companyName: "ACME",
  role: "Developer",
  spendBand: "under-1k",
  interestType: "report-delivery",
  marketingConsent: false,
};
const request = (body: unknown, ip = "192.0.2.123") =>
  new Request("https://example.com/", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", "x-vercel-forwarded-for": ip },
  });
const getReport = (id: string, rpc: Rpc) => handleGetReport(id, request({}), env, rpc);
const repository = (reply: unknown) =>
  vi.fn<Rpc>(async (name) => (name === "tokomak_limit" ? 0 : reply));
describe("public catalogue and calculation", () => {
  it("serves public model metadata and prices from the snapshot", async () => {
    const { data } = await GET().json();
    expect(data.version).toBe(catalogue.version);
    expect(data.models).toEqual(
      catalogue.models.filter((m) => m.availability === "available"),
    );
  });
  it("calculates the same deterministic report offline and rejects invented totals", async () => {
    const rpc = repository(null);
    const standalone: NodeJS.ProcessEnv = { NODE_ENV: "test" };
    expect(
      (await (await optimize(request({ workloads: [workload] }), standalone, rpc)).json())
        .data,
    ).toEqual(generateOptimizationReport(inputForEngine()));
    expect(
      (await optimize(request({ ...inputForEngine(), savings: 1 }), standalone, rpc))
        .status,
    ).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});
function inputForEngine() {
  return { workloads: [workload] };
}
describe("immutable snapshots", () => {
  it("saves only server results after removing identifiers and names, then filters retrieval recursively", async () => {
    const rpc = repository({ ...metadata, private: true });
    const created = await createReport(request(input), env, rpc);
    expect(await created.json()).toEqual({
      data: { ...metadata, url: env.APP_URL + "/report/" + metadata.id },
    });
    const [method, params] = rpc.mock.calls[1];
    expect(method).toBe("tokomak_save");
    const clean = { ...workload, name: undefined, id: "line-1" };
    expect(params.p_result).toEqual(generateOptimizationReport({ workloads: [clean] }));
    expect(JSON.stringify(params)).not.toMatch(/someone|Secret-company/);
    const report = structuredClone(params.p_result) as ReturnType<
      typeof generateOptimizationReport
    >;
    Object.assign(report.results[0].workload, { name: lead.email });
    Object.assign(report.results[0], { leads: [lead] });
    const saved = await getReport(
      metadata.id,
      repository({ ...metadata, report, leads: [lead], requestId: input.requestId }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.text()).not.toMatch(/private|ACME|example.org|leads|requestId/);
  });
  it.each([
    { confirmShare: false },
    { workloads: [] },
    { workloads: [{ ...workload, modelId: "unknown" }] },
    { savings: 17 },
    { result_data: {} },
    { workloads: [{ ...workload, optimizedMonthlyUsd: 0 }] },
  ])("rejects unconfirmed or fabricated reports %j", async (change) => {
    const rpc = repository(metadata);
    expect((await createReport(request({ ...input, ...change }), env, rpc)).status).toBe(
      400,
    );
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("reports stale catalogues and conflicting retries without overwriting data", async () => {
    const rpc = repository({ conflict: true });
    expect(
      (await createReport(request({ ...input, catalogueVersion: "old" }), env, rpc))
        .status,
    ).toBe(409);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect((await createReport(request(input), env, rpc)).status).toBe(409);
  });
  it("keeps historical models readable after catalogue changes", async () => {
    const report = generateOptimizationReport({
      workloads: [{ ...workload, id: "line-1", name: undefined }],
    });
    report.catalogueVersion = "old";
    Object.assign(report.results[0].workload, { modelId: "retired-2025" });
    const response = await getReport(
      metadata.id,
      repository({ ...metadata, catalogueVersion: "old", report }),
    );
    expect((await response.json()).data.report).toEqual(report);
  });
  it("distinguishes invalid IDs, missing rows and malformed storage", async () => {
    const rpc = repository(null);
    expect((await getReport("bad", rpc)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    expect((await getReport(metadata.id, rpc)).status).toBe(404);
    expect((await getReport(metadata.id, repository({}))).status).toBe(503);
  });
  it("accepts maximum workload counts across catalogue providers", async () => {
    const workloads = Array.from({ length: 50 }, (_, i) => {
      const m = catalogue.models[i % catalogue.models.length];
      return { ...workload, id: String(i), providerId: m.providerId, modelId: m.id };
    });
    const rpc = repository(metadata);
    expect((await createReport(request({ ...input, workloads }), env, rpc)).status).toBe(
      200,
    );
    expect(JSON.stringify(rpc.mock.calls[1][1]).length).toBeLessThan(2500000);
  });
});
describe("leads", () => {
  it("normalizes contact fields, preserves refusal of marketing and distinguishes retries", async () => {
    const rpc = repository("stored");
    expect(await (await createLead(request(lead), env, rpc)).json()).toEqual({
      data: { stored: true, duplicate: false },
    });
    expect(rpc.mock.calls[1][1]).toMatchObject({
      p_report: metadata.id,
      p_email: "person@example.org",
      p_consent: false,
      p_company: "ACME",
      p_role: "Developer",
      p_band: "under-1k",
    });
    expect(
      (await (await createLead(request(lead), env, repository("duplicate"))).json()).data,
    ).toEqual({ stored: false, duplicate: true });
    expect((await createLead(request(lead), env, repository("missing"))).status).toBe(
      404,
    );
  });
  it.each([
    { marketingConsent: undefined },
    { marketingConsent: "yes" },
    { email: "bad" },
    { interestType: "sales" },
    { role: "" },
    { spendBand: "other" },
    { reportId: "nope" },
  ])("rejects invalid lead %j", async (change) => {
    const rpc = repository("stored");
    expect((await createLead(request({ ...lead, ...change }), env, rpc)).status).toBe(
      400,
    );
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
describe("trusted client and failure boundary", () => {
  it("normalizes equivalent IPv6 addresses without trusting alternate forwarding headers", () => {
    const short = request(input, "2001:db8::1");
    short.headers.set("x-forwarded-for", "192.0.2.123");
    expect(clientHash(short, env)).toBe(
      clientHash(request(input, "2001:0DB8:0:0:0000:0:0:1"), env),
    );
    expect(() => clientHash(request(input, "fe80::1%zone"), env)).toThrow();
  });
  it("separates endpoint limits and hashes identities", async () => {
    const rpc = repository(null);
    const r = request(input);
    const hash = clientHash(r, env);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(clientHash(request(input, "192.0.2.12"), env)).not.toBe(hash);
    await rateLimit(r, "reports", rpc, env);
    await rateLimit(r, "leads", rpc, { ...env, RATE_LIMIT_LEADS: "8" });
    expect(rpc.mock.calls.map((c) => c[1])).toEqual([
      { p_endpoint: "reports", p_hash: hash, p_limit: 5 },
      { p_endpoint: "leads", p_hash: hash, p_limit: 8 },
    ]);
  });
  it("returns retry guidance and denies requests with missing infrastructure", async () => {
    const limited = await createLead(request(lead), env, async () => 17);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("17");
    expect(
      (await createReport(request(input, ""), env, repository(metadata))).status,
    ).toBe(503);
    expect((await createReport(request(input), env)).status).toBe(503);
    expect((await createLead(request(lead), env)).status).toBe(503);
    const broken = await getReport(metadata.id, async () => {
      throw new Error("SQL hidden");
    });
    expect(broken.status).toBe(500);
    expect(await broken.text()).not.toContain("SQL");
  });
});
it("limits public reads before fetching reports without using the write quota", async () => {
  const rpc = vi.fn<Rpc>(async () => 12);
  const response = await getReport(metadata.id, rpc);
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("12");
  expect(rpc).toHaveBeenCalledExactlyOnceWith("tokomak_limit", {
    p_endpoint: "reports",
    p_limit: 60,
    p_hash: expect.any(String),
  });
  expect(rpc.mock.calls[0][1].p_hash).not.toBe(clientHash(request({}), env));
});
