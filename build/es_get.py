import json
from es import g
o={'ts':[], 'c':[]}
for a in range(2002,2026,6):
    r,d=g('VALUE_EUR&product=TOTAL'+''.join(f'&time={y}' for y in range(a,a+6))); o['ts']+=[[x[2],x[4],x[6],x[7]] for x in r]; print(a,len(r))
    lab=d['dimension']['partner']['category']['label']; o.setdefault('lab',{}).update(lab)
r,d=g('VALUE_EUR&time=2025'+''.join(f'&product={p}' for p in range(10))); o['c']=[[x[2],x[3],x[4],x[7]] for x in r]; print(len(r))
json.dump(o,open('../raw/es_trade.json','w'))
from collections import defaultdict
W={(f,y):v for p,f,y,v in o['ts'] if p=='WORLD'}; print({k:round(v/1e9,1) for k,v in sorted(W.items())})
S=defaultdict(float)
for p,f,y,v in o['ts']:
    if len(p)==2: S[f,y]+=v
print('sum/world',{k:round(S[k]/W[k],4) for k in sorted(W)} if W else S)
print([p for p in o['lab'] if len(p)!=2])
print('RU',[(f,y,round(v/1e6)) for p,f,y,v in o['ts'] if p=='RU'])
