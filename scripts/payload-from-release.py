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
TAG_VERSION_RE = re.compile(r"^v?(\d+(?:\.\d+)+)$")
INSTALLER_NAME_RE = re.compile(r"^WhisterAnimatedSetup-(\d+\.\d+\.\d+\.\d+)\.exe$")
CHANNEL_NOTE_RE = re.compile(r"(?im)^channel:\s*(beta|stable)\s*$")


def fail(message: str) -> None:
    print(message, file=sys.stderr)
    raise SystemExit(1)


def write_outputs(outputs: dict[str, str]) -> None:
    output_path = os.environ.get("GITHUB_OUTPUT")
    if not output_path:
        print(json.dumps(outputs, indent=2))
        return
    with open(output_path, "a", encoding="utf-8") as handle:
        for key, value in outputs.items():
            if "\n" in value:
                fail(f"{key} contains a newline")
            handle.write(f"{key}={value}\n")


def skip(message: str) -> None:
    print(message)
    write_outputs({"skip": "true"})
    raise SystemExit(0)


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


def installer_assets(assets: list) -> list:
    matches = []
    for asset in assets:
        name = str(asset.get("name") or "")
        if name.startswith("WhisterAnimatedSetup-") and name.endswith(".exe"):
            matches.append(asset)
    return matches


def derive_version(tag: str, installer_name: str) -> str:
    tag_match = TAG_VERSION_RE.fullmatch(tag.strip())
    tag_version = tag_match.group(1) if tag_match else ""
    file_match = INSTALLER_NAME_RE.fullmatch(installer_name)
    file_version = file_match.group(1) if file_match else ""
    if tag_version and VERSION_RE.fullmatch(tag_version):
        return tag_version
    if file_version:
        return file_version
    loose = re.search(r"(\d+(?:\.\d+)+)", installer_name)
    return loose.group(1) if loose else ""


def derive_channel(tag: str, name: str, body: str, prerelease: bool) -> str:
    note = CHANNEL_NOTE_RE.search(body or "")
    if note:
        return note.group(1).lower()
    label = f"{tag} {name}".lower()
    if prerelease or "beta" in label:
        return "beta"
    return "stable"


def main() -> None:
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    if not event_path:
        fail("GITHUB_EVENT_PATH is missing")
    event = json.loads(Path(event_path).read_text(encoding="utf-8"))
    release = event.get("release") or {}
    if release.get("draft"):
        fail("Draft releases do not update download links")

    assets = release.get("assets") or []
    installers = installer_assets(assets)
    if len(installers) == 0:
        skip("Release has no WhisterAnimatedSetup-*.exe asset; skipping download-link update")
    if len(installers) != 1:
        fail("Release must contain exactly one WhisterAnimatedSetup-*.exe asset")

    installer = installers[0]
    installer_name = str(installer.get("name") or "")
    url = installer.get("browser_download_url") or ""
    tag = str(release.get("tag_name") or "")
    name = str(release.get("name") or tag)
    version = derive_version(tag, installer_name)
    if not VERSION_RE.fullmatch(version):
        fail("Could not derive a version matching ^[0-9.]+$")

    prerelease = bool(release.get("prerelease"))
    channel = derive_channel(tag, name, str(release.get("body") or ""), prerelease)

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

    write_outputs(
        {
            "skip": "false",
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
    )


if __name__ == "__main__":
    main()
