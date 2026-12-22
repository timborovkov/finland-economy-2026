import json,collections,sys,os
from shapely.geometry import shape,box,mapping,Point
from shapely.ops import transform,unary_union
from shapely.strtree import STRtree
import pyproj
R='../raw/';O='../site/data/';os.makedirs(O,exist_ok=True)
L=lambda n:json.load(open(R+n+'.json'))
def dump(n,o,lines=False):
    with open(O+n,'w') as f:
        if lines: f.write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in o)+'\n]')
        else: json.dump(o,f,ensure_ascii=False,separators=(',',':'))
    print(n,os.path.getsize(O+n)//1024,'KB')
# ---------- geometry: ETRS-TM35FIN, 1 scene unit = 10 km, origin near centre
CX,CY=430000,7150000
P=lambda x,y,z=None:((x-CX)/1e4,(y-CY)/1e4)
def rings(g,nd=2,tol=0,minA=0):
    g=g.simplify(tol) if tol else g
    out=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon' or p.area<minA: continue
        def r(c):
            a=[]
            for x,y in c.coords[:-1]:
                a+=[round(x,nd),round(y,nd)]
            return a
        out.append([r(p.exterior)]+[r(i) for i in p.interiors if len(i.coords)>3])
    return out
kunta=L('kunta')['features'];maak=L('maak')['features']
RN={}
regs={}
for f in maak:
    regs[f['properties']['maakunta']]=shape(f['geometry']);RN[f['properties']['maakunta']]=f['properties']['name']
geo={'m':[],'r':[]}
mu={};shapes={}
for f in kunta:
    g=shape(f['geometry']).buffer(0);c=f['properties']['kunta'];big=max(g.geoms,key=lambda p:p.area) if hasattr(g,'geoms') else g
    pt=big.representative_point(); cen=big.centroid
    if big.contains(cen): pt=cen
    rk=max(regs,key=lambda k:regs[k].intersection(g).area)
    x,y=P(pt.x,pt.y); shapes[c]=transform(P,g)
    mu[c]={'id':c,'n':f['properties']['name'],'fi':f['properties']['nimi'],'sv':f['properties']['namn'],'r':rk,'x':round(x,2),'y':round(y,2)}
    geo['m'].append([c,rings(shapes[c])])
for k,g in regs.items():
    gg=transform(P,g);big=max(gg.geoms,key=lambda p:p.area) if hasattr(gg,'geoms') else gg
    geo['r'].append([k,rings(gg)])
fin=unary_union(list(shapes.values())).buffer(.02)
tr=pyproj.Transformer.from_crs(4326,3067,always_xy=True).transform
w=json.load(open(R+'ne/ne_10m_admin_0_countries.geojson'))['features']
clip=box(-12,42,62,74);win=box(-140,-190,150,95)
nb=[]
for f in w:
    p=f['properties']
    if p['ADM0_A3'] in('NOR','SWE','RUS','EST','LVA','LTU','DNK','POL','DEU','BLR','UKR','CZE','SVK','AUT','HUN','ROU','MDA','NLD','BEL','LUX','FRA','CHE','GBR','KAZ'):
        g=shape(f['geometry']).buffer(0).intersection(clip)
        if g.is_empty: continue
        g=transform(lambda x,y,z=None:P(*tr(x,y)),g).buffer(0).intersection(win).difference(fin)
        nb.append([p['NAME'],rings(g,2,.08,.05)])
geo['n']=nb
lk=[]
for fn in('ne_10m_lakes','ne_10m_lakes_europe'):
    for f in json.load(open(R+'ne/'+fn+'.geojson'))['features']:
        g=shape(f['geometry']).buffer(0)
        if not g.intersects(box(19,59.5,32,70.2)): continue
        g=transform(lambda x,y,z=None:P(*tr(x,y)),g).buffer(0).intersection(fin)
        if not g.is_empty and g.area>.15: lk.append(g)
geo['l']=rings(unary_union(lk),2,.03,.15)
dump('geo.json',geo)
# ---------- municipalities
def put(n,ix,ic,key,cont=None):
    for k,v in L(n)['rows']:
        a=k[ix]
        if a.startswith('KU') and a[2:] in mu and v is not None: yield a[2:],k[ic],v
for c,i,v in put('pop',0,1,''):
    mu[c][{'vaerak-vaesto':'pop','vaerak-maa_pa':'km2','vaesto_keski_ika':'age','vaesto_yli64_p':'old','vaesto_alle15_p':'young','vaesto_kieli_ulk_p':'fl','vaesto_kieli_sv_p':'svp','vaesto_tausta_ulk_p':'fb','kokmuutos_p':'gr','vaesto_ms_p':'rural'}[i]]=v
for k,v in L('popts')['rows']:
    c=k[0][2:]
    if k[0].startswith('KU') and c in mu: mu[c].setdefault('pt',{})[k[2]]=v
for c,i,v in put('emp',1,2,''): mu[c][{'tyokay-tyollisyysaste':'er','tyokay-tyottomyysaste':'ur','taloudellinenhuoltosuhde':'dep'}[i]]=v
for c,i,v in put('inc',0,1,''): mu[c][{'hkturaha18_med':'inc','tjt-ekvikturaha_med':'incE','gini_kturaha':'gini','rpt_aste':'pov'}[i]]=v
for c,i,v in put('estab',1,2,''): mu[c][{'Tplukumaara2':'est','henkmaara2':'estp','liikevaihto2':'tov','lv_hlo2':'tpp'}[i]]=v
for c,i,v in put('muni',0,1,''):
    m={'M486':'edu','M151':'wss','M297':'mig','M44':'hh','M70':'rent'}
    if i in m: mu[c][m[i]]=v
G={'A':0,'B':1,'C':1,'D':2,'E':2,'F':3,'G':4,'H':4,'I':4,'J':5,'K':5,'L':6,'M':6,'N':6,'O':7,'P':7,'Q':7,'R':7,'S':7,'T':7}
for k,v in L('jobs')['rows']:
    c=k[0][2:]
    if not k[0].startswith('KU') or c not in mu or not v: continue
    if k[1]=='SSS': mu[c]['jobs']=v
    elif k[1] in G: j=mu[c].setdefault('js',[0]*8); j[G[k[1]]]+=v; mu[c].setdefault('jl',{})[k[1]]=v
for k,v in L('jobs15')['rows']:
    c=k[0][2:]
    if k[0].startswith('KU') and c in mu: mu[c].setdefault('jt',{})[k[2]]=v
print('missing',{f:[m['n'] for m in mu.values() if f not in m][:5] for f in('pop','jobs','inc','er','tov','edu','js','km2')})
dump('munis.json',sorted(mu.values(),key=lambda m:-m['pop']),True)
# ---------- input-output 2024
j=L('io');lr=j['labs']['yhdistelma_1_20180101-tol_tt_lisa_rivi'];lc=j['labs']['yhdistelma_1_20180101-tol_tt_lisa_sarake']
io={(k[1],k[2]):(v or 0) for k,v in j['rows']}
ind=[];[ind.append(k[1]) for k,v in j['rows'] if k[1] not in ind];ind=ind[:ind.index('P1_USE')]
print(len(ind),ind)
NM={'A01':'Agriculture','A02':'Forestry','A03':'Fishing','B':'Mining','C10TC12':'Food & drink','C13TC15':'Textiles & clothing','C16':'Sawmills & wood products','C17':'Pulp & paper','C18':'Printing','C19':'Oil refining','C20':'Chemicals','C21':'Pharmaceuticals','C22':'Rubber & plastics','C23':'Glass, cement & stone','C24':'Basic metals','C25':'Metal products','C26':'Electronics','C27':'Electrical equipment','C28':'Machinery','C29':'Motor vehicles','C30':'Ships & other transport equipment','C31_C32':'Furniture & other goods','C33':'Machine repair & installation','D35':'Electricity & heat','E36':'Water supply','E37TE39':'Sewerage & waste','F':'Construction','G45':'Car trade & repair','G46':'Wholesale','G47':'Retail','H49':'Road, rail & pipelines','H50':'Shipping','H51':'Airlines','H52':'Warehousing & terminals','H53':'Post & couriers','I':'Hotels & restaurants','J58':'Publishing & games','J59_J60':'Film, TV & radio','J61':'Telecoms','J62_J63':'Software & IT services','K64':'Banking','K65':'Insurance & pensions','K66':'Financial support services','L68XL68202':'Real estate','L68202':'Housing (rents)','M69_M70':'Legal, accounting & consulting','M71':'Architecture & engineering','M72':'Scientific R&D','M73':'Advertising','M74_M75':'Other professional & vets','N77':'Rental & leasing','N78':'Staffing agencies','N79':'Travel agencies','N80TN82':'Security, cleaning & support','O84':'Public administration & defence','P85':'Education','Q86':'Health care','Q87_Q88':'Social care','R90TR92':'Culture & gambling','R93':'Sports & recreation','S94':'Associations','S95':'Household repair','S96':'Personal services','T97_T98':'Household employers'}
def codes(i):
    if i[0] in 'BFI' and len(i)==1: return {'B':['05','06','07','08','09'],'F':['41','42','43'],'I':['55','56']}[i]
    if i.startswith('L68'): return ['68']
    if 'T' in i[1:]:
        a,b=i.split('T',1) if i[0]!='T' else (None,None)
        if a: return ['%02d'%n for n in range(int(a[1:]),int(b[1:])+1)]
    return [p[1:] for p in i.split('_')]
n=len(ind)
A=[[round(io[r,c],1) for c in ind] for r in ind]
def row(k): return [round(io.get((k,c),0),1) for c in ind]
def col(k): return [round(io.get((r,k),0),1) for r in ind]
E1=row('E1')
hh=sum(io[r,'P3KS14'] for r in ind)
o={'ind':[{'c':c,'n':NM.get(c,lr[c]),'full':lr[c].split(' ',1)[1],'g':G[c[0]],'tol':codes(c)} for c in ind],'Z':A,'x':row('P1R'),'va':row('B1GPH'),'w':row('D1K'),'e':E1,'imp':row('P7_USE'),'tax':row('D21N'),'cfc':row('P51CK'),'os':row('B13N'),
 'hh':col('P3KS14'),'np':col('P3KS15'),'gov':col('P3KS13'),'inv':col('P51K'),'stk':col('P52K'),'exp':col('P6K'),
 'hhTot':{'dom':io['P1_USE','P3KS14'],'imp':io['P7_USE','P3KS14'],'tax':io['D21N','P3KS14'],'tot':io['FIMUSE_OH','P3KS14']},
 'fimp':{k:io['P7_USE',c] for k,c in {'hh':'P3KS14','np':'P3KS15','gov':'P3KS13','inv':'P51K','stk':'P52K','exp':'P6K'}.items()}}
# balance check
for q in(7,18,26): print(ind[q],'use',round(sum(A[q])+sum(o[k][q] for k in('hh','np','gov','inv','stk','exp')),1),'output',o['x'][q])
# jobs by municipality by IO industry
tol2=collections.defaultdict(dict)
for a,t,v in L('jobs2'):
    if a.startswith('KU') and a[2:] in mu: tol2[t][a[2:]]=v
order=[m['id'] for m in sorted(mu.values(),key=lambda m:-m['pop'])]
mj={}
for d in o['ind']:
    s={}
    for t in d['tol']:
        for c,v in tol2.get(t,{}).items(): s[order.index(c)]=s.get(order.index(c),0)+v
    if not s: print('no muni jobs',d['c'],d['tol'])
    mj[d['c']]=[x for p in sorted(s.items()) for x in p]
o['mj']=mj
dump('io.json',o)
# ---------- regions
rg={}
gl=L('gdpreg')['labs']['toimiala_79_20180101']
keep=[a for a in gl if a not in('SSS','BTF','GTT','C16TC18','C24TC30','L681_L68209_L683_M_N','B05TB09_C13TC15_C19TC23_C31TE39')]
for k,v in L('gdpreg')['rows']:
    if k[0].startswith('MK'):
        d=rg.setdefault(k[0][2:],{'id':k[0][2:],'n':RN[k[0][2:]],'g':[0]*8,'d':{}})
        if k[2]=='SSS': d['va'+k[4]]=v
        elif k[4]=='2024' and v is not None: d['d'][k[2]]=v
bad={}
for r in rg.values():
    D=r['d']; 
    det=['A','B','C10TC12','C13TC15','C16TC18','C19TC22','C23','C24TC30','C31TC33','D_E','F','G','H','I','J','K','L681_L68209_L683','L68201_L68202','M','N','O','P','Q','R_S','T']
    r['g']=[round(sum(D.get(c,0) for c in det if G[c[0]]==q)) for q in range(8)]
    bad[r['n']]=round(r['va2024']-sum(D.get(c,0) for c in det))
print('region residual',bad)
for k,v in L('gdpts')['rows']:
    if k[0].startswith('MK'): rg[k[0][2:]].setdefault('ts',[]).append(v)
for k,v in L('gdpsub')['rows']:
    if k[0].startswith('MK') : rg[k[0][2:]][{'GDPcap':'cap','EP':'ep','GDPind28':'eu'}[k[2]]]=v
mig=[]
for k,v in L('mig')['rows']:
    a,b=k[1],k[2]
    if a!='SSS' and b!='SSS' and a!=b and v: mig.append([b[2:],a[2:],v])
for r in rg.values():
    c=max((m for m in mu.values() if m['r']==r['id']),key=lambda m:m['pop']); r['cx'],r['cy'],r['cap_n']=c['x'],c['y'],c['n']
    g=transform(P,regs[r['id']]);b=max(g.geoms,key=lambda p:p.area) if hasattr(g,'geoms') else g; q=b.representative_point(); q=b.centroid if b.contains(b.centroid) else q; r['x'],r['y']=round(q.x,2),round(q.y,2)
# ---------- trade
T=L('trade');ne={};npop={}
for f in w:
    p=f['properties']
    if p['ISO_A2_EH'] in ne and p['POP_EST']<npop[p['ISO_A2_EH']]: print('dup',p['NAME']); continue
    npop[p['ISO_A2_EH']]=p['POP_EST'];ne[p['ISO_A2_EH']]=[p['NAME'],round(p['LABEL_X'],1),round(p['LABEL_Y'],1),p['CONTINENT']]
import re
tr_={}
def nm(s): return re.sub(r'^\S+ \([^)]*\) ','',s)
CODE=lambda s:{'XS':'RS','XI':'GB'}.get(s.split(' ')[0],s.split(' ')[0])
ES=L('es_trade')
ECODE=lambda c:{'XS':'RS','XI':'GB','WORLD':'AA'}.get(c,c)
okp=lambda c:len(c)==2 or c=='WORLD'
rec=lambda cc,c:tr_.setdefault(cc,{'c':cc,'n':ES['lab'].get(c,c),'e':[0]*11,'i':[0]*11,'t1':[0]*24,'t2':[0]*24})
for c,f,y,v in ES['ts']:
    if okp(c) and v:
        d=rec(ECODE(c),c); t=d['t'+f]; y=int(y)-2002; t[y]=round(t[y]+v/1e6,2)
        if y==23: q=d['i' if f=='1' else 'e']; q[10]=round(q[10]+v/1e6,2)
for c,p,f,v in ES['c']:
    if okp(c) and v: q=rec(ECODE(c),c)['i' if f=='1' else 'e']; q[int(p)]=round(q[int(p)]+v/1e6,2)
print('no coords',[ (d['n'],d['c'],d['e'][10],d['i'][10]) for d in tr_.values() if d['c'] not in ne][:30])
sv=L('svc');sl=sv['labs']['valtio_27_20180101'];iso3={}
for f in w: iso3[f['properties']['ISO_N3_EH']]=f['properties']['ISO_A2_EH']
for k,v in sv['rows']:
    cc='AA' if k[1]=='ULK' else iso3.get(k[1])
    if cc and v and k[0]=='S':
        d=tr_.setdefault(cc,{'c':cc,'n':sl[k[1]],'e':[0]*11,'i':[0]*11,'t1':[0]*24,'t2':[0]*24}); d['se' if k[3]=='tpulk_C' else 'si']=v
rows=[]
for d in tr_.values():
    if d['c']=='AA': d['n']='World'
    elif d['c'] in ne: d['lon'],d['lat']=ne[d['c']][1:3];d['k']=ne[d['c']][3];d['n']=ne[d['c']][0]
    rows.append(d)
rows.sort(key=lambda d:-(d['e'][10]+d['i'][10])); dump('trade.json',rows,True)
prod=[]
for n in(2,3):
    m={}
    for c,l,f,v in L('es_prod'):
        if len(c)==n: m.setdefault(c,[l,0,0])[2 if f=='1' else 1]=round(v/1e6)
    prod.append([[c]+v for c,v in m.items() if c.isdigit()])
svi={}
for k,v in sv['rows']:
    if k[1]=='ULK': svi.setdefault(k[0],[sv['labs']['taloustoimi_1_20180101'][k[0]].split(' ',1)[1],0,0])[1 if k[3]=='tpulk_C' else 2]=v or 0
# world polygons for the globe
ww=[]
for f in json.load(open(R+'ne/ne_50m_admin_0_countries.geojson'))['features']:
    if f['properties']['ADM0_A3']=='ATA': continue
    g=shape(f['geometry']).buffer(0).simplify(.12)
    ww.append([f['properties']['ISO_A2_EH'],rings(g,1,0,.08)])
dump('world.json',ww,True)
# ---------- national
g=L('gdp');gd={}
for k,v in g['rows']:
    if k[2]=='ntp-cp': gd.setdefault(k[0],{})[k[1]]=v
    elif k[0]=='B1GMH': gd.setdefault('growth',{})[k[1]]=v
use=['B1GMH','P3KS14_S15','P3KS13','P51K','P52K','P6K','P7R','P61K','P62K','P71R','P72R','D1R','B1GPH','P1R','P2K','B6NS14','F4S14','D2N','growth']
nat={'years':list(range(2000,2026)),'gdp':{k:[gd[k].get(str(y)) for y in range(2000,2026)] for k in use}}
t=L('tax');tl=t['labs']['verolaji_11_20190101'];tx={(k[0],k[1]):v or 0 for k,v in t['rows']}
nat['tax']={s:{c:tx.get((s,c),0) for c in tl if s=='S13' or c in('SSS','1000','1100','1200','110002','120001','2000','4000','410001','5000','511101','5120','5200','5111')} for s in('S13','S1311','S1313','S1314')}
nat['taxl']={c:tl[c].split(' ',1)[-1] for c in tl}
r=L('govre');gr={}
for k,v in r['rows']: gr.setdefault(k[0],{})[k[1]]=v
nat['gov']={s:{c:x.get(c) for c in('OTRU','OTEU','OTRS','OTES','OTR','OTE','D73KS13131','D73KS13132','D73KS13141','D73KS13149','D73RS1311','D73RS13','D73KS13','P3K','D1K','D62K','B9','B9N','D4RU','D4RS','P11R','P131R')} for s,x in gr.items()}
print('codes OT/B9',[c for c in gr['S13'] if c.startswith(('OT','B9','D73'))]); print({s:(x.get('OTRU'),x.get('OTEU')) for s,x in gr.items()})
c=L('cofog');cl=c['labs']['julkisyht_teht_3_20010101'];cf={}
for k,v in c['rows']:
    if k[3]=='2025' and v: cf.setdefault(k[0],{})[k[2]]=v
nat['cofog']=cf;nat['cofogl']={a:b.split(' ',1)[-1] for a,b in cl.items()}
d=L('debt');print('debt',d['dims'],d['rows'][-6:],{q:len(x) for q,x in d['labs'].items()})
nat['es']={k[1]:v for k,v in L('empsec')['rows']}
e=L('elec');el={}
for k,v in e['rows']: el.setdefault(k[1],{})[k[0]]=v
nat['elec']={k:[el[k].get(str(y)) for y in range(2000,2026)] for k in el};nat['elecl']={k:v.split(' ',1)[1] for k,v in e['labs']['energia_35_20201006'].items()}
a=L('age');print('age',a['dims'],list(a['labs'][a['dims'][0]].items())[:3],a['rows'][:4])
nat['ageRaw']={'d':a['dims'],'r':[x for x in a['rows'] if x[1] is not None]}
a=L('act');al=a['labs'][a['dims'][0]];nat['act']=[[k[0],al[k[0]],k[1],v] for k,v in a['rows']]
a=L('dec');dl=a['labs']['contentscode'];nat['dec']={};
for k,v in a['rows']: nat['dec'].setdefault(k[0],{})[k[1]]=v
nat['decl']={k:v.replace(', mean','') for k,v in dl.items()}
a=L('coicop');cl2=a['labs']['coicop_45_20231201'];nat['cons']=[[cl2[k[3]].split(' ',1)[1],v] for k,v in a['rows']]
nat['prod2'],nat['prod3']=prod;nat['svc']=svi;nat['mig']=mig;nat['regions']=sorted(rg.values(),key=lambda r:-r['va2024'])
po=L('ports');pl=po['labs']['satama_2_20200101'];tv=po['labs']['tavaralaji_20_20200101'];pp={}
for k,v in po['rows']:
    if v: 
        x=pp.setdefault(k[1],{'n':pl[k[1]],'c':{}})
        if k[2]=='SSS': x[{'SSS':'t','001':'i','000':'e'}[k[3]]]=v
        elif k[3]=='SSS': x['c'][tv[k[2]]]=v
nat['ports']=sorted(pp.values(),key=lambda x:-x.get('t',0))
ai=L('air');an=ai['labs']['ilma_2_20200217-lasema'];aa={}
for k,v in ai['rows']: aa.setdefault(an[k[1]],{})[k[-1]]=v
nat['air']=aa
exec(open('./gov.py').read())
dump('nation.json',nat)
print([p['n'] for p in nat['ports'][:30]])
# ---------- places with coordinates
AP={'Helsinki-Vantaa':(60.317,24.963),'Enontekiö':(68.363,23.424),'Ivalo':(68.607,27.405),'Joensuu':(62.663,29.608),'Jyväskylä':(62.40,25.678),'Kajaani':(64.285,27.692),'Kemi-Tornio':(65.779,24.582),'Kittilä':(67.701,24.847),'Kokkola-Pietarsaari':(63.721,23.143),'Kuopio':(63.007,27.798),'Kuusamo':(65.988,29.239),'Lappeenranta':(61.045,28.144),'Mariehamn':(60.122,19.898),'Oulu':(64.930,25.355),'Pori':(61.462,21.80),'Rovaniemi':(66.565,25.830),'Savonlinna':(61.943,28.945),'Tampere-Pirkkala':(61.414,23.604),'Turku':(60.514,22.263),'Vaasa':(63.051,21.762)}
PT={'Sköldvik':(60.303,25.552),'Helsinki':(60.205,25.19),'Haminakotka':(60.44,26.95),'Raahe':(64.655,24.408),'Hanko':(59.82,22.965),'Rauma':(61.128,21.455),'Pori':(61.593,21.485),'Kokkola':(63.863,23.03),'Naantali':(60.46,22.03),'Tornio':(65.76,24.17),'Inkoo':(60.02,24.05),'Oulu':(65.005,25.41),'Uusikaupunki':(60.79,21.39),'Kemi':(65.67,24.52),'Turku':(60.435,22.22),'Pietarsaari':(63.71,22.69),'Vaasa':(63.09,21.56),'Kaskinen':(62.38,21.21),'Förby':(60.10,22.88),'Kalajoki':(64.23,23.92),'Parainen':(60.30,22.30),'Eurajoki':(61.23,21.49),'Kantvik':(60.08,24.39),'Tolkkinen':(60.33,25.60),'Pohjankuru':(60.09,23.55),'Färjsund':(60.24,20.05),'Kristiinankaupunki':(62.27,21.32),'Eckerö':(60.22,19.55),'Taalintehdas':(60.02,22.51),'Loviisa':(60.42,26.25),'Maarianhamina':(60.09,19.93),'Långnäs':(60.12,20.30)}
def xy(la,lo): a=P(*tr(lo,la)); return round(a[0],2),round(a[1],2)
dump('airports.json',[dict(n=n,x=xy(*c)[0],y=xy(*c)[1]) for n,c in AP.items()],True)
for p in nat['ports']:
    if p['n'] in PT: p['x'],p['y']=xy(*PT[p['n']])
dump('nation.json',nat)
print('ports without position',[(p['n'],p.get('t')) for p in nat['ports'] if 'x' not in p][:8])
CG={'Energy':2,'Forest':1,'Metals & mining':1,'Machinery':1,'Electronics & ICT':5,'Chemicals & pharma':1,'Food & drink':1,'Retail & wholesale':4,'Construction & real estate':3,'Transport & logistics':4,'Finance & insurance':5,'Telecom & media':5,'Health & social':7,'Business services':6,'Consumer goods & leisure':1}
def clean(c):
    n=c.get('note') or '';o=[]
    if 'inside S Group' in n: o.append('A regional cooperative of S Group, whose total already includes it.')
    if c['n'].startswith('S Group'): o.append('Combined net sales of the whole group, including the regional cooperatives listed separately.')
    if c['n']=='Metsä Group': o.append('Includes Metsä Board and Metsä Fibre.')
    elif 'ubsidiary of Metsä' in n: o.append('Part of Metsä Group, whose total already includes it.')
    if 'Senaatti' in c['n']: o.append('Whole group; may include Defence Properties, listed separately.')
    if 'premiums' in n: o.append('Pension premiums received, not sales.')
    elif 'Total income' in n: o.append('Total income, not sales.')
    elif 'stockanalysis' in n: o.append('Total income as defined by the listing service, not sales.')
    if 'ounded' in n and 'Employees rounded' not in n: o.append('Rounded by the source.')
    if 'legal entity' in n: o.append('Covers this one company only, not a wider group.')
    if c['n']=='Valmet Automotive': o.append('Net sales. Gross sales, which include customers’ parts, were €984m.')
    return ' '.join(o)
if os.path.exists(R+'companies.json'):
    C=L('companies');names={m['fi']:m for m in mu.values()};names.update({m['n']:m for m in mu.values()})
    bad_=[c['n']+'/'+str(c['hq']) for c in C if c['hq'] not in names];print('hq unknown',bad_)
    seen=set();C2=[]
    PART={'HOK-Elanto':'S Group','Pirkanmaan Osuuskauppa':'S Group','Osuuskauppa Arina':'S Group','Osuuskauppa Hämeenmaa':'S Group','Turun Osuuskauppa':'S Group','Osuuskauppa Keskimaa':'S Group','Metsä Fibre':'Metsä Group','Metsä Board':'Metsä Group','Puolustuskiinteistöt (Defence Properties)':'Senate Properties'}
    for c in C:
        if c['hq'] not in names or not c.get('rev') or c['n'] in seen: continue
        seen.add(c['n']);c['hq']=names[c['hq']]['n'];c['note']=clean(c);c['g']=CG.get(c['ind'],6);C2.append(c)
        if c['n'] in PART: c['part']=PART[c['n']]
        if c['n'] in('Metsä Fibre','NEOT (North European Oil Trade)'): c['own']='family/private'
    dump('companies.json',sorted(C2,key=lambda c:-c['rev']),True)
if os.path.exists(R+'sites.json'):
    S=[s for s in L('sites') if s['t'] not in('port','airport')]
    for s in S:
        if 'Pyhäsalmi' in s['n']: s['note']='1,444 m deep; opened in 1962. Underground mining ended in 2022.'
        if 'Kaukas' in s['n']: s['note']='Pulp capacity 700,000 tonnes a year'
        if 'Atria Nurmo'==s['n']: s['note']='Meat plant in Nurmo'
        if 'Harjavalta' in s['n']: s['note']='Made 162,000 t of copper and 34,000 t of nickel in 2025'
    for s in S: s['x'],s['y']=xy(s['lat'],s['lon'])
    off=[s['n'] for s in S if fin.distance(Point(s['x'],s['y']))>1.5];print('sites off map',off)
    dump('sites.json',[s for s in S if s['n'] not in off],True)
