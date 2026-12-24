# Tests

Use Node.js 22.16 or a newer 22.x release. Run `npm ci` on a fresh checkout. The suite runs locally in Vitest's Node environment using the same `@/` alias as the application. Fixtures are deterministic. No API keys, database, browser, live pricing calls or development server are required.

```sh
npm test
npm run test:watch
```

For a single file, use `npm exec vitest run tests/catalogue.test.ts` or the corresponding path below.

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

Before release repeat on authorized staging infrastructure with real Supabase and Resend, verify sender DNS and provider events, and inspect previews as a signed-out crawler. Measure deployed Lighthouse scores separately.

## Updating the catalogue

Review the official pages linked from [pricing sources](PRICING_SOURCES.md). Update the TypeScript snapshot and both reference documents together. Keep the model links in the first table column and the task columns in schema order. The documentation tests check agreement with local records. They cannot detect a changed external price, expired link, revised alias or a provider-side access restriction. Reverify manually during submission week.

Before handoff run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Confirm the header, footer, favicon and reactor illustration load in the browser.

## Phase 10 regression checks

- `builder.test.ts` restores intentionally blank shares without silently claiming zero. `intake/extraction.test.ts` distinguishes a count of 100 from a literal 100% share.
- `intake/service.test.ts` checks delayed admission before dispatch and conservative holds for unexpected billing fields. The existing opt-in PostgreSQL suite exercises the reservation RPCs on concurrent connections.
- `backend.test.ts` covers IPv6 identity, independent read/write limits and denial before lookup. `sharing.test.tsx` checks private text in version metadata and rejection before public rendering. `email.test.ts` exercises the test-sender refusal path without contacting Resend.
- See [the release audit](RELEASE_AUDIT.md) for browser scenarios, desktop and mobile coverage, the local production run and checks that still need live infrastructure. CI runs the ordinary suite without PostgreSQL binaries or external services.
