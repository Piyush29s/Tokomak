# Tokomak

**LLM Cost Optimizer**

Tokomak is a tool for developers and teams to understand LLM API spending and evaluate ways to reduce it.

## Current status

Phase 3 adds an offline TypeScript engine for 19 text models from six providers. It validates workloads, estimates baseline spend and compares keeping, replacing or splitting traffic between models. Each plan uses the applicable batch and cache rates. Reports separate technical savings from the fictional Meterline discount. The homepage remains the Phase 1 introduction.

Start with [pricing sources](PRICING_SOURCES.md), [model tiers](MODEL_TIERS.md) and the [test guide](TESTS.md). Run `npm test` to validate the snapshot locally without a server or credentials.

Later phases will support manual and natural-language workload input, an interactive dashboard, saved and shareable reports with Open Graph previews, lead capture and transactional email. Rate limits and spending controls will accompany paid API calls.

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

Leave the environment unset through Phase 3. [`.env.example`](.env.example) lists future server settings for the app origin, Supabase, Gemini, a daily USD spending limit, Resend and a verified sender. These values are unused and the limit is not enforced yet.

When an integration is implemented, copy the template to `.env.local`, fill only the required values and restart the server. In PowerShell use `Copy-Item .env.example .env.local` if that file does not already exist. Keep real credentials out of Git, browser code and variables beginning with `NEXT_PUBLIC_`.

## Stack and structure

- Next.js App Router and React with strict TypeScript. `@/` resolves to `src/` in the app and Vitest.
- Tailwind CSS, locally served Geist fonts and shadcn/ui. The adapted Badge lives in the repository alongside the shared class utility. [components.json](components.json) defines the shadcn aliases and style.
- Zod validates the pricing catalogue, manual submissions and structured intake drafts. ESLint, Prettier, Vitest, npm and GitHub Actions support development.
- Supabase PostgreSQL, an LLM provider, Recharts, Resend and Vercel are planned. None are connected.

The application is a modular monolith. `src/app/` owns routing and page composition, `src/components/` holds shared layout and UI, `src/lib/` holds reusable utilities, `public/` serves static assets and `tests/` contains automated checks. [ARCHITECTURE.md](ARCHITECTURE.md) maps future feature directories and their boundaries.

## Assignment records

Maintain [BUILD_LOG.md](BUILD_LOG.md) with actual hours and personal reflections. Follow [AGENTS.md](AGENTS.md) for repository conventions. Recheck the catalogue against the official sources during submission week. Confirm any additional required filenames and formats against the assignment brief.
