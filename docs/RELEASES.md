# Automatic download links

The homepage, download thank-you page, and macOS page read `releases/latest.json`. The committed file is the no-JavaScript fallback as well as the live source.

## Current seed

The beta channel is seeded from the current public release:

- Version `4.0`
- Installer `WhisterAnimatedSetup-160.0.8171.2.exe`
- URL `https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/4.0/WhisterAnimatedSetup-160.0.8171.2.exe`
- SHA-256 `df59c7a62f38ea2fc433b98b12f45113e3c0aab731df32b2f0685c4680a3d2cb`
- Size `263000178` bytes
- macOS installer: none

Allowed installer URLs:

- `https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/`
- `https://github.com/joshhowis2013-ctrl/Whister-Browser-Patches-/releases/download/`
- `https://beta-updates.whisterbrowser.com/`

## Publishing a release

There are two update paths:

1. `Whister-Browser-Patches-` publishes a release, and the `whister-releases` GitHub App sends a `repository_dispatch` to this repository with event type `whister-release-published`.
2. A non-draft release is published on `Whister-BETA-` itself. The workflow finds the single `WhisterAnimatedSetup-*.exe` asset and builds the same payload from that release.

`.github/workflows/update-download-links.yml` then:

1. Copies every payload field into environment variables.
2. Rejects a version that does not match `^[0-9.]+$`, a SHA-256 that is not 64 hex characters, or a URL outside the allowlist.
3. Downloads the Windows installer and checks the SHA-256 and byte size.
4. Updates the matching channel in `releases/latest.json`.
5. Skips a prerelease when the channel is `stable`.
6. Commits to `main` as `whister-releases[bot]` when `WHISTER_RELEASES_APP_ID` and `WHISTER_RELEASES_PRIVATE_KEY` are set. Otherwise it falls back to `GITHUB_TOKEN`.

A release whose name or tag contains `beta`, or that is marked prerelease, updates the beta entry. macOS stays "coming soon" while `macos_installer_url` is null.

## Manual test

`workflow_dispatch` on this workflow defaults to a dry run. It validates the payload and downloads the installer, and it commits only when `apply` is true.

Until this workflow exists on `main`, GitHub will not offer that manual run. A local dry run against the current release:

```bash
RELEASE_VERSION=4.0 \
RELEASE_TAG=4.0 \
RELEASE_NAME='Whister browser 2.0 beta 4' \
RELEASE_CHANNEL=beta \
RELEASE_PRERELEASE=false \
RELEASE_WINDOWS_URL='https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/4.0/WhisterAnimatedSetup-160.0.8171.2.exe' \
RELEASE_SHA256=df59c7a62f38ea2fc433b98b12f45113e3c0aab731df32b2f0685c4680a3d2cb \
RELEASE_SIZE=263000178 \
RELEASE_MACOS_URL='' \
RELEASE_URL='https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/tag/4.0' \
RELEASE_PUBLISHED_AT='2026-12-22T13:23:50Z' \
RELEASE_DRY_RUN=true \
python3 scripts/update-download-links.py
```

## Repository setup

Add these Actions secrets on `Whister-BETA-`:

- `WHISTER_RELEASES_APP_ID`
- `WHISTER_RELEASES_PRIVATE_KEY`

The GitHub App needs permission to write repository contents so the commit can land on `main` and start the production deploy. Branch protection currently blocks force pushes and deletion only. This workflow does not change those rules.
