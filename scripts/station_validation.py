"""Fail-closed station normalization; no unverified route enters the draw pool."""
import math
MODES = ("台鐵","捷運","輕軌","公車","公路客運","小黃公車","幸福巴士","渡輪")
def normalize(rows):
    out = {}
    for r in rows:
        if r.get("eligible") is not True or not r.get("evidence"):
            continue
        mode, sid, name = (r.get(k) for k in ("type","station_id","name"))
        if mode not in MODES or not isinstance(sid,str) or not sid.strip() or not isinstance(name,str) or not name.strip():
            raise ValueError("invalid station identity")
        lat, lon = float(r["lat"]), float(r["lon"])
        if not (math.isfinite(lat) and math.isfinite(lon) and 22 <= lat <= 24 and 119 <= lon <= 122):
            raise ValueError("invalid regional coordinates")
        key = mode + ":" + sid.strip()
        item = dict(id=key,type=mode,name=name.strip(),lat=lat,lon=lon,evidence=r["evidence"])
        names = r.get("names", {})
        if isinstance(names, dict):
            item["names"] = {k: v.strip() for k,v in names.items() if k in ("Zh_tw","En","Ja","Ko") and isinstance(v,str) and v.strip()}
        if key in out and out[key] != item:
            raise ValueError("conflicting station identity")
        out[key] = item
    return sorted(out.values(),key=lambda r:r["id"])
