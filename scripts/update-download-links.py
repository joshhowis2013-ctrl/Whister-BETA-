#!/usr/bin/env python3
"""Validate a release payload, verify the Windows installer, and update releases/latest.json."""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LATEST = ROOT / "releases" / "latest.json"
VERSION_RE = re.compile(r"^[0-9.]+$")
SHA_RE = re.compile(r"^[0-9a-fA-F]{64}$")
ALLOWED_PREFIXES = (
    "https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/",
    "https://github.com/joshhowis2013-ctrl/Whister-Browser-Patches-/releases/download/",
    "https://beta-updates.whisterbrowser.com/",
)


class PayloadError(SystemExit):
    pass


def fail(message: str) -> None:
    raise PayloadError(message)


def env(name: str, default: str = "") -> str:
    return (os.environ.get(name) or default).strip()


def allowed_url(url: str) -> bool:
    return any(url.startswith(prefix) for prefix in ALLOWED_PREFIXES)


def parse_bool(value: str) -> bool:
    lowered = value.lower()
    if lowered in {"true", "1", "yes"}:
        return True
    if lowered in {"false", "0", "no", ""}:
        return False
    fail(f"prerelease must be true or false, got {value!r}")
    return False


def read_payload() -> dict:
    version = env("RELEASE_VERSION")
    tag = env("RELEASE_TAG")
    name = env("RELEASE_NAME")
    channel = env("RELEASE_CHANNEL")
    sha256 = env("RELEASE_SHA256").lower()
    size_raw = env("RELEASE_SIZE")
    windows_url = env("RELEASE_WINDOWS_URL")
    macos_url = env("RELEASE_MACOS_URL")
    release_url = env("RELEASE_URL")
    published_at = env("RELEASE_PUBLISHED_AT")

    if not VERSION_RE.fullmatch(version):
        fail("version must match ^[0-9.]+$")
    if channel not in {"beta", "stable"}:
        fail("channel must be beta or stable")
    if not SHA_RE.fullmatch(sha256):
        fail("windows_installer_sha256 must be 64 hex characters")
    if not size_raw.isdigit() or int(size_raw) <= 0:
        fail("windows_installer_size must be a positive integer")
    if not windows_url.startswith("https://") or not allowed_url(windows_url):
        fail("windows_installer_url must be https on the release allowlist")
    if macos_url and (not macos_url.startswith("https://") or not allowed_url(macos_url)):
        fail("macos_installer_url must be null or an allowlisted https URL")
    if not tag or not name or not release_url or not published_at:
        fail("tag, name, release_url, and published_at are required")

    return {
        "version": version,
        "tag": tag,
        "name": name,
        "channel": channel,
        "prerelease": parse_bool(env("RELEASE_PRERELEASE", "false")),
        "windows_installer_url": windows_url,
        "windows_installer_sha256": sha256,
        "windows_installer_size": int(size_raw),
        "macos_installer_url": macos_url or None,
        "release_url": release_url,
        "published_at": published_at,
    }


def download_and_verify(url: str, expected_sha: str, expected_size: int) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": "WhisterReleaseUpdater/1.0"})
    digest = hashlib.sha256()
    size = 0
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            if response.status != 200:
                fail(f"installer download returned HTTP {response.status}")
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                digest.update(chunk)
                size += len(chunk)
    except urllib.error.HTTPError as error:
        fail(f"installer download failed: HTTP {error.code}")
    except urllib.error.URLError as error:
        fail(f"installer download failed: {error.reason}")

    actual = digest.hexdigest()
    if size != expected_size:
        fail(f"installer size mismatch: downloaded {size}, payload {expected_size}")
    if actual != expected_sha:
        fail(f"installer sha256 mismatch: downloaded {actual}, payload {expected_sha}")


def update_latest(entry: dict) -> bool:
    current = {"beta": None, "stable": None}
    if LATEST.exists():
        current = json.loads(LATEST.read_text(encoding="utf-8"))
    channel = entry["channel"]
    if channel == "stable" and entry["prerelease"]:
        print("Prerelease skipped for the stable channel.")
        return False
    if current.get(channel) == entry:
        print(f"{channel} entry is already current.")
        return False
    current[channel] = entry
    LATEST.parent.mkdir(parents=True, exist_ok=True)
    LATEST.write_text(json.dumps(current, indent=2) + "\n", encoding="utf-8")
    print(f"Updated releases/latest.json for {channel} {entry['version']}.")
    return True


def main() -> None:
    payload = read_payload()
    download_and_verify(
        payload["windows_installer_url"],
        payload["windows_installer_sha256"],
        payload["windows_installer_size"],
    )
    if env("RELEASE_DRY_RUN").lower() in {"1", "true", "yes"}:
        print(json.dumps(payload, indent=2))
        print("Dry run complete. releases/latest.json was not changed.")
        return
    changed = update_latest(payload)
    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as handle:
            handle.write(f"changed={'true' if changed else 'false'}\n")


if __name__ == "__main__":
    try:
        main()
    except PayloadError as error:
        print(error, file=sys.stderr)
        raise SystemExit(1)
