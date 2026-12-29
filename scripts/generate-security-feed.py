#!/usr/bin/env python3
"""Generate the public Whister security RSS feed from the live incident register."""

from __future__ import annotations

import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from xml.sax.saxutils import escape

XML_FORBIDDEN = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")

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
    if not isinstance(payload, dict) or not isinstance(payload.get("incidents"), list):
        raise SystemExit("Incident API did not return an incidents list.")
    return payload["incidents"]


def clean_text(value: object) -> str:
    text = str(value or "")
    if XML_FORBIDDEN.search(text):
        raise SystemExit("Incident text contains characters that are not allowed in XML.")
    return text


def item_xml(incident: dict) -> str:
    slug = clean_text(incident.get("slug") or "")
    link = f"{SITE}/security-incident.html?incident={slug}"
    title = clean_text(incident.get("title") or "Untitled incident")
    severity = clean_text(incident.get("severity") or "")
    status = clean_text(incident.get("status") or "")
    summary = clean_text(incident.get("summary") or "")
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
    if OUTPUT.exists():
        previous = OUTPUT.read_text(encoding="utf-8")
        previous_items = re.findall(r"<item>.*?</item>", previous, flags=re.S)
        current_items = re.findall(r"<item>.*?</item>", items, flags=re.S)
        match = re.search(r"<lastBuildDate>(.*?)</lastBuildDate>", previous)
        if match and previous_items == current_items:
            built = match.group(1)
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
    ET.fromstring(xml)
    OUTPUT.write_text(xml, encoding="utf-8")
    print(f"Wrote {len(incidents)} incidents to {OUTPUT}")


if __name__ == "__main__":
    main()
