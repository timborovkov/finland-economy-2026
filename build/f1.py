import sys;sys.path.insert(0,'.')
from px import *
def save(n,o): json.dump(o,open('../raw/'+n+'.json','w'),ensure_ascii=False); print(n,'ok',flush=True)
def tab(name,t,sel): o,l=q(t,sel); save(name,{'rows':[[list(k.values()),v] for k,v in o],'dims':list(o[0][0]),'labs':l})
MUN='*'
job=sys.argv[1]
if job=='a':
    tab('pop','vaerak/11ra.px',{'alue_23_20260101':MUN,'contentscode':['vaerak-vaesto','vaerak-maa_pa','vaesto_keski_ika','vaesto_yli64_p','vaesto_alle15_p','vaesto_kieli_ulk_p','vaesto_kieli_sv_p','vaesto_tausta_ulk_p','kokmuutos_p','vaesto_ms_p'],'timeperiod_y':['2025']})
    tab('popts','vaerak/11ra.px',{'alue_23_20260101':MUN,'contentscode':['vaerak-vaesto'],'timeperiod_y':[str(y) for y in range(1990,2026,5)]})
    tab('emp','tyokay/115x.px',{'timeperiod_y':['2025'],'alue_23_20260101':MUN,'contentscode':'*'})
    m=meta('tyokay/115h.px'); I=[v for v in m['variables'] if v['code']=='toimiala_108_20230101'][0]
    save('ind108',list(zip(I['values'],I['valueTexts'])))
    let=[a for a in I['values'] if len(a)==1]+['SSS','XXX']
    tab('jobs','tyokay/115h.px',{'alue_23_20260101':MUN,'toimiala_108_20230101':let,'timeperiod_y':['2024'],'sukupuoli_9_20180101':['SSS'],'contentscode':'*'})
    tab('jobs15','tyokay/115h.px',{'alue_23_20260101':MUN,'toimiala_108_20230101':['SSS'],'timeperiod_y':['2007','2010','2015','2020','2024'],'sukupuoli_9_20180101':['SSS'],'contentscode':'*'})
    tab('estab','alyr/13wz.px',{'timeperiod_y':['2024'],'alue_17_20180101':MUN,'contentscode':'*'})
    tab('inc','tjt/14ww.px',{'alue_23_20260101':MUN,'contentscode':['hkturaha18_med','tjt-ekvikturaha_med','gini_kturaha','rpt_aste'],'timeperiod_y':['2025']})
    tab('dec','tjt/128c.px',{'desiilit_2_20120101':'*','contentscode':'*','timeperiod_y':['2025']})
if job=='b':
    m=meta('altp/12bd.px'); A=[v for v in m['variables'] if v['code'].startswith('alue')][0]
    mk=[a for a in A['values'] if a[:2]=='MK' or a in('SSS','EXT')]
    save('areas',list(zip(A['values'],A['valueTexts'])))
    tab('gdpreg','altp/12bd.px',{'alue_23_20260101':mk,'taloustoimi_1_20180101':['B1GPH'],'toimiala_79_20180101':'*','sektoriluokitus_7_20230101':['S1'],'Timeperiod_y':['2024','2025'],'contentscode':['CP']})
    tab('gdpts','altp/12bd.px',{'alue_23_20260101':mk,'taloustoimi_1_20180101':['B1GMH'],'toimiala_79_20180101':['SSS'],'sektoriluokitus_7_20230101':['S1'],'Timeperiod_y':'*','contentscode':['CP']})
    tab('gdpsub','altp/12bc.px',{'alue_23_20260101':'*','timeperiod_y':['2024'],'contentscode':['GDPcap','EP','GDPind28']})
    tab('io','pt/14yn.px',{'timeperiod_y':['2024'],'yhdistelma_1_20180101-tol_tt_lisa_rivi':'*','yhdistelma_1_20180101-tol_tt_lisa_sarake':'*','contentscode':'*'})
    tab('iolab','pt/14yr.px',{'timeperiod_y':['2024'],'toimiala_79_20180101':'*','taloustoimi_1_20180101':['P1R','E1'],'contentscode':'*'})
    tab('mig','muutl/11a4.px',{'timeperiod_y':['2025'],'alue_33_20260101':'*','alue_32_20260101':'*','sukupuoli_9_20180101':['SSS'],'ikaryhma_10_20180101':['SSS'],'contentscode':'*'})
if job=='c':
    tab('gdp','ntp/15a9.px',{'taloustoimi_1_20180101':'*','timeperiod_y':[str(y) for y in range(2000,2026)],'contentscode':['ntp-cp','ntp-vol_muutos']})
    tab('tax','ntp/15aj.px',{'sektoriluokitus_7_20230101':['S13','S13_S212','S1311','S1313','S1314'],'verolaji_11_20190101':'*','timeperiod_y':['2025'],'contentscode':['ntp-cp']})
    tab('govre','ntp/15ah.px',{'sektoriluokitus_7_20230101':'*','taloustoimi_1_20180101':'*','timeperiod_y':['2025'],'contentscode':['ntp-cp']})
    tab('cofog','jmete/12a6.px',{'sektoriluokitus_7_20230101':'*','taloustoimi_1_20180101':['OTES'],'julkisyht_teht_3_20010101':'*','timeperiod_y':['2025','2024'],'contentscode':['jmete-cp']})
    tab('debt','jali/122g.px',{v['code']:'*' for v in meta('jali/122g.px')['variables']})
    tab('svc','tpulk/12gr.px',{'taloustoimi_1_20180101':['S','SA','SB','SC','SD','SE','SF','SG','SH','SI','SJ','SK'],'valtio_27_20180101':'*','timeperiod_y':['2025'],'contentscode':'*'})
    tab('ports','uvliik/12it.px',{'timeperiod_y':['2025'],'satama_2_20200101':'*','tavaralaji_20_20200101':'*','suunta_10_20200101':'*','contentscode':['uvliik-tonn']})
    tab('air','ilma/12ii.px',{'timeperiod_y':['2025'],'ilma_2_20200217-lasema':'*','ilma_3_20200217':['SSS'],'ilma_1_20200217':['SSS'],'ilma_2_20200217-lahtopaateasema':['SSS'],'contentscode':'*'})
    tab('elec','ehk/12vp.px',{'timeperiod_y':[str(y) for y in range(2000,2026)],'energia_35_20201006':'*','contentscode':['maara_gwh']})
    tab('age','vaerak/11rc.px',{v['code']:(['2025'] if 'time' in v['code'] else '*') for v in meta('vaerak/11rc.px')['variables']})
    tab('act','tyokay/115c.px',{v['code']:(['2025'] if 'time' in v['code'] else '*' if not v['code'].startswith('ika') else [v['values'][0]]) for v in meta('tyokay/115c.px')['variables']})
    tab('ent','yrti/13w1.px',{'timeperiod_y':['2025'],'toimiala_79_20180101':['SSS'],'suuruusluokka_1_20180101':'*','contentscode':['yri_Yritysten_Lukumaara','yri_Liikevaihto','yri_Henkmaara']})
    tab('coicop','ntp/15ag.px',{'sektoriluokitus_7_20230101':['S14'],'taloustoimi_1_20180101':['P31DCK'],'kestavyys_1_20180101':['SSS'],'coicop_45_20231201':['SSS']+['%02d'%i for i in range(1,14)],'timeperiod_y':['2025'],'contentscode':['ntp-cp']})
    tab('empsec','ntp/15ab.px',{'taloustoimi_1_20180101':['E1'],'sektoriluokitus_7_20230101':['S1','S1Y','S13','S1311','S1313','S13131','S13132','S1314'],'toimiala_79_20180101':['SSS'],'timeperiod_y':['2025'],'contentscode':'*'})
