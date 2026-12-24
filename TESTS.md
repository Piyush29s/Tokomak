# Tests

Use Node.js 22.16 or a newer 22.x release. Run `npm ci` on a fresh checkout. The suite runs locally in Vitest's Node environment using the same `@/` alias as the application. Fixtures are deterministic. No API keys, database, browser, live pricing calls or development server are required.

```sh
npm test
npm run test:watch
```

For a single file, use `npm exec vitest run tests/catalogue.test.ts` or the corresponding path below.

## Latest execution · 2026-12-24

| Mode                            | Files executed | Passed | Failed |            Skipped |
| ------------------------------- | -------------: | -----: | -----: | -----------------: |
| Default, no service credentials |       14 of 15 |    222 |      0 | 7 PostgreSQL cases |
| With `TOKOMAK_TEST_PG=1`        |       15 of 15 |    229 |      0 |                  0 |

The two runs overlap. Count the full suite once. The ordinary run mocks network boundaries. The extended run starts an independent PostgreSQL cluster. No Vitest test connects to deployed services. [Production browser checks](#production-verification) are separate.

**Assignment minimums.** The 40 engine cases include annualization, threshold pricing, cache writes, batch rates, routing, model eligibility, aggregation and the exact no-double-counting example below. Among 24 extraction cases, the tests reject invalid numeric fields and unsupported task IDs and withhold guessed models. The complete case inventory follows the coverage notes.

## Coverage

| Test file                                            | Checks                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [workload.test.ts](tests/workload.test.ts)           | Accepts complete rows, optional names, zero counts and decimal percentages. Rejects unknown providers and model IDs, mismatches, invalid task and quality IDs, negative or fractional counts, numeric strings, non-finite inputs, invalid percentages, long or blank names, invalid IDs, oversized values and unknown keys. |
| Same file, context and lists                         | Checks exact input and output caps, separate and shared context budgets and combined limits with unknown output caps. Accepts mixed providers, rejects empty or oversized lists, and reports the offending duplicate ID.                                                                                                    |
| Same file, intake                                    | Projects a complete reviewed draft into the manual schema. Preserves missing and unresolved fields. Rejects unknown identifiers, mismatched providers, invalid counts and context, missing reasons, contradictory provenance, assumptions without mandatory confirmation, duplicate lines and oversized UTF-8 payloads.     |
| [catalogue.test.ts](tests/catalogue.test.ts)         | Validates the snapshot and every rate card, immutable records, minimum model count, provider coverage, six task ratings, provider references, dates and source consistency. Injects duplicate IDs, orphaned models, missing quality entries, bad links, invalid rates and inconsistent cache options.                       |
| Same file, access and policies                       | Exercises provider and model lookup, unknown IDs, prompt and peak schedules, write lifetimes, unavailable cache and batch, excluded or unverified combinations, task support and all three quality floors.                                                                                                                  |
| [documentation.test.ts](tests/documentation.test.ts) | Compares the pricing table to each model ID, rate band, standard and batch rate, read, write and storage price. Checks snapshot dates, versions, provider references, model links, evidence links and every cell in the quality matrix.                                                                                     |
| [utils.test.ts](tests/utils.test.ts)                 | Existing Phase 1 regression test for class composition and Tailwind overrides.                                                                                                                                                                                                                                              |

## Optimizer

Run `npm test -- tests/optimizer` for the engine or `npx vitest run tests/optimizer/scenarios.test.ts -t "never double-counts"` for the attribution regression alone.

- [fixtures.ts](tests/optimizer/fixtures.ts) supplies synthetic deployments, prices, limits, ratings and traffic. Numerical tests mock the snapshot so that price refreshes do not change expected dollar amounts.
- [pricing.test.ts](tests/optimizer/pricing.test.ts) covers monthly and annual input/output charges, tiny charges, large volumes, malformed input, decimal allocation, prompt thresholds, time bands, availability, task evidence, quality and token limits. It checks cache minimums, block sizes, cold starts, lifetimes, storage, unprofitable reuse, zero through full batching, unsupported rates, incompatible combinations and loss of reuse after splitting.
- [scenarios.test.ts](tests/optimizer/scenarios.test.ts) checks winning retention, replacement and routing plans, ties, quality and budget conflicts, ranking, share overrides, intermediate premiums, precision, fictional discount eligibility, aggregate percentages, zero spend, invalid collections and classification boundaries.
- [invariants.test.ts](tests/optimizer/invariants.test.ts) evaluates every active local catalogue deployment across six tasks and three quality requirements. It checks the minimum scenario cost, request totals, batch permission, eligibility, non-negative finite costs, annualization, percentage bounds and reconciliation at line and report level. It also verifies repeatable JSON and unchanged input.

The **never double-counts replacement, routing, batch, cache or committed capacity** test starts with USD 12 in synthetic monthly spend. The replacement costs USD 7 at list rates. Batching half the requests brings it to USD 4.80. Separate cache writes and reads in each pool reduce it to USD 3.76875. The fictional discount leaves USD 3.015. The test checks every step and all five credits, including zero routing credit despite an available routing alternative. They must total USD 8.985.

## Manual workload builder

Run `npm test -- tests/builder.test.ts`. [builder.test.ts](tests/builder.test.ts) exercises immutable edits, duplication, removal, limits, provider changes, model mismatches, numeric conversion, percentages, required selections, output caps and live baseline agreement with the report engine. A per-test storage substitute covers complete and unfinished drafts, malformed JSON, outdated versions, incompatible rows, duplicate IDs, blocked storage, invalid edits and targeted reset.

For a browser regression check, run `npm run dev`. Inspect all four routes at 360, 390, 768, 1024 and 1440 CSS pixels. Check keyboard focus, the mobile menu and Escape, anchor navigation, FAQ disclosure and layout overflow. Follow the main CTA, change provider, submit an incomplete card and verify focus. Use the README example to compare the displayed baseline and technical savings against the engine. Duplicate and edit a second card, refresh to restore the inputs, then cancel and confirm Reset. The report should clear on edit or refresh. For performance testing, run Lighthouse mobile against a production build served with `npm start`.

### Phase 4 local measurements

Lighthouse 12.8.2 mobile against the production build on localhost, 2026-12-21. Scores are from one run per page and can vary by machine and hosting conditions.

| Route        | Performance | Accessibility | Best Practices |
| ------------ | ----------: | ------------: | -------------: |
| `/`          |          91 |           100 |            100 |
| `/optimizer` |          95 |           100 |            100 |

Chrome checks covered all four routes at the five widths above. Automated axe checks on the initial page states at 360 and 1440 pixels reported no violations for the WCAG 2 A, AA and 2.1 AA rule tags. These checks do not establish full accessibility conformance.

## Results dashboard

Run `npm test -- tests/results.test.tsx`. [results.test.tsx](tests/results.test.tsx) renders React markup with the Phase 3 synthetic catalogue. It checks USD, percentage and volume precision, chart scaling, the technical headline, the separate fictional discount, fractional-cent reconciliation, named and unnamed rows, all four classifications, optional content slots, model ranking, retention, unsupported pricing, routing and review. It exercises zero and empty states plus invalidation, calculation failure and recovery.

For browser verification, use the landing CTA, add two different workloads and calculate. Compare all four metrics, the three cost columns and the four technical credits with the same `generateOptimizationReport` input. Focus and hover over chart items, dismiss a tooltip with Escape and expand workload details. Compare the ranked models and source links with the returned arrays. Recalculate unchanged data, edit a request count and verify the previous report disappears before calculating again. Check that the draft survives refresh while results clear. Repeat with zero usage, sub-cent spend, large amounts and a quality floor that requires review.

### Phase 5 local measurements

On 2026-12-21, Chrome checks covered the dashboard at 360, 390, 768, 1024 and 1440 CSS pixels. With workload details expanded, axe reported no violations for the WCAG 2 A, AA and 2.1 AA tags at 360 and 1440 pixels.

Lighthouse 12.8.2 ran on the local production build with mobile settings. Navigation scores measure initial loads. The additional snapshot inspected a calculated two-workload report with details expanded. Snapshots do not measure navigation performance.

| View                         | Performance | Accessibility | Best Practices |
| ---------------------------- | ----------: | ------------: | -------------: |
| Home                         |          93 |           100 |            100 |
| Optimizer entry              |          91 |           100 |            100 |
| Populated dashboard snapshot |           — |           100 |            100 |

## AI intake

Run `npm test -- tests/intake`. The fixtures need no keys, database or network access.

- [fixtures.ts](tests/intake/fixtures.ts) contains synthetic support chat and weekly classification examples. [extraction.test.ts](tests/intake/extraction.test.ts) covers grounded IDs, explicit counts, k suffixes, daily and weekly conversions, missing percentages, full-share guesses, ambiguous models, mismatches, invalid numerics, task and quality IDs, context and collection limits. Review tests check provenance, unfinished entries, append, replace, ID collisions, manual analysis and invalidation.
- [service.test.ts](tests/intake/service.test.ts) checks the streamed request boundary, strict configuration, disabled mode, rate and budget denials, ordering, no retries, timeout handling, error sanitization, empty and invalid output, credentials, trusted IP checks and settlement. Mocked fetch exercises the Gemini envelope, thought-token reconciliation and the PostgreSQL receipt contract. Production deployments are never contacted.

Local browser check with `npm run dev` and no secrets: open `/optimizer`, use the keyboard to switch modes, insert the example and verify the 503 disabled response. Return to manual entry and confirm the description survives switching back. For a success simulation intercept only `POST /api/intake` in the browser with the normalized fixture in [PROMPTS.md](PROMPTS.md). Use fresh IDs on each success. Check inferred and unresolved fields, submit before completion, resolve the second model, confirm, edit, calculate and compare the baseline against the engine. Check append, replace, removal, cancellation, failure, refresh and manual editing while a review is pending.

Phase 6 local verification used headless Chrome, mocked successes, a simulated outage and the real disabled endpoint. The two-workload review fit 360, 390, 768, 1024 and 1440 CSS pixels. Axe reported no WCAG 2 A/AA or 2.1 A/AA violations in the 390px input, review and invalid-review states. Automated checks cannot establish full accessibility.

## PostgreSQL and backend

- [backend.test.ts](tests/backend.test.ts) exercises API validation, independent calculation, anonymous snapshots across 50 lines, historical reads, tampering, nested public response filtering, UUID checks, contact normalization, duplicates, marketing consent, identity checks, limits, errors and missing infrastructure. RPC results are simulated.
- [service.test.ts](tests/intake/service.test.ts) uses mocked HTTP transport through the Supabase SDK. It checks deployment attestation, disabled and unavailable states, rejected reservations, abort before dispatch, thought-token settlement and uncertain attempts. No paid model calls.
- [postgres.test.ts](tests/postgres.test.ts) is opt-in. Install PostgreSQL binaries on PATH including initdb, pg_ctl and psql. Run as a regular OS user. The suite starts a new disposable cluster on loopback with a random password and port. It creates stand-in Supabase roles, applies migrations in filename order and removes its own cluster after stopping. It never uses the configured project. Run from PowerShell:

```powershell
$env:TOKOMAK_TEST_PG = "1"
try { npm test } finally { Remove-Item Env:TOKOMAK_TEST_PG }
```

Local PostgreSQL 18 passed the migration, table and function permission checks, immutable retries, actual engine JSONB round trip, duplicate leads and foreign keys. Concurrent psql connections compete for three rate slots and five $1 reservations against $5. Tests exercise expiry, duplicate settlement, rollback on duplicate receipt, overcharge, release, uncertain usage and previous-day reconciliation. The suite avoids starting contention across a clock boundary. Normal CI skips these tests when the flag is absent.

The local browser workflow checked calculation against POST /api/optimize, the real missing-database response, a simulated successful retry with the same request ID, subsequent edits and the absence of stale saved state. The dashboard fit 360, 390, 768, 1024 and 1440px widths.

**Pending hosted checks.** Use an isolated Supabase test project with Gemini disabled. Apply migrations via the CLI. Verify public and signed-in client roles cannot invoke any of the nine functions, and the service secret can invoke the RPCs without direct table access. Submit the same confirmed request twice and compare IDs. Check that GET omits original identifiers and lead information. Exercise concurrent reservations with synthetic receipts against the test project through the Data API. Verify the same boundaries as above, including connection loss and retry behavior. Verify Vercel replaces caller-supplied forwarding headers and returns 429 with Retry-After. Confirm all instances share one ledger before following the README cutover. Never simulate charges against the live ledger.

## Publishing and email

Run `npm test -- tests/sharing.test.tsx tests/email.test.ts tests/backend.test.ts`. The email suite intercepts SDK HTTP requests. It needs no real recipient or API key.

- [Sharing](tests/sharing.test.tsx) covers coalesced creation, retry keys, edit invalidation, trusted origins, historical rendering, metadata, removal of identifying data, unsupported or broken storage, and conditional forms.
- [Email](tests/email.test.ts) checks contact validation, price consent, both interest types, limits, admission ordering, non-delivery duplicates, HTML and text output, refusal, timeout, ambiguous settlement and unavailable configuration.
- [Backend](tests/backend.test.ts) checks the confirmed absolute link alongside authoritative calculation. The optional [PostgreSQL tests](tests/postgres.test.ts) now check six protected tables and nine RPCs, concurrent dispatch, rejection recovery, pending and unknown protection, idempotent receipts, recipient aliases and global rolling limits.

Phase 9 local browser verification used Chrome, an isolated PostgreSQL cluster, a test adapter from Supabase requests to local SQL and simulated Resend responses. Publish a synthetic high-savings report, copy the URL, open a fresh context, compare metrics and inspect the canonical and card tags and PNG. Check cancellation and connection failures, clipboard fallback, an email refusal followed by acceptance, duplicate requests, private lead rows, consultation and affirmative price interest. Edit to zero usage and verify old and new links independently. Dashboard and public layouts were checked at 360, 390, 768, 1024 and 1440 pixels. Axe found no WCAG 2 A/AA or 2.1 A/AA violations in the tested expanded desktop and mobile forms and public desktop report.

The subsequent hosted verification exercised Supabase, crawler metadata and Lighthouse. Sender DNS, provider acceptance and inbox delivery still require a separate authorized test.

## Updating the catalogue

Review the official pages linked from [pricing sources](PRICING_SOURCES.md). Update the TypeScript snapshot and both reference documents together. Keep the model links in the first table column and the task columns in schema order. The documentation tests check agreement with local records. They cannot detect a changed external price, expired link, revised alias or a provider-side access restriction. Reverify manually during submission week.

Before handoff run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Confirm the header, footer, favicon and reactor illustration load in the browser.

## Phase 10 regression checks

- `builder.test.ts` restores intentionally blank shares without silently claiming zero. `intake/extraction.test.ts` distinguishes a count of 100 from a literal 100% share.
- `intake/service.test.ts` checks delayed admission before dispatch and conservative holds for unexpected billing fields. The existing opt-in PostgreSQL suite exercises the reservation RPCs on concurrent connections.
- `backend.test.ts` covers IPv6 identity, independent read/write limits and denial before lookup. `sharing.test.tsx` checks private text in version metadata and rejection before public rendering. `email.test.ts` exercises the test-sender refusal path without contacting Resend.
- CI runs the ordinary suite without PostgreSQL binaries or external services.

## Production verification

On December 24, 2026, a synthetic two-workload calculation on Vercel matched the server response. The [saved report](https://tokomak-seven.vercel.app/report/4c0b89c1-ba69-4c00-a857-3a94b2291d9c) opened in a clean signed-out browser context with matching totals, social metadata and a 1200 × 630 PNG. Both interest forms stored synthetic contacts. Their public pages excluded those contact details. Live email delivery and a separate physical device were not tested.

Mobile Lighthouse 12.8.2 measured the following production pages in Chrome. Scores represent one run per URL.

| Page                                                                                          | Performance | Accessibility | Best practices |
| --------------------------------------------------------------------------------------------- | ----------: | ------------: | -------------: |
| [Home](https://tokomak-seven.vercel.app/)                                                     |          95 |           100 |            100 |
| [Optimizer](https://tokomak-seven.vercel.app/optimizer)                                       |          95 |           100 |            100 |
| [Public report](https://tokomak-seven.vercel.app/report/4c0b89c1-ba69-4c00-a857-3a94b2291d9c) |          93 |           100 |            100 |

Read-only hosted checks confirmed both migrations, six RLS-enabled tables, nine restricted functions matching the migration bodies and the daily spending constraint. One [live extraction](PROMPTS.md) produced an additional settled receipt of 1,671 microdollars. This is application accounting. Concurrent reservation tests used isolated PostgreSQL. Provider invoicing and exclusive key use remain unverified.

## Executed case inventory

Grouped by test file from the full Vitest run. Expand a file for its command and case names. Repeated titles count separate parameters. Two large request fixtures are described by the field under test. For the database file set the PostgreSQL flag first as above.

<details>
<summary>tests/backend.test.ts · 25 cases</summary>

[Source](tests/backend.test.ts) · `npm test -- tests/backend.test.ts`

- `public catalogue and calculation serves public model metadata and prices from the snapshot`
- `public catalogue and calculation calculates the same deterministic report offline and rejects invented totals`
- `immutable snapshots saves only server results after removing identifiers and names, then filters retrieval recursively`
- `immutable snapshots rejects unconfirmed or fabricated reports {"confirmShare":false}`
- `immutable snapshots rejects unconfirmed or fabricated reports {"workloads":[]}`
- `immutable snapshots rejects an unknown workload model`
- `immutable snapshots rejects unconfirmed or fabricated reports {"savings":17}`
- `immutable snapshots rejects unconfirmed or fabricated reports {"result_data":{}}`
- `immutable snapshots rejects a client-supplied optimized cost`
- `immutable snapshots reports stale catalogues and conflicting retries without overwriting data`
- `immutable snapshots keeps historical models readable after catalogue changes`
- `immutable snapshots distinguishes invalid IDs, missing rows and malformed storage`
- `immutable snapshots accepts maximum workload counts across catalogue providers`
- `leads normalizes contact fields, preserves refusal of marketing and distinguishes retries`
- `leads rejects invalid lead {}`
- `leads rejects invalid lead {"marketingConsent":"yes"}`
- `leads rejects invalid lead {"email":"bad"}`
- `leads rejects invalid lead {"interestType":"sales"}`
- `leads rejects invalid lead {"role":""}`
- `leads rejects invalid lead {"spendBand":"other"}`
- `leads rejects invalid lead {"reportId":"nope"}`
- `trusted client and failure boundary normalizes equivalent IPv6 addresses without trusting alternate forwarding headers`
- `trusted client and failure boundary separates endpoint limits and hashes identities`
- `trusted client and failure boundary returns retry guidance and denies requests with missing infrastructure`
- `limits public reads before fetching reports without using the write quota`

</details>

<details>
<summary>tests/builder.test.ts · 12 cases</summary>

[Source](tests/builder.test.ts) · `npm test -- tests/builder.test.ts`

- `manual workloads adds blank and independent duplicate rows and preserves siblings on edit and removal`
- `manual workloads refuses duplicate IDs and additions at the submission limit`
- `manual workloads clears incompatible models and rejects mismatches submitted directly`
- `manual workloads distinguishes blank and invalid values from zero and preserves decimal percentages`
- `manual workloads attributes percentage, missing task and quality errors to the right card`
- `manual workloads uses the selected deployment's output cap`
- `manual workloads feeds validated manual values to the same report engine as the live baseline`
- `local draft persistence round-trips complete and unfinished rows without saving reports or extra properties`
- `local draft persistence preserves a deliberately cleared percentage across reload and still requires confirmation`
- `local draft persistence fails safely on corrupt, obsolete, incompatible and duplicate stored rows`
- `local draft persistence keeps the last restorable draft during invalid edits and removes only this app's key on reset`
- `local draft persistence continues without storage access`

</details>

<details>
<summary>tests/catalogue.test.ts · 13 cases</summary>

[Source](tests/catalogue.test.ts) · `npm test -- tests/catalogue.test.ts`

- `catalogue integrity protects shared catalogue references from mutation`
- `catalogue integrity validates every provider, dated source, price band and task classification`
- `catalogue integrity rejects duplicate internal IDs and duplicate API names within a provider`
- `catalogue integrity rejects missing quality cells, invalid sources, mismatched dates and orphaned rows`
- `catalogue integrity rejects invalid paid rates 0 in nested or standard pricing`
- `catalogue integrity rejects invalid paid rates -1 in nested or standard pricing`
- `catalogue integrity rejects invalid paid rates NaN in nested or standard pricing`
- `catalogue integrity rejects invalid paid rates Infinity in nested or standard pricing`
- `catalogue integrity rejects invalid paid rates 1 in nested or standard pricing`
- `catalogue integrity preserves distinct prompt and time schedules and metered cache lifetimes`
- `offline catalogue access returns safe negative results for unknown IDs and mismatches`
- `offline catalogue access keeps unsupported prices absent, never free`
- `offline catalogue access filters by task quality independently of commercial position`

</details>

<details>
<summary>tests/documentation.test.ts · 2 cases</summary>

[Source](tests/documentation.test.ts) · `npm test -- tests/documentation.test.ts`

- `the pricing record matches every card, band, provider reference and snapshot`
- `the published quality matrix agrees with all six task ratings`

</details>

<details>
<summary>tests/email.test.ts · 16 cases</summary>

[Source](tests/email.test.ts) · `npm test -- tests/email.test.ts`

- `private contacts and transactional delivery sends once after admission via the SDK with a server-controlled snapshot, template and key`
- `private contacts and transactional delivery escapes HTML including tiny USD amounts`
- `private contacts and transactional delivery keeps a recorded lead if mail is unavailable` (3 parameter cases)
- `private contacts and transactional delivery never dispatches after accepted`
- `private contacts and transactional delivery never dispatches after unknown`
- `private contacts and transactional delivery never dispatches after pending`
- `private contacts and transactional delivery never dispatches after limited`
- `private contacts and transactional delivery rejects injection, absent reports and IP limits before dispatch`
- `private contacts and transactional delivery handles provider response 403 with no retries`
- `private contacts and transactional delivery handles provider response 500 with no retries`
- `private contacts and transactional delivery handles provider response 0 with no retries`
- `private contacts and transactional delivery explains the account-only test sender without disclosing the owner`
- `private contacts and transactional delivery does not retry after an uncertain settlement`
- `private contacts and transactional delivery requires separate price consent and records either interest without sending mail`

</details>

<details>
<summary>tests/postgres.test.ts · 7 cases</summary>

[Source](tests/postgres.test.ts) · `npm test -- tests/postgres.test.ts`

- `isolated PostgreSQL restricts every table and function including direct service table reads`
- `isolated PostgreSQL saves immutable snapshots idempotently and isolates leads`
- `isolated PostgreSQL round trips a calculated report through JSONB with independent random report IDs`
- `isolated PostgreSQL serializes email claims, blocks uncertain retries and enforces rolling limits`
- `isolated PostgreSQL serializes competing rate increments and clears expired windows`
- `isolated PostgreSQL admits exactly the budget boundary and reconciles once under contention`
- `isolated PostgreSQL settles a prior UTC day's reservation against its original row`

</details>

<details>
<summary>tests/results.test.tsx · 13 cases</summary>

[Source](tests/results.test.tsx) · `npm test -- tests/results.test.tsx`

- `report presentation preserves small amounts, bounds percentages, and distinguishes unavailable inputs`
- `report presentation renders engine technical metrics separately from Meterline and all three scenario bars`
- `report presentation keeps fractional-cent credits in the accessible reconciliation table`
- `report presentation renders separate named and unnamed lines with correct aggregate spend`
- `report presentation renders the engine classification for 1000 requests`
- `report presentation renders the engine classification for 15000 requests`
- `report presentation renders the engine classification for 300000 requests`
- `report presentation shows the engine's best three standalone alternatives and highlights only the winner`
- `report presentation retains an efficient deployment and explains when no alternatives qualify`
- `report presentation keeps an ineligible baseline for review without calling it efficient`
- `report presentation describes the selected weighted split and unavailable caching on the batch group`
- `report presentation never invents a reduction for zero usage or a report for an empty collection`
- `report presentation drops the previous report on invalidation, recovers from failure and recalculates with edited volume`

</details>

<details>
<summary>tests/sharing.test.tsx · 14 cases</summary>

[Source](tests/sharing.test.tsx) · `npm test -- tests/sharing.test.tsx`

- `publication coalesces saves, recovers with the same request ID and resets after editing`
- `publication rejects invalid production origin`
- `publication rejects invalid production origin http://tokomak.example`
- `publication rejects invalid production origin https://someone@tokomak.example`
- `publication rejects invalid production origin https://localhost`
- `publication rejects invalid production origin https://tokomak.example/path`
- `publication rejects invalid production origin https://tokomak.example?x=1`
- `publication renders the historical snapshot and financial metadata without contact data or actions`
- `publication distinguishes missing, unsupported, malformed, sensitive and unreachable rows`
- `publication shows appropriate optional interest controls after results for 0`
- `publication shows appropriate optional interest controls after results for 1000`
- `publication shows appropriate optional interest controls after results for 15000`
- `publication shows appropriate optional interest controls after results for 300000`
- `withholds shared pages and previews when read quotas are exhausted`

</details>

<details>
<summary>tests/utils.test.ts · 1 cases</summary>

[Source](tests/utils.test.ts) · `npm test -- tests/utils.test.ts`

- `component overrides replace conflicting utilities and preserve unrelated classes`

</details>

<details>
<summary>tests/workload.test.ts · 38 cases</summary>

[Source](tests/workload.test.ts) · `npm test -- tests/workload.test.ts`

- `workload validation accepts decimal percentages, endpoints and optional names`
- `workload validation rejects providerId = unknown`
- `workload validation rejects providerId = google`
- `workload validation rejects modelId = unknown`
- `workload validation rejects task = other`
- `workload validation rejects qualityRequirement = best`
- `workload validation rejects monthlyRequests = -1`
- `workload validation rejects monthlyRequests = 1.5`
- `workload validation rejects monthlyRequests = 123`
- `workload validation rejects monthlyRequests = 1000000001`
- `workload validation rejects averageInputTokens = -1`
- `workload validation rejects averageInputTokens = 1.1`
- `workload validation rejects averageOutputTokens = -1`
- `workload validation rejects averageInputTokens = Infinity`
- `workload validation rejects averageOutputTokens = NaN`
- `workload validation rejects averageInputTokens = 2000001`
- `workload validation rejects delayable24hPercent = 100.01`
- `workload validation rejects repeatedPrefixPercent = -0.1`
- `workload validation rejects repeatedPrefixPercent = Infinity`
- `workload validation rejects name =`
- `workload validation rejects name = aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`
- `workload validation rejects id =`
- `workload validation rejects id = xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
- `workload validation rejects priceOverride = 0`
- `workload validation checks individual input and output ceilings`
- `workload validation distinguishes shared context from separate input and output budgets`
- `workload validation checks combined limits even without a published output cap`
- `workload validation accepts mixed providers and reports duplicate IDs at the offending line`
- `workload validation enforces line limits independently of uniqueness`
- `structured intake projects a reviewed line into the manual schema`
- `structured intake keeps missing and ambiguous values out of complete submissions`
- `structured intake rejects invalid supplied fields { modelId: 'invented' }`
- `structured intake rejects invalid supplied fields { providerId: 'groq' }`
- `structured intake rejects invalid supplied fields { averageInputTokens: 999999 }`
- `structured intake rejects invalid supplied fields { monthlyRequests: '5' }`
- `structured intake rejects invalid supplied fields { task: 'unknown' }`
- `structured intake rejects contradictory, incomplete and unconfirmed provenance`
- `structured intake bounds UTF-8 payloads even when individual fields fit`

</details>

<details>
<summary>tests/intake/extraction.test.ts · 24 cases</summary>

[Source](tests/intake/extraction.test.ts) · `npm test -- tests/intake/extraction.test.ts`

- `structured extraction keeps the documented system prompt and validated example in sync`
- `structured extraction treats punctuation in quoted evidence literally`
- `structured extraction maps official IDs and preserves explicitly supplied numbers including zero`
- `structured extraction keeps separate workloads, assumptions and unresolved fields without zero defaults`
- `structured extraction marks time conversions and implied providers as estimates`
- `structured extraction accepts slash periods and leaves a guessed 100% share unresolved`
- `structured extraction never resolves an unknown, ambiguous or ungrounded reference GPT-class`
- `structured extraction never resolves an unknown, ambiguous or ungrounded reference unknown-v1`
- `structured extraction never resolves an unknown, ambiguous or ungrounded reference gemini-3.5-flash-lite`
- `structured extraction does not convert a bare count of 100 into full batch eligibility`
- `structured extraction requires correction of provider conflicts even with a known model`
- `structured extraction rejects invalid fields, evidence or limits {"task":{"value":"malware","note":"malware","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"qualityRequirement":{"value":"lowest","note":"lowest","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"period":null}`
- `structured extraction rejects invalid fields, evidence or limits {"averageInputTokens":{"value":-1,"note":"-1","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"averageOutputTokens":{"value":null,"note":"Infinity","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"monthlyRequests":{"value":40,"note":"40,000","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"delayable24hPercent":{"value":101,"note":"101","basis":"explicit"}}`
- `structured extraction rejects invalid fields, evidence or limits {"task":{"value":"chat","basis":"inferred","note":""}}`
- `structured extraction rejects invalid fields, evidence or limits {"cost":0}`
- `structured extraction rejects invalid fields, evidence or limits {"averageOutputTokens":{"value":180000,"basis":"inferred","note":"Beyond context."}}`
- `structured extraction rejects empty, incomplete and oversized envelopes`
- `confirmed review handoff preserves other manual rows, allows replacement and requires explicit recalculation`
- `confirmed review handoff rejects unfinished lines, colliding IDs and too many rows`

</details>

<details>
<summary>tests/intake/service.test.ts · 24 cases</summary>

[Source](tests/intake/service.test.ts) · `npm test -- tests/intake/service.test.ts`

- `bounded, fail-closed intake reserves the full published context and output cap rounded up to a microdollar`
- `bounded, fail-closed intake releases a stale receipt before dispatch, preserving the UTC rollover buffer`
- `bounded, fail-closed intake releases only when cancellation is known before dispatch`
- `bounded, fail-closed intake rejects malformed JSON or invalid body`
- `bounded, fail-closed intake rejects malformed JSON or invalid body {`
- `bounded, fail-closed intake rejects malformed JSON or invalid body []`
- `bounded, fail-closed intake rejects malformed JSON or invalid body {"description":" "}`
- `bounded, fail-closed intake rejects malformed JSON or invalid body {"description":43}`
- `bounded, fail-closed intake rejects malformed JSON or invalid body {"description":"text","model":"other"}`
- `bounded, fail-closed intake checks content type, declared bytes, streamed UTF-8 bytes, character and total prompt limits`
- `bounded, fail-closed intake blocks disabled, missing key, unpriced model, unsafe budget or unverified protection before dispatch`
- `bounded, fail-closed intake rejects budget before calling Gemini`
- `bounded, fail-closed intake rejects rate before calling Gemini`
- `bounded, fail-closed intake rejects unavailable before calling Gemini`
- `bounded, fail-closed intake reserves first, separates instructions from data and settles once after validation`
- `bounded, fail-closed intake retains uncertain reservations and avoids a second generation if settlement fails`
- `bounded, fail-closed intake settles known usage before validating the extraction and holds uncertain calls`
- `Gemini and PostgreSQL wire contracts with mocked fetch requires trusted ingress and a receipt matching the atomic reservation`
- `Gemini and PostgreSQL wire contracts with mocked fetch stops on real guard denials or an unreachable ledger without contacting the model`
- `Gemini and PostgreSQL wire contracts with mocked fetch charges thought tokens and binds the refund to the same day and receipt`
- `Gemini and PostgreSQL wire contracts with mocked fetch keeps the hold when tool charges are unexpected {"total_tool_use_tokens":5}`
- `Gemini and PostgreSQL wire contracts with mocked fetch keeps the hold when tool charges are unexpected {"grounding_tool_count":[{"count":1}]}`
- `Gemini and PostgreSQL wire contracts with mocked fetch does not refund when usage totals contradict the breakdown`
- `Gemini and PostgreSQL wire contracts with mocked fetch sanitizes credential errors and malformed JSON at both response layers`

</details>

<details>
<summary>tests/optimizer/invariants.test.ts · 2 cases</summary>

[Source](tests/optimizer/invariants.test.ts) · `npm test -- tests/optimizer/invariants.test.ts`

- `reconciles every active catalogue baseline across all tasks and quality requirements`
- `returns identical JSON for the same snapshot, workloads and policy`

</details>

<details>
<summary>tests/optimizer/pricing.test.ts · 24 cases</summary>

[Source](tests/optimizer/pricing.test.ts) · `npm test -- tests/optimizer/pricing.test.ts`

- `baseline and bands prices both token directions in USD and annualizes`
- `baseline and bands keeps small charges and handles the maximum request volume`
- `baseline and bands uses input length before caching and reprices the entire request above the threshold`
- `baseline and bands uses explicit time bands without reading a clock`
- `baseline and bands rejects malformed inputs { monthlyRequests: -1 }`
- `baseline and bands rejects malformed inputs { monthlyRequests: Infinity }`
- `baseline and bands rejects malformed inputs { averageInputTokens: NaN }`
- `baseline and bands rejects malformed inputs { averageOutputTokens: 0.1 }`
- `baseline and bands rejects malformed inputs { modelId: 'unlisted' }`
- `baseline and bands rejects malformed inputs { providerId: 'google' }`
- `baseline and bands allocates whole requests without binary rounding at decimal boundaries`
- `eligibility separates commercial tier from task quality and excludes unsupported and retired models`
- `eligibility applies candidate limits independently of the current deployment`
- `prefix accounting leaves zero, short, unsupported and unknown-minimum prefixes at ordinary rates`
- `prefix accounting charges the shortest TTL write instead of additionally charging ordinary prefix input`
- `prefix accounting rounds down to complete cache blocks and includes a final cold start`
- `prefix accounting charges storage when specified and avoids uneconomical writes or no reuse`
- `batch pools prices both directions with 0% delayable requests at USD 7`
- `batch pools prices both directions with 25% delayable requests at USD 5.9`
- `batch pools prices both directions with 100% delayable requests at USD 2.6`
- `batch pools skips missing, equal or more expensive batch prices`
- `batch pools keeps cache reads out of unverified batches`
- `batch pools keeps cache reads out of incompatible batches`
- `batch pools prefers unsplit caching when batching sacrifices greater reuse`

</details>

<details>
<summary>tests/optimizer/scenarios.test.ts · 14 cases</summary>

[Source](tests/optimizer/scenarios.test.ts) · `npm test -- tests/optimizer/scenarios.test.ts`

- `whole-plan optimization never double-counts replacement, routing, batch, cache or committed capacity`
- `whole-plan optimization retains the baseline on ties and lists unfavorable options without negative savings`
- `whole-plan optimization recovers an intermediate price increase before attributing a net benefit`
- `whole-plan optimization selects routing when the current model wins on immediate traffic and a smaller one wins on batch`
- `whole-plan optimization does not relax a frontier requirement for routed work and reports when no route exists`
- `whole-plan optimization uses conservative task and quality defaults with whole requests`
- `whole-plan optimization ranks only eligible alternatives and breaks exact ties by internal ID`
- `whole-plan optimization keeps an ineligible baseline for review without recommending it or selling a discount`
- `committed spend and reports converts fixed-point totals once and rejects unsupported rate precision`
- `committed spend and reports excludes storage and applies the fictional discount once to the remaining tokens`
- `committed spend and reports divides aggregate savings by aggregate spend on mixed providers`
- `committed spend and reports guards a zero baseline and never divides by zero`
- `committed spend and reports classifies technical savings at both inclusive boundaries`
- `committed spend and reports rejects empty or duplicate workloads and invalid assumptions`

</details>
