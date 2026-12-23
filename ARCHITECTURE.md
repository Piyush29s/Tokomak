# Tokomak architecture

## A modular monolith

Tokomak uses one Next.js App Router application. A single repository and build let the UI and route handlers share validated types and release together. This avoids maintaining a second API service and duplicating contracts while the workload format is still evolving. A separate service would only be worth considering if a module needs independent scaling or deployment.

## Implemented boundaries

| Path                      | Responsibility                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/app/`                | Root layout, metadata, global styles, icon and the four page routes                             |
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
| `public/`                 | Static assets available to any visitor                                                          |
| `tests/`                  | Vitest checks against source modules via the app alias                                          |
| `.github/workflows/`      | Automated checks before integration                                                             |

## Frontend and state

The root layout composes Header, page content and Footer. The header is interactive for mobile disclosure, Escape handling and active section tracking. Home, methodology and privacy render on the server. The landing page derives provider coverage from the same available deployments as the builder. The reactor uses a local WebP with static SVG annotations. The visual system combines global Tailwind tokens and shared component classes with landing and optimizer styles.

The optimizer page mounts the client-side WorkloadBuilder. Each WorkloadCard owns its touched fields. The `useWorkloads` hook owns the collection, collapsed IDs, storage status, validation state and current report. IDs stay stable on edits and change on duplication. Native inputs preserve incomplete strings. Decimal conversion happens before Zod validation, so an empty token count is distinct from zero. Model options come from `getModelsByProvider`. Changing provider clears a conflicting model. Failed submission opens affected cards and focuses the first error.

The first render reserves space for the editor. After hydration, `persistence.ts` reads `tokomak.manual` once on mount and checks the versioned envelope against `manualDraftSchema`. The schema reuses workload fields, model checks, collection limits and unique IDs while allowing missing fields. Only user changes trigger writes. Invalid edits leave the last valid draft intact. Reset removes the key. Storage exceptions leave the editor usable in memory. Only workload fields enter storage.

### Results presentation

`validateDrafts` passes all rows through `submissionSchema`. WorkloadSummary calls `calculateBaseline` for each validated row and sums monthly usage and spend. WorkloadBuilder switches between editing and results inside `/optimizer`. Its hook owns the rows throughout. The `Analysis` union distinguishes editor, error and report states. Only the report state carries an `OptimizationReport`. The calculate action runs `generateOptimizationReport` once and records the timestamp outside the deterministic engine. Returning to edit discards the report immediately. An error replaces any previous result while preserving the rows for retry.

ResultsDashboard accepts a report, optional timestamp and optional editor callbacks. Its financial overview uses `baseline.totalUsd`, `recommended.totalUsd`, `technicalSavings` and the engine's classification. CommittedCapacity presents the fictional `meterline`, `optimizedMonthlyUsd` and combined `savings` separately. The high and limited states accept future optional content slots. No lead forms are mounted.

The cost chart uses the baseline as its full height and starts at zero. Lever widths use the share of reported monthly technical savings. The HTML and CSS charts scale existing amounts without repricing traffic. Visible values, keyboard-accessible explanations and a table of report amounts support comparison at small sizes and sub-cent precision. Currency, percentage and volume formatting live in `src/lib/format.ts`.

WorkloadResultCard uses stable workload IDs and mounts its details only when expanded. Recommendation and ModelComparison read the selected groups, the hypothetical split and the engine's ranked alternatives. LeverDetails displays credited steps. The engine now labels cache decisions per service group and batch decisions per model allocation, preserving the reason for skips without parsing explanation text. The decision labels do not affect prices or selection. Sources uses the URLs carried by the report, with catalogue lookups for provider labels and citation titles.

A future public view can render the same dashboard from a validated, sanitized report and omit editor callbacks. Preserve the original catalogue version, presentation labels, assessment evidence and calculation timestamp. Keep workload names and other private fields out of a shared payload unless explicitly approved. Neither local storage nor the URL carries a report today.

### AI intake boundary

IntakePanel owns the description, pending controller, status and response. Switching back to manual input cancels pending work and ignores late responses. ExtractionReview keeps edits isolated from the live summary, storage and optimizer. It reuses WorkloadCard, draft changes and submission validation. An existing configuration requires a choice to append or replace. The choice expires on a manual edit. Confirmation hands complete incoming rows to `useWorkloads.accept`, which enforces unique IDs and the combined limit, saves through the existing change path and clears stale analysis. Only accepted values enter local storage. In-memory provenance labels track unchanged estimates.

The server-only [POST handler](src/app/api/intake/route.ts) delegates to [the service](src/features/intake/service.ts). Declared and streamed byte limits, a read timeout, strict UTF-8, JSON and Zod validation precede service checks. The request builder separates catalogue instructions from the JSON user message. Admission counts every serialized UTF-8 byte plus 512 for framing as a conservative input-token estimate. The output limit is sent to Gemini. Neither estimate determines the budget reservation.

After admission the provider gets one abortable request. The adapter reads one completed text output. [Normalization](src/features/intake/normalize.ts) validates the raw shape, checks explicit quotes, converts time periods and resolves literal provider and model aliases. Unknown or conflicting references require review. The existing intake schema validates partial values with provenance, unique IDs, context checks and collection limits. The browser validates the response again. [PROMPTS.md](PROMPTS.md) records the full contract. The endpoint returns drafts or a sanitized error, never a report.

### Spending and rate protection

The [guard](src/features/intake/guard.ts) requires trusted Vercel production metadata, a single valid client IP, explicit operational attestation and dedicated [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi) credentials. No process-local fallback exists. One Lua operation checks the Redis UTC day, increments a 60-second per-IP counter keyed by HMAC, limits it to five attempts and atomically records a random receipt with the new daily total. Shared hash slots keep the keys together. The spend key expires after 48 hours. Unknown replies and connectivity failures block dispatch.

The ledger uses integer microdollars, rounds charges up and admits at most $5 per UTC reservation day. It reserves the entire audited model input and output limits at catalogue text rates, including possible thinking, even when the configured request is smaller. With this snapshot each reservation holds $0.478413. Smaller remaining budgets deny the call. This favors safety over utilization.

After successful validation, consistent usage totals can release the difference once, against the same receipt and day. Missing or contradictory totals, invalid responses and timeouts keep the full reservation. There is no automatic retry. A new attempt must reserve again. A failed settlement cannot trigger a second model call. The design depends on trusted ingress, an intact durable ledger shared across all instances, current rates and exclusive use of the key. Hosted enforcement remains unverified. See the [activation checklist](README.md#environment).

## Planned boundaries

Create each directory with its first implementation. Keep feature-specific types, components and validation close to their owner.

| Future path             | Responsibility                                                               |
| ----------------------- | ---------------------------------------------------------------------------- |
| `src/features/reports/` | Persist, retrieve and present results, including public sharing and previews |
| `src/features/leads/`   | Capture contact details and coordinate email delivery                        |

## Domain and validation

A provider owns API identifiers and pricing references. A model has a stable Tokomak ID for selection and a separate official ID for the provider. For example `oss-20b` belongs to `groq` and maps to `openai/gpt-oss-20b`. Never guess the serving provider from a model family or API ID prefix. Workloads use internal IDs. The model ID union and selection schema come from the catalogue. Other domain types are inferred from Zod where possible.

Each workload declares its current deployment, monthly request count, average input and output tokens, task, quality floor, repeated prefix and requests eligible for a 24-hour delay. Percentages use 0–100. A submission wraps 1–50 uniquely identified workloads in `{ workloads }`. The schema accepts zero counts. It rejects numeric strings, fractional counts, non-finite values, mismatched providers and unexpected keys.

The application caps each workload at one billion monthly requests and two million tokens per direction before stricter model limits. For a shared window both directions must fit together. For separate limits each is checked independently. Missing maximums are never invented. Averages cannot prove that every real request fits. A separate output setting may be required beyond a documented default.

IDs are limited to 64 characters, optional names to 100, and intake reasons to 300. Submitted JSON after parsing is limited to 64 KiB in UTF-8. A future endpoint must also limit raw request bytes before parsing. These bounds keep interactive submissions manageable and leave room for current long-context workloads.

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
