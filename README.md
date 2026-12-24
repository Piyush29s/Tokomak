# Tokomak

**LLM Cost Optimizer**

Tokomak helps founders and engineering leads work out which LLM workloads are worth optimizing. Describe traffic in English or enter usage manually, then compare model changes, caching, batching and routing against published token prices. The report separates estimated technical savings from fictional Meterline pricing.

**[Live app](https://tokomak-seven.vercel.app) · [Try the optimizer](https://tokomak-seven.vercel.app/optimizer) · [Open a saved demo](https://tokomak-seven.vercel.app/report/4c0b89c1-ba69-4c00-a857-3a94b2291d9c)**

**Demo video** — Recording and public link pending.

## Product tour

Captured from the deployed app on December 24, 2026. The examples use synthetic traffic. No customer data or measured customer savings appear here.

![Tokomak landing page and supported providers](docs/screenshots/landing.png)

![Two workloads with a combined monthly baseline of $2,509.92](docs/screenshots/workload-builder.png)

![Technical savings and model selection compared with batch processing](docs/screenshots/optimization-report.png)

The manual example combines 80,000 support chats with 200,000 nightly classifications. Both use the “Good enough is fine” quality floor. The [AI review](docs/screenshots/intake-review.png) uses a separate description with incomplete model information. Compare the [read-only report](docs/screenshots/public-report.png) and its [social image](docs/screenshots/social-preview.png).

## Current status

Production checks on December 24 covered one real Gemini extraction, manual calculations, hosted PostgreSQL reports, both interest forms, sharing and dynamic previews. See [production verification](TESTS.md#production-verification). The email adapter is mock-tested. Live delivery was skipped. Manual analysis works without credentials.

| Page                                             | Purpose                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| [Home](http://localhost:3000/)                   | Product overview, catalogue coverage, workflow and FAQ                 |
| [Optimizer](http://localhost:3000/optimizer)     | Manual and AI-assisted inputs, live baseline and results dashboard     |
| [Methodology](http://localhost:3000/methodology) | Published rate sources, eligibility, assumptions and calculation order |
| [Privacy](http://localhost:3000/privacy)         | Current local storage and data handling                                |

Open `/report/<uuid>` from a saved link for a read-only report without login.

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
- **Recalculate** runs the current inputs again. **Edit workloads** returns to the same draft and clears the previous report. Refresh also clears the report. The saved link continues to work independently.

Start with [pricing sources](PRICING_SOURCES.md), [model tiers](MODEL_TIERS.md) and the [test guide](TESTS.md). Run `npm test` to validate the snapshot locally without a server or credentials.

### Public links and email

Everyone can read the complete analysis before choosing to publish. **Share report** asks for confirmation and creates a fixed public link at `APP_URL/report/<uuid>`. Copy or open the confirmed link. **Save and email report** can also publish first. It reuses the same saved report on this results screen. Editing starts a new analysis. Anyone with the original URL can still see its historical usage, models, technical savings, assumptions and sources. Workload names, draft IDs, contact fields and AI descriptions are excluded. A noindex directive discourages indexing. Links can be forwarded and social previews can be cached.

Reports above USD 1,000 in monthly technical savings offer a fictional Meterline interest form. Below USD 50, including zero, a separate checkbox records interest in future price-drop emails. Neither schedules meetings or sends alerts. Only report delivery requests send email. Marketing permission is optional for delivery.

### Report email setup for an existing installation

1. Keep the existing PostgreSQL intake settings and rate-limit secret. Review the linked project with `npx supabase db push --remote --dry-run --skip-vault`. Apply [the additional migration](supabase/migrations/20261224000100_report_email.sql) with `npx supabase db push --remote --skip-vault` and check `npx supabase migration list --remote`. The CLI flags here target the linked project. Do this in an isolated test project first.
2. Configure server-only `APP_URL` as the public HTTPS origin with no path, credentials or query, for example `https://your-project.vercel.app`. Use the actual deployment serving these reports. The local development server permits `http://localhost:3000`. Public previews require anonymously accessible pages and images. Manual use works without these settings.
3. In [Resend Domains](https://resend.com/domains), add a domain or sending subdomain you control, for example `mail.example.com`. At your DNS provider, copy the exact SPF, DKIM and any required MX records displayed for that subdomain, including priority. Avoid replacing existing inbox DNS. Confirm the records in Resend and wait for **Verified**. See [domain setup](https://resend.com/docs/dashboard/domains/introduction).
4. In [Resend API Keys](https://resend.com/api-keys), create a [Sending access](https://resend.com/docs/dashboard/api-keys/permissions) key restricted to the verified domain. Set `RESEND_API_KEY` and `EMAIL_FROM` (bare sender, for example `reports@mail.example.com`). Tokomak sets the display name. The [test sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) `onboarding@resend.dev` only allows the email address on your Resend account.
5. Use `.env.local` for local testing with synthetic reports. On Vercel set the three variables in Project Settings → Environment Variables → Production, then redeploy. Never put credentials in client variables. Test with an authorized recipient. Compare the public link and costs in both message parts and check provider events separately from submission acceptance.

Without your own domain, leave both email settings empty or use the test sender for an authorized account-only check. A test-domain refusal keeps the saved report accessible. General delivery requires a verified sender. A missing sender or key still allows the report and contact to be saved. Open or copy the public link even if sending fails. Only retry a definite refusal or a temporary limit. Ambiguous attempts remain blocked for manual investigation. Verify hosted permissions and configured delivery before launch.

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

## Deploy to Vercel

1. Import the GitHub repository into Vercel with the Next.js preset, project root and Node 22.x. Use `npm ci` and `npm run build`. Configure the production branch as `main`. A push may trigger publication.
2. Set the variables in [Environment](#environment) on the server in the intended Vercel environment. Set `APP_URL` to its permanent HTTPS origin, without a path. Keep preview traffic isolated from production data and billing. No secrets are needed to build.
3. Apply reviewed migrations to the correct project and verify its roles before enabling persistence. Use the intake cutover and sender checks below before enabling those services. Environment changes require a new deployment.
4. After an authorized deployment, run a synthetic calculation, open its saved link while signed out, inspect the preview and verify that the public origin matches. Recheck mobile Lighthouse and GitHub CI for that release.

## Decisions

1. **One Next.js application.** Shared TypeScript and Zod contracts keep the editor and API in sync. Scaling a single route independently would be harder than with separate services.
2. **Gemini for input, arithmetic in code.** Natural language saves typing but introduces uncertainty. Requiring review adds a step and keeps guesses out of financial recommendations.
3. **Versioned prices.** A reviewed catalogue makes a calculation reproducible and available offline once loaded. It needs manual updates as providers change prices.
4. **Immutable public reports.** Colleagues see the same numbers after a pricing refresh. Correcting an input creates another link, so disclose the public scope before saving.
5. **PostgreSQL counters and reservations.** The database already used for reports can serialize competing requests across functions. This adds latency and makes protected actions unavailable during an outage. Browser calculations still work.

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

No credentials are required for local manual use, tests or builds. Keep secrets server-side. Never prefix them with `NEXT_PUBLIC_`. See [.env.example](.env.example). A local .env may already exist. Use .env.local for overrides and restart the development server after changes.

### Supabase setup

1. In the [Supabase dashboard](https://supabase.com/dashboard), create a **new project** for Tokomak in your organization. Choose a nearby region, generate and securely save the database password and wait for provisioning. Use separate test and production projects.
2. From the repository root, run the commands below using the project reference from the dashboard. Review the dry run before applying. The [migration](supabase/migrations/20261223000100_tokomak.sql) creates a private schema with five tables and seven restricted functions. The Phase 9 migration adds one table and two restricted functions. Use the CLI migration history consistently. Never reset an existing database. See [Supabase migrations](https://supabase.com/docs/guides/deployment/database-migrations).

```powershell
# This repository includes supabase/config.jsonc.
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
# CLI 3.x defaults to the local stack. Preview the linked project first.
npx supabase db push --remote --dry-run --skip-vault
# Confirm the target project and pending migrations before applying.
npx supabase db push --remote --skip-vault
npx supabase migration list --remote
```

3. Keep the Data API enabled with `public` exposed. Leave `tokomak` private. From Connect copy the project URL. In Project Settings → API Keys create a dedicated [secret key](https://supabase.com/docs/guides/api/api-keys) beginning with `sb_secret_`. Use `SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co` and `SUPABASE_SECRET_KEY`. The database password belongs only in the CLI prompt.
4. Generate `RATE_LIMIT_HASH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Store it privately and use the same secret on all instances for this deployment. For local report testing use the test project's settings. Development uses one shared local rate bucket. No paid local intake.
5. In Vercel → Project → Settings → Environment Variables set these three variables for Production. Keep both AI flags false until the cutover below. Preserve the existing Gemini configuration. Enable Vercel system variables, then [redeploy](https://vercel.com/docs/environment-variables/managing-environment-variables). Verify a manual calculation, set APP_URL, confirm Share report and fetch `/api/reports/<returned UUID>`. Check the [database tests](TESTS.md#postgresql-and-backend) before activating intake.

### Switching the live Phase 6 deployment

These instructions apply when migrating an older Redis deployment. The current production check found the PostgreSQL ledger in use. Do not repeat the cutover on a verified installation.

- Phase 6 used Upstash Redis. Phase 7 uses one PostgreSQL ledger across all instances. **Never run both accounting systems against paid traffic at the same time.** Stage the new release with `AI_INTAKE_ENABLED=false` and `AI_INTAKE_POSTGRES_VERIFIED=false`. The old verification flag is ignored. Preserve the previous deployment until the migration is ready.
- Disable old intake, drain outstanding requests and revoke the previous dedicated Gemini key so older deployment URLs cannot continue billing. Keep paid traffic off until the next UTC day after the last Redis charge. Do not roll back to a fresh ledger mid-day. Remove obsolete Upstash settings from the new deployment after cutover.
- Set a dedicated restricted `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite`. Reverify the [model's rates and limits](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite). Set a separate [Google project spend cap](https://ai.google.dev/gemini-api/docs/billing#project-spend-caps). Its monthly accounting can lag.
- After independently checking hosted permissions, concurrent reservations, trusted [Vercel IP forwarding](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for) and the UTC cutover, set `AI_INTAKE_POSTGRES_VERIFIED=true` and `AI_INTAKE_ENABLED=true` in Production. Redeploy and run one authorized small extraction. Check the receipt and usage totals. See the [verification record](TESTS.md#production-verification) for the current deployment. Repeat these checks for each new environment.
- `LLM_DAILY_SPEND_LIMIT_USD` defaults to 2 and accepts positive amounts up to 5 with up to six decimals. Existing explicit settings take precedence. Each initial hold requires $0.478413 at the current snapshot. Keep the optional input, output, workload and timeout settings within the maxima in the template. Missing guards or invalid configuration block paid requests.

### Backend API

All JSON requests require Content-Type application/json. Success uses `{data}` and failures use `{error:{code,message,fields?}}`. Intake preserves its Phase 6 success contract. An HTTP 429 can include Retry-After in seconds. Report and contact operations return 503 when storage or throttling is unavailable.

| Route                   | Input and result                                                                                      | Per-IP UTC minute default              |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------- |
| GET /api/models         | Public version, providers, available models and pricing                                               | Cached                                 |
| POST /api/optimize      | `{workloads}` → calculated report, no storage or LLM                                                  | RATE_LIMIT_OPTIMIZE 30 when configured |
| POST /api/reports       | `{workloads,catalogueVersion,requestId,confirmShare:true}` → UUID, public URL and timestamps/versions | RATE_LIMIT_REPORTS 5                   |
| GET /api/reports/[id]   | UUID v4 → saved public snapshot, or 404                                                               | RATE_LIMIT_REPORT_READS 60             |
| POST /api/leads         | Contact contract below → stored and duplicate flags                                                   | RATE_LIMIT_LEADS 3                     |
| POST /api/reports/email | Delivery contact → stored and duplicate flags plus email submission status                            | Shared RATE_LIMIT_LEADS 3              |
| POST /api/intake        | `{description}` → editable extraction                                                                 | RATE_LIMIT_INTAKE 5                    |

Public pages, JSON reads and preview generation share an IP allowance separate from saves. All three require the rate secret, database and trusted ingress even for read-only access. Use `npm run dev` for local sharing tests. Production builds require Vercel forwarding for these paths. Do not trust a visitor's forwarding header on another host.

Use a fresh UUID v4 requestId per save and reuse it for retries. A 409 means stale pricing or changed content under the same request ID. Refresh and recalculate. Workloads follow the engine example and are limited to 50 lines and a 64 KiB body. Standalone optimization works without database settings. The browser calculates independently during editing.

Leads accept reportId, email, interestType (`report-delivery`, `consultation` or `price-drop`) and explicit marketingConsent (true or false). Optional fields are companyName, role and spendBand (`under-1k`, `1k-10k`, `10k-100k`, `100k-plus`). Limit 4 KiB. A duplicate preserves the first record and consent. Only POST /api/reports/email sends a message, and it only accepts report-delivery. Price-drop requests require affirmative consent. No personal data is needed to save a report.

## Stack and structure

- Next.js App Router and React with strict TypeScript. `@/` resolves to `src/` in the app and Vitest.
- Tailwind CSS, shadcn/ui and Lucide icons. Next.js serves the Latin subsets of Anton, Inter and JetBrains Mono from local Fontsource packages. [components.json](components.json) defines the shadcn aliases and style.
- Zod validates the pricing catalogue, manual submissions and structured intake drafts. ESLint, Prettier, Vitest, npm and GitHub Actions support development.
- The server uses the official Supabase JavaScript SDK for PostgreSQL RPCs and native fetch for Gemini. The server-only Resend SDK submits email. Next.js ImageResponse renders previews with local WOFF fonts.

The application is a modular monolith. `src/app/` owns routing and page composition, `src/components/` holds shared layout and UI, `src/lib/` holds reusable utilities, `public/` serves static assets and `tests/` contains automated checks. [ARCHITECTURE.md](ARCHITECTURE.md) maps feature directories and their boundaries.

## Assignment records

See [the build log](BUILD_LOG.md), [retrospective](RETRO.md), [customer interview requirements](CUSTOMER_CONVERSATIONS.md), [go-to-market plan](GTM.md), [economics](UNIT_ECONOMICS.md), [metrics](METRICS.md) and [landing copy](LANDING_COPY.md).
