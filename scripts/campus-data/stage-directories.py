"""Local review only. Extract public location names, not staff contact information."""
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
from urllib.parse import urljoin


class Directory(HTMLParser):
    def __init__(self, kind, url):
        super().__init__()
        self.kind, self.url = kind, url
        self.tag = self.heading = self.parent = ""
        self.text, self.rows, self.cells = [], [], []

    def handle_starttag(self, tag, attrs):
        if tag in ("h2", "td"):
            self.tag, self.text = tag, []
        if tag == "tr":
            self.cells = []
        if self.kind == "housing" and tag == "a":
            href = dict(attrs).get("href", "")
            if "neighborhood-overview-" in href or "marshall.ucsd.edu/about-us/ridge-walk" in href:
                self.rows.append({"mapOrOverview": urljoin(self.url, href)})

    def handle_data(self, data):
        if self.tag:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            value = " ".join(" ".join(self.text).split())
            if tag == "h2":
                self.heading = value
                if value in ("Price Center", "Student Center"):
                    self.parent = value
                if self.kind == "hdh" and value:
                    self.rows.append({"venue": value})
            else:
                self.cells.append(value)
            self.tag = ""
        if (tag == "tr" and self.kind == "directory" and self.parent
                and self.heading == "Restaurants / Dining" and len(self.cells) == 3
                and self.cells[0] not in ("Room Name", "")):
            self.rows.append(dict(zip(("venue", "levelLabel", "unit"), self.cells), parent=self.parent))


sources = {
    "directory": "https://universitycenters.ucsd.edu/visit/directory.html",
    "hdh": "https://hdh-web.ucsd.edu/dining/apps/diningservices/Restaurants/Restaurants",
    "housing": "https://hdhughousing.ucsd.edu/living-on-campus/neighborhoods/index.html",
}
out = Path(__file__).resolve().parents[2] / "data/campus/imports/generated/ucsd"
out.mkdir(parents=True, exist_ok=True)
at = datetime.now(timezone.utc)
records = {}
for kind, url in sources.items():
    html = subprocess.check_output(["curl", "--fail", "--silent", "--show-error", "--location",
                                    "--proto", "=https", "--proto-redir", "=https", "--max-time", "25", url])
    parser = Directory(kind, url)
    parser.feed(html.decode("utf-8"))
    if not parser.rows:
        raise ValueError(f"No {kind} records. Check the source format; previous snapshot retained.")
    records[kind] = {"source": url, "records": parser.rows}
path = out / ("directories-" + at.strftime("%Y%m%dT%H%M%SZ") + ".json")
prior = sorted(out.glob("directories-*.json"))
changes = {}
if prior:
    older = json.loads(prior[-1].read_text())["sources"]
    for kind in records:
        before = {json.dumps(row, sort_keys=True) for row in older[kind]["records"]}
        after = {json.dumps(row, sort_keys=True) for row in records[kind]["records"]}
        changes[kind] = {"addedOrChanged": sorted(after-before), "missingOrChanged": sorted(before-after)}
path.write_text(json.dumps({"checked": at.isoformat(), "sources": records, "reviewChanges": changes,
                            "usage": "local comparison; missing does not mean closed"}, indent=2))
print({kind: len(value["records"]) for kind, value in records.items()})
