# DarkX

DarkX is a session-local portfolio assistant. React sends a bounded question and up to four previous topic IDs to Jac. The endpoint ranks public project, skill, category and contribution records, then calls `get_portfolio_context`. Its native evidence walker resolves linked sources. The response is assembled from published evidence. Project descriptions, architecture, verification and limitations are generated from existing case studies. Educational facts and the general open-to-work flag are explicitly selected from the public profile. No contact fields are included.

## Local setup

Follow the [Jac setup](README.md) with Jac 0.16.7 and Python 3.14.2, then run these commands from the repository root to start Jac in its backend directory.

```powershell
Push-Location backend/jac
..\..\.venv\Scripts\jac.exe start main.jac --no_client --port 4242
Pop-Location
```

Set `$env:VITE_JAC_API_URL = 'http://127.0.0.1:4242'` in the frontend terminal and run `npm run dev`. The production build requires the same public endpoint variable before building. Leave it unset for static hosting. Restart Jac after generating a new snapshot with `node backend/jac/generate.mjs`.

## API and modes

`POST /function/ask_darkx` accepts JSON `{ "question": "...", "context": [], "allow_ai": false }`. The question limit is 420 characters, context is four graph IDs with up to 80 characters each, and the endpoint only reads the graph. Jac wraps the result at `data.result`. It contains `revision`, `answer`, `mode`, `projects` (graph IDs), `sourceIds` (graph evidence IDs or published page references), `topics` (IDs for the next turn), and `suggestions`. Errors use `{ revision, error }` with `invalid_question` or `rate_limited`. The browser resolves URLs through its same-revision snapshot and renders plain text.

- **Graph Mode** answers by bounded graph traversal and deterministic evidence formatting.
- **Static Mode** follows published edges in the generated browser snapshot when Jac is unset, unreachable, over its budget, or returns incompatible evidence. Static matching covers project, skill and category names and aliases. Contribution-description ranking is available in Graph Mode.
- **AI Mode** is opt-in. byLLM chooses a typed list of public fact indices to lead with. DarkX validates each index and retains the retrieved limitations and attribution. It returns the original reviewed fact text and resolves source IDs itself. The model cannot introduce claims, links or tools. Failed, invalid, timed-out or over-budget calls fall back to Graph Mode.

The conversation lives in React state and is cleared when leaving the page. Only topic IDs are reused across turns. No raw chat logging is added. The provider receives selected public fact statements and a server-classified intent. Visitor text, previous messages, source URLs, profile contact fields and secrets are excluded. Stop cancels the browser wait. A request already processed upstream may still finish within provider bounds.

## Optional byLLM

Install `backend/jac/requirements-darkx-ai.txt` into the existing virtual environment to use byLLM 0.6.19. The isolated runtime can run graph mode without the optional dependency. Hosted generation is disabled by default. Once the owner approves a provider, set server-side `DARKX_LLM_ENABLED=1`, `DARKX_MODEL`, and the provider’s key in the server environment. Example provider identifiers can be found in the [byLLM documentation](https://docs.jaseci.org/reference/plugins/byllm/). A separately configured Ollama service with a preinstalled model can use an Ollama provider identifier. DarkX skips embedded `local:` models to avoid implicit downloads. Never use `VITE_` variables or committed files for provider keys.

Set `DARKX_MAX_OUTPUT_TOKENS` (100 default, 40–300) and `DARKX_MODEL_TIMEOUT_SECONDS` (8 default, 2–15). In-process limits are `DARKX_REQUESTS_PER_MINUTE` (120), `DARKX_CONCURRENCY` (8), and `DARKX_AI_REQUESTS_PER_MINUTE` (6). AI allows two simultaneous calls per process. Configure upstream provider quotas and budget caps. Hosted providers may charge for requests.

## Public deployment requirements

Keep Jac’s raw port private. Put the API behind the HTTPS reverse proxy documented in [Jac setup](README.md). Add this endpoint to its exact POST allowlist and enforce a small JSON body limit such as 4 KiB **before** forwarding. Jac application limits are checked after JSON parsing. Restrict browser origins and apply per-client rate limits, request deadlines and deployment-wide quotas at the proxy. CORS alone cannot block direct API requests. Keep request-body logging disabled and review provider retention terms before enabling hosted AI.

## Validation

Run the existing Jac checks and tests, `python backend/jac/verify_darkx.py`, and `node backend/jac/verify_darkx.mjs` with the server running and AI disabled. `jac test backend/jac/darkx_model.test.jac` requires the optional dependency and uses byLLM’s mock model. No hosted execution is needed. Frontend checks remain `npm run build`, `npm run lint` and `git diff --check`.

DarkX uses keyword and alias matching rather than semantic search. Missing, sensitive and unpublished information can produce an insufficient-evidence answer. The existing open-to-work flag does not establish internship dates or a commitment.
