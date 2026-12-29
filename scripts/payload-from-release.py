#!/usr/bin/env python3
"""Build update-download-links outputs from a GitHub release event."""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

VERSION_RE = re.compile(r"^[0-9.]+$")
FILE_VERSION_RE = re.compile(r"(\d+(?:\.\d+)+)")


def fail(message: str) -> None:
    print(message, file=sys.stderr)
    raise SystemExit(1)


def download_sha256(url: str) -> tuple[str, int]:
    request = urllib.request.Request(url, headers={"User-Agent": "WhisterReleaseUpdater/1.0"})
    digest = hashlib.sha256()
    size = 0
    with urllib.request.urlopen(request, timeout=120) as response:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            digest.update(chunk)
            size += len(chunk)
    return digest.hexdigest(), size


def main() -> None:
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    if not event_path:
        fail("GITHUB_EVENT_PATH is missing")
    event = json.loads(Path(event_path).read_text(encoding="utf-8"))
    release = event.get("release") or {}
    if release.get("draft"):
        fail("Draft releases do not update download links")

    assets = release.get("assets") or []
    installers = [
        asset for asset in assets
        if str(asset.get("name") or "").startswith("WhisterAnimatedSetup-")
        and str(asset.get("name") or "").endswith(".exe")
    ]
    if len(installers) != 1:
        fail("Release must contain exactly one WhisterAnimatedSetup-*.exe asset")

    installer = installers[0]
    url = installer.get("browser_download_url") or ""
    tag = str(release.get("tag_name") or "")
    name = str(release.get("name") or tag)
    version = tag if VERSION_RE.fullmatch(tag) else ""
    if not version:
        match = FILE_VERSION_RE.search(str(installer.get("name") or ""))
        version = match.group(1) if match else ""
    if not VERSION_RE.fullmatch(version):
        fail("Could not derive a version matching ^[0-9.]+$")

    prerelease = bool(release.get("prerelease"))
    label = f"{tag} {name}".lower()
    channel = "beta" if prerelease or "beta" in label else "stable"

    macos = None
    for asset in assets:
        asset_name = str(asset.get("name") or "").lower()
        if asset_name.endswith(".dmg") or asset_name.endswith(".pkg"):
            macos = asset.get("browser_download_url")
            break

    digest = str(installer.get("digest") or "")
    size = int(installer.get("size") or 0)
    if digest.startswith("sha256:") and len(digest) == 71 and size > 0:
        sha256 = digest.split(":", 1)[1].lower()
    else:
        sha256, size = download_sha256(url)

    outputs = {
        "version": version,
        "tag": tag,
        "name": name,
        "channel": channel,
        "prerelease": "true" if prerelease else "false",
        "windows_installer_url": url,
        "windows_installer_sha256": sha256,
        "windows_installer_size": str(size),
        "macos_installer_url": macos or "",
        "release_url": str(release.get("html_url") or ""),
        "published_at": str(release.get("published_at") or ""),
    }
    output_path = os.environ.get("GITHUB_OUTPUT")
    if not output_path:
        print(json.dumps(outputs, indent=2))
        return
    with open(output_path, "a", encoding="utf-8") as handle:
        for key, value in outputs.items():
            if "\n" in value:
                fail(f"{key} contains a newline")
            handle.write(f"{key}={value}\n")


if __name__ == "__main__":
    main()
