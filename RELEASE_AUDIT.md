# Tokomak release audit

**Phase 10 · 2026-12-24 · Local checkout based on 9b39a7f**

## Executive summary

**PARTIAL.** The manual product works without secrets. Local tests support the financial calculations, persistence, publication and denial paths. A live launch still needs hosted database and ingress checks, proof of the paid intake controls, and an authorized sending domain for general delivery. No remote migration, paid generation, email, commit, push or deployment was performed.

PASS means observed in the named environment. PARTIAL means only some of the required behavior was verified. FAIL means a known requirement cannot currently be met. NOT VERIFIED means no direct evidence. PostgreSQL tests use a real local server. Browser tests use a local transport adapter for Supabase and simulated provider responses where indicated.

## Mandatory MVP compliance

### 1. Workload input

| Requirement                | Status | Evidence                                                                                                                  |
| -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| Six providers              | PASS   | Catalogue tests cover 19 models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq.                             |
| Available model sizes      | PASS   | 4, 4, 4, 3, 2 and 2 entries respectively. Only two suitable deployments for each of the last two providers.               |
| Required fields            | PASS   | Workload schema and manual cards cover name, provider/model, requests, tokens, task, quality and both shares.             |
| Multiple workloads         | PASS   | Chrome edited and restored two rows. Backend tests cover the 50-line boundary.                                            |
| Provider/model pairing     | PASS   | Schema rejects mismatches and unknown IDs. Builder clears incompatible choices.                                           |
| Six task categories        | PASS   | Taxonomy and engine invariant loop.                                                                                       |
| Three quality requirements | PASS   | Eligibility tests and invariant loop.                                                                                     |
| Repeated prefix            | PASS   | Editable percentage and boundary checks.                                                                                  |
| Delayable requests         | PASS   | Separate 24-hour share and schema checks.                                                                                 |
| Refresh persistence        | PASS   | Two-row restore and cleared percentage regression. Invalid edits outside the draft schema retain the previous valid save. |

### 2. AI intake

| Requirement                   | Status  | Evidence                                                                                                         |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| Natural language              | PASS    | Browser input, service request tests and review flow with simulated extraction.                                  |
| Real LLM integration          | PARTIAL | Gemini REST adapter implemented. Mocked transport and disabled path tested. No live generation on this revision. |
| Structured output             | PASS    | Strict schema, malformed output and numeric boundary tests.                                                      |
| Multiple extractions          | PASS    | Two-workload browser fixture and normalization tests.                                                            |
| Inferred values               | PASS    | Provenance indicators in review.                                                                                 |
| Unresolved fields             | PASS    | Incomplete model required correction. Counts cannot establish 100% eligibility.                                  |
| Editable results              | PASS    | Corrected provider, model and usage before accepting.                                                            |
| Manual fallback               | PASS    | Actual disabled response and simulated denial preserved editing.                                                 |
| Deterministic recommendations | PASS    | Accepted values entered the normal calculation flow. The provider has no pricing authority.                      |

### 3. Cost engine

| Requirement               | Status  | Evidence                                                                                                                                   |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Baseline                  | PASS    | Numeric fixtures cover per-million, zero, tiny and large charges.                                                                          |
| Replacement               | PASS    | Ranked and winning alternative tests.                                                                                                      |
| Prompt caching            | PASS    | Prefix minimum, blocks, cold writes, reuse, storage and unsupported cases.                                                                 |
| Batch                     | PASS    | Zero, partial and full eligibility with actual input/output rates.                                                                         |
| Routing                   | PASS    | Weighted disjoint allocations and eligible destinations.                                                                                   |
| Assumed 20%               | PASS    | Separate fictional Meterline amount after technical steps.                                                                                 |
| Task eligibility          | PASS    | 342 catalogue, task and quality combinations.                                                                                              |
| Provider-specific pricing | PASS    | Flat, threshold and time bands, cache compatibility and fallback tests.                                                                    |
| No double-counting        | PASS    | Exact regression below plus per-line and aggregate reconciliation.                                                                         |
| Ordering visible          | PASS    | Ordered engine steps, dashboard contributions and methodology.                                                                             |
| Official prices           | PASS    | Published standard rates reviewed. Documentation test checks every stored tariff cell, band and source against the catalogue. Scope below. |
| Quality evidence          | PARTIAL | 114 ratings match the evidence record. Some ratings rely on engineering judgment. No independent benchmark replication.                    |

### 4. Results dashboard

| Requirement                 | Status | Evidence                                                  |
| --------------------------- | ------ | --------------------------------------------------------- |
| Current monthly spend       | PASS   | Compared browser metrics to the server report.            |
| Optimized monthly spend     | PASS   | Technical figure matches the selected scenario.           |
| Annual savings              | PASS   | Technical annual total checked separately from Meterline. |
| Per-workload details        | PASS   | Expanded result and two-row rendering tests.              |
| Three eligible alternatives | PASS   | Observed three and tested fewer or none.                  |
| Explanations                | PASS   | Strategy, assumptions, trade-offs and sources rendered.   |
| Savings chart               | PASS   | Report amounts drive accessible bars and text.            |
| High savings                | PASS   | Consultation interest persisted locally.                  |
| Limited and efficient       | PASS   | Limited, no replacement and zero cases exercised.         |

### 5. Leads and storage

| Requirement                      | Status  | Evidence                                                                                                                 |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| Email capture after results      | PASS    | No lead required for calculation. Opened delivery form after results.                                                    |
| Optional company, role and spend | PASS    | Browser entry and API schema tests including omission.                                                                   |
| PostgreSQL persistence           | PASS    | Local PostgreSQL 18 migrations, JSONB round trip, private contacts and attempts. Hosted state unknown.                   |
| Transactional email              | FAIL    | Integration and simulated submission work. No verified sending domain available for arbitrary recipients.                |
| Per-IP protection                | PARTIAL | Trusted-header tests and concurrent SQL counters pass. Production forwarding and permissions need verification.          |
| Maximum input length             | PASS    | Streamed byte limits, strict request schemas and extraction ceilings.                                                    |
| Hard daily ceiling of USD 5      | PARTIAL | Atomic local reservations verified. Live key isolation, hosted enforcement and billing reconciliation remain unverified. |

### 6. Public reports

| Requirement          | Status  | Evidence                                                                                                             |
| -------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| Unique URLs          | PASS    | Server UUIDs, retry identity and changed-input publication.                                                          |
| Persistent snapshots | PASS    | Fresh read and reload preserved old values after editing.                                                            |
| No login             | PASS    | Anonymous second browser context.                                                                                    |
| Contact exclusion    | PASS    | API and markup checks, allowlist and database isolation.                                                             |
| Dynamic Open Graph   | PASS    | Local preview returned a 1200 × 630 PNG using saved technical savings.                                               |
| X card               | PASS    | Twitterbot request included large-image metadata in the head. Remote scraper fetch unverified.                       |
| Another device       | PARTIAL | Separate clean Chrome context with matching values and mobile emulation. No second physical device or live URL test. |

## Defects and fixes

No reproducible P0 financial defect or committed credential found. P0 release gates remain below.

| Severity | Finding                                                                                                         | Change and evidence                                                                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1       | Slow admission could consume the UTC rollover margin. Unexpected billing categories could reduce a reservation. | Reject stale admission before dispatch. Require the documented input scope and retain the full hold for unexpected tool or grounding usage. Service regressions cover both. |
| P1       | Equivalent IPv6 strings could get different counters. Public reads and preview rendering lacked throttling.     | Canonicalize IPs, reject scoped addresses and check a separate shared read allowance before lookup. Tests cover denied reads, retry time and separation from saves.         |
| P1       | A count of 100 could back a full percentage. Cleared percentages became zero after refresh.                     | Require literal full percentage evidence. Distinguish new defaults from restored and AI drafts. Browser refresh and unit regressions pass.                                  |
| P1       | Public methodology version accepted free text.                                                                  | Restrict version tokens. Regression rejects address-like metadata. Add frame, base URL, object, referrer and content-type protections.                                      |
| P2       | Test-domain refusal looked like a generic retryable email failure.                                              | Show the restriction on a test-domain 403, keep the URL and record the failed attempt separately. A 403 can also reflect a permission error.                                |
| P2       | Landing navigation fetched the editor before use.                                                               | Disable speculative optimizer links and measure the production result below.                                                                                                |

## Financial verification

[Pricing tests](tests/optimizer/pricing.test.ts) verify monthly input and output tokens multiplied by their applicable per-million rates. Annual figures assume twelve identical months. Selection uses fixed-point bigint charges through aggregation and converts only at the JSON boundary. Invariants check finite nonnegative results, baseline ceilings, allocation, eligibility and contribution sums to six decimal places in USD. Percentages use aggregate amounts and handle zero spend. Mixed-provider, large, unsupported and non-finite cases are covered.

[The double-counting regression](tests/optimizer/scenarios.test.ts) uses synthetic charges. USD 12 baseline falls to 7 after replacement, 4.80 after batch allocation, and 3.76875 after independent cache writes and reads in both groups. That saves 8.23125 technically. Routing contributes zero. The separate fictional 20% adds 0.75375 to savings for 3.015 final cost and 107.82 annual savings including the assumption. Retention, replacement and routing compete as complete scenarios. Unavailable combinations earn no stacked credit. No change to engine math was justified.

[Pricing record](PRICING_SOURCES.md) and [quality policy](MODEL_TIERS.md) retain version 2026-12-21.1. The release check compared published standard text prices with all six providers' documentation. Account access, regional terms, every cache modifier, actual hit rates, production task quality and future changes remain outside the verified scope. Confirm those before relying on a quote.

## API and database security

- **PASS locally.** GET models serves public catalogue data. POST optimize and reports accept up to 64 KiB and 50 lines. Reports require consent to publish, a request UUID and current catalogue version. The server regenerates financial results, prices and assumptions. GET reports validates UUID v4 and returns an allowlisted saved snapshot. POST leads and reports/email accept up to 4 KiB. POST intake limits JSON to 16 KiB, text to 3,000 characters and extraction to five rows. Strict inputs reject extra fields. Error paths include invalid JSON, streamed oversize, invalid identifiers, missing rows, version conflict, timeout, unavailable dependencies and retryable limits. API errors omit raw provider and database messages.
- Per-minute IP defaults are 5 intake, 30 configured optimize, 5 saves, 60 shared report reads and 3 shared contact/email submissions. The [trusted Vercel address](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for) enters an HMAC. No fallback to arbitrary forwarded chains. Missing production identity or counter failure blocks sensitive operations. Development uses a shared local identity. Unconfigured standalone optimization is bounded but has no durable quota. A counter call still consumes database resources. Fixed windows can burst at boundaries and rotating IPs remain possible.
- **PASS on disposable PostgreSQL 18.** Both migrations applied to isolated roles. Six RLS tables in a private schema, nine restricted RPCs, empty definer search paths, indexed keys and foreign keys, nonnegative usage fields, idempotent immutable saves, contact isolation and claim serialization checked. Report monetary fields are validated in application snapshot parsing. SQL bounds the JSON shape and size. Anonymous access and direct service table reads denied in tests. Ten concurrent requests for three rate slots admitted three. Check [function privileges](https://supabase.com/docs/guides/database/functions) again on the linked project.
- The Git scan found no real credentials in the tracked tree or reachable history. Only the example environment file appeared in history. A test placeholder matched the secret pattern. Checked built client scripts for server key names and the Supabase secret prefix, with no matches. Local environment values were excluded from verification runs. Pattern checks cannot rule out every secret. Server adapters use server-only imports. No evidence requiring rotation was found.
- Browser production checks confirmed frame denial, restricted base and object sources, no-referrer and nosniff. CSP covers these directives only. Host logs, upstream firewall and production settings were not inspected.

### Paid intake gate

**PARTIAL.** The [Gemini 3.5 Flash-Lite specification](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) gives 1,048,576 input and 65,536 output tokens. Using the snapshot's USD 0.30 and 2.50 per million yields USD 0.4784128 at full capacity, rounded up to **478,413 microdollars** per hold. The service separately limits its input estimate to 16,384 tokens, generation to 4,096 and timeout to 20 seconds. One text-only call, no tools, redirects or automatic retries. Billable thoughts count as output. [Usage](https://ai.google.dev/api/interactions-api) must reconcile before reducing the hold.

Admission requires verified production configuration, per-IP success and an exact reservation receipt. The database atomically checks reserved plus settled costs against the configured daily limit (default USD 2, maximum 5). Twelve concurrent USD 1 reservations against USD 5 admitted exactly five. Tests cover duplicate receipts, concurrent settlement, excessive charges, cancellation, uncertain usage, expiry and previous-day reconciliation. SQL blocks the final UTC minute and the service refuses a delayed dispatch. Only a known unsent attempt can be released. An ambiguous dispatch keeps its hold.

This proves local ledger behavior. Billing depends on the dedicated key being used only here, one authoritative database, accurate prices and provider limits, and the provider's attribution of requests across UTC boundaries. Provider-side budget alerts cannot establish this daily guarantee. No hosted cap claim.

## Privacy, sharing and delivery

- Publication requires confirmation. Server-assigned line IDs replace caller IDs and names are dropped. Only deterministic output enters the public snapshot. Contacts, consent, roles, raw descriptions and operational records have no public projection. API payload, HTML including hydration, card tags and image were inspected with synthetic data. V1 reads validate the stored report without repricing it. Changed-input publication preserved the earlier report. A future catalogue upgrade was not deployed.
- **Anyone with a link can see the financial and workload data.** UUIDs prevent simple enumeration and do not confer confidentiality. A no-index directive cannot recall previews. Plan retention and administrator deletion before launch.
- Contact and email-attempt outcomes are separate. A valid public report, recipient schema, server sender, escaped HTML and plain text, fixed absolute origin, provider idempotency and one outstanding claim per lead protect sending. Rolling limits are three attempts per recipient/hour with plus-alias grouping, ten globally/minute and eighty/24 hours. An ambiguous submission remains blocked. Acceptance does not prove inbox delivery. The [Resend test domain](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) only allows the account address. No real submission was attempted.

## End-to-end evidence

Chrome with synthetic data exercised development routes backed by real local SQL through a test transport. No production data was used.

| Journey         | Status       | Observed result                                                                                                                                                                                                           |
| --------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A · Manual      | PASS         | Landing CTA, two edited rows, refresh, four headline metrics checked against POST optimize, three alternatives, sources and assumptions.                                                                                  |
| B · AI          | PARTIAL      | Simulated two-row extraction, inferred and unresolved review, corrections, acceptance and engine comparison. Actual disabled endpoint returned 503.                                                                       |
| C · Sharing     | PASS locally | Copied URL, opened a fresh context, compared metrics, checked sanitized JSON, HTML, canonical URL, bot metadata and PNG. Invalid link returned branded 404.                                                               |
| D · Email       | PARTIAL      | Real local contact and attempt records. Simulated refusal followed by acceptance, checked both message links and blocked duplicate send. Live submission and delivery NOT VERIFIED.                                       |
| E · Conditional | PASS         | Monthly technical examples at USD 57,810, 192.70 and 19.27 plus efficient, zero and no-alternative cases. Consultation and affirmative price interest stored.                                                             |
| F · Recovery    | PASS locally | Disabled intake, unconfigured storage and invalid draft in browser. Simulated rate, budget and provider failures. Tests cover missing mail, database and provider errors. Editor and calculated figures remain available. |

### Responsive design and accessibility

Chrome at 360, 390, 768, 1024 and 1440 CSS pixels showed no unintended page overflow in the tested landing, navigation, forms, review, report, supporting pages and invalid-link views. Large-volume production smoke test retained one billion requests after failure. Keyboard checks included mobile navigation, Escape and disclosure controls. Reviewed labels, feedback, focus, reduced motion and text equivalents for charts. Automated axe checks reported no WCAG 2 A/AA or 2.1 A/AA violations in sampled home, methodology, privacy, invalid-link, public report, review and expanded dashboard states. Physical devices, assistive technology and exhaustive conformance remain NOT VERIFIED.

### Performance

Lighthouse 12.8.2 mobile, headless Chrome, local production server on loopback, no service credentials. Single runs per page before and after deferring editor prefetch. No measurement of deployed latency or populated reports.

| Page       | Performance | Accessibility | Best practices |   LCP | CLS | Blocking time | Script transfer |
| ---------- | ----------: | ------------: | -------------: | ----: | --: | ------------: | --------------: |
| /          |          95 |           100 |            100 | 3.0 s |   0 |         50 ms |   151,997 bytes |
| /optimizer |          94 |           100 |            100 | 3.1 s |   0 |         50 ms |   219,330 bytes |

Both exceeded 85/90/90 locally. The initial runs scored 93 and 92 for performance. Landing scripts were 219,324 bytes before the change. The editor now loads on navigation. Small timing differences can be noise. Existing local fonts, responsive image, server content and HTML charts avoid third-party chart requests. LCP, unused script and blocking CSS remain improvement areas. Recheck the deployed URL in Phase 11.

## Automated checks and repository status

- **PASS locally.** Node 22.16.0, npm 11.11, committed lockfile, clean `npm ci`, format verification, ESLint, strict type checking, Vitest and production build. npm audit reported zero known vulnerabilities on this run. The build and manual calculation work without service credentials.
- **229 passed in 15 files**, including seven isolated database cases with `TOKOMAK_TEST_PG=1`. The [test guide](TESTS.md) explains replay. Forty optimizer tests include the double-counting regression. Twenty-four extraction tests include malformed output, unknown models, incompatible pairs and invalid numeric values. These exceed the assignment minimums. No chargeable providers in tests.
- CI on main pushes and pull requests uses Node 22, read-only contents permission, npm ci, format, lint, typecheck, ordinary tests and build. The database suite is opt-in. Remote GitHub Actions status is NOT VERIFIED. No dependency, migration or engine rewrite was needed.

## External configuration and deployment gates

| Priority | Service             | Status                      | Required evidence before enabling                                                                                                                            |
| -------- | ------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0       | Supabase and Vercel | NOT VERIFIED                | Confirm both migrations, grants, RLS, trusted forwarding and concurrent limits on the intended deployment.                                                   |
| P0       | Paid Gemini         | PARTIAL                     | Confirm dedicated key, published rates, one UTC ledger, hosted denials, receipt and actual usage before opening access.                                      |
| P1       | Resend              | FAIL for general recipients | Obtain a sender domain with DNS control. Verify sender, restricted sending key and an authorized recipient's receipt. Owner-only test delivery NOT VERIFIED. |
| P1       | Deployed reporting  | NOT VERIFIED                | Open a saved link on another device, check public privacy, image and crawler reachability, then run mobile Lighthouse.                                       |
| P2       | Operations          | PARTIAL                     | Review retention, blocked email attempts, rate-counter load, UTC cutover and provider changes.                                                               |

### Phase 11 prerequisites

1. Review the diff, local verification and remote CI. Use a separate test project. Confirm the Supabase link and run `npx supabase db push --remote --dry-run --skip-vault`. Only after target and pending migrations are reviewed and authorized, apply `npx supabase db push --remote --skip-vault` and confirm `npx supabase migration list --remote`. Expect the core and report email migrations. No reset.
2. Use the [environment template](.env.example) in Vercel Production. Set `APP_URL` to the exact public HTTPS origin, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and a shared random `RATE_LIMIT_HASH_SECRET` of at least 32 characters. Optional per-minute overrides include `RATE_LIMIT_REPORT_READS`. Confirm the ingress replaces spoofed headers. Recheck report creation, throttling, read and lead isolation.
3. Stage with `AI_INTAKE_ENABLED=false` and `AI_INTAKE_POSTGRES_VERIFIED=false`. Retire any prior paid ledger without overlapping paid traffic. Use a dedicated restricted `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite` and `LLM_DAILY_SPEND_LIMIT_USD` no higher than 5. Follow the [cutover checks](README.md#switching-the-live-phase-6-deployment) before switching both flags on. Check a single authorized controlled extraction and its billing before public access.
4. Configure `RESEND_API_KEY` and bare `EMAIL_FROM` only for an approved sender. A Vercel site address suffices for report links. Email domain verification is independent. Verify real provider events, link, privacy and delivery with permission.
5. With separate deployment authorization, confirm production smoke tests, social previews, mobile Lighthouse and hosted guard evidence. Record results before declaring release.

**Verdict — PARTIAL.** Ready for Phase 11 configuration and controlled verification. Hold unrestricted production release until the gates above are resolved.
