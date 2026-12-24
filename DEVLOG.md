# Tokomak development log

This log follows the implementation commits. The [daily build log](BUILD_LOG.md) covers the full six-day assignment, including days without commits.

## 2026-12-21 — From workload to estimate

I set up Next.js, TypeScript and CI, then built a [pricing catalogue](PRICING_SOURCES.md) for 19 models across six providers. The first working version let me enter several workloads, reload the page and compare each workload’s costs.

The key calculation decision was to compare complete scenarios. Once a model changes, the engine prices caching and batching on the replacement model. The [scenario tests](tests/optimizer/scenarios.test.ts) check that the same savings never get counted twice.

Commits: `80f6276`, `fd7311b`, `7586350`, `01cdbf4`, `fadffd6`.

## 2026-12-23 — Plain-English intake

I connected Gemini to the existing workload editor. A description like “GPT-class ticket classification 700/week” gives enough information to estimate monthly volume but leaves the model unresolved. The [review flow](PROMPTS.md) lets the user supply that missing detail before calculation.

Commit: `279e1c9`.

## 2026-12-24 — Persistence, sharing and verification

I moved spending reservations from Upstash to Supabase PostgreSQL and added public report links, social previews and private contact records. The release audit caught a bug where refreshing a draft turned a blank batch percentage into zero. A [regression test](tests/builder.test.ts) now covers that distinction.

The [verification record](TESTS.md#production-verification) covers the deployed application, a live Gemini extraction and the signed-out report check. The full suite passed 229 tests. Email tests used simulated provider responses.

Commits: `a247f9e`, `9b39a7f`, `8bd8620`, `df15eac`.
