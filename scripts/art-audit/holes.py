# 找两种抠图毛病：把「假透明」的灰白格子一起留在图里；该挖空的地方留着一块死白
import sys,glob,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))+'/public/sprites/'
out=[]
for d in sys.argv[1:]:
    for f in sorted(glob.glob(R+d)):
        a=np.asarray(Image.open(f).convert('RGBA')).astype(int)
        if max(a.shape)>700: continue
        rgb,al=a[...,:3],a[...,3]; L=rgb.mean(2); sat=rgb.max(2)-rgb.min(2)
        white=(al>250)&(L>232)&(sat<9); lab,n=nd.label(white)
        area=(al>128).sum() or 1; big=0; chk=0
        for i,s in enumerate(nd.find_objects(lab),1):
            m=lab[s]==i; c=m.sum()
            if c<area*.004 or c<40: continue
            v=L[s][m]; hi=(v>=251).mean(); lo=((v<250)&(v>232)).mean()
            if v.std()<1.2 and v.mean()>251: big+=c
            elif hi>.25 and lo>.25:
                g=np.where(m,L[s],np.nan); dx=np.abs(np.diff(g,axis=1)); jump=np.nansum(dx>5)
                if jump>c*.03: chk+=c
        if big>area*.004 or chk: out.append((f[len(R):-5],round(big/area*100,1),round(chk/area*100,1)))
for o in out: print(*o)
print(len(out))
