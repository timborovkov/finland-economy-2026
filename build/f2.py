import sys;sys.path.insert(0,'.')
from px import *
I=json.load(open('../raw/ind108.json'))
two=[a for a,b in I if len(a)==2 and a.isdigit()]; print(len(two))
rows=[]
for i in range(0,len(two),45):
    o,l=q('tyokay/115h.px',{'alue_23_20260101':'*','toimiala_108_20230101':two[i:i+45],'timeperiod_y':['2024'],'sukupuoli_9_20180101':['SSS'],'contentscode':'*'})
    rows+=[[k['alue_23_20260101'],k['toimiala_108_20230101'],v] for k,v in o if v]
json.dump(rows,open('../raw/jobs2.json','w')); print(len(rows))
