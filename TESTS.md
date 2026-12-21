# Tests

Use Node.js 22.16 or a newer 22.x release. Run `npm ci` on a fresh checkout. The suite runs locally in Vitest's Node environment using the same `@/` alias as the application. Fixtures are deterministic. No API keys, database, browser, live pricing calls or development server are required.

```sh
npm test
npm run test:watch
```

For a single file, use `npm exec vitest run tests/catalogue.test.ts` or the corresponding path below.

## Coverage

| Test file                                            | Checks                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [workload.test.ts](tests/workload.test.ts)           | Accepts complete rows, optional names, zero counts and decimal percentages. Rejects unknown providers and model IDs, mismatches, invalid task and quality IDs, negative or fractional counts, numeric strings, non-finite inputs, invalid percentages, long or blank names, invalid IDs, oversized values and unknown keys. |
| Same file, context and lists                         | Checks exact input and output caps, separate and shared context budgets and combined limits with unknown output caps. Accepts mixed providers, rejects empty or oversized lists, and reports the offending duplicate ID.                                                                                                    |
| Same file, intake                                    | Projects a complete reviewed draft into the manual schema. Preserves missing and unresolved fields. Rejects unknown identifiers, mismatched providers, invalid counts and context, missing reasons, contradictory provenance, assumptions without mandatory confirmation, duplicate lines and oversized UTF-8 payloads.     |
| [catalogue.test.ts](tests/catalogue.test.ts)         | Validates the snapshot and every rate card, immutable records, minimum model count, provider coverage, six task ratings, provider references, dates and source consistency. Injects duplicate IDs, orphaned models, missing quality entries, bad links, invalid rates and inconsistent cache options.                       |
| Same file, access and policies                       | Exercises provider and model lookup, unknown IDs, prompt and peak schedules, write lifetimes, unavailable cache and batch, excluded or unverified combinations, task support and all three quality floors.                                                                                                                  |
| [documentation.test.ts](tests/documentation.test.ts) | Compares the pricing table to each model ID, rate band, standard and batch rate, read, write and storage price. Checks snapshot dates, versions, provider references, model links, evidence links and every cell in the quality matrix.                                                                                     |
| [utils.test.ts](tests/utils.test.ts)                 | Existing Phase 1 regression test for class composition and Tailwind overrides.                                                                                                                                                                                                                                              |

## Updating the catalogue

Review the official pages linked from [pricing sources](PRICING_SOURCES.md). Update the TypeScript snapshot and both reference documents together. Keep the model links in the first table column and the task columns in schema order. The documentation tests check agreement with local records. They cannot detect a changed external price, expired link, revised alias or a provider-side access restriction. Reverify manually during submission week.

Before handoff run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. For a shell smoke check, run `npm run dev` and confirm the home route, header, footer, `/icon.svg` and `/torus.svg` still load.
