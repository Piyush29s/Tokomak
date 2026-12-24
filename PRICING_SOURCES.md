# Pricing sources

Version **2026-12-21.1** · Verified **2026-12-21** · USD per **1,000,000 tokens** unless marked otherwise.

[Catalogue](src/data/catalogue.ts) is the application source of truth. These tables record the published paid text-token tariffs reviewed on the date above. Model names link to official specifications. Each provider's links apply to every row in that section. Availability means publicly listed for the stated API, subject to account, location and quota restrictions. No authenticated calls were made.

**Release review, 2026-12-24.** Compared standard text rates with the linked provider pages across all six providers. No catalogue price was changed. This review did not repeat every cache, batch or account eligibility check. The version and verification date above still identify the original snapshot. Check current access and effective dates before enabling billing.

- **In / Out** are standard input and generated output. Count billable reasoning tokens in output where required. **Read** is cached input. It is a single charge.
- **Writes** are replacement input rates for the listed lifetimes. **Base** means the ordinary applicable input rate with no separate write premium. The four batch columns mirror these fields. A separate explicit storage charge can still apply.
- **—** means no published usable rate. **Unknown** excludes an unverified combination. **Blocked** means the provider explicitly excludes stacking. None means a zero price. A repeated prefix is an opportunity, never proof of a hit.
- No free quotas, introductory offers, priority or flex tiers, negotiated terms, regional surcharges, third-party resale, non-text modalities, taxes or separate tool fees. Refresh against official links during submission week and bump the version for any change.

## OpenAI

Verified 2026-12-21 · [Pricing](https://developers.openai.com/api/docs/pricing) · [Caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Batch](https://developers.openai.com/api/docs/guides/batch)

Use the standard and Batch tables for text. Each threshold covers the **whole request**, including cached input when determining length. At exactly 272,000 input tokens the short row still applies. Above it, use long rates for every input, output, read and write. Batch has its own complete cache schedule. The completion window is 24 hours.

Caching needs an identical prefix of at least 1,024 tokens excluding hidden system content. The write pairs below are **30 minutes / 12 hours**. Use the Responses API for extended retention. Implicit placement can create writes on a miss. The standard input column covers uncached tokens outside such writes. All four models have a 1,050,000-token shared window and 128,000 output cap. Astra and Sol also specify a 922,000 input cap. No separate cap was verified for Terra or Luna.

- GPT-6.3 Astra (≤ 272k): input $8 / output $40 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $10 / $20 / read $0.4 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6.3 Astra (> 272k): input $16 / output $60 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $20 / $40 / read $0.8 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6.2 Sol (≤ 272k): input $2 / output $10 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $2.5 / $5 / read $0.1 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6.2 Sol (> 272k): input $4 / output $15 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $5 / $10 / read $0.2 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6.1 Terra (≤ 272k): input $1 / output $5 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $1.25 / $2.5 / read $0.05 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6.1 Terra (> 272k): input $2 / output $7.5 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $2.5 / $5 / read $0.1 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6 Luna (≤ 272k): input $0.1 / output $0.5 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $0.125 / $0.25 / read $0.01 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
- GPT-6 Luna (> 272k): input $0.2 / output $0.75 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $0.25 / $0.5 / read $0.02 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-21

| Model                                                                        | Official ID     | Band   |  In |  Out | Read | Writes       | Batch in | Batch out | Batch read | Batch writes   |
| ---------------------------------------------------------------------------- | --------------- | ------ | --: | ---: | ---: | ------------ | -------: | --------: | ---------: | -------------- |
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | `gpt-6.3-astra` | ≤ 272k |   8 |   40 |  0.4 | 10 / 20      |        4 |        20 |        0.2 | 5 / 10         |
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | `gpt-6.3-astra` | > 272k |  16 |   60 |  0.8 | 20 / 40      |        8 |        30 |        0.4 | 10 / 20        |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol)     | `gpt-6.2-sol`   | ≤ 272k |   2 |   10 |  0.1 | 2.5 / 5      |        1 |         5 |       0.05 | 1.25 / 2.5     |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol)     | `gpt-6.2-sol`   | > 272k |   4 |   15 |  0.2 | 5 / 10       |        2 |       7.5 |        0.1 | 2.5 / 5        |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | `gpt-6.1-terra` | ≤ 272k |   1 |    5 | 0.05 | 1.25 / 2.5   |      0.5 |       2.5 |      0.025 | 0.625 / 1.25   |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | `gpt-6.1-terra` | > 272k |   2 |  7.5 |  0.1 | 2.5 / 5      |        1 |      3.75 |       0.05 | 1.25 / 2.5     |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)       | `gpt-6-luna`    | ≤ 272k | 0.1 |  0.5 | 0.01 | 0.125 / 0.25 |     0.05 |      0.25 |      0.005 | 0.0625 / 0.125 |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)       | `gpt-6-luna`    | > 272k | 0.2 | 0.75 | 0.02 | 0.25 / 0.5   |      0.1 |     0.375 |       0.01 | 0.125 / 0.25   |

## Anthropic

Verified 2026-12-21 · [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing)

Direct Claude API, global inference. The [model overview](https://platform.claude.com/docs/en/models/overview) lists 1M shared context and 128K output. Tokomak uses decimal limits for these labels. For Haiku the full prompt, including reads and writes, determines one rate for the whole request. The lower row by price includes exactly 100,000 input tokens. Other listed Claude models keep their base rates throughout the window.

Match a prefix of at least 512 tokens using automatic caching or explicit cache controls. Write pairs are **5 minutes / 1 hour**. Reads include refreshes. Anthropic explicitly allows cache modifiers to stack with the 50% batch discount. Batch read and write amounts below normalize that documented rule. Use Message Batches for independent requests. Unfinished requests expire after 24 hours. Excludes fast mode and US-only inference.

- Claude Fable 5.2: input $8 / output $40 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
  - Prompt caching: write $10 / $16 / read $0.2 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
  - Prompt caching: write $5 / $8 / read $0.2 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
  - Prompt caching: write $2.5 / $4 / read $0.1 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
- Claude Haiku 5.5 (≤ 100k): input $0.1 / output $0.5 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
  - Prompt caching: write $0.125 / $0.2 / read $0.01 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
- Claude Haiku 5.5 (> 100k): input $0.5 / output $2.5 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21
  - Prompt caching: write $0.625 / $1 / read $0.05 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-21

| Model                                                                    | Official ID         | Band   |  In | Out | Read | Writes      | Batch in | Batch out | Batch read | Batch writes |
| ------------------------------------------------------------------------ | ------------------- | ------ | --: | --: | ---: | ----------- | -------: | --------: | ---------: | ------------ |
| [Claude Fable 5.2](https://platform.claude.com/docs/en/models/overview)  | `claude-fable-5-2`  | All    |   8 |  40 |  0.2 | 10 / 16     |        4 |        20 |        0.1 | 5 / 8        |
| [Claude Opus 5.5](https://platform.claude.com/docs/en/models/overview)   | `claude-opus-5-5`   | All    |   4 |  20 |  0.2 | 5 / 8       |        2 |        10 |        0.1 | 2.5 / 4      |
| [Claude Sonnet 5.5](https://platform.claude.com/docs/en/models/overview) | `claude-sonnet-5-5` | All    |   2 |  10 |  0.1 | 2.5 / 4     |        1 |         5 |       0.05 | 1.25 / 2     |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview)  | `claude-haiku-5-5`  | ≤ 100k | 0.1 | 0.5 | 0.01 | 0.125 / 0.2 |     0.05 |      0.25 |      0.005 | 0.0625 / 0.1 |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview)  | `claude-haiku-5-5`  | > 100k | 0.5 | 2.5 | 0.05 | 0.625 / 1   |     0.25 |      1.25 |      0.025 | 0.3125 / 0.5 |

## Google Gemini

Verified 2026-12-21 · [Pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Caching](https://ai.google.dev/gemini-api/docs/caching) · [Batch](https://ai.google.dev/gemini-api/docs/batch-api)

Paid Gemini Developer API text rates, including thinking in output. Batch is asynchronous with a 24-hour target, not a guaranteed deadline. Batch cache reads come from the separate batch tables. Gemini 4 uses implicit caching with an identical prefix of at least 4,096 tokens. The current implicit write has no premium or storage charge. **Recheck before 2027-01-12** when Google says Gemini 4 write pricing will change. Do not apply the announced prices to this snapshot.

Carbon, Neon and Helium use a shared 1,048,576-token window. The default output allowance is 65,536 tokens. Reaching the full window requires an appropriate long-output configuration and space for input. Flash-Lite lists 1,048,576 input and 65,536 output separately. Its pricing table lists **1 USD per million stored tokens per hour** for explicit storage on both tiers. Keep storage separate from reads. No reliable Flash-Lite prefix minimum was found in the current caching table. Confirm eligibility before projecting hits. The catalogue omits Hydrogen because its rates match Helium and it adds no missing product tier.

- Gemini Carbon: input $4 / output $20 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $4 (base) / read $0.2 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
- Gemini Neon: input $3 / output $15 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $3 (base) / read $0.15 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $1.5 (base) / read $0.075 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21
  - Prompt caching: write $0.3 (base) / read $0.03 per 1M tokens — <https://ai.google.dev/gemini-api/docs/pricing> — checked 2026-12-21

| Model                                                                                       | Official ID             | Band |  In | Out |  Read | Writes | Batch in | Batch out | Batch read | Batch writes |
| ------------------------------------------------------------------------------------------- | ----------------------- | ---- | --: | --: | ----: | ------ | -------: | --------: | ---------: | ------------ |
| [Gemini Carbon](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon)               | `gemini-4-carbon`       | All  |   4 |  20 |   0.2 | Base   |        2 |        10 |        0.1 | Base         |
| [Gemini Neon](https://ai.google.dev/gemini-api/docs/models/gemini-4-neon)                   | `gemini-4-neon`         | All  |   3 |  15 |  0.15 | Base   |      1.5 |       7.5 |      0.075 | Base         |
| [Gemini Helium](https://ai.google.dev/gemini-api/docs/models/gemini-helium)                 | `gemini-helium`         | All  | 1.5 | 7.5 | 0.075 | Base   |     0.75 |      3.75 |     0.0375 | Base         |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) | `gemini-3.5-flash-lite` | All  | 0.3 | 2.5 |  0.03 | Base   |     0.15 |      1.25 |      0.015 | Base         |

## Mistral AI

Verified 2026-12-21 · [Pricing](https://docs.mistral.ai/inference/pricing) · [Caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) · [Batch](https://docs.mistral.ai/inference/batch-processing)

Use the USD generalist API table and GA model cards, global endpoint. The [marketing FAQ](https://mistral.ai/pricing/) gives a different generic Large example. The model-specific Large 4 table and card agree and take precedence. Mistral 5 Flash and Nano were still [preview releases](https://mistral.ai/news/mistral-5/) at verification. The [reasoning guide](https://docs.mistral.ai/inference/conversations/reasoning) confirms the pinned Large and Small identifiers.

The cache guide describes a default discount, but the pricing table explicitly shows a dash for Small 4 and Ministral 3B. No cached rate is used for either. Large 4 uses complete 64-token blocks with a shared prefix. A stable `prompt_cache_key` can improve routing. Batch rates normalize the documented 50% reduction. The [FAQ](https://docs.mistral.ai/resources/faq) covers model eligibility and a configurable timeout with a 24-hour default. No verified combined cache rate was found. Context labels 1M and 256K are interpreted conservatively as 1,000,000 and 256,000 tokens. Separate maximum outputs were not published on these cards.

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-21
  - Prompt caching: write $0.7 (base) / read $0.07 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-21
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-21
- Ministral 3 3B: input $0.1 / output $0.1 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-21

| Model                                                                     | Official ID          | Band |   In | Out | Read | Writes | Batch in | Batch out | Batch read | Batch writes |
| ------------------------------------------------------------------------- | -------------------- | ---- | ---: | --: | ---: | ------ | -------: | --------: | ---------: | ------------ |
| [Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0)       | `mistral-large-4-0`  | All  |  0.7 | 2.1 | 0.07 | Base   |     0.35 |      1.05 |    Unknown | —            |
| [Mistral Small 4](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | `mistral-small-2603` | All  | 0.15 | 0.6 |    — | —      |    0.075 |       0.3 |          — | —            |
| [Ministral 3 3B](https://docs.mistral.ai/models/ministral-3-3b-25-12)     | `ministral-3b-2512`  | All  |  0.1 | 0.1 |    — | —      |     0.05 |      0.05 |          — | —            |

## DeepSeek

Verified 2026-12-21 · [Pricing](https://api-docs.deepseek.com/quick_start/pricing/) · [Caching](https://api-docs.deepseek.com/guides/kv_cache/)

The direct API offers two distinct priced generalist IDs. Older Flash aliases resolve to the current backend and do not constitute a third tier. The displayed revisions are V4-Pro-0813 and V4.1-Flash-1214. [Model metadata](https://api-docs.deepseek.com/api/list-models/) gives a 1,048,576-token shared window and 393,216 output cap.

Input means a cache miss. Reads are automatic and require matching a full persisted prefix unit. A fixed minimum was not verified. Both time bands are regular published prices. Peak applies Monday through Friday at 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays. All remaining time is off-peak. Without traffic timing, keep both rates and request a workload assumption. The price sheet gives no direct batch rate.

- DeepSeek V4 Pro 0813 (Peak): input $1.32 / output $3.96 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
  - Prompt caching: write $1.32 (base) / read $0.044 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
- DeepSeek V4 Pro 0813 (Off-peak): input $0.66 / output $1.98 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
  - Prompt caching: write $0.66 (base) / read $0.022 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
- DeepSeek V4.1 Flash 1214 (Peak): input $0.3 / output $1.2 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
  - Prompt caching: write $0.3 (base) / read $0.006 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
- DeepSeek V4.1 Flash 1214 (Off-peak): input $0.15 / output $0.6 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21
  - Prompt caching: write $0.15 (base) / read $0.003 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-21

| Model                                                                      | Official ID       | Band     |   In |  Out |  Read | Writes | Batch in | Batch out | Batch read | Batch writes |
| -------------------------------------------------------------------------- | ----------------- | -------- | ---: | ---: | ----: | ------ | -------: | --------: | ---------: | ------------ |
| [DeepSeek V4 Pro 0813](https://api-docs.deepseek.com/api/list-models/)     | `deepseek-v4-pro` | Peak     | 1.32 | 3.96 | 0.044 | Base   |        — |         — |          — | —            |
| [DeepSeek V4 Pro 0813](https://api-docs.deepseek.com/api/list-models/)     | `deepseek-v4-pro` | Off-peak | 0.66 | 1.98 | 0.022 | Base   |        — |         — |          — | —            |
| [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/api/list-models/) | `deepseek-flash`  | Peak     |  0.3 |  1.2 | 0.006 | Base   |        — |         — |          — | —            |
| [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/api/list-models/) | `deepseek-flash`  | Off-peak | 0.15 |  0.6 | 0.003 | Base   |        — |         — |          — | —            |

## Groq

Verified 2026-12-21 · [Pricing](https://console.groq.com/docs/models) · [Caching](https://console.groq.com/docs/prompt-caching) · [Batch](https://console.groq.com/docs/batch)

The [production list](https://console.groq.com/docs/models) prices two general-purpose GPT-OSS deployments. Enterprise Llama pricing is by quotation. Preview, safety-only and speech models do not fill the missing middle tier. Both GPT-OSS models have a 131,072-token context and 65,536 completion cap.

Automatic exact-prefix matching requires between 128 and 1,024 tokens depending on model. The guide does not attribute a specific floor to these IDs. The linked model pages display rounded cache rates. We use those values instead of computing extra decimal places from the guide's general half-price description. The Batch API explicitly lists both IDs and a 50% reduction on synchronous rates. The table preserves the precision of that rule. Choose a 24-hour window for eligible work. Longer windows extend to seven days. Batch excludes cache discounts.

- GPT-OSS 120B: input $0.33 / output $0.71 per 1M tokens — <https://console.groq.com/docs/models> — checked 2026-12-21
  - Prompt caching: write $0.33 (base) / read $0.17 per 1M tokens — <https://console.groq.com/docs/models> — checked 2026-12-21
- GPT-OSS 20B: input $0.17 / output $0.36 per 1M tokens — <https://console.groq.com/docs/models> — checked 2026-12-21
  - Prompt caching: write $0.17 (base) / read $0.09 per 1M tokens — <https://console.groq.com/docs/models> — checked 2026-12-21

| Model                                                                   | Official ID           | Band |   In |  Out | Read | Writes | Batch in | Batch out | Batch read | Batch writes |
| ----------------------------------------------------------------------- | --------------------- | ---- | ---: | ---: | ---: | ------ | -------: | --------: | ---------: | ------------ |
| [GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) | `openai/gpt-oss-120b` | All  | 0.33 | 0.71 | 0.17 | Base   |    0.165 |     0.355 |    Blocked | —            |
| [GPT-OSS 20B](https://console.groq.com/docs/model/openai/gpt-oss-20b)   | `openai/gpt-oss-20b`  | All  | 0.17 | 0.36 | 0.09 | Base   |    0.085 |      0.18 |    Blocked | —            |
