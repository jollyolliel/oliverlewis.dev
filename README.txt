Oliver Lewis — portfolio (static site, no build step)

Run locally (PowerShell, inside this folder):
    python -m http.server 5517
then open http://localhost:5517

Edit text and leave comments in the browser
    python tools/edit_server.py
then open http://localhost:5518/?edit
    Edit text   click any text and type. Enter finishes, Shift+Enter adds a line break.
                The black boxes on WORK / LET'S BUILD edit those pixel words.
    Projects    the panel for the project sheets (title, intro, points, buttons, captions).
    Comment     switch to Comment, click anything, write a note. A numbered pin marks it;
                the Comments panel lists them (resolve / delete). Saved to comments.json.
    Save        Ctrl+S or the Save button. Edits go straight into index.html / projects.js,
                and the previous version is copied to .edit-backups/ first (newest 30 kept).
    Animations are paused in edit mode so the page shows index.html exactly; reload without ?edit to see them.
    The server only listens on this computer (127.0.0.1). Without it, ?edit opens read-only.

Files
    index.html   content + structure
    projects.js  project sheet content (the panel that opens when you click a project card)
    style.css    design tokens at the top (:root) — colours, fonts, easing
    script.js    all motion: preloader, smooth scroll, hero letters, word assembly,
                 process steps, pixel-type canvases, orbiting pills, badge, dock, cursor
    editor/      the ?edit mode (only loaded when editing)
    tools/edit_server.py  the local server that saves edits and comments
    assets/fonts Instrument Serif, Silkscreen, JetBrains Mono (self-hosted)

External (loaded from CDNs, the site still works if they fail)
    Archivo variable font — Google Fonts
    Lenis smooth scroll   — unpkg.com/lenis

Contact: contact@oliverlewis.dev (the email button copies it; GitHub button beside it; footer).

Projects
    Cards open a detail sheet. Its text, links and screenshots live in projects.js
    (or edit them in ?edit mode). Screenshots are self-hosted in assets/img/shots/
    (copied from the GitHub repos). Ctrl/Cmd-click a card to go to GitHub / the site directly.

Project backgrounds (assets/img/)
    bg-integrated.jpg  zoom burst      bg-gorillas.jpg  horizontal pan
    bg-alison.jpg      spin            bg-agent.jpg     diagonal pan
    bg-phone-dither.png  Atkinson dither: the image keeps its colour, the dots are ink only (--mono: ink on paper)
    bg-alison.jpg is now only the backdrop behind agent-monitor's "Night mode" screenshot.

    integrated, gorillas, agent, alison: AI images from ElevenLabs, fitted with tools/prep_background.py
        python tools/prep_background.py in.png assets/img/bg-gorillas.jpg               crop to 16:11, 1280x880
        python tools/prep_background.py in.png assets/img/bg-agent.jpg --streak 32,70   + diagonal motion blur
        python tools/prep_background.py in.png assets/img/bg-phone-dither.png --dither  + black-and-white dither
    All five are AI images now. The old painted versions are kept in assets/img/painted/
    (tools/make_backgrounds.py can still regenerate them; needs Pillow, NumPy, SciPy).

Notes
    - The preloader shows once per browser session (sessionStorage "ol-seen").
      To see it again: open a new tab, or run sessionStorage.clear() in the console.
    - Everything respects "reduce motion" in the OS: animations are skipped.
    - Badge, doodles and pixel icons are original SVGs drawn for this site.
      Streamline packs you liked are premium; if you buy a licence, export SVGs
      into assets/icons/ and swap them in.

SEO and link previews
    index.html <head>  title, description, canonical (https://oliverlewis.dev/), Open Graph + Twitter
                       tags, and JSON-LD (Person, ProfilePage, and the three projects).
                       If the domain ever changes, update it there and in robots.txt, sitemap.xml.
    robots.txt         lets everything be crawled and points to the sitemap
    sitemap.xml        the one page + its images. Bump <lastmod> when the content changes.
    llms.txt           a plain-text summary for AI search tools
    favicon.svg/.ico, apple-touch-icon.png, icon-192/512.png, site.webmanifest   pixel bolt icons
    assets/og.png      1200x630 preview image shown when the link is shared. Source: tools/og.html
                       (the command to regenerate it is at the top of that file).

Deploying (Cloudflare Workers, static assets only; see README.md)
    pnpm install, then pnpm deploy. wrangler.jsonc serves this folder; .assetsignore is an allowlist
    of the public files, so anything new must be added there to go live. _headers caches style.css
    and script.js for a year: always bump their ?v= in index.html when they change.
