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

DARKX_TOKENS_PER_MINUTE and DARKX_TOKENS_PER_DAY default to 7,200 combined tokens per rolling minute and 180,000 combined tokens per UTC day. Operators can lower either value for the approved account. The defaults are below Groq's published Free Plan limits of 8,000 and 200,000 for GPT-OSS 120B. The application does not observe consumption from other clients sharing the Groq organization. Each stage of a tool turn reserves separately. Existing request counters and cooldown are preserved. Attempts already present in an older database are conservatively charged 12,024 tokens each until their windows expire. The previous acceptance database was not opened or migrated for this offline task.

Private verification metrics include numeric prompt and completion usage, optional reasoning count, completion budget, estimated and charged tokens, stage, HTTP status, elapsed time and an allowlisted finish reason. An absent reasoning count means unknown. Prompts, answer bodies, credentials and reasoning traces are excluded. The UI explains truncation and offers the existing fallback without retrying.

## Deadlines and separate live acceptance

The gateway read limit remains 5 seconds per provider leg, the ranker socket limit 5.5 seconds, Jac 6.2 seconds per leg and 12.5 seconds per turn, the AI edge 15 seconds, and the browser 16.5 seconds. At Groq's published approximate 500 tokens per second, producing another 768 tokens could add about 1.5 seconds at that rate. Queueing, network transit and variable generation speed reduce the remaining margin. The single 2.74-second observation cannot establish whether the 1,536-token path consistently fits the current deadline. Graph and Contact limits are unchanged.

Perform a minimal separate localhost test only after owner approval for **one new live attempt**. Use the procedure in [DARKX_2.md](DARKX_2.md) with a separate persistent quota. Ask the same binary-search C++ question once. Require AI Agent Mode, one tool-free provider attempt, HTTP 200 with a complete stop, correct Markdown and executable C++ and successful Copy Code. Record the budget, reported usage breakdown if available and gateway/worker/browser timing. Stop if the response is truncated or times out. Only after a successful test and separate approval, budget up to five more attempts for one follow-up, one two-stage ownership answer and one two-stage mixed answer. The five unused DarkX 2.1 attempts are outside this plan.

[Groq API reference](https://console.groq.com/docs/api-reference) · [Reasoning controls](https://console.groq.com/docs/reasoning) · [Free Plan limits](https://console.groq.com/docs/rate-limits) · [GPT-OSS 120B model card](https://console.groq.com/docs/model/openai/gpt-oss-120b)
