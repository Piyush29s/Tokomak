# Tokomak

**LLM Cost Optimizer**

Tokomak is a tool for developers and teams to understand LLM API spending and evaluate ways to reduce it.

## Current status

Phase 5 adds an interactive optimization report to the manual workload builder. Compare monthly costs, review recommendations for each workload and inspect the assumptions behind estimated savings. No account, external model call or API key is required.

| Page                                             | Purpose                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| [Home](http://localhost:3000/)                   | Product overview, catalogue coverage, workflow and FAQ                 |
| [Optimizer](http://localhost:3000/optimizer)     | Manual workloads, live baseline and results dashboard                  |
| [Methodology](http://localhost:3000/methodology) | Published rate sources, eligibility, assumptions and calculation order |
| [Privacy](http://localhost:3000/privacy)         | Current local storage and data handling                                |

Choose a provider, model, task and quality requirement for each workload. Enter monthly requests, average tokens per request and percentages for shared prefixes and delayable work. Add, duplicate, collapse or remove cards as needed. **Calculate Potential Savings** shows the current and optimized monthly costs and estimated annual savings in USD. These estimates exclude the fictional Meterline discount.

The browser saves valid draft fields in local storage under `tokomak.manual`, including incomplete lines. Invalid edits leave the previous saved draft in place. Storage failures show a warning and the editor stays usable. Reset asks for confirmation before clearing the draft. Keep secrets out of workload names.

### Reading a report

- The overview shows technical monthly and annual savings. A reduction indicator compares the current and remaining spend. The cost chart adds a third hypothetical cost after Meterline. The lever chart shows only the selected plans’ technical contributions.
- Focus, tap or hover over a chart item for details. Press Escape to dismiss a tooltip. Expand **Assumptions and calculation order** to inspect monthly amounts before display rounding.
- Expand a workload for its selected configuration, up to three eligible alternatives, cost steps, warnings and links to pricing and quality evidence. Alternative costs cover the full workload. A routing recommendation models a split without sending any requests.
- **Recalculate** runs the current inputs again. **Edit workloads** returns to the same draft and clears the previous report. Refresh also clears the report. There are no saved report links.

Start with [pricing sources](PRICING_SOURCES.md), [model tiers](MODEL_TIERS.md) and the [test guide](TESTS.md). Run `npm test` to validate the snapshot locally without a server or credentials.

Later phases will support natural-language workload input, saved and shareable reports with Open Graph previews, lead capture and transactional email. Rate limits and spending controls will accompany paid API calls.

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

Leave the environment unset through Phase 5. [`.env.example`](.env.example) lists future server settings for the app origin, Supabase, Gemini, a daily USD spending limit, Resend and a verified sender. These values are unused and the limit is not enforced yet.

When an integration is implemented, copy the template to `.env.local`, fill only the required values and restart the server. In PowerShell use `Copy-Item .env.example .env.local` if that file does not already exist. Keep real credentials out of Git, browser code and variables beginning with `NEXT_PUBLIC_`.

## Stack and structure

- Next.js App Router and React with strict TypeScript. `@/` resolves to `src/` in the app and Vitest.
- Tailwind CSS, shadcn/ui and Lucide icons. Next.js serves the Latin subsets of Anton, Inter and JetBrains Mono from local Fontsource packages. [components.json](components.json) defines the shadcn aliases and style.
- Zod validates the pricing catalogue, manual submissions and structured intake drafts. ESLint, Prettier, Vitest, npm and GitHub Actions support development.
- Supabase PostgreSQL, an LLM provider, Recharts, Resend and Vercel are planned. None are connected.

The application is a modular monolith. `src/app/` owns routing and page composition, `src/components/` holds shared layout and UI, `src/lib/` holds reusable utilities, `public/` serves static assets and `tests/` contains automated checks. [ARCHITECTURE.md](ARCHITECTURE.md) maps future feature directories and their boundaries.

## Assignment records

Maintain [BUILD_LOG.md](BUILD_LOG.md) with actual hours and personal reflections. Follow [AGENTS.md](AGENTS.md) for repository conventions. Recheck the catalogue against the official sources during submission week. Confirm any additional required filenames and formats against the assignment brief.
