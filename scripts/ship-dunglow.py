# 雾海传说：强化的光、附魔的花纹（12-31）。python3 -W ignore scripts/ship-dunglow.py [flame arc shard trail | card f s … | dragon]
#   不写名字全部重切（约 40 秒）。原图是 Codex 画的，在 art-inbox/2026-12-31-plusglow/out/（只在电脑上），黑底换成透明
#   gw_*：强化的光，每一档用得到才下；gw_dg_<种类>：+20 的龙；gc_<卡>：一张卡一张图 → 左上花纹 256×256，右边两排各 4 格飘的东西 110×110，底下打中时的 4 格 200×200
#   位置写死在 glow.js 的 CC，格子大小改了那边也要改；龙的坐标在 glow-map.js 的 DRG（换了龙的原图要重新量，见 DRAGON）
import os,sys,shutil,numpy as np
from PIL import Image
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__)); A=H+'/../art-inbox/2026-12-31-plusglow/out/'; O=H+'/../public/sprites/dun/'
def cut(im,gain=1.2,lo=9):
    a=np.asarray(im.convert('RGB')).astype(float); m=a.max(-1); al=np.clip((m-lo)/(255-lo)*gain,0,1); c=np.where(m[...,None]>1,a/np.maximum(m,1)[...,None]*255,0); k=np.clip(m/255*1.15,0,1)**.35; return np.dstack([c*(.55+.45*k)[...,None],al*255])
def gray(im,gain=1.35,lo=9,pw=.62):  # 灰度的：颜色 = 亮度，画的时候再上色
    m=np.asarray(im.convert('L')).astype(float); l=np.clip((m-lo)/(255-lo),0,1); v=np.clip(l**.85,0,1)*255; return np.dstack([v,v,v,np.clip(l**pw*gain,0,1)*255])
def small(p,w,h):
    q=p.copy(); q[...,:3]*=q[...,3:]/255; b=np.stack([np.asarray(Image.fromarray(q[...,i].astype('float32')).resize((w,h),Image.LANCZOS)) for i in range(4)],-1); al=np.clip(b[...,3:],0,255); b[...,:3]=np.where(al>.6,b[...,:3]*255/np.maximum(al,.6),0); b[...,3:]=al; return np.clip(b,0,255).astype('uint8')
def save(o,n): o[...,:3][o[...,3]==0]=0; Image.fromarray(o,'RGBA').save(O+n+'.webp',quality=90,method=6); print(n,o.shape[1],'x',o.shape[0],os.path.getsize(O+n+'.webp')//1024,'KB')
P={}
def src(n,f,*a):
    if n not in P: P[n]=f(Image.open(A+n+'.png'),*a)
    return P[n]
def cells(p,nx,ny,j,cw,ch,keep=False,anchor=.5,n=None):
    """一排 nx 格：按格子里真画的东西对中（keep：原位不动，几格动画要对得上）"""
    Hh,W=p.shape[:2]; o=np.zeros((ch,cw*nx,4),'uint8')
    for i in range(nx):
        q=p[round(j*Hh/ny):round((j+1)*Hh/ny),round(i*W/nx):round((i+1)*W/nx)]
        if not keep:
            ys,xs=np.where(q[...,3]>16); q=q[ys.min():ys.max()+1,xs.min():xs.max()+1]
        h,w=q.shape[:2]; s=min((cw-4)/w,(ch-4)/h); a,b=max(1,round(w*s)),max(1,round(h*s)); r=small(q,a,b); y=2+round((ch-4-b)*anchor) if not keep else (ch-b)//2; x=(cw-a)//2; o[y:y+b,i*cw+x:i*cw+x+a]=r
    return o
def hit4(p,j,c=200,pad=14):
    """打中的 4 格：大图不是正好四等分，在格子交界附近最空的地方下刀，再放回原来的正中间（几格要对得上）"""
    def cuts(v,n):
        L=len(v); r=[0]
        for k in range(1,n):
            m=round(k*L/n); w=v[m-pad:m+pad+1]; e=np.where(w<=w.min()+.5)[0]; r.append(m-pad+int(e[np.argmin(abs(e-pad))]))
        return r+[L]
    A=np.where(p[...,3]>8,p[...,3],0); Y=cuts(A.sum(1),4); band=A[Y[j]:Y[j+1]]; X=cuts(band.sum(0),4); D=p.shape[0]/4; Z=round(D)+pad*2; o=np.zeros((c,c*4,4),'uint8')
    for i in range(4):
        z=np.zeros((Z,Z,4)); y=Y[j]-round(j*D)+pad; x=X[i]-round(i*D)+pad; q=p[Y[j]:Y[j+1],X[i]:X[i+1]]; z[y:y+q.shape[0],x:x+q.shape[1]]=q; o[2:c-2,i*c+2:i*c+c-2]=small(z,c-4,c-4)
    return o
def tex(n,j,i,full=False):
    p=src(n,cut,1.3); Hh=p.shape[0]//2; e=12 if n=='texE' else 3; q=p[j*Hh+3:(j+1)*Hh-3,i*Hh+e:(i+1)*Hh-e].copy()  # texE 格子边上有一道细黑缝，多去掉一点
    k=40; a=q[:,:k].copy(); u=np.linspace(0,1,k)[None,:,None]; q[:,:k]=q[:,-k:]*(1-u)+a*u; q=q[:,:-k]  # 左右接上，流动时没有缝
    if not full: q=q[int(q.shape[0]*.2):int(q.shape[0]*.8)]
    return small(q,256,256)
# 每张卡从哪几张大图上来：t 花纹（图、行、列）b 飘的东西（图、行、一共几行）x 另外一排（冰刺、熔岩滴）h 打中（图、行）
CARD={'f':dict(t=('texA',0,0),b=('bitsA',0,5),h=('hitA',0)),'s':dict(t=('texA',0,1),b=('bitsA',1,5),h=('hitA',1)),'w':dict(t=('texA',1,0),b=('bitsA',2,5),h=('hitA',2)),'i':dict(t=('texB',0,0),b=('bitsA',3,5),h=('hitA',3)),'z':dict(t=('texA',1,1),b=('bitsA',4,5),h=('hitB',0)),
 's_king':dict(t=('texB',0,1),h=('hitB',1)),'i_yeti':dict(t=('texB',1,0),full=1,b=('bitsA',3,5),x=('bitsB',0,2),h=('hitB',2)),'i_lava':dict(t=('texB',1,1),x=('bitsB',1,2),h=('hitB',3)),
 'f_mush':dict(t=('texC',0,0),b=('bitsC',0,4),h=('hitC',0)),'f_jar':dict(t=('texC',0,1),b=('bitsC',1,4),h=('hitC',1)),'f_tree':dict(t=('texC',1,0),b=('bitsC',2,4),h=('hitC',2)),'s_wing':dict(t=('texC',1,1),b=('bitsC',3,4),h=('hitC',3)),
 's_clock':dict(t=('texD',0,0),b=('bitsD',0,4),h=('hitD',0)),'w_crab':dict(t=('texD',0,1),b=('bitsD',1,4),h=('hitD',1)),'w_fish':dict(t=('texD',1,0),b=('bitsD',2,4),h=('hitD',2)),'w_sea':dict(t=('texD',1,1),b=('bitsD',3,4),h=('hitD',3)),
 'i_twin':dict(t=('texE',0,0),b=('bitsE',0,4),h=('hitE',0)),'z_gate':dict(t=('texE',0,1),full=1,b=('bitsE',1,4),h=('hitE',1)),'z_bell':dict(t=('texE',1,0),full=1,b=('bitsE',2,4),h=('hitE',2),rd=1),'z_king':dict(t=('texE',1,1),b=('bitsE',3,4),h=('hitE',3))}
def card(k):
    q=CARD[k]; o=np.zeros((456,800,4),'uint8'); o[:256,:256]=tex(*q['t'],full=q.get('full',False)) if q['t'] else 0
    if q.get('b'): o[8:118,300:740]=cells(cutof(q['b'][0]),4,q['b'][2],q['b'][1],110,110)
    if q.get('x'): o[130:240,300:740]=cells(cutof(q['x'][0]),4,q['x'][2],q['x'][1],110,110,anchor=0)
    o[256:456]=hit4(cutof(q['h'][0]),q['h'][1]) if q['h'][0][-1] in 'CDE' else cells(cutof(q['h'][0]),4,4,q['h'][1],200,200,keep=True)
    if q.get('rd'):  # 钟的紫光画成了方的：越往外越淡，修成圆的
        y,x=np.mgrid[:200,:200]; m=np.clip((90-np.hypot(x-99.5,y-99.5))/30,0,1)
        for i in range(4): v=o[256:456,i*200:i*200+200,3]; v[:]=(v*m).astype('uint8')
    if k=='i_lava': c=o[130:240,520:630,3]; yy,xx=np.mgrid[48:88,:110]; c[48:88]=(c[48:88]*np.clip((np.clip(yy-59,0,99)*.5+3-abs(xx-56.5))/2.5,0,1)*(yy>59)).astype('uint8')  # 第三格那颗掉下来的水滴：两边的影子擦掉，掉落时单独用它
    save(o,'gc_'+k)
def cutof(n):
    if n+'C' not in P: P[n+'C']=cut(Image.open(A+n+'.png'))
    return P[n+'C']
def shard():
    p=gray(Image.open(A+'shard.png')); m=nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(p[...,3]>90,iterations=3)),iterations=2); m[p.shape[0]//2:]=False; f=nd.gaussian_filter(m.astype(float),1.4); p[...,3]=np.maximum(p[...,3],f*225); v=np.maximum(p[...,0],f*78); p=np.dstack([v,v,v,p[...,3]]); Hh,W=p.shape[:2]; c=88; o=np.zeros((c*2,c*4,4),'uint8')
    for j in range(2):
        for i in range(4):
            q=p[j*Hh//2:(j+1)*Hh//2,i*W//4:(i+1)*W//4]
            if j==0: v=nd.rotate(q[...,0],41,reshape=True,order=1); a=nd.rotate(q[...,3],41,reshape=True,order=1); q=np.dstack([v,v,v,a])
            if j==1 and i==1: q=q[::-1]
            ys,xs=np.where(q[...,3]>16); q=q[ys.min():ys.max()+1,xs.min():xs.max()+1]; h,w=q.shape[:2]; s=(c-4)/max(h,w); a,b=round(w*s),round(h*s); r=small(np.clip(q,0,255),a,b); y=j*c+(c-b)//2; x=i*c+(c-a)//2; o[y:y+b,x:x+a]=r
    save(o,'gw_shard')
def trail():
    p=gray(Image.open(A+'trail.png'),gain=1.3,pw=.75); Hh=p.shape[0]//2; o=np.zeros((256,512,4),'uint8')
    for j in range(2):
        q=p[j*Hh:(j+1)*Hh]; ys,xs=np.where(q[...,3]>40); q=q[max(0,ys.min()-2):ys.max()+1,xs.min():xs.max()-3]; r=small(q,512,128).astype(float); k=np.clip((128-np.arange(128))/40,0,1)[:,None]; r[...,3]*=k; o[j*128:(j+1)*128]=r.astype('uint8')
    save(o,'gw_trail')
def rows(n,nx,ny,cw,ch,anchor=.5): p=gray(Image.open(A+n+'.png')); save(np.concatenate([cells(p,nx,ny,j,cw,ch,anchor=anchor) for j in range(ny)]),'gw_'+n)
DRAGON=H+'/../public/_mock/强化附魔/img/'  # 龙已经切好了（样片的 src/dragon3.py：把整条龙拆成身子、身前几段、十个脖子加头的姿势），这里只搬过来
def dragon():
    for k in ['sword','gun','fist']: shutil.copy(DRAGON+f'dg_{k}.webp',O+f'gw_dg_{k}.webp'); print('gw_dg_'+k)
J={'flame':lambda:rows('flame',4,2,84,136,1),'arc':lambda:rows('arc',2,4,240,84),'shard':shard,'trail':trail,'dragon':dragon}
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='card'] or [*J,*CARD]
    for n in a: J[n]() if n in J else card(n)
