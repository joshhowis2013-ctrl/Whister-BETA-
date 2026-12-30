# Adding a page or blog post

Copy an existing page in the same group. Do not start from a blank document unless the new page is intentionally unlike the rest of the site.

## Add a public page

1. Create the HTML file at the path you want to publish. Root pages sit next to `index.html`. Blog posts sit in `blog/`.
2. Reuse the matching stylesheets and scripts:
   - Public pages: `whister.css`, usually `ie.css` and `discussions.css`, plus `site-nav.js`. Do not copy the homepage `home.css`, `home-classic.css`, or `home.js` onto other pages.
   - Forum pages: `whister.css`, `forum.css`, `community-icons.js`, `forum-config.js`, `forum.js`, `site-nav.js`
   - Security Center pages: `security.css`, and `security-reviewed.js` when the sidebar shows the review date
3. Copy the navbar from a nearby page and mark the current link with `class="active"` when that pattern is already used.
4. Set a unique `<title>`, `meta name="description"`, and Open Graph tags if the surrounding pages have them. Existing canonical site URLs use `https://whisterbeta.whisterbrowser.com/`.
5. If the page should appear in search results, add a `<url>` entry to `sitemap.xml`. Current entries use the live host and usually omit `.html`.
6. Link the page from the relevant nav or index. `site-nav.js` only enhances an existing `.nav-links` list.
7. Preview from the repository root:

```bash
python3 -m http.server 8765
```

Open the file with its `.html` suffix, for example `http://127.0.0.1:8765/blog/getting-started.html`.

## Add a blog post

1. Copy a recent post such as `blog/getting-started.html` or `blog/beta-4-release.html`.
2. Keep the article structure those posts use: `main.article-wrapper`, `a.back-link` back to `index.html`, `header` with `article-meta` and `article-title`, and `article.article-content`.
3. Point stylesheets and scripts at `../whister.css`, `../discussions.css`, `../ie.css`, `../whister.js`, and `../site-nav.js` when the copied post includes them. Query strings on CSS files are not identical across posts; match the file you copied, then bump the query if you change that CSS.
4. Add a card to `blog/index.html` in the `blog-grid`. Cards use `article.blog-card`, a date, title, excerpt, and a `btn-read-article` link to the new file.
5. Add the post to `sitemap.xml`.
6. If the post includes a download button, use the current allowlisted installer URL and add `data-release-windows` when the button should follow `releases/latest.json`. Include `release-links.js` if the page needs those attributes filled in. Many older posts hard-code a historical installer URL and do not load `release-links.js`.

## Checklist

- The page loads over a local root server, including CSS, logo, and scripts.
- Nav links work from both the new page and the pages that should point to it.
- No API or query value is written with `innerHTML`.
- Any new third-party origin is added to `_headers`.
- The new file is meant to be public. If it is documentation or tooling, put it under `docs/` or add it to `.assetsignore`.
- `forum-login.html` is unchanged unless the task is the forum sign-in page.

## What not to do

- Do not add a Markdown file at the repository root and expect it to stay private. Only paths in `.assetsignore` are kept off the Wrangler upload.
- Do not link a new download URL that is outside the allowlist in `release-links.js`.
- Do not add CDN scripts without updating the CSP in `_headers`.
