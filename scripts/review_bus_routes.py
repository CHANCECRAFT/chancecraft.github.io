"""Offline candidate review, never automatically approves ambiguous routes."""
import json,re
from pathlib import Path
def name(x): return (x or {}).get("Zh_tw","")
def key(s):
    return re.sub(r"\s+","",s or "")
def main():
    ref=json.loads(Path("data/tpass-route-reference.json").read_text())
    routes=json.loads(Path("review-data/city_routes.json").read_text())
    rows=[]
    for r in routes:
        n=name(r.get("RouteName"))
        ops=[name(o.get("OperatorName")) for o in r.get("Operators",[])]
        matches=[]
        if "測試" not in n and not re.match(r"^80(?:37|50)",n):
            for g in ref["groups"]:
                if g["operator"] not in ops: continue
                for label in g["routes"]:
                    if key(label)==key(n):
                        matches.append({"category":g["category"],"operator":g["operator"],"label":label})
        rows.append({"uid":r["RouteUID"],"name":n,"operators":ops,"exact_matches":matches,"status":"candidate" if len(matches)==1 else "manual_review"})
    Path("review-data/bus-route-review.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
    print("Exact candidates:",sum(r["status"]=="candidate" for r in rows),"Manual review:",sum(r["status"]=="manual_review" for r in rows))
if __name__=="__main__": main()
