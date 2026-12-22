# Adds births, ageing, migration, languages and origins to nation.json (run after build.py and pop.py)
import json
P='../site/data/nation.json'; nat=json.load(open(P)); mu=json.load(open('../site/data/munis.json'))
R=lambda k:json.load(open(f'../raw/pop/{k}.json')); T='timeperiod_y'; AG='ikaryhma_10_20180101'; K='kieli_15_20180102'; V='valtio_19_20190101'; O='syntypera_101_20180101'; C='contentscode'
def D(k,*dims): return {tuple(x[d] for d in dims):v for x,v in R(k)[0]}
pop={}; t=D('tfr',T); pop['tfr']=[t[(str(y),)] for y in range(1900,2026)]
v=D('vital',T,C)
for k,c in(('born','muutl-vm01'),('died','muutl-vm11'),('imm','muutl-vm41'),('emi','muutl-vm42'),('pop','muutl-vaesto')): pop[k]=[v[(str(y),c)] for y in range(1950,2026)]
a=D('age',T,AG); G=[f'{i}-{i+4}' for i in range(0,85,5)]+['85-']
A=[[a[(str(y),g)] for g in G] for y in range(1950,2026)]
def five(k):
    d=D(k,T,AG); out=[]
    for y in range(2026,2046):
        s=[0]*18
        for (yy,g),x in d.items():
            if yy==str(y) and g!='SSS': s[min(17,int(g[:3])//5)]+=x
        assert abs(sum(s)-d[(str(y),'SSS')])<30,(y,sum(s)); out.append([round(x) for x in s])
    return out
for y,r in zip(range(1950,2026),A): assert sum(r)==a[(str(y),'SSS')],(y,sum(r),a[(str(y),'SSS')])
pop['age']=A; pop['proj']=five('proj'); pop['zero']=five('zero')
pv=D('projv',T,C); pop['projv']=[[round(pv[(str(y),c+'_e24')]) for y in range(2026,2046)] for c in('vm01','vm11')]
l=D('lang',K,T); lab=R('lang')[1][K]; W=D('work','paaasial_toimin_3_20180101',K,'sukupuoli_9_20180101',T)
def er(k,y='2025',s='SSS'):
    n=W.get(('SSS',k,s,y)); e=W.get(('11',k,s,y)); return round(e/n*100,1) if n and e and n>=3000 else None
nm={'fa':'Persian','bn':'Bengali','es':'Spanish','si':'Sinhala','se':'Sámi'}
xs=[k for (k,y),n in l.items() if y=='2025' and k not in('SSS','01','02','98','X') and (n>=2900 or k=='se')]
pop['lang']=sorted([[k,nm.get(k,lab[k]),l[(k,'2025')],l[(k,'2010')],l[(k,'1990')],er(k)] for k in xs],key=lambda r:-r[2])
pop['langtot']=[l[(k,'2025')] for k in('SSS','fi','sv','se','02')]; pop['er']={s+y:[er('01',y,s),er('02',y,s)] for s in('SSS','1','2') for y in('2015','2025')}
lt=D('langt',K,T); pop['fl']=[lt[('02',str(y))] for y in range(1990,2026)]; pop['ltot']=[lt[('SSS',str(y))] for y in range(1990,2026)]
o=D('orig',O,V,T); ol=R('orig')[1][V]; agg={'SSS','246','ULK','EUR','AAS','AFR','AME','X'}
REG={}; cur=None
order=list(ol)
pop['orig']=sorted([[k,ol[k],o[('SSS',k,'2025')],o[('SSS',k,'2000')],o[('21',k,'2025')]] for k in order if k not in agg and o.get(('SSS',k,'2025'),0)>=3000],key=lambda r:-r[2])
print('order',[(k,ol[k][:12]) for k in order if k in agg or k.isalpha()])
pop['cont']={k:o[('SSS',k,'2025')] for k in order if k in agg or k.isalpha()}; pop['second']=o[('21','ULK','2025')]; pop['bg']=[o[('2','SSS',y)] for y in('1990','2000','2010','2020','2025')]
r=D('relig','uskontokunta_10_20190101',T)
rel=lambda y:{'Evangelical Lutheran':r[('F09',y)],'No registered religion':r[('H00',y)],'Orthodox':r[('F08',y)],'Muslim communities':r[('D00',y)],'Other Christian':r[('F00',y)]-r[('F09',y)]-r[('F08',y)]}
a5,a9=rel('2025'),rel('1990'); a5['Other']=r[('SSS','2025')]-sum(a5.values()); a9['Other']=r[('SSS','1990')]-sum(a9.values()); pop['relig']=[[k,a5[k],a9[k]] for k in a5]
im=D('imm',V+'-muutl-kansa1',T,C); il=R('imm')[1][V+'-muutl-kansa1']
pop['came']=sorted([[('Finland (returning)' if k=='246' else il[k]),im[(k,'2025','muutl-vm41')],im[(k,'2025','muutl-vm4142')]] for k in il if k not in agg-{'246'} and not k.isalpha()],key=lambda x:-x[1])[:14]
oc=D('occ','ammatti_104_20161021','valtio_27_20180101',T); cl=R('occ')[1]['ammatti_104_20161021']
f=lambda k,y:round(oc[(k,'ULK',y)]/oc[(k,'SSS',y)]*100,1)
print('occ',{k:cl[k] for k in cl if len(k)==2},oc[('SSSSS','SSS','2024')])
pop['occ']=sorted([[k,cl[k],f(k,'2024'),f(k,'2010'),oc[(k,'ULK','2024')]] for k in cl if len(k)==2 and k.isdigit() and oc[(k,'SSS','2024')]>=5000],key=lambda x:-x[2]); pop['occall']=[f('SSSSS','2024'),f('SSSSS','2010')]
tm=D('tfrm','alue_23_20260101'); lm=D('langm','alue_23_20260101',K); pop['mun']={m['id']:[tm[('KU'+m['id'],)]]+[lm[('KU'+m['id'],k)] for k in('fi','sv','se','02')] for m in mu}
print('none',{k:sum(x[i] is None for x in pop['mun'].values()) for i,k in enumerate(['tfr','fi','sv','se','02'])}, sorted(((x[3],m['n'],m['pop']) for m in mu for x in[pop['mun'][m['id']]] if x[3]),reverse=True)[:6], sum(x[3] or 0 for x in pop['mun'].values()))
z=sorted((x[0],m['n']) for m in mu for x in[pop['mun'][m['id']]]); print(z[:6],z[-6:])
f1=D('first',T,C); pop['first']=[f1[(y,'aidin_ika_1_kerta_ka')] for y in('1990','2025')]
e=D('tfre',T,'sukupuoli_9_20180101','koulutusaste_17_20180101'); pop['edu']=[[n,e[('2010','2',k)],e[('2025','2',k)]] for n,k in(('Basic school','9'),('Upper secondary','3_4'),('Bachelor level','5_6'),('Master level or higher','7_8'))]
b=D('tfro',T,O,'sukupuoli_9_20180101'); pop['bo']=[[y]+[b[(str(y),k,'2')] for k in('1','2')] for y in(1990,2010,2025)]
rr=D('tfrr','alue_23_20260101',T); pop['reg']={k[2:]:[rr[(k,'2010')],rr[(k,'2025')]] for (k,y) in rr if k.startswith('MK') and y=='2025'}
for k in('lang','er','orig','cont','relig','came','occ','occall','reg','langtot','second','bg','edu'): print(k,pop[k])
wa=lambda s:sum(s[4:13]); ol=lambda s:sum(s[13:]); 
for n,s in(('1950',A[0]),('1970',A[20]),('2025',A[75]),('2045',pop['proj'][-1]),('2045 zero',pop['zero'][-1])): print(n,sum(s),'65+ per 100 20-64',round(ol(s)/wa(s)*100,1),'0-19',sum(s[:4]))
nat['pop']=pop; open(P,'w').write(json.dumps(nat,ensure_ascii=False,separators=(',',':')).replace('Haminakotka','HaminaKotka')); print(len(json.dumps(pop)))
