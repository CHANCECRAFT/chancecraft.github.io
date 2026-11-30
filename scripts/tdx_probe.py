"""Fetch TDX source records for review; never publish unverified candidates."""
import argparse, json, os, urllib.request, urllib.parse, urllib.error, time
BASE = "https://tdx.transportdata.tw/api/basic/"
TOKEN = "https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token"
# Candidate paths: only city bus Stop has previously passed live authentication.
SOURCES = {
    "city_stops": "v2/Bus/Stop/City/Kaohsiung",
    "city_routes": "v2/Bus/Route/City/Kaohsiung",
    "city_stop_routes": "v2/Bus/StopOfRoute/City/Kaohsiung",
    "rail": "v2/Rail/TRA/Station",
    "metro": "v2/Rail/Metro/Station/KRTC",
    "light_rail": "v2/Rail/Metro/Station/KLRT",
}
def request(url, data=None, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers or {}), timeout=30) as response:
        return json.load(response)
def token():
    data = urllib.parse.urlencode(dict(grant_type="client_credentials",client_id=os.environ["TDX_CLIENT_ID"],client_secret=os.environ["TDX_CLIENT_SECRET"])).encode()
    return request(TOKEN,data,{"Content-Type":"application/x-www-form-urlencoded"})["access_token"]
def paced_request(url, headers):
    for attempt in range(2):
        time.sleep(15)
        try:
            return request(url, headers=headers)
        except urllib.error.HTTPError as exc:
            if exc.code != 429 or attempt:
                raise
            retry = exc.headers.get("Retry-After", "")
            delay = int(retry) if retry.isdigit() else 65
            if delay > 90:
                raise
            time.sleep(max(65, delay))
def probe():
    headers = {"Authorization":"Bearer "+token()}
    result = {}
    for name,path in SOURCES.items():
        try:
            rows = paced_request(BASE+path+"?%24top=5&%24format=JSON",headers)
            if not isinstance(rows,list) or not rows or not isinstance(rows[0],dict):
                raise ValueError("unexpected response")
            result[name] = {"status":"ok","sample_count":len(rows),"fields":sorted(rows[0])}
        except Exception as exc:
            result[name] = {"status":"failed","error_type":type(exc).__name__,"http_status":getattr(exc,"code",None)}
            if getattr(exc,"code",None)==429:
                result[name]["retry_after_present"] = bool(exc.headers.get("Retry-After"))
                break
    return result
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--probe",action="store_true",required=True)
    parser.parse_args()
    report=probe()
    print(json.dumps(report,ensure_ascii=False,indent=2))
    return int(any(r["status"]!="ok" for r in report.values()))
if __name__=="__main__":
    raise SystemExit(main())
