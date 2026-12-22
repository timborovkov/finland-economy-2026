import subprocess,json,sys
from urllib.parse import quote
U='https://uljas.tulli.fi/uljas/graph/api.aspx?lang=en&atype=data&konv=json&ifile=/DATABASE/01%20ULKOMAANKAUPPATILASTOT/02%20SITC/ULJAS_SITC'
def g(cls,prod,year,country,flow,c='Country'):
    u=f"{U}&{quote('Classification of Products '+cls)}={quote(prod)}&Year={year}&{quote(c)}={quote(country)}&Flow={flow}&Indicators=V9"
    r=subprocess.run(['curl','-s','-m','100',u],capture_output=True).stdout.decode('utf-8-sig')
    return json.loads(r)
out={}
for f in '12':
    out['c1_'+f]=g('SITC1','=ALL','2025','=ALL',f)
    out['p2_'+f]=g('SITC2','=ALL','2025','AA',f)
    out['p3_'+f]=g('SITC3','=ALL','2025','AA',f)
    for y in range(2002,2026): out[f'ts{y}_{f}']=g('SITC1','0-9',y,'=ALL',f)
json.dump(out,open('../raw/trade.json','w'));print({k:len(v) for k,v in out.items()})
