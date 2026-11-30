"""Offline release builder. Input must contain reviewed eligibility evidence."""
import argparse
import json
from pathlib import Path
from station_validation import normalize, MODES

def build(rows):
    stations = normalize(rows)
    counts = {mode: sum(s["type"] == mode for s in stations) for mode in MODES}
    if not stations:
        raise ValueError("No verified stations; retain previous pool")
    return {"schemaVersion": 1, "stations": stations, "counts": counts,
            "coverage": "partial; only reviewed records included"}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    result = build(json.loads(args.input.read_text(encoding="utf-8")))
    tmp = args.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(args.output)

if __name__ == "__main__":
    main()
