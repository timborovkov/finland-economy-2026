import sys; sys.path.insert(0,'.')
from px import *
for t in sys.argv[1:]:
    try: m=meta(t)
    except SystemExit as e: print('X',t);continue
    print('##',t,m['title'][:150])
    for v in m['variables']:
        n=len(v['values']); L=60 if n<=75 else 6
        print('  ',v['code'],n,[a+'='+b[:34] for a,b in list(zip(v['values'],v['valueTexts']))[:(3 if 'time' in v['code'].lower() else L)]], '...'+v['values'][-1] if n>L else '')
