# Tokomak

**LLM Cost Optimizer**

Tokomak is a tool for developers and teams to understand LLM API spending and evaluate ways to reduce it.

## Current status

Phase 6 adds optional, review-first Gemini workload extraction. Manual configuration, cost calculations and the results dashboard work locally without an account, model call or API key. Paid extraction is disabled by default.

| Page                                             | Purpose                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| [Home](http://localhost:3000/)                   | Product overview, catalogue coverage, workflow and FAQ                 |
| [Optimizer](http://localhost:3000/optimizer)     | Manual and AI-assisted inputs, live baseline and results dashboard     |
| [Methodology](http://localhost:3000/methodology) | Published rate sources, eligibility, assumptions and calculation order |
| [Privacy](http://localhost:3000/privacy)         | Current local storage and data handling                                |

Choose a provider, model, task and quality requirement for each workload. Enter monthly requests, average tokens per request and percentages for shared prefixes and delayable work. Add, duplicate, collapse or remove cards as needed. **Calculate Potential Savings** shows the current and optimized monthly costs and estimated annual savings in USD. These estimates exclude the fictional Meterline discount.

The browser saves valid draft fields in local storage under `tokomak.manual`, including incomplete lines. Invalid edits leave the previous saved draft in place. Storage failures show a warning and the editor stays usable. Reset asks for confirmation before clearing the draft. Keep secrets out of workload names.

### AI-assisted intake

Select **AI-Assisted Intake** and describe the workload, request frequency, token averages, model, quality and timing requirements. **Insert example** fills an empty editor. Keep secrets, private prompts and customer data out of the description. **Extract Workloads** submits only that description to the server. A protected deployment forwards it to Gemini.

Review each card, verify inferred values and supply unresolved details. Remove unwanted lines and explicitly choose whether to add to or replace an existing draft. Acceptance returns you to manual editing. Only **Calculate Potential Savings** generates a report. The description, unaccepted review and provenance stay in memory. Accepted workload values use the normal draft store. Refresh discards the review notes.

With the default local setup, extraction returns a disabled-service notice. **Continue manually** keeps your existing workloads and lets you calculate without AI. The description remains available when switching modes in the editor. See [PROMPTS.md](PROMPTS.md) for the exact prompt, structured output and validated examples.

### Reading a report

- The overview shows technical monthly and annual savings. A reduction indicator compares the current and remaining spend. The cost chart adds a third hypothetical cost after Meterline. The lever chart shows only the selected plans’ technical contributions.
- Focus, tap or hover over a chart item for details. Press Escape to dismiss a tooltip. Expand **Assumptions and calculation order** to inspect monthly amounts before display rounding.
- Expand a workload for its selected configuration, up to three eligible alternatives, cost steps, warnings and links to pricing and quality evidence. Alternative costs cover the full workload. A routing recommendation models a split without sending any requests.
- **Recalculate** runs the current inputs again. **Edit workloads** returns to the same draft and clears the previous report. Refresh also clears the report. There are no saved report links.

Start with [pricing sources](PRICING_SOURCES.md), [model tiers](MODEL_TIERS.md) and the [test guide](TESTS.md). Run `npm test` to validate the snapshot locally without a server or credentials.

Later phases will support saved and shareable reports with Open Graph previews, lead capture and transactional email.

## Using the engine

Import from [the optimizer](src/features/optimizer/index.ts) in application code or Vitest. This example uses synthetic traffic and the local catalogue.

```ts
import { generateOptimizationReport } from "@/features/optimizer";

const report = generateOptimizationReport({
  workloads: [
    {
      id: "synthetic-summary",
      providerId: "openai",
      modelId: "astra-6.3",
      monthlyRequests: 100_000,
      averageInputTokens: 4096,
      averageOutputTokens: 256,
      task: "summarisation",
      qualityRequirement: "good-enough",
      repeatedPrefixPercent: 50,
      delayable24hPercent: 25,
    },
  ],
});
```

Use `report.baseline.totalUsd` for current monthly spend, `report.recommended.totalUsd` for the technical plan and `report.optimizedMonthlyUsd` for the hypothetical committed price. Inspect `report.results` for models, traffic groups, alternatives, sources, steps and warnings. A `review` line has no qualifying recommendation within budget. Validate quality, timing and reuse on real traffic before migrating.

For one workload use `calculateBaseline(workload)` or `optimizeWorkload(workload)`. All three entry points accept optional [calculation settings](ARCHITECTURE.md#calculation-settings) as a second argument. Invalid inputs raise a Zod error.

## Local setup

Use Node.js 22.16 or a newer 22.x release and npm. Run the following from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To preview the production app, stop the development server, run `npm run build`, then `npm start`.

## Commands

| Command                | Purpose                                                          |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run dev`          | Start Next.js in development                                     |
| `npm run build`        | Create a production build                                        |
| `npm start`            | Serve the production build                                       |
| `npm run lint`         | Check Next.js, React Hooks, TypeScript and import rules          |
| `npm run typecheck`    | Generate route types and check TypeScript without emitting files |
| `npm run format`       | Format supported source and documentation files                  |
| `npm run format:check` | Verify formatting without changing files                         |
| `npm test`             | Run Vitest once                                                  |
| `npm run test:watch`   | Rerun relevant tests as files change                             |

[CI](.github/workflows/ci.yml) runs a clean install, formatting check, lint, type check, tests and build on pull requests and pushes to `main`.

## Environment

Leave the environment unset for local use, CI and the production build. Run `npm test -- tests/intake` for the mocked success and failure paths. [`.env.example`](.env.example) lists the server settings and upper limits. Keep real credentials out of Git, browser code and variables beginning with `NEXT_PUBLIC_`. Supabase, email and sharing settings remain reserved.

**Paid calls remain blocked until deployment checks are complete.** The production guard has only been tested with mocks and a local Redis emulator. The $5 daily ceiling has not been verified against hosted infrastructure. There is no local paid bypass.

1. Use a dedicated project and [restricted Gemini key](https://ai.google.dev/gemini-api/docs/api-key) in `GEMINI_API_KEY`. Set `GEMINI_MODEL=gemini-3.5-flash-lite`. Only the reviewed model is accepted. Recheck the model limits and rates before enabling. Set an additional [Google project spend cap](https://ai.google.dev/gemini-api/docs/billing#project-spend-caps). Google documents monthly accounting and possible delays or overages.
2. Set `LLM_DAILY_SPEND_LIMIT_USD` to a positive decimal up to 5. Use one dedicated, durable, non-evicting Redis ledger for all instances, with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Keep traffic on trusted Vercel production ingress. Never synthesize platform variables locally.
3. With Gemini disabled, verify the [Vercel IP header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for) is overwritten by the platform and run the [guard checks](TESTS.md#ai-intake) against isolated infrastructure. Confirm Redis scripting, persistence, no eviction, atomic admission across instances, receipt settlement and failure handling. A lost or reset ledger could permit overspend. Disable paid traffic during any migration or outage.
4. Only after independent operational verification, attest with `AI_INTAKE_GUARD_VERIFIED=true` and opt in with `AI_INTAKE_ENABLED=true`. Both default to false. Lower the optional `LLM_MAX_*` and `LLM_REQUEST_TIMEOUT_MS` values if needed. Invalid configuration blocks dispatch. No deployment or live key is included.

## Stack and structure

- Next.js App Router and React with strict TypeScript. `@/` resolves to `src/` in the app and Vitest.
- Tailwind CSS, shadcn/ui and Lucide icons. Next.js serves the Latin subsets of Anton, Inter and JetBrains Mono from local Fontsource packages. [components.json](components.json) defines the shadcn aliases and style.
- Zod validates the pricing catalogue, manual submissions and structured intake drafts. ESLint, Prettier, Vitest, npm and GitHub Actions support development.
- Server-only Gemini and Upstash REST adapters use native fetch. Supabase, email and deployment remain pending.

The application is a modular monolith. `src/app/` owns routing and page composition, `src/components/` holds shared layout and UI, `src/lib/` holds reusable utilities, `public/` serves static assets and `tests/` contains automated checks. [ARCHITECTURE.md](ARCHITECTURE.md) maps future feature directories and their boundaries.

## Assignment records

Maintain [BUILD_LOG.md](BUILD_LOG.md) with actual hours and personal reflections. Follow [AGENTS.md](AGENTS.md) for repository conventions. Recheck the catalogue against the official sources during submission week. Confirm any additional required filenames and formats against the assignment brief.
