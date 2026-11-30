import json
import urllib.request
from pathlib import Path

SOURCES = {
    "metro": "4278fc6a-c3ea-4192-8ce0-40f00cdb40dd",
    "light_rail": "9f1cd868-d6dd-4892-b03c-6c9cf2c47bff",
    "extension": "4ed486fb-9f4b-49df-842f-75e4d1806d4f",
}
def main():
    out = Path("review-data")
    out.mkdir(exist_ok=True)
    failed = False
    for name, uid in SOURCES.items():
        try:
            with urllib.request.urlopen("https://openapi.kcg.gov.tw/Api/Service/Get/"+uid, timeout=40) as r:
                data = json.load(r)
            (out/(name+".json")).write_text(json.dumps(data,ensure_ascii=False),encoding="utf-8")
            print(name, "downloaded", len(data))
        except Exception as e:
            failed = True
            print(name, type(e).__name__, str(e))
    return int(failed)
if __name__ == "__main__":
    raise SystemExit(main())
