# Forking and rebranding

A fork of this repository is a copy of the website, not a copy of the Whister browser, the security API, or the forum API. Replace every Whister-specific name, host, and remote endpoint before treating the fork as a separate site.

You can find the patches and files for the browser at https://github.com/joshhowis2013-ctrl/Whister-Browser-Patches-

This repository has no `LICENSE` file. Check with the copyright holder before redistributing a fork. `chromium/BRANDING` currently says `Copyright 2026 The Whister Authors. All rights reserved.`

## Branding

Search the tree for `Whister`, `whister`, and `whister-logo.png`. Update at least:

- Page titles, descriptions, Open Graph tags, and footer copyright lines
- `whister-logo.png` and favicon links
- Visible product copy on the home, blog, community, and Security Center pages
- `chromium/BRANDING` if you keep that file
- `CODE_OF_CONDUCT.md` and `community-guidelines.html`

`chromium/`, `apps/`, `projects/`, and `prompts/` are not required to run the website. `.assetsignore` already excludes those trees from upload.

## Domains and public URLs

Replace the live host `https://whisterbeta.whisterbrowser.com` in:

- `README.md`
- `robots.txt`
- `sitemap.xml`
- Open Graph and canonical URLs in HTML
- `scripts/generate-security-feed.py` (`SITE`)
- `security-feed.xml` after regenerating the feed

Other hosts that appear in this repository and are not defined here:

- `https://beta-updates.whisterbrowser.com/`
- `https://search.whisterbrowser.com`
- `https://whisterbrowser.com` references on the privacy page

Point those at services you control, or remove the features that need them.

## Release download links

Download buttons and automation currently trust:

- GitHub releases on `joshhowis2013-ctrl/Whister-BETA-`
- GitHub releases on `joshhowis2013-ctrl/Whister-Browser-Patches-`
- `https://beta-updates.whisterbrowser.com/`

Update all of the following together:

- `releases/latest.json`
- Hard-coded fallback hrefs in HTML
- Allowlists in `release-links.js`, `whister.js`, `script.js`, and `scripts/update-download-links.py`
- Prefix checks in `docs/RELEASES.md` if you keep that document
- Installer filename pattern in `scripts/payload-from-release.py` (`WhisterAnimatedSetup-<version>.exe`)

If the fork will publish its own GitHub releases, retarget `.github/workflows/update-download-links.yml` only after the allowlist and payload scripts match the new release layout. Optional Actions secrets `WHISTER_RELEASES_APP_ID` and `WHISTER_RELEASES_PRIVATE_KEY` are repository settings, not files in this tree.

## External security and forum APIs

These APIs are separate services. This repository only contains the browser client.

**Security API** (`https://security-api.whisterbrowser.com`):

- `security.js`
- Inline scripts in `account.html`, `security-incident.html`, `security-activity.html`, and `security-analytics.html`
- Sign-in and logout links on `security-login.html` and `account.html`
- `scripts/generate-security-feed.py`
- `connect-src` in `_headers`

**Forum API** (`https://forum-api.whisterbrowser.com`, plus the preview host and preview API in `forum-config.js`):

- `forum-config.js` (`apiBase`, preview hostname pattern, `discussionsUrl`, `signInUrl`)
- Fallback API URL in `forum.js`
- `connect-src` in `_headers`

Until a fork has its own APIs, Security Center and forum pages will keep calling the original hosts. GitHub Discussions links and `discussions.js` also point at `joshhowis2013-ctrl/Whister-BETA-`. Change the owner and repository name in `discussions.js`, `discussions.html`, `community.html`, `forum-config.js`, and `security-activity.html`.

## Other third parties

- MailerLite form actions and scripts on `index.html` and `newsletter.html`
- Google reCAPTCHA on those forms
- CDN scripts on `whister_friendly_privacy_companion (1).html`
- Gemini API calls on that same privacy companion page

Replace or remove those integrations, then update `_headers` so the CSP matches the remaining origins.

## Deployment on a fork

This repository does not commit Wrangler config. `.assetsignore` and `_headers` are the deploy-related files that *are* committed. A fork needs its own Cloudflare Workers (or other static host) setup, its own generated config, and its own DNS.

Keep `AGENTS.md`, `docs/`, and other non-page files listed in `.assetsignore` so they are not published.

## After rebranding

1. Serve the fork locally and click through home, blog, community, and Security Center pages.
2. Confirm download links resolve to the fork’s installers or to an intentional placeholder.
3. Confirm the browser network panel no longer calls the original security, forum, or GitHub endpoints, unless that is deliberate.
4. Confirm `sitemap.xml` and `robots.txt` use the fork’s host.
5. Confirm documentation files are ignored by the upload config.
