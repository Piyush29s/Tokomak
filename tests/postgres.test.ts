import { execFile, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { generateOptimizationReport } from "@/features/optimizer";
import { publicSnapshot } from "@/features/reports/snapshot";

// Opt in only. Never use an existing database or application credentials.
describe.skipIf(process.env.TOKOMAK_TEST_PG !== "1")("isolated PostgreSQL", () => {
  const run = promisify(execFile);
  const port = String(49152 + Math.floor(Math.random() * 15000));
  const password = randomUUID();
  const user = "test_" + randomUUID().replaceAll("-", "");
  let dir: string;
  let started = false;
  const psql = async (...args: string[]) => {
    const { stdout } = await run(
      "psql",
      [
        "-X",
        "-qAt",
        "-w",
        "-v",
        "ON_ERROR_STOP=1",
        "-h",
        "127.0.0.1",
        "-p",
        port,
        "-U",
        user,
        "-d",
        "postgres",
        ...args,
      ],
      {
        env: {
          ...process.env,
          PGPASSWORD: password,
          PGSERVICE: undefined,
          PGHOSTADDR: "127.0.0.1",
        },
      },
    );
    return stdout.trim();
  };
  const sql = (command: string) => psql("-c", command);
  const call = (expr: string) => sql("set role service_role; select public." + expr);
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "tokomak-test-"));
    const pw = join(dir, "pw");
    await writeFile(pw, password + "\n", { mode: 0o600 });
    await run("initdb", [
      "-D",
      join(dir, "db"),
      "-A",
      "scram-sha-256",
      "-U",
      user,
      "--pwfile=" + pw,
      "--no-locale",
      "-E",
      "UTF8",
    ]);
    execFileSync(
      "pg_ctl",
      [
        "-D",
        join(dir, "db"),
        "-l",
        join(dir, "server.log"),
        "-o",
        "-h 127.0.0.1 -p " + port,
        "-w",
        "start",
      ],
      { stdio: "ignore", windowsHide: true },
    );
    started = true;
    await sql(
      "create role anon; create role authenticated; create role service_role bypassrls",
    );
    for (const file of (await readdir("supabase/migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      await psql("-1", "-f", join("supabase/migrations", file));
    }
  }, 60000);
  afterAll(async () => {
    if (started) await run("pg_ctl", ["-D", join(dir, "db"), "-m", "fast", "-w", "stop"]);
    if (started && dir?.startsWith(join(tmpdir(), "tokomak-test-")))
      await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }, 30000);
  it("restricts every table and function including direct service table reads", async () => {
    expect(
      await sql(
        "select count(*) from pg_class where relnamespace='tokomak'::regnamespace and relkind='r' and relrowsecurity",
      ),
    ).toBe("6");
    expect(
      await sql(
        "select count(*) from pg_proc where proname like 'tokomak_%' and has_function_privilege('service_role',oid,'execute') and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute')",
      ),
    ).toBe("9");
    await expect(sql("set role anon; select public.tokomak_usage()")).rejects.toThrow();
    await expect(
      sql("set role service_role; select * from tokomak.leads"),
    ).rejects.toThrow();
  });
  it("saves immutable snapshots idempotently and isolates leads", async () => {
    const request = randomUUID();
    const save =
      "tokomak_save('" +
      request +
      "','[{}]','{\"results\":[{}],\"catalogueVersion\":\"v1\"}','v1','m1')";
    const ids = await Promise.all(Array.from({ length: 4 }, () => call(save)));
    expect(new Set(ids).size).toBe(1);
    const { id } = JSON.parse(ids[0]);
    expect(JSON.parse(await call(save.replace("m1", "m2")))).toEqual({ conflict: true });
    const lead =
      "tokomak_lead('" +
      id +
      "','person@example.com',null,null,null,'consultation',false)";
    expect(await call(lead)).toBe("stored");
    expect(await call(lead)).toBe("duplicate");
    expect(await call(lead.replace(id, randomUUID()))).toBe("missing");
    await expect(call(lead.replace("consultation", "invalid"))).rejects.toThrow();
    await expect(
      sql("set role service_role; update tokomak.reports set schema_version=2"),
    ).rejects.toThrow();
    const data = await call("tokomak_report('" + id + "')");
    expect(data).not.toContain("person@example.com");
    expect(data).not.toContain(request);
    expect(JSON.parse(data).methodologyVersion).toBe("m1");
  });
  it("round trips a calculated report through JSONB with independent random report IDs", async () => {
    const workloads = [
      {
        id: "line-1",
        providerId: "openai",
        modelId: "astra-6.3",
        task: "chat",
        qualityRequirement: "good-enough",
        monthlyRequests: 40000,
        averageInputTokens: 1200,
        averageOutputTokens: 250,
        repeatedPrefixPercent: 40,
        delayable24hPercent: 0,
      },
    ];
    const report = generateOptimizationReport({ workloads });
    const file = join(dir, "save.sql");
    await writeFile(
      file,
      `set role service_role;
      select public.tokomak_save(gen_random_uuid(), $fixture$${JSON.stringify(workloads)}$fixture$,
        $fixture$${JSON.stringify(report)}$fixture$, '${report.catalogueVersion}', 'optimizer-v1');`,
    );
    const first = JSON.parse(await psql("-f", file));
    const second = JSON.parse(await psql("-f", file));
    expect(first.id).not.toBe(second.id);
    const dto = publicSnapshot.parse(
      JSON.parse(await call("tokomak_report('" + first.id + "')")),
    );
    expect(dto.report).toEqual(report);
  });
  it("serializes email claims, blocks uncertain retries and enforces rolling limits", async () => {
    const claimFor = async (email: string) => {
      const { id } = JSON.parse(
        await call(
          `tokomak_save('${randomUUID()}','[{}]','{"results":[{}],"catalogueVersion":"v1"}','v1','m1')`,
        ),
      );
      const claim = `tokomak_claim_email('${id}','${email}')`;
      await expect(call(claim)).rejects.toThrow();
      await call(
        `tokomak_lead('${id}','${email}',null,null,null,'report-delivery',false)`,
      );
      return async () => JSON.parse(await call(claim));
    };
    const claim = await claimFor("user@example.org");
    const results = await Promise.all(Array.from({ length: 5 }, claim));
    const claims = results.filter((x) => x.status === "claimed");
    expect(claims).toHaveLength(1);
    expect(results.filter((x) => x.status === "pending")).toHaveLength(4);
    const finish = (id: string, status: string, provider = "null") =>
      call(`tokomak_finish_email('${id}','${status}',${provider})`);
    expect(await finish(claims[0].id, "failed")).toBe("t");
    const second = await claim();
    expect(second.status).toBe("claimed");
    expect(await finish(second.id, "unknown")).toBe("t");
    expect(await finish(second.id, "failed")).toBe("f");
    expect((await claim()).status).toBe("unknown");
    const other = await claimFor("user+alias@example.org");
    const success = await other();
    expect(await finish(success.id, "accepted", "'msg'")).toBe("t");
    expect(await finish(success.id, "accepted", "'msg'")).toBe("t");
    expect((await other()).status).toBe("accepted");
    expect((await (await claimFor("user@example.org"))()).status).toBe("limited");
    const next = await claimFor("different@example.org");
    await sql(
      "insert into tokomak.email_attempts(lead_id,status) select lead_id,'failed' from tokomak.email_attempts cross join generate_series(1,7) limit 7",
    );
    expect((await next()).status).toBe("limited");
    await sql("update tokomak.email_attempts set created_at=now()-interval '2 minutes'");
    expect((await next()).status).toBe("claimed");
    await sql(
      "insert into tokomak.email_attempts(lead_id,status,created_at) select lead_id,'failed',now()-interval '3 hours' from tokomak.email_attempts cross join generate_series(1,69) limit 69",
    );
    expect((await (await claimFor("another@example.org"))()).status).toBe("limited");
  }, 30000);
  it("serializes competing rate increments and clears expired windows", async () => {
    // Keep the race inside one real database minute, even on a slow Windows host.
    await sql(
      "select pg_sleep(61-extract(second from now())) where extract(second from now())>=54",
    );
    const limit = "tokomak_limit('reports',repeat('a',64),3)";
    const responses = await Promise.all(Array.from({ length: 10 }, () => call(limit)));
    expect(responses.filter((v) => v === "0")).toHaveLength(3);
    expect(await call(limit.replace("reports", "leads"))).toBe("0");
    await sql(
      "update tokomak.rate_limits set window_start=now()-interval '2 minutes', expires_at=now()-interval '1 minute'",
    );
    expect(await call(limit)).toBe("0");
    expect(await sql("select count(*) from tokomak.rate_limits")).toBe("1");
  }, 20000);
  it("admits exactly the budget boundary and reconciles once under contention", async () => {
    if (new Date().toISOString().slice(11, 16) >= "23:58") {
      await sql(
        "select pg_sleep(86401-extract(epoch from (now() at time zone 'UTC')::time)) where (now() at time zone 'UTC')::time>=time '23:58'",
      );
    }
    const reserve = (id: string, amount = 1000000, limit = 5000000) =>
      call("tokomak_reserve('" + id + "'," + amount + "," + limit + ")");
    const finish = (id: string, status: string, actual: number | null) =>
      call("tokomak_finish('" + id + "','" + status + "'," + actual + ")");
    const usage = async () => JSON.parse(await call("tokomak_usage()"));
    const outcomes = await Promise.all(
      Array.from({ length: 12 }, () => reserve(randomUUID())),
    );
    const accepted = outcomes.filter((v) => v !== "budget");
    expect(accepted).toHaveLength(5);
    expect(await usage()).toEqual({ requests: 5, reserved: 5000000, settled: 0 });
    await expect(reserve(randomUUID(), 1, 5000001)).rejects.toThrow();
    await expect(finish(accepted[0], "settled", 1000001)).rejects.toThrow();
    await Promise.all(
      Array.from({ length: 6 }, () => finish(accepted[0], "settled", 250000)),
    );
    expect(await finish(accepted[0], "released", 0)).toBe("f");
    expect(await finish(accepted[1], "uncertain", null)).toBe("t");
    expect(await finish(accepted[1], "released", 0)).toBe("f");
    expect(await finish(accepted[2], "released", 0)).toBe("t");
    expect(await usage()).toEqual({ requests: 5, reserved: 3000000, settled: 250000 });
    await expect(reserve(accepted[0])).rejects.toThrow();
    expect(await reserve(randomUUID(), 1, 3250000)).toBe("budget");
    expect(await usage()).toMatchObject({ reserved: 3000000 });
  }, 155000);
  it("settles a prior UTC day's reservation against its original row", async () => {
    const date = "(now() at time zone 'UTC')::date-1";
    const id = randomUUID();
    await sql(
      "insert into tokomak.llm_daily_usage(usage_date,reserved_cost,request_count) values(" +
        date +
        ",50,1);insert into tokomak.llm_usage_reservations(id,usage_date,reserved_cost) values('" +
        id +
        "'," +
        date +
        ",50)",
    );
    const before = await call("tokomak_usage()");
    expect(await call("tokomak_finish('" + id + "','settled',10)")).toBe("t");
    expect(await call("tokomak_usage()")).toBe(before);
    expect(
      await sql(
        "select reserved_cost,settled_cost from tokomak.llm_daily_usage where usage_date=" +
          date,
      ),
    ).toBe("0|10");
  });
});
