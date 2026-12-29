#!/usr/bin/env python3
"""Generate the public Whister security RSS feed from the live incident register."""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from xml.sax.saxutils import escape

API = "https://security-api.whisterbrowser.com/public/incidents"
SITE = "https://whisterbeta.whisterbrowser.com"
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "security-feed.xml"


def rfc822(value: object) -> str:
    raw = str(value or "").strip().replace(" ", "T")
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(raw)
    except ValueError:
        parsed = datetime.now(timezone.utc)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return format_datetime(parsed.astimezone(timezone.utc))


def fetch_incidents() -> list[dict]:
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if source:
        payload = json.loads(source.read_text(encoding="utf-8"))
    else:
        request = urllib.request.Request(
            API,
            headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
    incidents = payload.get("incidents") or []
    if not isinstance(incidents, list):
        raise SystemExit("Incident API did not return a list.")
    return incidents


def item_xml(incident: dict) -> str:
    slug = str(incident.get("slug") or "")
    link = f"{SITE}/security-incident.html?incident={slug}"
    title = str(incident.get("title") or "Untitled incident")
    severity = str(incident.get("severity") or "")
    status = str(incident.get("status") or "")
    summary = str(incident.get("summary") or "")
    description = f"Severity: {severity}. Status: {status}. {summary}".strip()
    published = incident.get("created_at") or incident.get("date")
    return "\n".join(
        [
            "    <item>",
            f"      <title>{escape(title)}</title>",
            f"      <link>{escape(link)}</link>",
            f'      <guid isPermaLink="true">{escape(link)}</guid>',
            f"      <pubDate>{escape(rfc822(published))}</pubDate>",
            f"      <category>{escape(severity)}</category>",
            f"      <description>{escape(description)}</description>",
            "    </item>",
        ]
    )


def main() -> None:
    incidents = fetch_incidents()
    items = "\n".join(item_xml(incident) for incident in incidents)
    built = format_datetime(datetime.now(timezone.utc))
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        "    <title>Whister Security incidents</title>\n"
        f"    <link>{escape(SITE + '/security-incidents.html')}</link>\n"
        "    <description>Public Whister security incidents, including severity, status, and summary.</description>\n"
        "    <language>en</language>\n"
        f"    <lastBuildDate>{escape(built)}</lastBuildDate>\n"
        f"{items}\n"
        "  </channel>\n"
        "</rss>\n"
    )
    OUTPUT.write_text(xml, encoding="utf-8")
    print(f"Wrote {len(incidents)} incidents to {OUTPUT}")


if __name__ == "__main__":
    main()
