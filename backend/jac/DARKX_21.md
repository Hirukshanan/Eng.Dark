# DarkX 2.1 stabilization

See [DarkX 2.2](DARKX_22.md) for the updated completion limits, token quotas and next live acceptance step.

## Findings from the DarkX 2.0 live run

The binary-search recheck returned HTTP 400 with Groq's sanitized tool-validation rejection category. DarkX had advertised the native tool on general questions. The first HTTP 400 lacked diagnostic detail. Neither response proves which arguments or completion text the model produced.

The C# hypothetical received two HTTP 200 envelopes and then fell back. The exact application rejection is unknown. The old global tool offer and the final portfolio-selection contract could send a technical hypothetical down the wrong path. An HTTP 200 and a parsed envelope are separate from an accepted answer.

Docker reached the second inference and returned HTTP 504 in approximately one second. That is consistent with the configured upstream connection budget. The historic logs cannot distinguish connection establishment, a TLS/DNS problem, a response timeout or an upstream HTTP 504. No AI, ordinary Graph or Contact timeout was increased in this patch.

## Request contracts

- General and technical hypotheticals use one chat-completions request for plain Markdown. The request contains no tools, tool choice, portfolio catalog, JSON schema or provider reasoning trace. DarkX validates response bounds, closed code fences, and portfolio/secret markers.
- Portfolio lookups can use the single native portfolio_evidence tool. Stage 1 uses tool_choice auto, with no parallel function setting or structured-output schema. The application accepts one tool call with one or two known public IDs. A null assistant content with a valid tool call is expected.
- Stage 2 replays the assistant's tool call with null content and supplies the Jac result in a tool message with the matching tool_call_id. It uses tool_choice none and application-validated JSON. The model may select only provided fact IDs. Mandatory limitations and canonical citations are assembled by Jac, not the model.
- Mixed questions use the same two-stage tool protocol and require an independent general Markdown explanation plus selected verified facts. Partial fallback can surface attributable evidence and its scope only when retrieval already succeeded.
- Explicit clarification and unsupported claim responses use controlled text. Rejected or unavailable general answers give an honest fallback without presenting a skill profile as an explanation.

GPT-OSS 120B, low reasoning effort, include_reasoning false, existing payload/token limits and SQLite quotas remain in place. Model prose is still checked heuristically for unsupported personal claims. Canonical facts are the authoritative source for statements about the owner. Nothing in this evaluation establishes unrestricted factual accuracy.

## Private diagnostics

With DARKX_VERIFY_METRICS enabled, verification logs capture provider stage, elapsed milliseconds, HTTP status where available, numeric usage and allowlisted failure reasons. These include provider HTTP errors, tool validation, unknown or unexpected tool, invalid arguments, invalid envelope or answer type, empty content, truncation, unsupported portfolio claims, missing evidence, invalid citations, missing mixed background, socket timeout, agent deadline and quota. No provider error body or model reasoning is recorded. The edge records HTTP 499 for an observed visitor disconnect. Cancellation can leave an already-reserved completion in flight.

The fixed-route provider gateway records bounded status and timing metadata. Connect time includes TLS establishment, first-byte timing is an upstream header measurement, and upstream total time includes the response body. An HTTP 504 with upstream headers is distinct from a gateway 504 before headers. Missing connect timing narrows the latter to the connection path without independently identifying DNS, TCP or TLS. The diagnostic response header is internal to the provider worker. Public fallback replies carry only the coarse agent availability state.

## Separate live acceptance

This patch uses no live Groq calls. Leave the previous quota volume and its two unused attempts intact. Obtain distinct owner approval for a new budget of **up to six provider attempts**, including failures, then use the localhost procedure in [DARKX_2.md](DARKX_2.md). Reconfirm account controls and reuse the restricted secret. Preserve the existing per-client minute limit and spacing.

| Stage | Prompt and acceptance | Maximum attempts |
| --- | --- | ---: |
| A | Ask for binary search in C++ with a simple example. Check genuine AI Mode, no tool, correct algorithm and code, Markdown and copying. | 1 |
| B | In the same conversation ask why it needs sorted input. Check history and the elimination invariant. | 1 |
| C | In a fresh conversation ask who created Veil of Veyra. Check native tool use, sole ownership and the canonical showcase. | 2 |
| D | Ask what Docker is and where the developer used it. Check both parts, individual attribution, available scope and canonical evidence. | 2 |

Stop on a blocking stage failure. Do not automatically retry. Report attempted provider calls separately from accepted answers. Record stage timings and token usage, stop local containers, and retain the evaluation quota.

References: [Groq local tool calling](https://console.groq.com/docs/tool-use/local-tool-calling), [tool support](https://console.groq.com/docs/tool-use/overview), [structured outputs](https://console.groq.com/docs/structured-outputs), [reasoning options](https://console.groq.com/docs/reasoning), [API reference](https://console.groq.com/docs/api-reference), [Nginx upstream variables](https://nginx.org/en/docs/http/ngx_http_upstream_module.html).
