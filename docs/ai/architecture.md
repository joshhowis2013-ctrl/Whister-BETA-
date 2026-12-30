# Architecture

This repository publishes a static website. Pages are HTML files. Shared presentation lives in CSS and JavaScript next to those pages. There is no compile step in the tree.

## Request path

1. A browser requests a path on the deployed host.
2. The host serves files from the repository root, minus paths listed in `.assetsignore`.
3. `_headers` supplies response headers for those assets, including a report-only Content Security Policy.
4. Page JavaScript may then call APIs that are **not** part of this repository.

`.assetsignore` says Wrangler reads that ignore file before upload and that `assets.directory` is `"."` in a generated `wrangler.jsonc`. That generated config is not committed here.

Local preview with `python3 -m http.server` serves the same files, but it does not apply `_headers` or `.assetsignore`, and it does not map extensionless URLs to `.html` files.

## Page groups

**Public site.** `index.html`, blog posts under `blog/`, `privacy.html`, `newsletter.html`, `download-thanks.html`, `Thank-you.html`, `whister-macos/`, and `whister_friendly_privacy_companion (1).html`. Most of these use `whister.css` and `site-nav.js`. The homepage also loads `home.css`, `home-classic.css`, and `home.js`, and self-hosts its fonts from `fonts/`. The newsletter page uses `style.css`. The privacy page uses inline CSS. The privacy companion page loads Tailwind and other libraries from CDNs.

The homepage default is the revamped design. A footer switch can show the older homepage on the same `index.html`, remembered in `localStorage`. `home.js` fills the status facts from `releases/latest.json` and opens gallery pictures in a lightbox.

**Community.** `community.html`, `forum-new.html`, `forum-thread.html`, `forum-user.html`, `forum-mod.html`, `forum-login.html`, `community-guidelines.html`, and `discussions.html`. Forum pages load `forum-config.js` and `forum.js`. Discussions load `discussions.js`, which queries the public GitHub GraphQL API for this repository.

**Security Center.** `security.html`, `security-incidents.html`, `security-incident.html`, `security-analytics.html`, `security-activity.html`, `security-controls.html`, `security-next-steps.html`, `security-login.html`, `security-signin.html`, `account.html`, and `security-update.html`. These pages use `security.css` or `security-update.css`. Several of them call `https://security-api.whisterbrowser.com`. Sign-in for that center is a link to that API’s `/login` path. `account.html` also links to the API’s Cloudflare Access logout path.

## Data the site reads

| Source | Where it is used |
| --- | --- |
| `releases/latest.json` | `release-links.js`, `whister.js`, `script.js`, and homepage status facts in `home.js` |
| `https://security-api.whisterbrowser.com` | Security Center pages and the RSS generator |
| `https://forum-api.whisterbrowser.com` or the preview forum API in `forum-config.js` | Forum pages |
| `https://api.github.com` | Discussions list, account GitHub activity, security activity |
| MailerLite form endpoints | Newsletter forms on the home and newsletter pages |

`security-feed.xml` is a generated snapshot of the public incident register. `scripts/generate-security-feed.py` writes it. If the register cannot be read, the script leaves the existing feed unchanged and exits successfully.

## Download metadata

`releases/latest.json` currently has a `beta` object and `"stable": null`. Home, download-thanks, and macOS pages mark links with `data-release-windows`, `data-release-macos`, `data-release-version`, and similar attributes. `release-links.js` applies the JSON when the installer URL is on the allowlist.

`.github/workflows/update-download-links.yml` can refresh that JSON from a GitHub release on this repository, from a `whister-release-published` dispatch, or from `workflow_dispatch`. `docs/RELEASES.md` is the detailed procedure.

## What is not in this repository

- The Whister browser implementation and installer build
- The security API Worker and its data store
- The forum API Worker and its data store
- Production Wrangler config and the production build that generates it
- MailerLite, GitHub, and Google account configuration

Forks need replacements for those services. See [forking.md](forking.md).
