import sys; sys.path.insert(0,'.')
from px import *
for s in sys.argv[1:]:
    print('##',s)
    try:
        for x in get(B+s+'/'): print('  ',x['id'],'|',x['text'][:170])
    except SystemExit as e: print(e)
