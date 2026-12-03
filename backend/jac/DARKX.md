[DarkX 2.0 chat consent, tool protocol and live evaluation](DARKX_2.md)

The previous ranking implementation below is retained as historical reference. The current visitor-facing AI path uses the DarkX 2.0 protocol above.

# DarkX

DarkX retrieves canonical evidence from Jac and assembles replies from original published facts. The static graph snapshot powers the same interface when Jac is unavailable or the revisions differ. Chat history and consent stay in React memory for the visit. An opted-in request sends only the selected public statements and a bounded, server-classified intent to GroqCloud. Visitor text, previous messages, graph IDs used as conversation context, client IP, private contact data and source URLs stay out of the provider payload.

## Modes and API

- **Graph Mode** answers from live Jac. Declined consent, missing configuration, validation failure, exhaustion and provider outages leave the original live graph answer available.
- **Static Mode** answers from the published snapshot when Jac or the expected graph revision is unavailable.
- **AI Mode** requires consent and a validated Groq answer plan that contributes supporting evidence. Groq receives a canonical question type, public entity IDs, a fixed conclusion, and selected public facts with source IDs and required caveats. The model selects and orders support IDs. DarkX validates the complete plan and assembles the answer from canonical text. The mock profile stays in Graph Mode with a local test annotation.

POST /function/ask_darkx retains the public JSON fields question (420 characters), context (up to four topic IDs), and allow_ai. Nginx supplies the transport address internally only on opted-in requests. The public validator rejects a client-supplied address. Jac returns the existing revision, mode, answer and canonical source IDs with an optional ai_status for unavailable, limited or mock. Graph and Static Mode share bounded intent rules and use the same published entities, status assertions, contribution records and evidence references. Specific answers keep the direct conclusion first in every mode. Recognized conversation and clarification require zero provider attempts.

## Provider and dependency decision

The selected direct API model ID is openai/gpt-oss-120b. Deployment config uses groq/openai/gpt-oss-120b and accepts this reviewed model only. The Groq API receives the direct ID. Groq documents low reasoning effort and structured JSON Schema output for GPT-OSS 120B. DarkX retains its existing best-effort schema request and strict server-side validation. The ranker verifies the exact result shape, unchanged conclusion, support ID membership, explanation order, required limitation IDs, duplicates, finish reason and usage before accepting it. Jac revalidates the plan before applying it. No tools, redirects or alternate providers are used. The model receives no free-form answer task. See [supported models](https://console.groq.com/docs/models) and [structured outputs](https://console.groq.com/docs/structured-outputs).

The production profile uses a standard-library HTTPS adapter through a fixed TLS-verifying gateway. It installs no provider SDK, byLLM, LiteLLM or tokenizer package. The original byLLM adapter and MockLLM source remain historical compatibility fixtures. Their requirements file is not a reviewed deployment lock. Do not install it for staging or load provider credentials into that environment. Jac 0.16.7 and the graph retain their existing runtime. See [LiteLLM March incident](https://docs.litellm.ai/blog/security-update-march-2026) and [October incident](https://docs.litellm.ai/blog/security-incident-oct-21-2026).

## Local profiles

Run from the repository root. Compose needs support for !override and !reset tags to run the mock overlay.

**Default Graph Mode**

```powershell
docker compose -f backend/jac/deploy/compose.yml up -d --build --wait
$env:VITE_JAC_API_URL = 'http://127.0.0.1:4400'
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

The [deployment guide](deploy/README.md) describes graph-only setup, private networking and the production proxy. Leave VITE_JAC_API_URL unset when building a static-only site.

**Offline synthetic Groq verification**

Stop any existing local stack using port 4400 before starting a different profile. This overlay removes the real key mount and gateway internet network. Use a fresh named project for each independent quota experiment.

```powershell
$env:DARKX_DAILY_ATTEMPTS = '2'
docker compose -p darkx-mock -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml -f backend/jac/deploy/compose.ai-mock.yml up -d --build --wait
```

Use the same production frontend preview. Open DarkX, expand Privacy and AI options and opt in. Ask what the developer contributed to Riven and check the synthetic-provider annotation and Graph Mode. After two attempts the UI should explain the limit. Restart ranker with the same project and Compose files to verify the persisted cap. Stop using the same files and project with down. Keep the quota volume for continuity.

**Owner-approved local live verification**

1. Review Groq's [usage terms](https://console.groq.com/docs/legal/services-agreement) and [data controls](https://console.groq.com/docs/your-data). In the owner console verify Free Plan status, model access, remaining quota, data controls and that billing will remain disabled. Published limits as checked 2 December 2026 for this model are 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD. The authenticated account's limits and eligibility can differ. [Groq rate limits](https://console.groq.com/docs/rate-limits)
2. Save the approved key locally into a plain-text file in a restricted folder outside the repo. The dedicated container UID must be able to read only this mounted file. The example uses a local absolute path. Keep keys out of the shell command text, chat, browser variables and logs. The key never enters the Jac container. The empty-secret staging path remains safe for inspection.
3. Use the graph frontend build above, stop any other stack on port 4400, then start the approved overlay. The 5-attempt cap applies to the UTC day in this named volume. Do not change projects or reset the volume to get more attempts.

```powershell
$env:GROQ_SECRET_FILE = 'C:/path/to/private/groq-key.local'
$env:DARKX_MODEL = 'groq/openai/gpt-oss-120b'
$env:DARKX_DAILY_ATTEMPTS = '5'
$env:DARKX_VERIFY_METRICS = '1'
docker compose -p darkx-approved -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml up -d --build --wait
```

Open the localhost DarkX page. Opt in, then submit at most five requests total about Riven, BidNet, Docker, Warrio or PriceWise. Space them across the minute limit. A response labeled AI Mode means a genuine validated provider plan contributed to the presentation of the verified evidence. Check that claims remain attached to the correct author or team, and that limits and sources still appear. The app does not expose provider reasoning or raw token usage. With DARKX_VERIFY_METRICS=1, read the ranker logs with the same Compose project and files plus logs --no-log-prefix ranker. Each attempt records only the HTTP status seen at the ranker, elapsed milliseconds, whether ranking passed validation and provider-reported token counts when available. A missing HTTP status means no upstream response was received. These logs omit content, account identifiers and credentials. The flag defaults off. Stop the approved overlay with the same files and project plus down. To disable immediately, stop ranker with the same Compose prefix. Start the base-only stack for continued graph use. Re-enable only with the same quota volume and separate owner approval.

## Isolation, quotas and timeouts

Only the existing nine public API routes and two health routes remain exposed. Jac connects to the ranker over an internal network. The ranker connects over another internal network to a dedicated Nginx egress service, which forwards only the exact Groq chat-completions path using verified TLS with api.groq.com as SNI and Host. It does not follow redirects or accept client-selected destinations. The ranker has no internet default route. The gateway itself has Docker outbound connectivity so it can resolve and contact Groq. A production release needs host/network enforcement limiting that gateway's egress to approved DNS and Groq HTTPS, plus a fresh image/advisory review. The local checks do not establish a production firewall policy.

SQLite reserves attempts before any provider call, including calls that time out or fail. Default limits are 50 per UTC day, 3 per transport client and 4 total per rolling minute, and one active provider call. The named volume retains the daily counter and provider cooldown over restart. Keep one ranker instance for the concurrency guarantee. The database stores quota counts, short-window HMAC address digests, a local HMAC salt, and a cooldown timestamp. No conversations, prompts or evidence are stored. Keep the volume private and durable. Provider Retry-After supports delta seconds or a date and falls back to 60 seconds for malformed values. There is no automatic retry. A browser cancel preserves the newer transcript but does not undo a reserved or potentially billed request.

The ranker bounds the entire encoded JSON request to 1,244 UTF-8 bytes and reserves 256 units for provider framing against the 1,500-token target. This is a conservative byte-based input estimate, not provider-side preflight tokenization. Accepted responses also require reported prompt usage of at most 1,500 tokens. The Groq request sets max_completion_tokens to 256, which includes visible output and reasoning tokens under the API contract. Missing or over-budget usage fails closed. The ranker uses a 2.5-second HTTP socket timeout, Jac waits up to a 3-second socket inactivity interval, Nginx has a 4-second upstream read inactivity limit, and the opted-in browser timeout is 5.5 seconds. These are inactivity timeouts. A provider attempt may continue remotely after a local timeout.

Groq lists approximately 500 tokens per second for GPT-OSS 120B. At the 256-token completion cap, generation alone is roughly half a second at that published speed. The figure excludes network, TLS, queue and first-token latency. Keep the existing 2.5-second ranker socket timeout and the egress gateway's 2-second read timeout for the first approved local test. Slow or invalid responses fall back to Graph Mode without a retry or a different model. If real samples show repeated timeout failures, review only the AI deadline chain using the measured latency before changing it. The five-attempt Phase 3B cap still applies. [Groq model speeds](https://console.groq.com/docs/models) [Groq API reference](https://console.groq.com/docs/api-reference#chat-create)

Groq may keep inference logs for reliability and abuse monitoring for up to 30 days, subject to account data controls and legal requirements. This deployment makes no zero-retention claim. No provider key, live output, or live usage report is needed to verify the default and mock profiles. [Groq data handling](https://console.groq.com/docs/your-data)
