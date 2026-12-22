# Births, ageing, migration, languages, origins, religion -> raw/pop/*.json
import json
from concurrent.futures import ThreadPoolExecutor
from px import q
Y=lambda a,b:[str(y) for y in range(a,b+1)]; S='sukupuoli_9_20180101'; AG='ikaryhma_10_20180101'; T='timeperiod_y'; C='contentscode'; K='kieli_15_20180102'; V='valtio_19_20190101'; O='syntypera_101_20180101'
J={
'tfr':('synt/12dt.px',{T:Y(1900,2025),C:'*'}),
'tfro':('synt/13zb.px',{T:Y(1990,2025),O:'*',S:'*',C:'*'}),
'tfre':('synt/13gl.px',{T:['2006','2010','2025'],S:'*','koulutusaste_17_20180101':'*',C:'*'}),
'tfrm':('synt/14lh.px',{T:['2025'],'alue_23_20260101':'*',C:'*'}),
'tfrr':('synt/12du.px',{T:['2010','2025'],'alue_23_20260101':'*',C:['tfr']}),
'first':('synt/14lg.px',{T:Y(1990,2025),C:'*'}),
'vital':('muutl/11ad.px',{T:Y(1900,2025),C:'*'}),
'age':('vaerak/11rc.px',{T:Y(1950,2025),S:['SSS'],AG:'*',C:'*'}),
'proj':('vaenn/14wx.px',{'alue_23_20240101':['SSS'],T:Y(2024,2045),S:['SSS'],AG:'*',C:'*'}),
'zero':('vaenn/14x1.px',{'alue_23_20240101':['SSS'],T:Y(2024,2045),S:['SSS'],AG:'*',C:'*'}),
'projv':('vaenn/14wy.px',{'alue_23_20240101':['SSS'],T:Y(2024,2045),S:['SSS'],C:'*'}),
'lang':('vaerak/11rm.px',{'alue_23_20260101':['SSS'],K:'*',S:['SSS'],T:['1990','2000','2010','2015','2020','2024','2025'],C:'*'}),
'langt':('vaerak/11rm.px',{'alue_23_20260101':['SSS'],K:['SSS','01','fi','sv','se','02'],S:['SSS'],T:Y(1990,2025),C:'*'}),
'langm':('vaerak/11rm.px',{'alue_23_20260101':'*',K:['SSS','fi','sv','se','02'],S:['SSS'],T:['2025'],C:'*'}),
'orig':('vaerak/11rs.px',{O:'*',V:'*',K:['SSS'],T:['1990','2000','2010','2020','2025'],AG:['SSS'],S:['SSS'],C:'*'}),
'relig':('vaerak/11rx.px',{'uskontokunta_10_20190101':'*',S:['SSS'],AG:['SSS'],T:['1990','2000','2010','2020','2025'],C:'*'}),
'over':('vaerak/159s.px',{T:['1990','2025'],AG:['SSS'],S:['SSS'],V+'-vaerak-kansa1':'*',V+'-vaerak-svaltio':'*',K:'*',O:'*',C:'*'}),
'imm':('muutl/15aq.px',{T:['2019','2022','2023','2024','2025'],S:['SSS'],V+'-muutl-kansa1':'*',V+'-muuttomaa':['SSS'],C:'*'}),
'work':('tyokay/115g.px',{'paaasial_toimin_3_20180101':'*',K:'*','ammattiasema_7_20121201':['SS'],S:'*',AG:['18-64'],T:['2015','2025'],C:'*'}),
'occ':('tyokay/115t.px',{'ammatti_104_20161021':'*','valtio_27_20180101':['SSS','246','ULK'],S:['SSS'],T:['2010','2024'],C:'*'}),
}
def one(k):
    t,s=J[k]; r=q(t,s); json.dump(r,open(f'../raw/pop/{k}.json','w'),ensure_ascii=False); return k,len(r[0]),sum(v is None for _,v in r[0])
if __name__=='__main__':
    with ThreadPoolExecutor(5) as e:
        for x in e.map(one,J): print(x)
