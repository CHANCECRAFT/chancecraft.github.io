import json
from pathlib import Path
TRA=set("大湖 路竹 岡山 橋頭 楠梓 新左營 左營 內惟 美術館 鼓山 三塊厝 高雄 民族 科工館 正義 鳳山 後庄 九曲堂".split())
def extract(root):
    rows=[]
    for file,mode in [('rail','台鐵'),('metro','捷運'),('light_rail','輕軌')]:
        for r in json.loads((root/(file+'.json')).read_text()):
            names=r['StationName']; n=names['Zh_tw']; sid=r['StationID']
            if r.get('LocationCityCode')!='KHH': continue
            if file=='rail' and n not in TRA: continue
            if file=='light_rail' and ('機廠' in n or not sid.startswith('C')): continue
            if file=='metro' and not sid.startswith(('R','O')): continue
            p=r['StationPosition']
            rows.append(dict(type=mode,station_id=sid,name=n,names={k:v for k,v in names.items() if isinstance(v,str) and v.strip()},lat=p['PositionLat'],lon=p['PositionLon'],eligible=True,evidence='TDX artifact 15338306379; TPASS rail scope supplied by user'))
    return rows
if __name__=='__main__':
    root=Path('review-data')
    rows=extract(root)
    (root/'rail-candidates.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
    print({m:sum(r['type']==m for r in rows) for m in ('台鐵','捷運','輕軌')})
