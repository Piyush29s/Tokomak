# Tokomak build log

The brief arrived on December 18. This log covers the following six days, in IST. I reconstructed it from the original daily notes, Git history, project files and browser checks. I didn’t keep a timesheet. Where I could verify a stretch of activity, I’ve included its elapsed time. That interval can include breaks and automated runs. A gap in the records doesn’t establish a day off.

## Day 1 — 2026-12-19

**Hours worked:** Not recorded.

**Shipped today:** No dated deliverable. The first project files I can trace are from December 21.

**Learned:** No entry for this date.

**Stuck on:** No blocker recorded.

**Tomorrow:** No plan recorded.

## Day 2 — 2026-12-20

**Hours worked:** Not recorded.

**Shipped today:** My copy of the assignment brief dates from 00:42. That’s the only project record I have for this day.

**Learned:** Two requirements in the brief shaped the first build. Someone had to be able to calculate a bill with AI switched off, and they had to see the result before being asked for an email address.

**Stuck on:** No blocker recorded.

**Tomorrow:** The first implementation milestone was a working manual calculator. The repository history starts the following afternoon.

## Day 3 — 2026-12-21

**Hours worked:** About 3 hours 2 minutes elapsed from Git initialization at 15:37 to the dashboard commit at 18:39.

**Shipped today:** I got from an empty Next.js project to a report I could use. I set up TypeScript, tests and CI (`80f6276`), documented prices and task ratings for 19 models across six providers (`fd7311b`), then built the [cost engine](src/features/optimizer) (`7586350`). The last two commits added the manual editor (`01cdbf4`) and [results dashboard](src/features/results) (`fadffd6`). I could enter a support chatbot and a nightly job, refresh the page without losing either one, and compare their costs separately. I checked the figures against the engine and tried five screen widths from 360 to 1440 pixels.

**Learned:** The easiest way to overstate savings was to add up individually correct numbers. In one [test](tests/optimizer/scenarios.test.ts), a model switch takes a $12 bill to $7. Any cache savings calculated on the original $12 workload are now irrelevant. Pricing the new model’s batch traffic takes the bill to $4.80, then caching brings it to $3.76875. The report shows the fictional Meterline discount separately.

**Stuck on:** Groq published cache prices for the two GPT-OSS models, but I couldn’t verify which minimum prefix length applied to each one. I kept the [published rates](PRICING_SOURCES.md#groq) and left the savings out when eligibility was uncertain.

**Tomorrow:** The next problem was how to handle someone typing “GPT-class” when the calculator needs an exact model to look up a price.

## Day 4 — 2026-12-22

**Hours worked:** Not recorded.

**Shipped today:** No change is recorded for December 22. The last saved version was Monday’s manual dashboard. The next commit added plain-English intake on December 23.

**Learned:** No separate entry for this date.

**Stuck on:** No blocker recorded.

**Tomorrow:** The next recorded task was to let people correct an extracted workload in the same form they used for manual entry.

## Day 5 — 2026-12-23

**Hours worked:** About 1 hour 34 minutes elapsed from the first intake files at 22:23 to a browser check at 23:57.

**Shipped today:** I connected Gemini to the workload editor. Users could see which values were inferred, correct them and choose whether to append or replace existing workloads. I checked the review flow with sample responses, tried the manual fallback with AI disabled and tested the Upstash spending controls in a local Redis emulator. I committed intake at 23:23 (`279e1c9`). Later that evening I started the Supabase work for reports, leads and spending limits. The [original notes](https://github.com/Piyush29s/Tokomak/blob/a247f9e/BUILD_LOG.md) record the local PostgreSQL tests under December 23. The code was committed the following afternoon.

**Learned:** I kept rephrasing the same request to see what the model would fill in. “Nightly” tells me when a job runs. It doesn’t mean every request can wait another 24 hours. Leaving that field blank lets the person who owns the job decide.

**Stuck on:** The validator rejected `700/week` because of the slash after the number. I put that shorthand in the [prompt](PROMPTS.md) and adjusted the number check. The [regression test](tests/intake/extraction.test.ts) verifies the conversion to 3,000 requests in a 30-day month and rejects two guessed 100% shares.

**Tomorrow:** Finish the database setup instructions and open a saved report in a fresh browser session. Check that the figures survive and the contact details stay out.

## Day 6 — 2026-12-24

**Hours worked:** About 3 hours 41 minutes elapsed from the first commit at 16:01 to documentation edits at 19:42. I returned to the log after 22:00. I didn’t time the recording or the later edits.

**Shipped today:** I moved rate limits and the Gemini budget from Upstash to Supabase (`a247f9e`). I added public reports, preview images, interest forms and the Resend integration (`9b39a7f`), then fixed draft restoration and tightened spending and report access checks (`8bd8620`). I finished the demo recording and prepared the submission documents.

I opened the [deployed demo](https://tokomak-seven.vercel.app/report/4c0b89c1-ba69-4c00-a857-3a94b2291d9c) in a fresh browser session. All four headline figures matched, including $2,464.76 in estimated monthly savings on the sample traffic. Both test interest forms saved successfully. All 229 tests passed, including seven on local PostgreSQL. Mobile Lighthouse performance scored 95 on the home page, 95 on the optimizer and 93 on the public report.

**Learned:** I cleared the percentage of requests that could wait, refreshed the page and got zero back. That looked harmless until I thought about what the calculator would do with it. A blank means I still need to check. A zero rules out batching. The [fix](tests/builder.test.ts) keeps zero as the starting value for a new workload and preserves a blank when restoring a draft.

**Stuck on:** Plain-English intake stopped working after I’d already seen it work on Vercel. I tried several fixes and didn’t isolate a single cause. One setup problem I could explain was the Supabase CLI connecting to `127.0.0.1:54322`. I needed `--remote` to target the linked project. The final [live extraction](docs/screenshots/intake-review.png) returned two workloads and flagged seven missing fields. I filled them in, generated the report and verified one settled charge in Supabase.

**Tomorrow:** The six-day build ends tonight. The first follow-up would be to verify delivery to an authorized inbox once I have a sending domain. The email tests used simulated provider responses.
