#!/usr/bin/env python3
"""Copy payload fields for the current event without dropping valid empty values."""

from __future__ import annotations

import json
import os
import sys

FIELDS = (
    "version",
    "tag",
    "name",
    "channel",
    "prerelease",
    "windows_installer_url",
    "windows_installer_sha256",
    "windows_installer_size",
    "macos_installer_url",
    "release_url",
    "published_at",
)


def fail(message: str) -> None:
    print(message, file=sys.stderr)
    raise SystemExit(1)


def as_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def load_object(name: str) -> dict:
    raw = os.environ.get(name, "")
    if not raw or raw == "null":
        return {}
    data = json.loads(raw)
    if data is None:
        return {}
    if not isinstance(data, dict):
        fail(f"{name} must be a JSON object")
    return data


def source_for_event(event_name: str) -> dict:
    if event_name == "release":
        return load_object("RELEASE_OUTPUTS")
    if event_name == "repository_dispatch":
        return load_object("CLIENT_PAYLOAD")
    if event_name == "workflow_dispatch":
        return load_object("DISPATCH_INPUTS")
    fail(f"Unsupported event {event_name!r}")
    return {}


def main() -> None:
    event_name = os.environ.get("EVENT_NAME") or os.environ.get("GITHUB_EVENT_NAME") or ""
    source = source_for_event(event_name)
    outputs = {field: as_text(source.get(field)) for field in FIELDS}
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
