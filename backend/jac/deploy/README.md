# Jac deployment and local staging

Eng.Dark can run as a static portfolio with no backend. To stage live graph retrieval, use the separate Nginx and Jac containers in this directory. Only Nginx is published. The default host publication is on loopback and serves plain HTTP for local testing. The Jac container is on an internal network with no port publication. The only frontend changes in this phase concern the wording of an uncertain email delivery.

## Start local staging

From the repository root, with Docker in Linux container mode and the Compose plugin available:

```powershell
docker compose -f backend/jac/deploy/compose.yml config --quiet
docker compose -f backend/jac/deploy/compose.yml up -d --build --wait
curl.exe --fail http://127.0.0.1:4400/livez
curl.exe --fail http://127.0.0.1:4400/readyz

$env:VITE_JAC_API_URL = 'http://127.0.0.1:4400'
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open the local frontend at port 4173. Check Skills evidence and ask DarkX about one of the projects. In another terminal, run the verification commands below. Run these suites sequentially because they share the loopback request budget.

```powershell
node backend/jac/deploy/verify_edge.mjs
node backend/jac/verify.mjs http://127.0.0.1:4400 --edge
node backend/jac/verify_darkx.mjs http://127.0.0.1:4400 --edge
node backend/jac/verify_darkx_fixtures.mjs http://127.0.0.1:4400
```

`staging.env.example` lists the public staging variables. If overriding them, supply a local ignored `.env.staging.local` with Compose's `--env-file` flag. Set the exact serialized frontend origin, without a path or trailing slash. HTTPS origins and loopback HTTP origins are accepted by the startup script. Keep the host port and the frontend `VITE_JAC_API_URL` in sync, then rebuild the frontend. A deployment with no Jac leaves `VITE_JAC_API_URL` unset at build time.

Build the backend separately with `docker compose -f backend/jac/deploy/compose.yml build jac`. The image includes the bound Jac application, the public graph snapshot and a runtime probe. It uses Python 3.14.10 and pins Jac 0.16.7 and llvmlite 0.50.0. Base images are pinned by digest, and the application uses the pinned wheel releases. It omits frontend trees, local caches, credentials, development dependencies and byLLM. Docker runs the Linux runtime as UID 10001 with a read-only root filesystem and an ephemeral compiler cache. Nginx runs as UID 101. The legacy raw Jac startup in the parent README is for private development.

## Public surface and limits

| Method and path | Purpose |
|---|---|
| POST /function/get_skill_graph | Graph or category subset |
| POST /function/search_skills | Skill search |
| POST /function/get_skill_details | Skill evidence |
| POST /function/get_project_skills | Project evidence |
| POST /function/get_related_skills | Related skills |
| POST /function/get_portfolio_context | Project, skill or category context |
| POST /function/ask_darkx | Consented conversational agent, availability, and evidence-grounded fallback |
| POST /function/contact_status | Configured delivery status |
| POST /function/send_contact_message | Message submission, disabled in this deployment |
| OPTIONS on an allowed function | Valid browser preflight for POST and Content-Type |
| GET /livez · GET /readyz | Proxy liveness and graph readiness |

The API matches raw request targets before routing. Paths are case-sensitive and accept neither a query string nor an alternative encoding or trailing slash. Nginx validates JSON object shape and field limits and forwards a freshly serialized body only to the trusted Jac service. Jac retains domain validation. Application-level results keep `ok` and `data.result`; transport errors use a minimal `error` code. Upstream transport errors and malformed upstream envelopes become a generic 503. The response carries no runtime error details or upstream cookies.

- Body handling caps reads at 24 KiB and checks a stricter 4 KiB cap for graph, status and DarkX before JSON parsing. Strict field limits then restrict strings, arrays and optional fields.
- The transport IP owns each rate bucket. Graph and status use 20 requests per second with burst 30; DarkX uses 3 per second with burst 8; contact submission uses 6 per minute with burst 2. Readiness uses 2 per second with burst 4. Per-client concurrency is 4, and total API/readiness concurrency is 12. Tune the fixed rates in `nginx.conf`, retest, and recreate or restart the edge. These are process-local limits, and sustained abuse protection needs a hosting or network edge.
- Header/body read inactivity timeouts are 5 seconds. Upstream connect/send/read inactivity limits are 1/2/4 seconds. Limits and timeouts apply to the graph-only, delivery-disabled profile. Tune end-to-end deadlines for any future optional service before enabling it. Nginx sends no automatic upstream retry.
- The browser CORS policy accepts one exact origin. Opted-in DarkX requests receive a trusted client field added by Nginx after public schema validation. Requests without Origin can still reach the API, subject to the same validation and quotas. CORS does not authenticate callers. Incoming forwarding headers, cookies and authorization headers are discarded at the upstream hop. Public API access logging records method, status and elapsed time only.

## Monitor and recover

`livez` checks that Nginx answers. `readyz` tests a known OCR skill, its Warrio link and contribution evidence. The Jac Docker health check also compares the query's revision to the copied snapshot. While Jac is stopped or unavailable, the proxy remains live and readiness returns 503. The frontend can render the static skill snapshot, use DarkX Static Mode and offer the direct Contact draft fallback. A new live request uses the backend once it becomes ready. Docker restarts an exited process. An unhealthy but still running process needs monitoring and intervention.

```powershell
docker compose -f backend/jac/deploy/compose.yml ps
docker compose -f backend/jac/deploy/compose.yml stop -t 10 jac
docker compose -f backend/jac/deploy/compose.yml start jac
curl.exe --fail http://127.0.0.1:4400/readyz
docker compose -f backend/jac/deploy/compose.yml down
```

Rebuild Jac when publishing a changed graph snapshot. Deploy the frontend and graph image together or expect static fallback during revision mismatch. The runtime reconstructs the graph on each start. The edge resolves the private service name through Docker DNS. Jac uses the tested API-only CLI command without hot reload. The pinned runtime still implements development and user routes internally, making direct port publication inappropriate.

## Prepare production HTTPS

Choose the domain and the hosting platform first. The staging Compose file intentionally publishes loopback HTTP only. For direct Nginx termination, use `listen-tls.conf.example` as the mounted `listen.conf`, mount trusted certificate and key separately under `/run/tls/` as read-only with permissions for UID 101, and map the chosen HTTPS interface to container port 8443. Validate with `nginx -t` before starting. Plan certificate renewal and reload, and use a separate HTTP redirect on the host if required. Alternatively, keep Nginx private behind a trusted TLS terminator and enforce HTTPS and origin policy there. Behind a shared load balancer, the default rate limit uses that load balancer's connection IP. Configure trusted real-IP integration for the chosen platform or put per-client limits on the outer edge. Restrict any forwarded-address trust to known infrastructure. Publish neither port 4242 nor an unprotected HTTP API. Set the frontend API origin to HTTPS and the API CORS origin to the HTTPS frontend. This repository does not include a domain, certificate or hosting provider.

## Optional providers and secrets

Keep the base deployment's two feature flags at 0. [DarkX](../DARKX.md) documents the separately opted-in Groq and synthetic test overlays. The application image contains neither byLLM nor model code, and the internal runtime network gives it no provider egress. Later activation needs a separately reviewed build, deliberate narrowly scoped egress, least-privilege provider credentials in the server secret store, valid server-side configuration, quota and deadline checks, and a separate staging approval. The frontend receives only `VITE_JAC_API_URL`. Never put private configuration in `VITE_*`, public assets, command transcripts or build arguments.

- AI uses `DARKX_LLM_ENABLED` on Jac and `DARKX_MODEL` plus a Docker secret on the private ranker. The supported Groq profile has no byLLM or LiteLLM dependency. Review provider privacy and enforce host egress before public activation. The visitor consent and evidence-derived fact selection stay in place. The current stack returns Graph Mode even for an AI-opt-in request. See [DarkX](../DARKX.md).
- SMTP uses `CONTACT_ENABLED`, `CONTACT_SMTP_HOST`, `CONTACT_SMTP_PORT`, `CONTACT_SMTP_USER`, `CONTACT_SMTP_PASSWORD`, `CONTACT_FROM`, `CONTACT_TO` and `CONTACT_TIMEOUT_SECONDS`. Verify the sender and destination before enabling. If SMTP accepted a message before a lost response or timeout, resubmitting could send it twice. Do not retry automatically or claim success after an unclear result. Check actual delivery with the intended recipient or provider before resending. See [Contact](../CONTACT.md).
- Graph and Static Mode have different ranking budgets and may present evidence in different order. The shared fixtures enforce supported facts, attribution, project matching and canonical sources across modes.
