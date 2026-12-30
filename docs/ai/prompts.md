# Example prompts

Use these with an AI coding assistant after it has read `AGENTS.md`. Replace names and URLs when working in a fork.

## Add a blog post

```text
Read AGENTS.md and docs/ai/adding-a-page.md. Add a blog post at blog/example-post.html by copying blog/getting-started.html. Use the title "Example post" and a short placeholder article. Add a matching card at the top of blog/index.html and a sitemap.xml entry for https://whisterbeta.whisterbrowser.com/blog/example-post. Do not change download URLs, forum pages, or Security Center pages. Preview with python3 -m http.server from the repo root and confirm the new post and the blog index load.
```

## Add a public page

```text
Read AGENTS.md. Add a public page named changelog.html that uses whister.css, ie.css, discussions.css, and site-nav.js, with the same navbar pattern as community-guidelines.html. Link it from the home page nav. Add it to sitemap.xml. Do not add new third-party scripts. Serve the repo root locally and check the page, CSS, and nav.
```

## Fix download fallbacks after a release JSON change

```text
Read docs/RELEASES.md and releases/latest.json. The beta installer metadata in releases/latest.json is the source of truth. Update hard-coded Windows download hrefs on index.html and download-thanks.html so the no-JavaScript fallback matches that JSON. Keep every URL on the allowlist in release-links.js. Do not edit the download-links workflow unless the allowlist itself must change.
```

## Rebrand a fork

```text
Read docs/ai/forking.md. This checkout is a fork named Example Browser. Replace Whister product names, the live host, GitHub owner/repo links, download allowlists, and the security and forum API origins with the values I provide next. Leave apps/, projects/, prompts/, and chromium/ alone. Update _headers connect-src to match the new API origins. List every remaining original host you could not replace.
```

## Review a Security Center change

```text
Read AGENTS.md, especially the user-content and CSP rules. Review the current diff for XSS and CSP issues. Flag any innerHTML, insertAdjacentHTML, or document.write that includes API, query, or form data without escaping. Flag any new script, style, connect, frame, or form origin that is missing from _headers. Do not modify forum-login.html.
```

## Keep docs off the live site

```text
Read .assetsignore. I added Markdown under docs/ai/ and AGENTS.md at the repo root. Make sure those files will not be uploaded with the static site. Do not remove real pages, CSS, JS, images, blog posts, or security-feed.xml from the upload. Explain which ignore rules cover each new file.
```
