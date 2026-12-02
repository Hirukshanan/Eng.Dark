# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Static hosting

Run `npm ci` and `npm run build`. Publish the contents of `dist/` on a static file host. Leave `VITE_JAC_API_URL` unset for a static-only deployment.

- Root deployment uses `/#/projects/riven`.
- Repository-subpath deployment uses `/Eng.Dark/#/projects/riven`. Serve the deployment directory with its trailing slash.
- Direct links, refresh and browser history use the fragment. The server only receives the hosting path. A URL such as `/projects/riven` without the fragment depends on host-specific routing and is outside the supported static URL format.
- Unknown portfolio fragments return to Home. Unknown project IDs display a project-not-found page. Awards and Gallery currently return to Home. Their visibility is controlled by `src/data/visibility.js`.

The relative Vite base lets one build resolve public images, icons, JavaScript and `skill-network.json` from either directory. Configure HTTPS and host security headers before publishing. Cache fingerprinted JavaScript and CSS as immutable, and revalidate HTML and the graph snapshot when releasing changes.

The initial HTML includes site-wide search and social metadata. Page titles and descriptions update after React loads. Fragment routes share one initial HTML response, so social preview crawlers may show the site-wide metadata. Set canonical URLs, a sitemap and production social image URLs once the final domain and route strategy are selected.

For public Jac hosting, follow the private runtime and reverse-proxy requirements in [the Jac guide](backend/jac/README.md), [DarkX guide](backend/jac/DARKX.md) and [Contact guide](backend/jac/CONTACT.md).
