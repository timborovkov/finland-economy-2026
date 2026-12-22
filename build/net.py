import json,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
from px import q,meta
C=['asuntok','tjt-henkiloita','kokonum_mean','tuotektu','saatusi','tjt-saira','tjt-vamtyoky','tjt-vanel','tjt-pelake','tjt-perav','tjt-tyoel','tjt-asutu','tjt-optuki','tjt-muutuki','bruttotu','makstu','tjt-ltva','tjt-ltvp','tjt-lkuve','muumts','kturaha']
def one(a):
    k,f=a; r=f(); json.dump(r,open(f'../raw/net_{k}.json','w'),ensure_ascii=False); return k,len(str(r))
J=[('dec',lambda:q('tjt/128c.px',{'desiilit_2_20120101':'*','contentscode':C,'timeperiod_y':['2005','2015','2025']})),
   ('mun',lambda:q('tjt/118w.px',{'alue_23_20260101':'*','contentscode':C,'timeperiod_y':['2025']})),
   ('m15at',lambda:meta('tjt/15at.px')),('m15bv',lambda:meta('tjt/15bv.px')),('m14ya',lambda:meta('tjt/14ya.px'))]
with P(3) as p:
    for r in p.map(one,J): print(r)
