import json
from px import q
AG=['SSS','0-17','18-24','25-34','35-49','50-64','65-74','75-84','85-']; DE=['SS','110','1120','2130','3140','4150','5160','6170','7180','8190','91100','100','9195','96100']; SR=['SS','100','200','300','41','40','80']
r=q('tjt/15bv.px',{'ikaryhma_22_20191201':AG,'fraktiili_3_20221219':DE,'tulonsaajaryhma_10_20241201':SR,'timeperiod_y':['2025'],'contentscode':['tjt-henkiloita','hsaatusi_mean','hmakstu_mean','hkturaha_mean','hpalk_mean','hyrtu_mean','homtu_mean']})
json.dump(r,open('../raw/net_per.json','w'))
d={}
for k,v in r[0]: d.setdefault((k['ikaryhma_22_20191201'],k['fraktiili_3_20221219'],k['tulonsaajaryhma_10_20241201']),{})[k['contentscode']]=v
def show(t,keys):
    print(t); P=G=R=0
    for k in keys:
        x=d[k]; n=x['tjt-henkiloita'] or 0; a,b=x['hmakstu_mean'] or 0,x['hsaatusi_mean'] or 0; P+=n;G+=n*a;R+=n*b; print('  ',k,n,'paid',round(a),'got',round(b),'net',round(a-b))
    print('   sum',P,round(G/1e9,2),round(R/1e9,2))
show('all',[('SSS','SS','SS')]); show('dec',[('SSS',x,'SS') for x in DE[1:11]]); show('top',[('SSS',x,'SS') for x in DE[11:]]); show('age',[(a,'SS','SS') for a in AG[1:]]); show('src',[('SSS','SS',s) for s in SR[1:]])
print('None',sum(v is None for k,v in r[0]))
