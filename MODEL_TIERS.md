# Task-specific model tiers

Policy for catalogue **2026-12-21.1**, reviewed **2026-12-21**. These are engineering judgments about suitability for text workloads. A tier is a screening rule. It offers no performance, latency or equivalence guarantee.

**Release review, 2026-12-24.** The documentation tests compare all 114 task ratings and listed evidence links against the local catalogue. Engine invariants exercise all three user requirements. These checks establish consistency. No new benchmark runs or independent workload evaluations were performed.

## Method

1. Confirm the exact API identity and effective deployment from [pricing sources](PRICING_SOURCES.md). Check model documentation for relevant input, structured output, tool-use and context capabilities.
2. Prefer directly relevant evaluations of the same revision. Code execution and repository benchmarks inform coding. Tool and long-horizon tests inform agents. Extraction evaluations inform structured tasks. A long window alone says little about grounded answers.
3. Assign a separate rating for each task. Consider instruction following and multi-turn consistency for chat, schema fidelity and omission risk for extraction, coverage and factual fidelity for summaries, executable correctness for code, evidence use for RAG, and recovery and tool selection for agents. A missing specialized evaluation lowers confidence. With insufficient capability evidence even for a bounded trial, exclude that pairing.
4. Keep commercial position, cost and eligibility independent. For instance, the two DeepSeek deployments differ on agent evidence, and the smaller Flash revision has the higher agent rating. No price, parameter count or vendor tagline determines a rating.

| Tier            | Interpretation                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| F — Frontier    | Candidate for demanding work, supported by strong relevant evidence or a stated adjacent-task judgment. |
| S — Standard    | Reasonable starting point for routine production work with representative evaluation.                   |
| E — Economy     | Consider only for bounded, checkable tasks with tolerance for errors or a fallback.                     |
| U — Unsupported | Capability is missing or evidence is insufficient. Always exclude from recommendations.                 |

| User requirement    | Identifier      | Eligible tiers |
| ------------------- | --------------- | -------------- |
| Must stay frontier  | `frontier-only` | F              |
| Good enough is fine | `good-enough`   | F, S           |
| Cheapest that works | `cheapest`      | F, S, E        |

Apply the requirement to the requested task alone. A baseline can describe an existing workload even when the model would fail the recommendation filter. If no candidate qualifies, retain the baseline for review. Never silently relax a quality floor.

## Reading the evidence

Each model link in the matrix is the provider documentation for all six cells in that row. The matching model entry below names any additional evaluation and its scope. A tool-use score informs multi-step suitability. Structured output is evidence of a capability, without establishing classification accuracy. A documented feature, a benchmark result and the engineering choice of a cutoff are different claims. The letters are Tokomak judgments, including where a directly comparable evaluation is unavailable.

## Matrix

Extract includes classification. RAG includes question answering. Agent means multi-step workflows. Model names link to specifications. The basis column identifies the evidence used for the judgment below.

| Model                                                                                       | Chat | Extract | Summarise | Code | RAG | Agent | Basis                    |
| ------------------------------------------------------------------------------------------- | ---- | ------- | --------- | ---- | --- | ----- | ------------------------ |
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra)                | F    | S       | F         | F    | S   | F     | Evaluation + judgment    |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol)                    | S    | S       | S         | S    | S   | S     | Documentation + judgment |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra)                | S    | S       | S         | E    | S   | S     | Documentation + judgment |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)                      | E    | S       | E         | E    | E   | U     | Documentation + judgment |
| [Claude Fable 5.2](https://platform.claude.com/docs/en/models/overview)                     | F    | S       | S         | F    | F   | F     | Evaluation + judgment    |
| [Claude Opus 5.5](https://platform.claude.com/docs/en/models/overview)                      | S    | S       | S         | F    | S   | F     | Evaluation + judgment    |
| [Claude Sonnet 5.5](https://platform.claude.com/docs/en/models/overview)                    | S    | S       | S         | S    | S   | S     | Documentation + judgment |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview)                     | E    | S       | S         | E    | E   | E     | Documentation + judgment |
| [Gemini Carbon](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon)               | S    | F       | F         | F    | F   | F     | Evaluation + judgment    |
| [Gemini Neon](https://ai.google.dev/gemini-api/docs/models/gemini-4-neon)                   | S    | F       | S         | F    | S   | S     | Evaluation + judgment    |
| [Gemini Helium](https://ai.google.dev/gemini-api/docs/models/gemini-helium)                 | S    | S       | S         | E    | S   | E     | Documentation + judgment |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) | E    | S       | E         | U    | E   | E     | Documentation + judgment |
| [Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0)                         | S    | S       | S         | S    | S   | S     | Evaluation + judgment    |
| [Mistral Small 4](https://docs.mistral.ai/models/mistral-small-4-0-26-03)                   | S    | S       | S         | S    | S   | E     | Documentation + judgment |
| [Ministral 3 3B](https://docs.mistral.ai/models/ministral-3-3b-25-12)                       | E    | S       | E         | U    | E   | U     | Documentation + judgment |
| [DeepSeek V4 Pro 0813](https://api-docs.deepseek.com/api/list-models/)                      | S    | S       | S         | S    | S   | E     | Documentation + judgment |
| [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/api/list-models/)                  | S    | S       | S         | S    | S   | S     | Evaluation + judgment    |
| [GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b)                     | S    | S       | S         | S    | S   | S     | Evaluation + judgment    |
| [GPT-OSS 20B](https://console.groq.com/docs/model/openai/gpt-oss-20b)                       | E    | S       | S         | E    | E   | E     | Evaluation + judgment    |

## Evidence and judgment by model

Provider evaluations use different prompts, tools, effort settings and scoring. Evaluation evidence applies only to the named tasks. Other cells are engineering judgments. No Tokomak benchmarks have been run.

### OpenAI

- [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/) — Terminal-Bench 4.1 and code migration support coding and tool use. Chat and synthesis are judgment calls from complex instruction following and cross-document work.
- [GPT-6.2 Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/) — Responses tools and delegation support multi-step use. No transfer of the Astra results to Sol.
- [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) — Drafting, matching and screen interaction support text and bounded workflows. Limited direct code evidence.
- [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) — Focused schema-based tasks fit. Tool calling depends on endpoint and reasoning settings. Exclude unsupervised multi-step recommendations.

### Anthropic

- [Claude Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2) — FrontierCode 2.0 and FrontierSWE v2 support complex coding. WANDR informs retrieval. Chat is a judgment from sustained instruction following.
- [Claude Opus 5.5](https://www.anthropic.com/claude-opus-5-5) — Terminal-Bench 4.0 and FrontierCode support the code and agent ratings. Different test versions prevent direct ranking against Fable.
- [Claude Sonnet 5.5](https://www.anthropic.com/claude-sonnet-5-5) — Tool use and adaptive reasoning suit general workflows. No task-specific parity assumption with Opus.
- [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview) — Classification, extraction and routing are documented uses. Restrict broader reasoning to simple, reviewed tasks.

### Google Gemini

- [Gemini Carbon](https://deepmind.google/models/model-cards/gemini-4-carbon/) — SWE-sweep, Terminal-Bench and GraphWalks plus the curation study inform code, agents and extraction. Synthesis and grounded QA extrapolate from long-context work.
- [Gemini Neon](https://deepmind.google/models/model-cards/gemini-4-neon/) — FrontierCode 2.0 and the curation study support code and extraction. Scientific curation is narrower than general autonomy.
- [Gemini Helium](https://ai.google.dev/gemini-api/docs/models/gemini-helium) — Parallel subagent support fits bounded steps. Avoid extrapolating to difficult code or independent long-running plans.
- [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) — Document parsing and simple extraction are direct fits. Limited evidence for code synthesis. Only consider bounded subagent tasks.

### Mistral AI

- [Mistral Large 4](https://mistral.ai/news/mistral-large-4-oss/) — Terminal-Bench 4.0 supports coding and tool use. Document Q&A and structured output support grounded text work.
- [Mistral Small 4](https://mistral.ai/news/mistral-small-4/) — Hybrid reasoning and coding, function calls and document Q&A support general workloads. Use simpler tool sequences.
- [Ministral 3 3B](https://docs.mistral.ai/models/ministral-3-3b-25-12) — Structured output and document Q&A support narrow tasks. Function calling alone gives insufficient evidence for extended autonomous work or code.

### DeepSeek

- [DeepSeek V4 Pro 0813](https://api-docs.deepseek.com/news/news260813/) — JSON, tool calls, reasoning and completion modes support structured tasks and coding. Long-horizon confidence is lower for this revision.
- [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/news/news261214/) — DeepSWE v1.1 and Terminal-Bench 4.1 support coding and multi-step use on the 1214 revision. Recheck after alias changes.

### Groq

- [GPT-OSS 120B](https://openai.com/index/introducing-gpt-oss/) — Codeforces and Tau-Bench give evidence for coding and tool use. Groq also documents schema mode. Serving configuration can differ.
- [GPT-OSS 20B](https://openai.com/index/introducing-gpt-oss/) — Published function-calling evaluations and hosted schema mode support bounded extraction. Validate longer plans and code independently.

## Limits and validation before switching

The [DeepMind scientific curation study](https://deepmind.google/blog/scientific-data-curation-citation-verification-with-google-antigravity/) measures structured extraction inside an agent harness. It is adjacent evidence for classification, not a general classification test. Similarly, search benchmarks do not measure retrieval quality for a customer's index. The frontier chat and summarisation cells extrapolate from complex instruction following and document work. They have lower confidence than directly evaluated coding tasks.

Before changing a deployment, compare both models on the same held-out workload and example failures. Measure schema validity and per-class precision and recall, unsupported statements and omissions, executable tests, citation correctness, or tool completion and recovery as appropriate. Include human review for chat and summaries. Reassess thresholds, provider aliases and prompts on each catalogue revision. Do not compare raw scores across different benchmark versions.
