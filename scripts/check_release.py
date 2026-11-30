"""Manual release gate; no network or TDX requests."""
import json
from pathlib import Path
from station_validation import MODES

def main():
    p = Path("data/stations.json")
    if not p.exists():
        raise SystemExit("BLOCKED: verified station database missing")
    d = json.loads(p.read_text(encoding="utf-8"))
    if d.get("schemaVersion") != 1:
        raise SystemExit("BLOCKED: invalid schema")
    rows = d["stations"]
    ids = set()
    counts = dict.fromkeys(MODES, 0)
    for r in rows:
        if r["type"] not in counts or not r.get("evidence") or not r.get("name"):
            raise SystemExit("BLOCKED: invalid station evidence")
        if r["id"] in ids or not (22 <= r["lat"] <= 24 and 119 <= r["lon"] <= 122):
            raise SystemExit("BLOCKED: duplicate or invalid coordinates")
        ids.add(r["id"])
        counts[r["type"]] += 1
    print(json.dumps(counts, ensure_ascii=False))
    if not all(counts.values()):
        raise SystemExit("BLOCKED: one or more transport modes missing")
    if counts != d.get("counts"):
        raise SystemExit("BLOCKED: inconsistent counts")
    print("Structural gate passed; official coverage and browser acceptance still require review.")

if __name__ == "__main__":
    main()
