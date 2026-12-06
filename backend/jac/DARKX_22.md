# DarkX 2.2 completion budget

## What failed in 2.1

The tool-free Stage A call returned HTTP 200 with 190 prompt tokens, 768 completion tokens, and a length finish reason. The provider took 2,740 ms and the browser took 2,847 ms. The former request and its response validator both used a 768-token ceiling. The recorded usage did not include a breakdown of reasoning and visible output, so the share spent on either is unknown.

## Current limits

| Provider path | Previous cap | Current cap |
| --- | ---: | ---: |
| General conversation, technical explanations and code | 768 | 1,536 |
| Portfolio and mixed tool selection | 768 | 768 |
| Portfolio fact selection | 768 | 768 |
| Mixed final answer | 768 | 1,536 |
| Legacy fact ranker | 256 | 256 |

The provider worker chooses each cap. Reasoning effort stays low and reasoning text is excluded. General instructions prefer one short, complete example and a brief explanation. The validator accepts a complete stop at the exact cap, rejects a length finish and rejects unclosed code fences. The larger routes accept up to 8,000 characters in model content and mixed explanatory prose up to 4,000 characters. Transport envelopes stay bounded at 64 KiB. The browser allows up to 24,000 UTF-16 code units for an assembled answer. These guards are independent of token count and can still reject an unusually long or malformed payload. The approved tool and canonical citation checks are unchanged.

## Token admission

The ranker still reserves request counts atomically in SQLite before egress. Every provider call also reserves tokens in the same transaction. It estimates input conservatively using one token per serialized UTF-8 byte plus 256 for message framing, then reserves the full selected completion cap. That estimate intentionally overestimates many prompts and can throttle a large tool payload before the provider would reject it. The ranker replaces the reservation with valid provider-reported prompt plus completion usage, even if a truncated answer is discarded. Missing, invalid or unavailable usage keeps the entire reservation. The completion count already includes any reasoning tokens reported as a subset.

DARKX_TOKENS_PER_MINUTE and DARKX_TOKENS_PER_DAY default to 7,200 combined tokens per rolling minute and 180,000 combined tokens per UTC day. Operators can lower either value for the approved account. The defaults are below Groq's published Free Plan limits of 8,000 and 200,000 for GPT-OSS 120B. The application does not observe consumption from other clients sharing the Groq organization. Each stage of a tool turn reserves separately. Existing request counters and cooldown are preserved. Attempts already present in an older database are conservatively charged 12,024 tokens each until their windows expire. The DarkX 2.2 live check used its own quota volume.

Private verification metrics include numeric prompt and completion usage, optional reasoning count, completion budget, estimated and charged tokens, stage, HTTP status, elapsed time and an allowlisted finish reason. An absent reasoning count means unknown. Prompts, answer bodies, credentials and reasoning traces are excluded. The UI explains truncation and offers the existing fallback without retrying.

## Live acceptance

**Passed on 3 December 2026** at revision `5d31941`. The owner-approved localhost evaluation used one real GPT-OSS 120B completion after explicit chat-sharing consent. The prompt was “Explain binary search using C++ with a simple code example.”

DarkX displayed a complete answer in **AI Agent Mode**, with no Jac tool calls or portfolio material. The response correctly explained sorted input, interval halving and logarithmic runtime. The browser rendered a complete Markdown code block, and **Copy Code** returned the displayed source. The copied program compiled as C++17 with warnings treated as errors and printed `Found at index 3`. The answer's closing sentence overstated the implementation's type support. The example accepts `std::vector<int>`.

| Measurement | Observed result |
| --- | --- |
| Provider, gateway and app HTTP status | 200 |
| Provider finish reason | `stop` |
| Configured completion cap and reasoning effort | 1,536 tokens · low |
| Provider usage | 192 prompt + 473 completion tokens, including 11 reasoning tokens |
| Persistent quota | 2,599 tokens reserved, reconciled to 665 |
| Gateway connection including TLS | 356 ms |
| Gateway upstream headers and total upstream time | 1,757 ms each |
| Total gateway request | 1,809 ms |
| Provider worker | 1,821 ms |
| Browser response and rendered answer | 1,940 ms and 1,958 ms |
| Sanitized failure category | None |

The evaluation stack was stopped, its quota volume retained and prior quota volumes preserved. This single run verifies the tool-free completion path. Contextual follow-ups, live Jac ownership retrieval and mixed technical and portfolio questions still need a separately approved evaluation. No public deployment was part of this test.

## Deadlines and future verification

The gateway read limit remains 5 seconds per provider leg, the ranker socket limit 5.5 seconds, Jac 6.2 seconds per leg and 12.5 seconds per turn, the AI edge 15 seconds, and the browser 16.5 seconds. The accepted 1.82-second worker response fits these deadlines. This run used 473 completion tokens. Latency near the 1,536-token cap remains unmeasured.

For a future live evaluation, follow the local activation procedure in [DARKX_2.md](DARKX_2.md) after separate owner approval. A contextual follow-up, a tool-assisted ownership question and a mixed question can use up to five completions in total. Keep a separate persistent quota, count failed requests against the cap and stop at the first blocking failure.

[Groq API reference](https://console.groq.com/docs/api-reference) · [Reasoning controls](https://console.groq.com/docs/reasoning) · [Free Plan limits](https://console.groq.com/docs/rate-limits) · [GPT-OSS 120B model card](https://console.groq.com/docs/model/openai/gpt-oss-120b)
