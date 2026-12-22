# Adds taxes paid and benefits received per person to nation.json (run after build.py)
import json
P='../site/data/nation.json'; nat=json.load(open(P)); mu=json.load(open('../site/data/munis.json'))
d={}
for k,v in json.load(open('../raw/net_per.json'))[0]: d.setdefault((k['ikaryhma_22_20191201'],k['fraktiili_3_20221219'],k['tulonsaajaryhma_10_20241201']),{})[k['contentscode']]=v
def vat(f,k):
    j=json.load(open(f'../raw/icw_{f}.json')); a=[i for i in j['id'] if i in('age','quant_inc')][0]; return j['value'][str(j['dimension'][a]['category']['index'][k])]
def row(key,name,rate):
    x=d[key]; paid,got=x['hmakstu_mean'],x['hsaatusi_mean']; return {'n':name,'p':x['tjt-henkiloita'],'paid':round(paid),'got':round(got),'vat':round((x['hkturaha_mean']+paid)*rate/100)}
T=['110','1120','2130','3140','4150','5160','6170','7180','8190','91100']; N=['Lowest tenth','2nd tenth','3rd tenth','4th tenth','5th tenth','6th tenth','7th tenth','8th tenth','9th tenth','Highest tenth']
A=[('0-17','Under 18','Y_LT30'),('18-24','Aged 18–24','Y_LT30'),('25-34','Aged 25–34','Y_LT35'),('35-49','Aged 35–49','Y40-49'),('50-64','Aged 50–64','Y50-59'),('65-74','Aged 65–74','Y65-74'),('75-84','Aged 75–84','Y_GE75'),('85-','85 and over','Y_GE75')]
S=[('100','Wage earners'),('200','Self-employed'),('300','Living on property income'),('41','Old-age pensioners'),('40','On unemployment benefit'),('80','On other benefits or none')]
net={'all':row(('SSS','SS','SS'),'All',vat('03','TOTAL')),'top1':row(('SSS','100','SS'),'Top 1%',vat('03','QU5')),
 'dec':[row(('SSS',t,'SS'),n,vat('03',f'QU{i//2+1}')) for i,(t,n) in enumerate(zip(T,N))],
 'age':[row((a,'SS','SS'),n,vat('01',y)) for a,n,y in A],'src':[row(('SSS','SS',s),n,vat('03','TOTAL')) for s,n in S]}
h={}
for k,v in json.load(open('../raw/net_dec.json'))[0]:
    if k['timeperiod_y']=='2025' and k['desiilit_2_20120101']=='SS': h[k['contentscode']]=v
bn=lambda c:round(h[c]*h['asuntok']/1e6)
net['kinds']=[[n,sum(bn(c) for c in cs)] for n,cs in [('Old-age pensions',['tjt-vanel']),('Disability',['tjt-vamtyoky']),('Unemployment',['tjt-tyoel']),('Families with children',['tjt-perav']),('Housing',['tjt-asutu']),('Survivors',['tjt-pelake']),('Social assistance and other',['tjt-muutuki']),('Students',['tjt-optuki']),('Sickness',['tjt-saira'])]]
net['pays']=[[n,bn(c)] for n,c in [('State tax on earnings','tjt-ltva'),('Social contributions and other','muumts'),('Municipal tax','tjt-lkuve'),('Tax on capital income','tjt-ltvp')]]
# who stands in each group: children, 18-64, 65 and over
B3=[['0-17'],['18-24','25-34','35-49','50-64'],['65-74','75-84','85-']]; hid=[]
def mix(t,sr,p):
    v=[]
    for b in B3:
        q=[d.get((a,t,sr),{}).get('tjt-henkiloita') for a in b]; hid.extend((a,t,sr) for a,x in zip(b,q) if x is None); v.append(sum(x or 0 for x in q))
    print('mix',t,sr,v,p-sum(v)); return v
for r,t in zip(net['dec'],T): r['mix']=mix(t,'SS',r['p'])
for r,(c,_) in zip(net['src'],S): r['mix']=mix('SS',c,r['p'])
for r,(a,_,_) in zip(net['age'],A): r['mix']=[r['p'] if a in b else 0 for b in B3]
net['all']['mix']=mix('SS','SS',net['all']['p']); print('hidden cells',hid)
m={}
for k,v in json.load(open('../raw/net_mun.json'))[0]:
    a=k['alue_23_20260101']
    if a.startswith('KU'): m.setdefault(a[2:],{})[k['contentscode']]=v
net['mun']={i:[round(x['makstu']*x['asuntok']/x['tjt-henkiloita']),round(x['saatusi']*x['asuntok']/x['tjt-henkiloita'])] for i,x in m.items()}
print('missing',[q['n'] for q in mu if q['id'] not in net['mun']],len(net['mun']))
pop={q['id']:q for q in mu}; b=sorted(((v[0]-v[1],pop[i]['n']) for i,v in net['mun'].items() if i in pop),reverse=True); print(b[:14],b[-4:],sum(x[0]>0 for x in b))
for g in('dec','age','src'):
    print(g,sum(r['p']*(r['paid']) for r in net[g])/1e9,sum(r['p']*r['got'] for r in net[g])/1e9,sum(r['p']*r['vat'] for r in net[g])/1e9)
    for r in net[g]: print('  ',r['n'],r['paid']-r['got'],r['paid']+r['vat']-r['got'])
print(net['kinds'],net['pays'],net['top1'])
nat['net']=net; json.dump(nat,open(P,'w'),ensure_ascii=False,separators=(',',':'))
