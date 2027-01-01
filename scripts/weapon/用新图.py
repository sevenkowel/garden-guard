# 录像、合影用的武器换成成品图：python3 用新图.py [种类…] → tmp/b/W_<种类>.png、武器.json
import json,sys;from PIL import Image;from 武器切 import SUF
PICK={'kat':'s','mac':'z','grt':'i','lit':'w','glv':'i','arm':'i','claw':'z','ton':'s','rev':'s','can':'i','xbo':'w','rfl':'s'}  # 颜色和这一类的特效配得上的那把
J=json.load(open('../../public/_mock/武器重做/成品/握点.json'));W=json.load(open('tmp/b/武器.json'))
for k in sys.argv[1:] or PICK: n=f'{PICK[k]}_{SUF[k]}';Image.open(f'tmp/wp/{n}.png').save(f'tmp/b/W_{k}.png');W[k]=J[n];print(k,n,end=' ')
json.dump(W,open('tmp/b/武器.json','w'))
