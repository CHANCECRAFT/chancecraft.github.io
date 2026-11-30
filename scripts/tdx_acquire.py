import json, time, urllib.request, urllib.error
from pathlib import Path
from tdx_probe import BASE, SOURCES, token

def main():
    policy=json.loads(Path("data/tdx-budget-policy.json").read_text())
    if not policy.get("manualDevelopmentDownloadEnabled") or policy.get("paidRequestsAllowed") is not False:
        raise SystemExit("Acquisition not authorized")
    out=Path("review-data"); out.mkdir(exist_ok=True)
    ledger={"requests":0,"bytes":0,"results":{}}
    limit=min(50000000,policy["developmentByteLimit"])
    headers={"Authorization":"Bearer "+token(),"Accept-Encoding":"identity"}
    try:
        for name,path in SOURCES.items():
            for attempt in range(2):
                if ledger["requests"]>=policy["developmentRequestLimit"] or ledger["bytes"]>=limit:
                    raise SystemExit("Budget reached")
                time.sleep(policy["minimumRequestIntervalSeconds"])
                ledger["requests"]+=1
                try:
                    req=urllib.request.Request(BASE+path+"?%24format=JSON",headers=headers)
                    with urllib.request.urlopen(req,timeout=60) as response:
                        chunks=[]
                        while True:
                            remaining=limit-ledger["bytes"]
                            if remaining<=0:
                                raise SystemExit("Byte cap reached; incomplete response discarded")
                            chunk=response.read(min(65536,remaining))
                            if not chunk: break
                            ledger["bytes"]+=len(chunk)
                            chunks.append(chunk)
                    raw=b"".join(chunks)
                    rows=json.loads(raw)
                    if not isinstance(rows,list) or not rows:
                        raise ValueError("Unexpected response")
                    (out/(name+".json")).write_bytes(raw)
                    ledger["results"][name]={"records":len(rows),"bytes":len(raw)}
                    break
                except urllib.error.HTTPError as e:
                    ledger["results"][name]={"http_status":e.code}
                    if e.code!=429 or attempt: raise
                    retry=e.headers.get("Retry-After","")
                    if retry.isdigit() and int(retry)>90: raise
                    time.sleep(max(65,int(retry) if retry.isdigit() else 65))
    finally:
        (out/"ledger.json").write_text(json.dumps(ledger,indent=2))
        print(json.dumps(ledger,indent=2))
if __name__=="__main__":
    main()
