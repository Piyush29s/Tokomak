# Tokomak development

- Work in the root Next.js App Router project. Use npm and keep `package-lock.json` in sync. Add dependencies only for the requested phase.
- Keep TypeScript strict. Use `@/` for imports from `src/`, type-only imports for types and the existing Prettier and ESLint configuration.
- Keep pages and route handlers thin. Prefer Server Components. Put reusable primitives in `src/components/ui/`, site structure in `src/components/layout/` and shared utilities in `src/lib/`.
- Follow [ARCHITECTURE.md](ARCHITECTURE.md). Create feature directories when needed. Keep the optimizer deterministic and independent of Next.js, provider clients, persistence and LLM output. Validate untrusted input with Zod at the boundary.
- Keep secrets server-side. Document names and safe placeholders in `.env.example`. Never commit local environment files or generated output.
- Place Vitest tests in `tests/**/*.test.ts` or `tests/**/*.test.tsx`. After a clean checkout run `npm ci`. Before handoff run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Check visual changes with `npm run dev`.
- Keep build-log entries factual. Leave hours and personal reflections to the author. Do not start a later phase, push or deploy without a request.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
