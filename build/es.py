import json,subprocess
E='https://ec.europa.eu/eurostat/api/comext/dissemination/statistics/1.0/data/DS-059331?format=JSON&lang=EN&freq=A&reporter=FI&indicators='
def g(q):
    r=subprocess.run(['curl','-s','-m','115',E+q],capture_output=True).stdout
    d=json.loads(r)
    if 'value' not in d: raise SystemExit(str(d)[:300])
    ids=d['id'];sz=d['size'];cats=[list(d['dimension'][i]['category']['index']) for i in ids]
    out=[]
    for k,v in d['value'].items():
        k=int(k);ix=[]
        for s in reversed(sz): ix.append(k%s);k//=s
        out.append([cats[i][j] for i,j in enumerate(reversed(ix))]+[v])
    return out,d
if __name__=='__main__':
    r=json.loads(subprocess.run(['curl','-s','-m','60',E.replace('&indicators=','')+'&product=TOTAL&partner=DE&time=2025'],capture_output=True).stdout)
    print(r['dimension']['indicators'],r['value'])
