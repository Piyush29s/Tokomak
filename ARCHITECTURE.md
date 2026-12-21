# Tokomak architecture

## A modular monolith

Tokomak uses one Next.js App Router application. A single repository and build let the UI and future route handlers share validated types and release together. This avoids maintaining a second API service and duplicating contracts while the workload format is still evolving. A separate service would only be worth considering if a module needs independent scaling or deployment.

## Implemented boundaries

| Path                     | Responsibility                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `src/app/`               | Root layout, metadata, global styles, icon and homepage. Future route handlers will orchestrate requests. |
| `src/components/layout/` | Site header and footer                                                                                    |
| `src/components/ui/`     | Locally owned shadcn/ui primitives with no feature dependencies                                           |
| `src/lib/`               | Offline model queries, rate-card enumeration and shared class composition                                 |
| `src/data/`              | Provider sources, catalogue snapshot, rate metadata, task labels and eligibility policy                   |
| `src/schemas/`           | Strict Zod validation of pricing, catalogue records, workload submissions and structured intake           |
| `src/types/`             | Inferred domain types and future optimization result contracts                                            |
| `public/`                | Static assets available to any visitor                                                                    |
| `tests/`                 | Vitest checks against source modules via the app alias                                                    |
| `.github/workflows/`     | Automated checks before integration                                                                       |

The initial shell uses Server Components. Add client components only around interactions that require browser state or APIs.

## Planned boundaries

Create each directory with its first implementation. Keep feature-specific types, components and validation close to their owner.

| Future path               | Responsibility                                                                |
| ------------------------- | ----------------------------------------------------------------------------- |
| `src/features/workload/`  | Manual entry, editing and review of multiple workloads                        |
| `src/features/intake/`    | Extract candidate workload inputs from text through a server-side LLM adapter |
| `src/features/optimizer/` | Pure cost and savings calculations using explicit workload and pricing inputs |
| `src/features/reports/`   | Persist, retrieve and present results, including public sharing and previews  |
| `src/features/leads/`     | Capture contact details and coordinate email delivery                         |

## Domain and validation

A provider owns API identifiers and pricing references. A model has a stable Tokomak ID for selection and a separate official ID for the provider. For example `oss-20b` belongs to `groq` and maps to `openai/gpt-oss-20b`. Never guess the serving provider from a model family or API ID prefix. Workloads use internal IDs. The model ID union and selection schema come from the catalogue. Other domain types are inferred from Zod where possible.

Each workload declares its current deployment, monthly request count, average input and output tokens, task, quality floor, repeated prefix and requests eligible for a 24-hour delay. Percentages use 0–100. A submission wraps 1–50 uniquely identified workloads in `{ workloads }`. The schema accepts zero counts. It rejects numeric strings, fractional counts, non-finite values, mismatched providers and unexpected keys.

The application caps each workload at one billion monthly requests and two million tokens per direction before stricter model limits. For a shared window both directions must fit together. For separate limits each is checked independently. Missing maximums are never invented. Averages cannot prove that every real request fits. A separate output setting may be required beyond a documented default.

IDs are limited to 64 characters, optional names to 100, and intake reasons to 300. Submitted JSON after parsing is limited to 64 KiB in UTF-8. A future endpoint must also limit raw request bytes before parsing. These bounds keep interactive submissions manageable and leave room for current long-context workloads.

The draft envelope uses `{ id, values, metadata }` for each line. Every required field carries provenance. Explicit values are supplied by the user, inferred values need a reason, and assumptions require confirmation. Missing and unresolved fields must be absent from values. An unresolved field also records the ambiguity. The name may be omitted entirely. After user review, project each line to `{ id, ...values }` and parse with `submissionSchema`. Revalidate on the server. The draft alone never authorizes a calculation.

## Catalogue and reproducibility

[The catalogue](src/data/catalogue.ts) is the only application source for model records. The snapshot fixes the date, currency, token unit and version. Model links cover pricing and limits. Provider links cover cache and batch rules. A record's verification date applies to its linked references. Catalogue tests validate every row and check both documentation tables. They do not fetch new data.

Pricing is a discriminated union of flat rates, whole-request prompt-length tiers and UTC time-of-use rates. Rate cards preserve cached reads, write lifetimes, optional storage and batch prices. A null minimum means that a cache floor is unknown. A batch cache object is the only positive evidence for stacking. Unavailable, incompatible and unverified states carry no combined price. [Pricing sources](PRICING_SOURCES.md) describes the exceptions.

Phase 3 should start with the validated submission and resolved snapshot. Use [catalogue lookups](src/lib/catalogue.ts) for available candidates, then apply [task quality policy](MODEL_TIERS.md) and candidate-specific limits. Supported tasks are derived from the six ratings to avoid a second list. Commercial tier never decides task eligibility. Review unknown cache hit rates, time distribution and prompt-length distribution as explicit assumptions. Never use an average to silently choose a single band for mixed traffic.

For a pricing, model, or rating change, refresh the linked evidence, bump the snapshot version, update both reference tables and rerun tests. Preserve the previous snapshot in version control. Future reports should retain their original version, resolved rates, model revisions, workload inputs, calculation assumptions and engine version. Resolve historical data from that snapshot or stored values. Do not recalculate historical reports using current aliases or prices.

## Calculation boundary

Manual input and LLM extraction should converge on the same validation and review step. Treat extracted values as untrusted suggestions. Surface missing details to the user before calculation. The model has no authority over catalogue prices, numerical results or savings claims.

The optimizer should receive validated inputs and a specific pricing snapshot. Identical inputs must yield identical results without network calls, system time, database access or framework state. Test this module independently of provider availability. Report storage and rendering consume its outputs.

Route handlers will coordinate validation, limits, provider calls and persistence. Enforce rate limits and budget checks before paid requests. Keep server credentials out of the browser and public report data. No external integrations run in Phase 2.
