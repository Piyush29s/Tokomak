# Tokomak architecture

## A modular monolith

Tokomak uses one Next.js App Router application. A single repository and build let the UI and route handlers share validated types and release together. This avoids maintaining a second API service and duplicating contracts while the workload format is still evolving. A separate service would only be worth considering if a module needs independent scaling or deployment.

## Implemented boundaries

| Path                      | Responsibility                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/app/`                | Root layout, metadata, global styles, icon and public report pages and API route handlers       |
| `src/components/layout/`  | Site header and footer                                                                          |
| `src/components/ui/`      | Locally owned shadcn/ui primitives with no feature dependencies                                 |
| `src/lib/`                | Offline model queries, rate-card enumeration and shared class composition                       |
| `src/data/`               | Provider sources, catalogue snapshot, rate metadata, task labels and eligibility policy         |
| `src/schemas/`            | Strict Zod validation of pricing, catalogue records, workload submissions and structured intake |
| `src/types/`              | Inferred domain types and serializable optimization result contracts                            |
| `src/features/optimizer/` | Pure cost, scenario, attribution and report calculations                                        |
| `src/features/workload/`  | Manual cards, draft lifecycle, validation feedback, live summary and results handoff            |
| `src/features/intake/`    | Description and review UI, extraction contracts, Gemini adapter and spending guard              |
| `src/features/results/`   | Report presentation, comparisons, charts, explanations and source links                         |
| `src/features/reports/`   | Save state, immutable snapshot contracts and report repository                                  |
| `src/features/email/`     | Server-only delivery orchestration, Resend adapter and multipart report template                |
| `src/features/leads/`     | Contact validation, client submission and private persistence                                   |
| `supabase/migrations/`    | PostgreSQL tables, constraints, grants and atomic RPCs                                          |
| `public/`                 | Static assets available to any visitor                                                          |
| `tests/`                  | Vitest checks against source modules via the app alias                                          |
| `.github/workflows/`      | Automated checks before integration                                                             |

## Frontend and state

The root layout composes Header, page content and Footer. The header is interactive for mobile disclosure, Escape handling and active section tracking. Home, methodology and privacy render on the server. The landing page derives provider coverage from the same available deployments as the builder. The reactor uses a local WebP with static SVG annotations. The visual system combines global Tailwind tokens and shared component classes with landing and optimizer styles.

The optimizer page mounts the client-side WorkloadBuilder. Each WorkloadCard owns its touched fields. The `useWorkloads` hook owns the collection, collapsed IDs, storage status, validation state and current report. IDs stay stable on edits and change on duplication. Native inputs preserve incomplete strings. Decimal conversion happens before Zod validation, so an empty token count is distinct from zero. Model options come from `getModelsByProvider`. Changing provider clears a conflicting model. Failed submission opens affected cards and focuses the first error.

The first render reserves space for the editor. After hydration, `persistence.ts` reads `tokomak.manual` once on mount and checks the versioned envelope against `manualDraftSchema`. The schema reuses workload fields, model checks, collection limits and unique IDs while allowing missing fields. Only user changes trigger writes. New manual rows begin with zero percentages. Cleared percentages and unresolved AI shares stay blank across restoration. Invalid edits leave the last valid draft intact. Reset removes the key. Storage exceptions leave the editor usable in memory. Only workload fields enter storage.

### Results presentation

`validateDrafts` passes all rows through `submissionSchema`. WorkloadSummary calls `calculateBaseline` for each validated row and sums monthly usage and spend. WorkloadBuilder switches between editing and results inside `/optimizer`. Its hook owns the rows throughout. The `Analysis` union distinguishes editor, error and report states. Only the report state carries an `OptimizationReport`. The calculate action runs `generateOptimizationReport` once and records the timestamp outside the deterministic engine. Returning to edit discards the report immediately. An error replaces any previous result while preserving the rows for retry.

ResultsDashboard accepts a report, optional timestamp and optional editor callbacks. Its financial overview uses `baseline.totalUsd`, `recommended.totalUsd`, `technicalSavings` and the engine's classification. CommittedCapacity presents the fictional `meterline`, `optimizedMonthlyUsd` and combined `savings` separately. InteractiveReport supplies contact slots after calculation, including consultation for high savings and price interest for limited and already-efficient reports.

The cost chart uses the baseline as its full height and starts at zero. Lever widths use the share of reported monthly technical savings. The HTML and CSS charts scale existing amounts without repricing traffic. Visible values, keyboard-accessible explanations and a table of report amounts support comparison at small sizes and sub-cent precision. Currency, percentage and volume formatting live in `src/lib/format.ts`.

WorkloadResultCard uses stable workload IDs and mounts its details only when expanded. Recommendation and ModelComparison read the selected groups, the hypothetical split and the engine's ranked alternatives. LeverDetails displays credited steps. The engine now labels cache decisions per service group and batch decisions per model allocation, preserving the reason for skips without parsing explanation text. The decision labels do not affect prices or selection. Sources uses the URLs carried by the report, with catalogue lookups for provider labels and citation titles.

The read-only public page reuses the dashboard without callbacks or forms. Its presentation types derive from the V1 DTO. Local workloads may also carry a display name. Historical provider and model identifiers can outlive their catalogue entries. Only display labels and citation titles may use a present-day lookup.

### AI intake boundary

IntakePanel owns the description, pending controller, status and response. Switching back to manual input cancels pending work and ignores late responses. ExtractionReview keeps edits isolated from the live summary, storage and optimizer. It reuses WorkloadCard, draft changes and submission validation. An existing configuration requires a choice to append or replace. The choice expires on a manual edit. Confirmation hands complete incoming rows to `useWorkloads.accept`, which enforces unique IDs and the combined limit, saves through the existing change path and clears stale analysis. Only accepted values enter local storage. In-memory provenance labels track unchanged estimates.

The server-only [POST handler](src/app/api/intake/route.ts) delegates to [the service](src/features/intake/service.ts). Declared and streamed byte limits, a read timeout, strict UTF-8, JSON and Zod validation precede service checks. The request builder separates catalogue instructions from the JSON user message. Admission counts every serialized UTF-8 byte plus 512 for framing as a conservative input-token estimate. The output limit is sent to Gemini. Neither estimate determines the budget reservation.

After admission the provider gets one abortable request. The adapter reads one completed text output. [Normalization](src/features/intake/normalize.ts) validates the raw shape, checks explicit quotes, converts time periods and resolves literal provider and model aliases. Unknown or conflicting references require review. The existing intake schema validates partial values with provenance, unique IDs, context checks and collection limits. The browser validates the response again. [PROMPTS.md](PROMPTS.md) records the full contract. The endpoint returns drafts or a sanitized error, never a report.

## Persistence and server boundary

```mermaid
flowchart LR
  Editor --> Local[Browser calculation] --> Dashboard
  Dashboard -->|Confirmed save| API[Next.js routes]
  API -->|Workloads only| Engine[Same deterministic engine]
  Engine --> Snapshot[Sanitized snapshot]
  Snapshot --> DB[Server-only Supabase RPC]
  API -->|Lookup or lead| DB
  Public[Report page and preview] -->|Read snapshot by UUID| DB
  API -->|Email request| Delivery
  Delivery -->|Reserve and settle| DB
  Delivery -->|One claimed submission| Resend
  DB --> PG[(PostgreSQL)]
  Editor -->|Description| Intake
  Intake -->|Throttle and reserve| DB
  Intake -->|One authorized attempt| Gemini
  Gemini --> Intake
  Intake -->|Reconcile| DB
  Intake -->|Drafts for review| Editor
```

```mermaid
erDiagram
  REPORTS ||--o{ LEADS : references
  LEADS ||--o{ EMAIL_ATTEMPTS : requests
  LLM_DAILY_USAGE ||--o{ LLM_USAGE_RESERVATIONS : covers
  REPORTS {
    uuid id PK
    uuid request_id UK
    jsonb workload_data
    jsonb result_data
    int schema_version
    text pricing_catalogue_version
    text methodology_version
  }
  LEADS {
    uuid id PK
    uuid report_id FK
    text email
    text interest_type
    boolean marketing_consent
  }
  RATE_LIMITS {
    text endpoint PK
    text client_hash PK
    timestamptz window_start PK
    timestamptz expires_at
  }
  LLM_DAILY_USAGE {
    date usage_date PK
    text budget_scope PK
    bigint reserved_cost
    bigint settled_cost
  }
  LLM_USAGE_RESERVATIONS {
    uuid id PK
    date usage_date FK
    text budget_scope FK
    text status
    bigint reserved_cost
    bigint actual_cost
  }
```

[Route handlers](src/app/api) pass HTTP requests to feature services. Shared JSON handling bounds declared and streamed bytes, rejects invalid UTF-8 and stops slow body reads. The [server-only SDK client](src/lib/supabase/server.ts) initializes lazily, reuses a client within the runtime, disables sessions and retries, and bounds each RPC to 4.5 seconds. Errors expose safe application messages. Operational warnings omit request data. The public catalogue can be cached. Other routes use no-store.

**Reports.** InteractiveReport owns a single publicationSession for the current analysis. Concurrent saves share a promise and share, email, interest and unchanged recalculations reuse its confirmed link. The session lives in memory. Only a confirmed save submits workloads, preview catalogue version and a random idempotency UUID. Retries reuse the UUID. Edits discard the report and unmount the mutation, cancelling any in-flight UI update. A server commit may have completed before cancellation. The [service](src/features/reports/service.ts) checks the preview version, removes names, replaces all workload IDs with positional identifiers and runs the deterministic engine again. Strict input excludes prices and totals. It stores a versioned snapshot with model labels, rates, citations and assumptions. The unique request key serializes retries. Changed content under a key returns 409. Anyone with the generated URL can access the full public snapshot. There is no list or update API.

The [repository](src/features/reports/repository.ts) uses an explicit SQL projection followed by the nested V1 DTO allowlist. GET reads original JSONB without a live model lookup or recalculation. Preserve V1 readers and introduce a new schema or methodology version when appropriate. The 3 MiB database check and 50-line submission limit bound snapshots. Use a retention policy before operating at scale. Reports currently live until administrator deletion. That cascades to their leads.

**Leads.** Contact data lives in a separate table. The [lead service](src/features/leads/service.ts) normalizes email, validates optional business details, checks explicit consent and delegates to an atomic insert with a report foreign key. The first submission wins per report, normalized email and interest. Duplicates never enable marketing. The lead form validates before asking to publish and again on the server. Price-drop interest requires explicit consent. Neither consultation nor price interest sends mail. No contact details enter draft storage.

**Permissions.** The [migration](supabase/migrations/20261223000100_tokomak.sql) keeps all tables in the unexposed tokomak schema, enables RLS with no public policies and revokes direct privileges including service_role. Only service_role receives execution grants on the original seven public functions and two [mail RPCs](supabase/migrations/20261224000100_report_email.sql). Each runs as its migration owner with an empty search path, fully qualified application objects and static SQL. The owner is trusted. Keep the project key exclusively on the server. The [Supabase API security guide](https://supabase.com/docs/guides/api/securing-your-api) describes the grant and RLS layers.

### Public rendering

The server validates the HTTPS APP_URL before saving and builds links only from that origin and the saved UUID. The [public reader](src/features/reports/public.ts) validates the UUID and uses React cache to share the repository lookup between the page and generateMetadata per render. Invalid or missing links use the branded 404. Unsupported versions, invalid stored fields and storage outages have separate safe messages. A valid historical snapshot renders even if origin configuration is later lost, with social links withheld. The page requests no indexing and no referrer. Social platforms may retain forwarded data.

The DTO omits workload names and contact information recursively. Explanations, warnings and assumptions originate solely from the engine using anonymized validated settings. Free text from the manual editor, AI extraction and contact forms never feeds those strings. The reader additionally rejects email-like text or multiline notes. The [preview route](src/app/report/%5Bid%5D/preview/route.ts) reads the snapshot independently. [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response) draws a 1200 × 630 PNG using local WOFF fonts and technical savings only. The [metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) sets absolute canonical, Open Graph and X card URLs. Successful preview images may be cached for one hour.

### Transactional email

[POST /api/reports/email](src/features/email/service.ts) shares the durable leads IP limit. It validates the contact and saved snapshot, stores the report-delivery lead and requests an atomic claim. The separate private email_attempts table links only to leads. A short transaction-level advisory lock serializes rolling limits across server instances. Defaults are 3 attempts per recipient per hour, 10 per minute globally and 80 per rolling 24 hours. The recipient limit groups plus aliases. No mail or ledger reset is triggered by other interest types.

A partial unique index allows at most one outstanding, accepted or uncertain attempt per lead. Only a committed fresh claim permits one [Resend submission](https://resend.com/docs/api-reference/emails/send-email) with a 6.5 second deadline. The SDK passes the attempt UUID as part of a [provider idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). The database continues blocking duplicates beyond Resend's 24-hour window. No database lock spans the network request. Subject, sender, text and HTML are server-controlled. The only dynamic content comes from the origin, UUID and stored technical estimates. A second RPC records the outcome and optional provider ID.

The response separates contact persistence from email status. Missing credentials yield unavailable. A 403 for a resend.dev sender produces a test restriction notice and a failed attempt record. Admission can return limited or an existing status. Accepted means provider acceptance only. A definite rejection allows a fresh manual attempt and still consumes quota. Network failures, timeouts, ambiguous errors or lost acknowledgements leave a blocking unknown or pending record unless settlement actually succeeded. Investigate with provider events before any manual recovery. There is no background retry. The UI preserves a confirmed report link through failures.

### Throttling and spending protection

- Rate counters use endpoint, HMAC-SHA256 of a trusted Vercel client IP and a one-minute window. Each RPC atomically increments up to its limit, returns seconds to retry and removes up to 64 expired rows using the expiry index and skip-locked cleanup. Idle expired digests remain until subsequent requests. Normalize equivalent IPv6 spellings before hashing. Public page, preview and JSON reads use the reports endpoint with a separate `read:` HMAC input prefix. This keeps the 60 reads per minute independent of the five saves. Reject malformed IDs before calling SQL. Page metadata and content reuse one render-scoped lookup. A denied read returns 429 for JSON and images and a retry message in HTML. This protects snapshot retrieval and image generation. The counter RPC itself still requires upstream flood protection. Development shares one local identity. Only standalone optimization skips database throttling when no backend settings exist. Sensitive endpoints fail closed. Browser edits never call these services.
- The [intake guard](src/features/intake/guard.ts) requires explicit PostgreSQL verification and production Vercel metadata. Rate admission precedes a UUID reservation. Integer microdollar accounting rounds up using exact decimal rates and bigint arithmetic. It holds the model's entire documented input and output capacity including thinking, even though the configured request is much smaller. The current maximum is $0.478413 per attempt.
- A conditional update on one UTC-day row serializes writers, checking reserved plus settled plus new cost against the configured cap. A database check independently limits the total to $5. Receipt insertion is in the same transaction. The final UTC minute declines new attempts to leave room for the bounded call. The service also checks elapsed admission time against the remaining one-minute margin and releases expired requests only before dispatch. Unexpected tool or grounding usage prevents a refund. Accounting uses admission date even for later reconciliation. A daily row with reservations cannot be deleted.
- No transaction spans Gemini. Consistent usage settles under a receipt row lock before semantic validation. Only pre-dispatch cancellation releases the whole amount. Missing or contradictory usage and ambiguous failures retain a full hold. If reconciliation fails, the last committed state stands. Identical terminal transitions are idempotent and conflicting ones fail. Every new attempt must reserve independently.
- The ceiling covers this application's standard text-token charges on one shared ledger and dedicated key. It depends on accurate rates, durable state, exclusive traffic and trusted ingress. Monthly provider controls can lag. Never operate independent Redis and Postgres ledgers concurrently. See the [cutover procedure](README.md#switching-the-live-phase-6-deployment).

## Domain and validation

A provider owns API identifiers and pricing references. A model has a stable Tokomak ID for selection and a separate official ID for the provider. For example `oss-20b` belongs to `groq` and maps to `openai/gpt-oss-20b`. Never guess the serving provider from a model family or API ID prefix. Workloads use internal IDs. The model ID union and selection schema come from the catalogue. Other domain types are inferred from Zod where possible.

Each workload declares its current deployment, monthly request count, average input and output tokens, task, quality floor, repeated prefix and requests eligible for a 24-hour delay. Percentages use 0–100. A submission wraps 1–50 uniquely identified workloads in `{ workloads }`. The schema accepts zero counts. It rejects numeric strings, fractional counts, non-finite values, mismatched providers and unexpected keys.

The application caps each workload at one billion monthly requests and two million tokens per direction before stricter model limits. For a shared window both directions must fit together. For separate limits each is checked independently. Missing maximums are never invented. Averages cannot prove that every real request fits. A separate output setting may be required beyond a documented default.

IDs are limited to 64 characters, optional names to 100, and intake reasons to 300. Submitted JSON after parsing is limited to 64 KiB in UTF-8. The API also limits raw request bytes before parsing. These bounds keep interactive submissions manageable and leave room for current long-context workloads.

The draft envelope uses `{ id, values, metadata }` for each line. Every required field carries provenance. Explicit values are supplied by the user, inferred values need a reason, and assumptions require confirmation. Missing and unresolved fields must be absent from values. An unresolved field also records the ambiguity. The name may be omitted entirely. After user review, project each line to `{ id, ...values }` and parse with `submissionSchema`. Revalidate on the server. The draft alone never authorizes a calculation.

## Catalogue and reproducibility

[The catalogue](src/data/catalogue.ts) is the only application source for model records. The snapshot fixes the date, currency, token unit and version. Model links cover pricing and limits. Provider links cover cache and batch rules. A record's verification date applies to its linked references. Catalogue tests validate every row and check both documentation tables. They do not fetch new data.

Pricing is a discriminated union of flat rates, whole-request prompt-length tiers and UTC time-of-use rates. Rate cards preserve cached reads, write lifetimes, optional storage and batch prices. A null minimum means that a cache floor is unknown. A batch cache object is the only positive evidence for stacking. Unavailable, incompatible and unverified states carry no combined price. [Pricing sources](PRICING_SOURCES.md) describes the exceptions.

The optimizer uses [catalogue lookups](src/lib/catalogue.ts) and [task quality policy](MODEL_TIERS.md). Supported tasks follow directly from the six ratings. Commercial tier only identifies smaller deployments for a routing pilot. It never decides task eligibility.

For a pricing, model, or rating change, refresh the linked evidence, bump the snapshot version, update both reference tables and rerun tests. Preserve the previous snapshot in version control. Future reports should retain their original version, resolved rates, model revisions, workload inputs, calculation assumptions and engine version. Resolve historical data from that snapshot or stored values. Do not recalculate historical reports using current aliases or prices.

## Calculation boundary

Manual input and LLM extraction should converge on the same validation and review step. Treat extracted values as untrusted suggestions. Surface missing details to the user before calculation. The model has no authority over catalogue prices, numerical results or savings claims.

The [optimizer](src/features/optimizer/index.ts) has no network, clock, database or framework dependency. The same submission, settings, engine revision and catalogue snapshot reproduce the same JSON. Server credentials stay out of browser code and reports.

## Cost engine

1. `report.ts` parses one workload or a submission and strict settings with Zod. Invalid input rejects the calculation. `usage.ts` computes monthly tokens per direction as requests times average tokens. The baseline charges each direction at its uncached standard USD rate per million. Annual amounts cover twelve identical months.
2. `eligibility.ts` checks availability, task evidence, quality floor and the same token limits used by the workload schema. Missing separate output caps and long-output settings generate warnings. Frontier-only admits frontier, good-enough also admits standard, and cheapest also admits economy. Unsupported tasks never qualify.
3. `scenarios.ts` prices retention, every eligible full replacement and each eligible routing pair. It returns the three cheapest alternatives by technical monthly cost, then internal ID, with list-price comparisons and any premium. A missing scenario cost is null. Among compliant plans within baseline spend, the lowest technical cost wins. Exact ties prefer retaining, then replacing, then routing. If none qualifies, `review` preserves the expense, records the unallocated requests and withholds recommendations and commercial savings.
4. `accounting.ts` reconciles the selected plan. `explanations.ts` attaches assumptions, provider and evidence links, reasons for skipped levers and migration warnings. `report.ts` sums exact amounts across workloads before computing percentages. Both aggregate and line percentages use savings divided by baseline, or zero for zero spend.

### Calculation settings

The optional second argument to the public pricing functions applies throughout one call.

| Setting                    | Default               | Meaning                                                                                                                            |
| -------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `timeBand`                 | `peak`                | Use a single catalogue time band. Use `offPeak` for a separate run when appropriate. Assuming peak throughout can overstate spend. |
| `requestsPerCacheWrite`    | 4                     | One cold creation and up to three reads in a matching group. Set to 1 to disable reuse.                                            |
| `routingSimplePercent`     | Task and quality rule | Override the assumed simple share in [0, 100). Zero disables routing.                                                              |
| `committedDiscountPercent` | 20                    | Fictional Meterline rate from 0 to 100, with up to two decimal places. Zero removes the discount.                                  |

Every request uses the supplied average billable token counts, including any reasoning output. For prompt-length pricing the full input, including the repeated prefix, determines the rate for the whole request. Only lengths strictly above the threshold use the higher band. Split heterogeneous lengths into separate workloads and mixed time bands into separate calls. Estimates omit migration, retries, router overhead, taxes, tool charges and negotiated pricing.

### Traffic allocation and processing

`routing.ts` keeps complex traffic on the current deployment and tests smaller models with lower standard cost. Both must meet the same quality floor. Initial simple shares are 30% for classification, 20% for summarisation, 15% for chat, 10% for code or RAG and 5% for agentic tasks. Bounded outputs are easier to check than multi-step decisions. Multiply by 0.25 for frontier-only, 0.5 for good-enough or 1 for cheapest. These are conservative pilot assumptions without measured routing accuracy. The pilot takes delayable requests first to allow retries. The complex group gets only the remaining delayable allowance.

For each model allocation, `batch.ts` compares keeping all traffic synchronous with batching the entire permitted subset. This is a bounded comparison, without searching every smaller batch or possible routing split. It uses the batch input and output prices and keeps the split only if it beats the unsplit cost after caching. Delayable requests must be independent and able to tolerate asynchronous completion. The 24-hour window is an assumption to check against operational needs.

`caching.ts` prices each model and service group independently. It floors the repeated prefix to whole tokens and documented blocks and requires a verified minimum. Unknown minima, missing rates, insufficient reuse and uneconomical writes receive no credit. Batch caching requires explicit combined prices. Cold writes equal the request count divided by the reuse setting, rounded up. Each prefix pays exactly one write or read charge per request. Writes use the shortest listed lifetime or the applicable input rate. All other input remains ordinary. Reuse requires identical prefixes within that lifetime or before implicit eviction. Where storage is priced, assume one hour per creation. Validate these assumptions against observed traffic.

### Attribution and precision

The calculation order is baseline → replacement **or** routing at list rates → selected batch split → caching on the actual groups → Meterline. Every step records before and after amounts. Only a new low earns credit. An intermediate premium is shown as an increase and must be recovered before another lever earns savings. Competing plans never share credits. Meterline applies once to remaining token charges, excluding storage and review lines. Request allocation, delayable volume and contribution totals are checked before returning results.

`money.ts` uses fixed-point bigint arithmetic. The catalogue unit of one million, six decimal places for rates and four for discount basis points give 10¹⁶ internal units per USD. Unsupported precision raises an error. Per-line token products fit safe integers under the schema limits. Decimal percentages are applied as fractions and floored to whole tokens or requests. Selection and aggregation use exact charges. Report USD amounts and percentages are JSON numbers, so compare them with floating-point tolerance and format for display only at the UI boundary.

The dashboard classification uses monthly **technical** savings before Meterline. Zero is `already-efficient`, positive savings below USD 50 are `limited`, USD 50 through 1,000 inclusive are `standard` and larger savings are `high`. Surface `review` warnings even when savings are zero.

## Why this stack

React keeps the draft and review interactive. Next.js renders read-only pages and crawler metadata on the server, where the application can also hold credentials. TypeScript catches mismatched contracts during development and Zod checks network, local storage and JSONB boundaries at runtime. Tailwind and local CSS keep the industrial layout and chart labels under application control. PostgreSQL provides conditional updates, foreign keys and atomic reservations without a second coordination service. Vitest exercises the same calculation modules as the browser.

## Capacity plan for 10,000 reports per day

**Proposed changes, no load-test claim.** Assume 10,000 saved reports, not just client calculations. That averages 0.116 saves/second. If 10% arrive in five minutes, plan for 3.33 saves/second during that interval plus page views, preview renders, retries and interest requests. At 100 KiB per snapshot the result payloads alone would add about 0.95 GiB/day. Measure actual size percentiles, database overhead and public reads per write before choosing a plan.

1. Load-test save, read, image and contact paths independently. Keep handlers stateless and close to the database. Reuse the Supabase HTTP client. If workers open SQL connections, use a transaction pool and bound concurrency to the project connection budget. Inspect query plans and lock waits on report UUIDs, idempotency keys, recipient windows and the single daily spending row.
2. Keep the rate check ahead of costly work. Cache validated immutable output and PNGs by report ID and version only where deletion can purge them. Never cache contacts, authorization decisions or draft responses. Monitor image render latency and crawler fan-out.
3. Put authorized email jobs in a transactional outbox. Workers should honor provider quotas, claim attempts idempotently and reconcile uncertain outcomes before retrying. Queue depth and oldest pending age should drive worker concurrency. Today's synchronous path has no worker.
4. Track p95 latency, timeouts, 429s, remaining budget, unresolved holds, database utilization and email outcomes without logging customer text. Alert on unexpected growth. Document expiration and deletion rules for snapshots, leads, operational records and backups. Test restoration and cache invalidation.
5. A larger audience cannot relax the daily AI ceiling. Even at the $5 maximum, ten simultaneous full holds fit into an unused day before settlement. Keep guarded admission, monitor actual usage and provider request/token quotas, and offer the manual path immediately during saturation. Do not multiply the budget across regions.
