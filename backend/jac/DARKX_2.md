# DarkX 2.0

See [DarkX 2.1](DARKX_21.md) for routing and [DarkX 2.2](DARKX_22.md) for the current completion budgets, token quotas and next live acceptance step.

DarkX calls GPT-OSS 120B first when the visitor enables the new chat-sharing consent and the server enables the existing AI overlay. The checkout still defaults to Graph and Static Mode. The legacy allow_ai flag by itself cannot release text to Groq. The new versioned opt-in is reset on reload or revocation and applies to the current message and up to two eligible earlier exchanges.

## Data and tool boundaries

The current question is sent verbatim within the 420-character input limit. The browser only supplies previously shared exchanges and bounds every item to 420 characters. The server validates the role, order and shape. Server-side checks block detected credentials and personal identifiers and omit history containing them. These checks are heuristic. Visitors must leave private code and personal information out of the chat. Conversation text does not enter request metrics or the SQLite quota database.

GPT-OSS can write general educational and programming responses in Markdown. For a mixed question it can add separate general background alongside verified portfolio facts. Portfolio claims use the model-selected canonical facts returned by the read-only portfolio_evidence tool, with server-assembled sources and mandatory caveats. The tool accepts at most two known project, skill, category or public profile IDs. Jac executes its existing graph traversal. The model receives neither a shell nor browser, database, network or write tools. An unknown tool or ID, mismatched citation, malformed envelope, provider failure or timeout falls back to the deterministic paths.

One model decision may incur one Groq completion. If it requests evidence, a second completion may consume the retrieved facts and return the final selection. Each completion is reserved in the existing persistent quota before egress, including failed requests. The chat path bounds the serialized payload to 11,000 bytes and accepts at most 3,000 provider-reported prompt tokens and the applicable [server-controlled completion limit](DARKX_22.md) per call. The gateway remains fixed to the Groq chat-completions route with TLS verification. A chat can take up to two provider round trips. The local gateway read limit is 5 seconds per provider leg, the worker uses a 5.5-second socket timeout, Jac uses 6.2 seconds per leg, and the browser waits up to 16.5 seconds before falling back. The Jac orchestrator uses a 12.5-second monotonic deadline across both legs and discards over-deadline results. It accepts one active agent turn at a time. Its socket and gateway limits are inactivity timeouts. Contact and other graph API endpoints keep the original gateway timeout.

The welcome screen checks local AI readiness without contacting Groq. Reply badges distinguish live AI, labeled synthetic output, Graph and Static Mode. A quota-limited turn reports that it used the portfolio fallback.

## Local synthetic activation

Run from the Eng.Dark checkout. Use separate terminals for the preview and Compose.

```powershell
$env:VITE_JAC_API_URL = 'http://127.0.0.1:4400'
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

```powershell
$env:GROQ_SECRET_FILE = 'unused-synthetic-profile'
$env:DARKX_VERIFY_METRICS = '1'
docker compose -p darkx-v2-mock -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml -f backend/jac/deploy/compose.ai-mock.yml up -d --build --wait
node backend/jac/verify_darkx_agent.mjs http://127.0.0.1:4400
docker compose -p darkx-v2-mock -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml -f backend/jac/deploy/compose.ai-mock.yml down
```

The synthetic overlay removes the secret mount and outbound network. In the preview, open DarkX and expand Privacy and AI options. Check the new consent and ask about Veil of Veyra, or send the two-message data-structures exchange used by the synthetic fixture. The fixture returns known responses, which are visibly labeled synthetic. The backend accepts the optional setting DARKX_CHAT_HISTORY_PAIRS from 0 to 2 and defaults to two pairs. Every message is bounded to 420 characters.

## Separate owner-approved live evaluation

Keep the synthetic overlay for all development tests. A live run requires distinct owner approval of the message-sharing design, the Groq project and data controls, and an explicit cap on **provider completions**. A prior approval for fact ranking covers a different payload. Confirm Free Plan access and the retention setting in the Groq console. Use only synthetic visitor messages and the existing restricted Docker secret mount, with SMTP disabled.

After separate approval, build the localhost preview as above and run the following with the approved completion cap and restricted key path. Keep the same project name and volume for the full evaluation.

```powershell
$env:GROQ_SECRET_FILE = '<approved restricted key-file path>'
$env:DARKX_DAILY_ATTEMPTS = '<approved completion cap>'
$env:DARKX_MODEL = 'groq/openai/gpt-oss-120b'
$env:DARKX_VERIFY_METRICS = '1'
docker compose -p darkx-v2-approved -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml up -d --build --wait
# Run only the separately approved prompts.
docker compose -p darkx-v2-approved -f backend/jac/deploy/compose.yml -f backend/jac/deploy/compose.ai.yml down
```

Compose caps attempts per UTC day. The operator must stop once the approved evaluation total is reached even if the run spans midnight. Use the Groq console for account-specific limits and data controls.

1. Start the approved localhost overlay above. Use a dedicated persistent quota and the approved low cap. Keep the fixed egress and verification-only metrics.
2. Start with a general programming question that requires one completion, followed by a brief contextual question. Confirm Markdown and that consent revocation prevents the next request from sharing history.
3. In a separate quota window if needed, ask who developed Veil of Veyra. Expect the model to request the actual Jac tool and cite the verified showcase. A tool-assisted turn can consume two completions.
4. With additional approval, evaluate benign unseen paraphrases, C++ binary search, TCP versus UDP, contribution attribution, a two-project comparison, an unsupported professional-experience claim, and a follow-up switching from a portfolio game to C#. Review directness, accuracy, caveats, sources and whether irrelevant tools were avoided. Verify consent off, secret-shaped synthetic input, and unavailable-provider fallback. Record only response mode, latency, usage and public source IDs. Exercise a timeout without assuming the live provider is the cause.
5. Reconcile the durable quota with the approved cap, stop the overlay and retain the quota volume. Do not publish or deploy as part of this evaluation.

The live evaluation is a separate approval step. Synthetic fixtures verify the protocol and execution boundaries, while model behavior and latency on the actual provider remain to be measured.
