import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requestEmail } from "@/features/email/service";
import { reportEmail } from "@/features/email/template";
import { mailMessages } from "@/features/leads/lead-form";
import { createLead } from "@/features/leads/service";
import { generateOptimizationReport } from "@/features/optimizer";
import { publicSnapshot } from "@/features/reports/snapshot";
import { usd } from "@/lib/format";
import type { Rpc } from "@/lib/supabase/server";

import { sample } from "./optimizer/fixtures";

vi.mock("server-only", () => ({}));
vi.mock("@/data/catalogue", async () => ({
  catalogue: (await import("./optimizer/fixtures")).fixtureCatalogue,
}));
const env: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  VERCEL: "1",
  APP_URL: "https://tokomak.example",
  RATE_LIMIT_HASH_SECRET: "x".repeat(32),
  EMAIL_FROM: "reports@tokomak.example",
  RESEND_API_KEY: "re_" + "x".repeat(20),
};
const id = "371744e1-911a-4483-bfa2-4335b9377251";
const attempt = "37b1e45b-a3a3-490e-ac4b-4cb5cb67d3cd";
const lead = {
  email: "User@Example.org",
  companyName: "Private",
  interestType: "report-delivery",
  reportId: id,
  marketingConsent: false,
};
const input = (changes = {}) =>
  new Request("https://spoofed.example/api/reports/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-vercel-forwarded-for": "192.0.2.8",
    },
    body: JSON.stringify({ ...lead, ...changes }),
  });
const report = generateOptimizationReport({ workloads: [{ ...sample, id: "line-1" }] });
const snapshot = publicSnapshot.parse({
  id,
  createdAt: "2026-12-24T00:00:00Z",
  schemaVersion: 1,
  methodologyVersion: "v1",
  catalogueVersion: report.catalogueVersion,
  report,
});
function db(overrides: Record<string, unknown> = {}) {
  const rows: Record<string, unknown> = {
    tokomak_limit: 0,
    tokomak_report: snapshot,
    tokomak_lead: "stored",
    tokomak_claim_email: { status: "claimed", id: attempt },
    tokomak_finish_email: true,
    ...overrides,
  };
  return vi.fn<Rpc>(async (name) => rows[name]);
}
const transport = vi.fn<typeof fetch>();
beforeEach(() => {
  transport.mockReset().mockImplementation(async () => Response.json({ id: "receipt" }));
  vi.stubGlobal("fetch", transport);
});
afterEach(() => vi.unstubAllGlobals());
describe("private contacts and transactional delivery", () => {
  it("sends once after admission via the SDK with a server-controlled snapshot, template and key", async () => {
    const rpc = db();
    const response = await requestEmail(input(), env, rpc);
    expect(await response.json()).toEqual({
      data: { stored: true, duplicate: false, email: "accepted" },
    });
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "tokomak_limit",
      "tokomak_report",
      "tokomak_lead",
      "tokomak_claim_email",
      "tokomak_finish_email",
    ]);
    expect(rpc.mock.calls[4][1]).toEqual({
      p_id: attempt,
      p_status: "accepted",
      p_provider_id: "receipt",
    });
    expect(transport).toHaveBeenCalledTimes(1);
    const [, init] = transport.mock.calls[0];
    expect(new Headers(init?.headers).get("idempotency-key")).toBe("report/" + attempt);
    const message = JSON.parse(String(init?.body));
    expect(message.to).toContain("user@example.org");
    expect(message.from).toBe("Tokomak <reports@tokomak.example>");
    for (const body of [message.html, message.text]) {
      expect(body).toContain(env.APP_URL + "/report/" + id);
      expect(body).toContain(usd(report.technicalSavings.annualUsd));
      expect(body).not.toMatch(/Private|spoofed|user@|receipt/);
    }
  });
  it("escapes HTML including tiny USD amounts", () => {
    const tiny = structuredClone(snapshot);
    tiny.report.baseline.totalUsd = 1e-9;
    const result = reportEmail(tiny, "https://example.org/?q=<tag>&key=123");
    expect(result.html).toContain("&lt; $0.000001");
    expect(result.html).not.toContain("<tag>");
    expect(result.text).toContain("< $0.000001");
  });
  it.each([
    { EMAIL_FROM: "a@b.com\r\nBcc: x@y.io" },
    { RESEND_API_KEY: "" },
    { EMAIL_FROM: "" },
  ])("keeps a recorded lead if mail is unavailable", async (change) => {
    const rpc = db();
    const response = await requestEmail(input(), { ...env, ...change }, rpc);
    expect((await response.json()).data).toMatchObject({
      stored: true,
      email: "unavailable",
    });
    expect(rpc).toHaveBeenCalledTimes(3);
    expect(transport).not.toHaveBeenCalled();
  });
  it.each(["accepted", "unknown", "pending", "limited"])(
    "never dispatches after %s",
    async (status) => {
      const rpc = db({ tokomak_lead: "duplicate", tokomak_claim_email: { status } });
      const data = (await (await requestEmail(input(), env, rpc)).json()).data;
      expect(data).toEqual({ stored: false, duplicate: true, email: status });
      expect(transport).not.toHaveBeenCalled();
    },
  );
  it("rejects injection, absent reports and IP limits before dispatch", async () => {
    expect((await requestEmail(input({ html: "spam" }), env, db())).status).toBe(400);
    expect(
      (await requestEmail(input({ interestType: "consultation" }), env, db())).status,
    ).toBe(400);
    expect((await requestEmail(input(), env, db({ tokomak_report: null }))).status).toBe(
      404,
    );
    expect((await requestEmail(input(), env, db({ tokomak_limit: 10 }))).status).toBe(
      429,
    );
    expect(transport).not.toHaveBeenCalled();
  });
  it.each([
    [403, "failed"],
    [500, "unknown"],
    [0, "unknown"],
  ] as const)(
    "handles provider response %i with no retries",
    async (status, expected) => {
      if (status === 0)
        transport.mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
      else
        transport.mockResolvedValueOnce(
          Response.json({ statusCode: status, message: "sensitive" }, { status }),
        );
      const rpc = db();
      const response = await requestEmail(input(), env, rpc);
      expect(await response.json()).toEqual({
        data: { stored: true, duplicate: false, email: expected },
      });
      expect(transport).toHaveBeenCalledTimes(1);
      expect(rpc.mock.calls[4][1]).toMatchObject({
        p_status: expected,
        p_provider_id: null,
      });
      expect(mailMessages[expected]).not.toMatch(/accepted/i);
    },
  );
  it("explains the account-only test sender without disclosing the owner", async () => {
    transport.mockResolvedValueOnce(
      Response.json(
        { statusCode: 403, message: "Only owner@example.org" },
        { status: 403 },
      ),
    );
    const rpc = db();
    const response = await requestEmail(
      input(),
      { ...env, EMAIL_FROM: "onboarding@resend.dev" },
      rpc,
    );
    expect(await response.json()).toEqual({
      data: { stored: true, duplicate: false, email: "test-restricted" },
    });
    expect(rpc.mock.calls.at(-1)?.[1]).toMatchObject({ p_status: "failed" });
    expect(mailMessages["test-restricted"]).toContain("saved link");
  });
  it("does not retry after an uncertain settlement", async () => {
    const result = await requestEmail(input(), env, db({ tokomak_finish_email: false }));
    expect((await result.json()).data.email).toBe("unknown");
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("requires separate price consent and records either interest without sending mail", async () => {
    const rpc = db();
    expect(
      (await createLead(input({ interestType: "price-drop" }), env, rpc)).status,
    ).toBe(400);
    for (const interestType of ["price-drop", "consultation"]) {
      const marketingConsent = interestType === "price-drop";
      expect(
        (await createLead(input({ interestType, marketingConsent }), env, rpc)).status,
      ).toBe(200);
      expect(rpc.mock.calls.at(-1)?.[1]).toMatchObject({
        p_consent: marketingConsent,
        p_interest: interestType,
      });
    }
    expect(transport).not.toHaveBeenCalled();
  });
});
