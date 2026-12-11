# Eng.Dark

**Engineering portfolio of Logachandran Hirukshanan**

Computer Engineering undergraduate at the University of Ruhuna, open to internship opportunities.

I build backend systems, full-stack applications and interactive engineering demos. Eng.Dark collects eight projects with screenshots, design decisions and links to the work behind them.

[Visit Eng.Dark](https://portfolio.hirukshanan.ninja/)

## Selected work

| Project | My work | Evidence |
| --- | --- | --- |
| **Riven** | Built backend APIs for a competitor price-monitoring platform, including session authentication, retailer-scoped data access and per-product scheduling settings. Four-member team, in development. | [Repository](https://github.com/st4rk-7/Riven) |
| **TaskFlow Pro** | Containerized the frontend and backend and built repository analysis, workspace management and team invitations. Two-member team, in development. | [Dockerization commit](https://github.com/taskflowpro-dev/taskflowpro-devops-workflow-tracker/commit/669cbdbc4cb103298aa36821e4929fe22a586566) · [Team workspaces PR](https://github.com/taskflowpro-dev/taskflowpro-devops-workflow-tracker/pull/9) |
| **Valluvam** | Built and delivered a bilingual website and content management system for a local nonprofit, free of charge. Solo full-stack project. | [Public website](https://valluvam.netlify.app/) · [Repository](https://github.com/Hirukshanan/Valluvam) |

The Project Vault also includes Veil of Veyra, BidNet, Warrio, PriceWise and FPGA Pong. Each case study shows the project's current status and credits individual and team work where applicable.

## The portfolio itself

- **Professional Mode** puts selected projects and technical skills up front. **Experience Mode** adds an interactive skill graph and engineering demos.
- The **Skills Network** connects skills to project evidence. The React frontend ships with a static snapshot and can query a Jac knowledge graph when the backend is available. [Jac architecture](backend/jac/README.md)
- **DarkX** answers portfolio questions from the same evidence. Its optional, consent-based AI mode also supports general technical questions. The DarkX 2.2 localhost test verified a complete C++ answer, Markdown rendering and code copying against GPT-OSS 120B. [Live test results](backend/jac/DARKX_22.md#live-acceptance)

## Run locally

```sh
npm ci
npm run dev
```

Run `npm run lint` and `npm run build` before publishing. Use `npm run preview` to check the production build.

## GitHub Pages

The **Publish portfolio to GitHub Pages** workflow checks pull requests targeting `main` and pushes to `main`. It runs lint, checks the published skill snapshot and builds the frontend. A second job runs synthetic DarkX and Contact tests, builds the Jac runtime image and runs its graph tests.

After both jobs pass on `main`, the workflow publishes the tested `dist/` artifact to GitHub Pages. You can also run the workflow manually from the Actions tab. Select `main` to publish. Set the repository’s Pages source to **GitHub Actions**.

The production site uses the `portfolio.hirukshanan.ninja` custom domain in GitHub Pages settings. The site uses the bundled snapshot for Skills and DarkX, and Contact prepares email drafts. The launch works without the CV PDF.

### Other static hosts

Publish `dist/` over HTTPS. Leave `VITE_JAC_API_URL` unset for a static launch. Skills and DarkX use the bundled snapshot, and Contact prepares email drafts.

- At the domain root, project links look like `/#/projects/riven`. At a repository subpath, they look like `/Eng.Dark/#/projects/riven`. Keep the trailing slash on the hosting directory.
- The relative base supports either location. Cache fingerprinted scripts and styles as immutable and revalidate HTML and the graph snapshot on release.
- Update the canonical URL and absolute social preview image URL in `index.html` if the site moves to another domain. Hash routes share the initial HTML and link preview. Use crawlable project URLs if individual projects need distinct previews or sitemap entries.
- Check desktop and mobile layouts, deep links, keyboard navigation, both modes, project media and the Contact email flow before sharing. Set `cvPath` in `src/data/profile.js` when the public CV PDF is ready.

AI and SMTP are disabled by default. See the [Jac deployment guide](backend/jac/deploy/README.md) for the optional backend and the [Contact guide](backend/jac/CONTACT.md) for email delivery.
