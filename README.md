# oliverlewis.dev

Oliver Lewis's personal site: a static page served from a Cloudflare Worker (static assets only,
no Worker script) on `oliverlewis.dev` and `www.oliverlewis.dev`.

```sh
pnpm install
pnpm dev      # local preview through wrangler
pnpm deploy   # publish to Cloudflare
```

- The site files sit at the repo root (`index.html`, `style.css`, `script.js`, `projects.js`, `assets/`...).
- `.assetsignore` is an allowlist: only the files it names are uploaded, so `editor/`, `tools/`,
  notes and config never go public. Add new public files there.
- `_headers` sets caching and security headers. `404.html` is the not-found page.
- Editing, the local edit server and design notes: see `README.txt`.
