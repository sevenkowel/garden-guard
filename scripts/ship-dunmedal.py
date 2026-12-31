#!/usr/bin/env python3
"""雾海传说后补的 30 枚勋章（12-31，每个成就都有自己的图）：python3 -W ignore scripts/ship-dunmedal.py [看]
原图 art-inbox/2026-12-31-title/out/medal_a|b|c.png（一张 5×2），切成 sprites/dun/ic_medal2.webp（6 列，一格 148）；第几格是谁写在 items.js 的 IC2
后来的 +15、+20 两枚：加「后补」只切它们（ic_medal3.webp，不动别的）
「看」另存 /tmp/th/medals.png：大图一排、胸前那么大（17 像素）一排，看分不分得清"""
import os,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=R+'/art-inbox/2026-12-31-title/out/'; N=148; IN=140
def fit(im,n):
    a=np.asarray(im).astype(float); a[...,:3]*=a[...,3:]/255; z=n/max(im.size); w,h=max(1,round(im.width*z)),max(1,round(im.height*z))
    b=np.stack([np.asarray(Image.fromarray(a[...,i].astype('float32'),'F').resize((w,h),Image.LANCZOS)) for i in range(4)],-1); al=np.clip(b[...,3:],0,255); c=np.where(al>0,b[...,:3]*255/np.maximum(al,1),0); return Image.fromarray(np.clip(np.concatenate([c,al],-1),0,255).astype('uint8'),'RGBA')
if '后补' in sys.argv: # +15、+20 两枚（12-31）：medal_d.png 左右各一枚 → ic_medal3.webp（2 列）
    im=Image.open(A+'medal_d.png').convert('RGBA'); a=np.asarray(im).copy(); a[a[...,3]<12]=0; L,n=nd.label(a[...,3]>60); s=nd.sum(np.ones(L.shape),L,range(1,n+1)); two=sorted(np.argsort(-s)[:2]+1,key=lambda i:np.where(L==i)[1].mean()); S=Image.new('RGBA',(2*N,N))
    for i,v in enumerate(two):
        q=a.copy(); q[~nd.binary_dilation(L==v,iterations=4)]=0; q=Image.fromarray(q); q=fit(q.crop(q.getbbox()),IN); S.paste(q,(i*N+(N-q.width)//2,(N-q.height)//2))
    S.save(R+'/public/sprites/dun/ic_medal3.webp',quality=90,method=6); print('ic_medal3',os.path.getsize(R+'/public/sprites/dun/ic_medal3.webp')//1024,'KB'); sys.exit()
S=Image.new('RGBA',(6*N,5*N)); k=0
for f in 'abc':
    p=A+f'medal_{f}.png'
    if not os.path.exists(p): print('还没画',f); k+=10; continue
    a=np.asarray(Image.open(p).convert('RGBA')).copy(); a[a[...,3]<12]=0; H,W=a.shape[:2]; core,n=nd.label(nd.binary_erosion(a[...,3]>170,iterations=2)); L=core[tuple(nd.distance_transform_edt(core==0,return_distances=False,return_indices=True))]; got={}
    for i,b in enumerate(nd.find_objects(core)):
        b=tuple(slice(max(0,v.start-6),v.stop+6) for v in b)
        cy=(b[0].start+b[0].stop)/2; cx=(b[1].start+b[1].stop)/2; got.setdefault((int(cy*2/H),min(4,int(cx*5/W))),[]).append((i+1,b))
    if len(got)!=10: print('!!',f,'切出',len(got),'枚')
    for r in range(2):
        for c in range(5):
            l=got.get((r,c))
            if l:
                y0=min(b[0].start for _,b in l); y1=max(b[0].stop for _,b in l); x0=min(b[1].start for _,b in l); x1=max(b[1].stop for _,b in l); q=a[y0:y1,x0:x1].copy(); q[~np.isin(L[y0:y1,x0:x1],[i for i,_ in l])]=0
                im=Image.fromarray(q); im=fit(im.crop(im.getbbox()),IN); S.paste(im,((k%6)*N+(N-im.width)//2,(k//6)*N+(N-im.height)//2))
            k+=1
S.save(R+'/public/sprites/dun/ic_medal2.webp',quality=90,method=6); print('ic_medal2',os.path.getsize(R+'/public/sprites/dun/ic_medal2.webp')//1024,'KB')
if '看' in sys.argv:
    O=Image.open(R+'/public/sprites/dun/ic_medal.webp').convert('RGBA'); l=[O.crop((i*N,0,i*N+N,N)) for i in range(16)]+[S.crop((i%6*N,i//6*N,i%6*N+N,i//6*N+N)) for i in range(30)]
    B=Image.new('RGB',(12*150,4*240),(52,60,78))
    for i,m in enumerate(l): x,y=i%12*150,i//12*240; B.paste(m,(x,y),m); s=fit(m,26).resize((78,78),Image.NEAREST); B.paste(s,(x+36,y+154),s)
    B.save('/tmp/th/medals.png')
