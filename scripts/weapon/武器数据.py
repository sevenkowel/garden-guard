# 样子用的武器（稀有那把）切出来 → tmp/b/W_<种类>.png + 武器.json：握哪儿、画多长（身子站直 400 像素为准）、几度算水平
from PIL import Image;import numpy as np,json,os
from scipy import ndimage as nd
#  长多少, 握在 [长的几成, 高的几成]
C={'kat':(325,.175,.51),'mac':(246,.24,.51),'grt':(420,.165,.5),'lit':(360,.12,.5),'glv':(110,.60,.5),'arm':(196,.62,.5),'claw':(150,.13,.5),'ton':(145,.323,.33),'rev':(142,.145,.74),'can':(300,.10,.6),'xbo':(225,.31,.585),'rfl':(300,.27,.56)}
SC=(.225,.425,.265,.40,.04)
def 短管(b,at=.50,qx=.60,qy=1.42):
    P=40;b=np.pad(b,((P,P),(0,0),(0,0)));W=b.shape[1];x0=int(W*at);seg=np.nonzero(b[:,int(W*.78),3]>99)[0];cy=(seg[0]+seg[-1])/2;hh=seg[-1]-seg[0];Y=np.arange(b.shape[0]);n=int((W-x0)*qx);o=np.zeros((b.shape[0],x0+n,4));o[:,:x0]=b[:,:x0]
    for i in range(n):
        sx=min(W-1,x0+int(i/qx));q=1+(qy-1)*min(1,i/(n*.12));src=cy+(Y-cy)/q
        for c in range(4): o[:,x0+i,c]=np.interp(src,Y,b[:,sx,c].astype(float))
    o=o.clip(0,255).astype(np.uint8);yy=np.nonzero((o[...,3]>60).any(1))[0];return o[yy[0]:yy[-1]+1]
if __name__=='__main__':
    J={}
    for k,(L,gx,gy) in C.items():
        f=f'out/S_{k}.png' if k in('glv','ton','arm','rev','kat') else f'out/W_{k}.png'
        if os.path.exists(f'out/V_{k}.png'): f=f'out/V_{k}.png' # 第二次重画的：又粗又大
        f={'claw':'tmp/b/单爪.png','rfl':'tmp/b/粗_rfl.png','rev':'tmp/rv/o.png','xbo':'tmp/xb/w.png'}.get(k,f)  # 左轮、弩整张画被拦：左轮用第一轮那把，弩用海底那把
        if not os.path.exists(f): continue
        a=np.array(Image.open(f).convert('RGBA'));al=a[...,3].astype(float);a[...,3]=np.clip((al-70)*255/185,0,255);m=a[...,3]>60
        if f.startswith('out/W'): m[int(m.shape[0]*.5):]=False
        l,n=nd.label(nd.binary_dilation(m,iterations=6));z=nd.sum(m,l,range(1,n+1));keep=np.isin(l,[i+1 for i in range(n) if z[i]>z.max()*.004]);m&=keep
        if f.startswith('out/W'): # 上面那把可能越过中线一点：整块留
            full=a[...,3]>60;l,n=nd.label(nd.binary_dilation(full,iterations=2));ids=np.unique(l[m]);cy=[nd.center_of_mass(full,l,i)[0] for i in ids if i];m=np.isin(l,[i for i,y in zip([i for i in ids if i],cy) if y<a.shape[0]*.5])&full
        a[~nd.binary_dilation(m,iterations=2)]=0;ys,xs=np.nonzero(m);b=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
        
        if k=='rev': # 枪管短：枪管那截横着压到六成、竖着撑粗四成
            b=短管(b)
        s=L/b.shape[1]*1.5
        if k=='rfl': # 镜子往前挪，不挡脸
            h,w=b.shape[:2];y1=int(h*SC[2]);dy=int(h*SC[4]);x0,x1=int(w*SC[0]),int(w*SC[1]);c=b[:y1,x0:x1].copy();b[:y1,x0:x1]=0;x=int(w*SC[3]);t=b[dy:y1+dy,x:x+c.shape[1]];mm=c[...,3:]>40;b[dy:y1+dy,x:x+c.shape[1]]=np.where(mm,c,t)
        im=Image.fromarray(b).resize((round(b.shape[1]*s),round(b.shape[0]*s*{'rev':1.25,'rfl':1.7}.get(k,1))),Image.LANCZOS);im.save(f'tmp/b/W_{k}.png');J[k]={'w':im.width,'h':im.height,'k':1/1.5,'gx':im.width*gx,'gy':im.height*gy,'ty':(lambda t:float((t.min()+t.max())/2))(np.nonzero((np.array(im)[...,3]>99)[:,int(im.width*.965):].any(1))[0])};print(k,im.size)
    json.dump(J,open('tmp/b/武器.json','w'))
