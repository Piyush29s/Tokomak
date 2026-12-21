# Tokomak architecture

## A modular monolith

Tokomak uses one Next.js App Router application. A single repository and build let the UI and future route handlers share validated types and release together. This avoids maintaining a second API service and duplicating contracts while the workload format is still evolving. A separate service would only be worth considering if a module needs independent scaling or deployment.

## Implemented boundaries

| Path                     | Responsibility                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `src/app/`               | Root layout, metadata, global styles, icon and homepage. Future route handlers will orchestrate requests. |
| `src/components/layout/` | Site header and footer                                                                                    |
| `src/components/ui/`     | Locally owned shadcn/ui primitives with no feature dependencies                                           |
| `src/lib/`               | Shared class composition today. Keep future provider clients in server-only files.                        |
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
| `src/data/`               | Model catalogue and pricing records with sources and effective dates          |
| `src/schemas/`            | Zod schemas shared by multiple entry points                                   |
| `src/types/`              | Shared domain types that cannot be inferred from existing schemas             |

## Calculation boundary

Manual input and LLM extraction should converge on the same validation and review step. Treat extracted values as untrusted suggestions. Surface missing details to the user before calculation. The model has no authority over catalogue prices, numerical results or savings claims.

The optimizer should receive validated inputs and a specific pricing snapshot. Identical inputs must yield identical results without network calls, system time, database access or framework state. Test this module independently of provider availability. Report storage and rendering consume its outputs.

Route handlers will coordinate validation, limits, provider calls and persistence. Enforce rate limits and budget checks before paid requests. Keep server credentials out of the browser and public report data. None of these external integrations run in Phase 1.
