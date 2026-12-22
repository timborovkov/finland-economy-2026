import json,urllib.request,time,sys,itertools
B="https://pxdata.stat.fi/PXWeb/api/v1/en/StatFin/"
def get(u,data=None):
    for i in range(3):
        try:
            time.sleep(1.1)
            r=urllib.request.Request(u,data=json.dumps(data).encode() if data else None,headers={"Content-Type":"application/json","User-Agent":"econ-model/1.0"})
            return json.loads(urllib.request.urlopen(r,timeout=120).read().decode('utf-8-sig'))
        except Exception as e:
            err=getattr(e,'read',lambda:b'')()[:300]; print('retry',u,e,err,file=sys.stderr); time.sleep(4)
    raise SystemExit('fail '+u)
def meta(t): return get(B+t)
def q(t,sel):
    """sel: code->list or '*' ; returns list of (keys dict, value)"""
    query=[]
    for c,v in sel.items():
        query.append({"code":c,"selection":{"filter":"all","values":["*"]} if v=='*' else {"filter":"top","values":[str(v)]} if isinstance(v,int) else {"filter":"item","values":v}})
    d=get(B+t,{"query":query,"response":{"format":"json-stat2"}})
    ids=d['id']; cats=[]
    for i in ids:
        c=d['dimension'][i]['category']; ix=c['index']; cats.append(sorted(ix,key=ix.get) if isinstance(ix,dict) else ix)
    labs={i:d['dimension'][i]['category'].get('label',{}) for i in ids}
    val=d['value']; out=[]
    for n,k in enumerate(itertools.product(*cats)):
        v=val[n] if isinstance(val,list) else val.get(str(n))
        out.append((dict(zip(ids,k)),v))
    return out,labs
