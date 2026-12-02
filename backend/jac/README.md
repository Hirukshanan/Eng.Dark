# Neural Skill Network

Eng.Dark remains a React + Vite site. The Skills route loads on demand, reads a static graph snapshot and optionally connects to Jac over HTTP. The live API answers from typed nodes and edges, including a native evidence walker. The browser uses the snapshot for immediate rendering and as a fallback if the API is unset, unreachable, too slow or has a different data revision.

## Windows setup

Use Node.js with the portfolio's existing npm dependencies. Live mode additionally needs Python 3.12 or later and Jac 0.16.7 (tested with Python 3.14.2 on Windows AMD64). From the Eng.Dark root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/jac/requirements.txt
.\.venv\Scripts\jac.exe --version
.\.venv\Scripts\jac.exe check backend/jac/main.jac
.\.venv\Scripts\jac.exe test backend/jac/main.jac
Push-Location backend/jac
..\..\.venv\Scripts\jac.exe start main.jac --no_client --port 4242
Pop-Location
```

In a separate terminal, use `$env:VITE_JAC_API_URL = 'http://127.0.0.1:4242'` and run `npm run dev`. A local `.env.local` file with the same setting also works. The URL is public configuration baked into the browser bundle. Leave it unset for GitHub Pages or any other static-only host.

## Source and initialization

`backend/jac/curation.mjs` holds the editorial skill descriptions and project associations. Numeric references select a contribution in the published case-study order. The generator reuses project IDs, descriptions, routes and evidence links directly from the Project Vault data. If a case study reorders its contributions, update the affected indices and review the generated diff. Team, applied and exploratory classifications describe how the evidence relates to the portfolio author.

Run `node backend/jac/generate.mjs` from the Eng.Dark root after changing the curation or linked case-study data. The generated `public/skill-network.json` belongs in version control. The generator derives the revision from the graph content. Restart Jac after replacing the snapshot. Run `node backend/jac/generate.mjs --check` to detect an out-of-date snapshot.

Jac reads the snapshot at module load. It creates one process-local knowledge base of `SkillCategory`, `Skill`, `Project`, `Contribution` and `Evidence` nodes, connected by typed `BelongsTo`, `AppliedIn`, `HasContribution`, `SupportedBy` and `DemonstratedBy` links. `Catalogued` edges attach records to the internal knowledge base. The graph is independent of the request's Jac user root. It regenerates from the same stable IDs on each restart. There is no user-specific graph seeding or separate graph database. Related skills are derived from shared project connections.

## Public API

Send JSON with `POST` to `/function/<operation>`. The Jac 0.16.7 response wraps the operation result at `data.result`. Successful reads include the snapshot `revision`. Unknown IDs and invalid input return a short `error` code in the result. Operations bound user text to 80 characters.

| Operation | Body | Returns |
|---|---|---|
| `get_skill_graph` | `{ "category": "" }` (optional) | Categories, associated skills and projects, and their visualization edges |
| `get_skill_details` | `{ "id": "auth" }` | Skill, attributed projects, contributions, evidence, related skills |
| `get_project_skills` | `{ "id": "riven" }` | Project, attributed skills, contributions, evidence |
| `search_skills` | `{ "query": "docker", "category": "devops" }` (both optional) | Matching skills in stable snapshot order |
| `get_related_skills` | `{ "id": "auth" }` | Skills reached through a shared project |
| `get_portfolio_context` | `{ "kind": "project", "id": "riven" }` | Structured skill, project or category context for future consumers |

The private `EvidenceWalk` follows `DemonstratedBy` edges. Query functions follow typed graph relationships for the rest of the response. Public operations have no graph writes. The initializer is internal, and clients send no credentials.

## Verification and production

With Jac running, run `node backend/jac/verify.mjs`. It checks all categories and evidence records against the snapshot, input handling, graph identity across repeated anonymous requests, and anonymous access restrictions. Run the same check after restarting Jac to confirm regeneration. For the site, use `npm run build`, `npm run lint`, and `git diff --check`.

For public hosting, deploy the static portfolio independently of the Jac process. Keep the raw Jac port private. Jac 0.16.7's standalone server binds to all interfaces and sends wildcard CORS headers. Route only the six documented POST operations through an HTTPS reverse proxy, limit request bodies and rates, handle OPTIONS, and replace the upstream CORS header with the agreed frontend origin. Set the frontend's `VITE_JAC_API_URL` to that proxy and rebuild. The static site works before any backend is hosted.

For the portfolio assistant and optional provider setup, see [DarkX](DARKX.md). When enabling DarkX publicly, extend the proxy allowlist and apply the documented request limits.
