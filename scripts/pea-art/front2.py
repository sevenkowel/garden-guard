# front2.py：冰霜豆、三胞豆的正面（转身用）→ 成/冰/正.png、成/三/正.png
import os
from triple import *
for n,src,h,kw in (('冰','out/冰正@1.png',760,{}),('三','out/三正@1.png',539,{})):
    if not os.path.exists(src):print('还没有',src);continue
    im=sheet(src,1,1)[0];b=im.getbbox();k=h/(b[3]-b[1]);print(n,im.size,b,k);g=put(im,k,**kw);T=Image.new('RGBA',(W*S,H*S));T.alpha_composite(g.resize(T.size,Image.LANCZOS));n=='三' and tail(T,(8,0));(un(pm(T).resize((W,H),Image.LANCZOS)) if n=='三' else g).save(f'成/{n}/正.png');board(f'成/{n}',['正','平'],f'看/正{n}.jpg')
