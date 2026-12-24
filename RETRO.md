# Retrospective

## 1. The hardest bug

The most frustrating part of the week was getting the plain-English input working again. I’d already seen it work on Vercel. Then it stopped. I tried several things in succession, which made it hard to tell afterwards which change had helped.

One concrete problem during setup was the database target. I ran `npx supabase db push` and got a connection refused error on `127.0.0.1:54322`. I was trying to update the hosted project, but the command was looking for Postgres on my laptop. The useful detail was the address in the error. The CLI needed `--remote` to target the linked project.

That explains the failed migration command. I can’t pin the whole intake outage on it. Tokomak can also decline a request before it reaches Gemini if it can’t reserve the cost.

The final check followed one description all the way through. It came back as two editable workloads, the form caught seven missing fields, and Supabase recorded one settled charge. Next time I’d keep the first failing response and change one setting at a time.

## 2. Moving from Upstash to Supabase

I started with Upstash Redis for rate limits and the daily Gemini budget. At that point I needed a way for two requests hitting different Vercel instances to see the same remaining balance. A counter inside the application wouldn’t do that.

Once I added saved reports and leads, I was already running PostgreSQL through Supabase. Keeping Redis meant managing a second service for a problem I could solve in a database transaction. I moved the counters and reservations into Postgres.

The part of that decision that matters most is what happens during the switch. If the old deployment still accepts paid requests against Redis while the new one starts with an empty Postgres ledger, each can think it has the full day’s allowance. That’s why the deployment instructions cover the old key and outstanding requests.

There’s a downside. If Supabase goes down, I lose both report sharing and AI intake at once. The manual calculator still runs in the browser. For a tool someone might open just once to check a bill, that’s a trade-off I’m comfortable with.

## 3. Getting better results from the intake prompt

I kept trying different ways of describing the same workload. One small example from the [intake tests](tests/intake/extraction.test.ts) shows why changing the wording alone wasn’t enough.

> GPT-class ticket classification 700/week

The early validation code rejected the slash after `700`. The number was correct, but the check that was supposed to protect it was too strict. I added the shorthand to the prompt and changed the validator to accept the slash. The model should return the original count of 700 and a separate weekly period. Tokomak calculates 3,000 requests for a 30-day month and marks that figure as an estimate.

There’s another detail in that example. “GPT-class” tells me very little about what the person is actually paying. Picking a specific model would make the form look more complete and could throw off every number in the report.

In the [live check](PROMPTS.md), the weekly count came through correctly and the model stayed blank for review. That’s the kind of improvement I was looking for when I repeated the prompts.

## 4. How I used AI while coding

Working with Codex was fairly hassle-free. I could spend more time deciding things like whether a request could qualify for both caching and batch pricing, and less time chasing small form bugs. I used it throughout the build, including for TypeScript code, tests, browser checks and editing this write-up. Gemini 3.5 Flash-Lite has a separate job inside Tokomak. It reads the workload description.

One mistake in the AI-assisted code was easy to miss. A new workload starts with 0% delayable traffic. The same default was applied when restoring a saved draft. If someone deleted the percentage because they didn’t know it yet, refreshing the page quietly put zero back.

The browser audit caught it. The fix in `8bd8620` limits that default to genuinely new rows. There’s now a test for clearing the field and restoring the draft.

That’s a good example of where I need to be precise with a coding tool. Both values pass through a small piece of form code, but only one of them means the user has actually ruled out batching.

## 5. Self-assessment

**Discipline — 9/10.** I split the project into stages and kept checking each one against the brief, although I should have kept up with the daily log and spread my commits across more than three dates.

**Code quality — 7/10.** I can follow a price from the catalogue through the calculation to the report, but following a failed intake request through configuration, reservations and provider errors takes more digging than I’d like.

**Design sense — 8/10.** I like that someone can read the monthly cost and savings before opening a single chart, though the expanded workload details still ask a lot of a reader on a phone.

**Problem-solving — 8.5/10.** I got the intake flow working again and checked it against a real request, but I’d have a much better explanation of the outage if I’d isolated each change.

**Product thinking — 9/10.** I gave people the estimate before asking for an email and kept the calculator usable when AI fails, because someone checking a surprise bill already has enough friction.
