# 雾海传说：弑王套装背后的国王（01-01）：Codex 画的十一个姿势、新光环，切成游戏里用的
#   python3 -W ignore scripts/ship-dunking.py      原图 art-inbox/2027-01-01-king/out/ → public/sprites/dun/sa_kg_z_a 呼吸转身 | sa_kg2_z_a 挥剑举剑 | sa_ring2_z_a 光环，位置写进 public/js/dun/king-art.js（别手改）
#   每一张按王冠对齐：王冠一样宽、尖在同一个地方，所以换姿势时头不跳、不忽大忽小
import os,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=R+'/art-inbox/2027-01-01-king/out/'; O=R+'/public/sprites/dun/'; CW=100; TOP=212*CW/39  # 王冠在图里多宽；冠尖离脚底多高（游戏里王冠宽 39、冠尖高 212）
def load(n): return np.asarray(Image.open(A+n+'.png').convert('RGBA')).astype(float)
def small(p,f):   # 先乘上透明度再缩，边不发白
    q=p.copy(); q[...,:3]*=q[...,3:]/255; w,h=max(1,round(p.shape[1]*f)),max(1,round(p.shape[0]*f)); b=np.stack([np.asarray(Image.fromarray(q[...,i].astype('float32')).resize((w,h),Image.LANCZOS)) for i in range(4)],-1); al=np.clip(b[...,3:],0,255); b[...,:3]=np.where(al>1,b[...,:3]/np.maximum(al,1)*255,0); return np.dstack([np.clip(b[...,:3],0,255),al[...,0]])
def part(p,x0,x1,grow=26):   # 横着 x0～x1 里最大的一块，连同它边上的雾；很淡的脏点不要
    L,_=nd.label(p[...,3]>70); m=np.zeros(p.shape[:2],bool); k=np.bincount(L[:,x0:x1].ravel()); k[0]=0; m=L==k.argmax(); near=nd.binary_dilation(m,iterations=grow); q=p.copy(); a=q[...,3]*near; q[...,3]=np.clip((a-16)*255/239,0,255); return q
def ghost(p,t=.3):   # 影子的颜色：往淡紫收一点（皮肤不再是真人的肉色），王冠、剑柄留着金色
    c=p[...,:3]; l=c@[.3,.59,.11]; r,g,b=c[...,0],c[...,1],c[...,2]; v=np.stack([l*.80+30,l*.70+22,l*.92+44],-1); gold=np.clip((r-b-40)/40,0,1)*np.clip((c.max(-1)-c.min(-1))/90,0,1); k=(t*(1-gold*.75))[...,None]; return np.dstack([np.clip(c*(1-k)+v*k,0,255),p[...,3]])
def wide(art):   # 每个姿势从脚底往上、16 格一段，不透明的地方左右各到哪儿（离脚底几格，没有就是 0, 0）：画的时候空白的地方不搬。只读切好的图
    ims=[np.asarray(Image.open(O+n+'.webp').convert('RGBA'))[...,3] for n in art['img']]; f=39/CW; art['B']={}
    for n,(k,x,y,w,h,ax,ay,_) in art['P'].items():
        a=ims[k][y:y+h,x:x+w]>2; out=[]
        for j in range(int(np.ceil(ay*f/16))):
            y1=int(np.ceil(ay-j*16/f))+1; y0=int(ay-(j+1)*16/f)-1; r=np.where(a[max(0,y0):max(0,y1)].any(0))[0]; out.append([int(np.floor((r.min()-ax)*f))-1,int(np.ceil((r.max()+1-ax)*f))+1] if len(r) else [0,0])
        art['B'][n]=out
def save(art): open(R+'/public/js/dun/king-art.js','w',encoding='utf8').write('// 自动生成（scripts/ship-dunking.py），别手改。P：姿势 [第几张图, x, y, 宽, 高, 中线, 脚底线, 眼睛]；cw 王冠在图里多宽；B：从脚底往上 16 格一段，左右各到哪儿\nexport const ART = '+json.dumps(art,separators=(',',':'))+';\n')
if 'wide' in os.sys.argv: q=open(R+'/public/js/dun/king-art.js',encoding='utf8').read(); art=json.loads(q[q.index('= ')+2:].strip().rstrip(';')); wide(art); save(art); raise SystemExit   # 图没动，只重量宽窄
# 名字: 原图, 横着从哪到哪, 王冠左边、宽、冠尖, 眼睛（离冠尖几个王冠宽）
E34=[(.235,.84),(.375,.83)]; UPE=[(.30,.735),(.42,.73)]; P={'i0':('idle',0,1024,402,246,20,E34),'i1':('idle2',0,780,357,160,27,E34),'i2':('idle2',800,1536,1027,161,27,E34),'t0':('turn',0,750,301,166,17,[(-.115,.90),(.115,.90)]),'t1':('turn',760,1536,1035,162,19,[(.05,.86),(.22,.85)]),
 'wind':('cut1',0,630,358,138,205,E34),'cut':('cut1',640,1536,896,139,223,E34),'low':('cut2',0,785,239,160,99,E34),'back':('cut2',790,1536,989,162,99,E34),'lift':('raise',0,690,240,158,611,UPE),'high':('raise',700,1536,1004,158,611,UPE)}
def pack(items,name,W):   # [(名字, 图)] → 一张图，返回每块在哪儿
    x=y=h=0; at={}; 
    for n,q in items:
        if x+q.shape[1]>W: x=0; y+=h+2; h=0
        at[n]=(x,y); x+=q.shape[1]+2; h=max(h,q.shape[0])
    B=np.zeros((y+h,W,4))
    for n,q in items: X,Y=at[n]; B[Y:Y+q.shape[0],X:X+q.shape[1]]=q
    Image.fromarray(B.astype('uint8')).save(O+name+'.webp',quality=90,method=6); print(name,(W,y+h),os.path.getsize(O+name+'.webp')//1024,'KB'); return at
art={'img':['sa_kg_z_a','sa_kg2_z_a'],'cw':CW,'P':{}}
for k,(names,out) in enumerate([(['i0','i1','i2','t0','t1'],'sa_kg_z_a'),(['wind','cut','low','back','lift','high'],'sa_kg2_z_a')]):
    it=[]; an={}
    for n in names:
        s,x0,x1,cx,cw,top,ey=P[n]; f=CW/cw; p=ghost(part(load(s),x0,x1)); ys,xs=np.where(p[...,3]>3); a,b,c,d=max(0,xs.min()-3),max(0,ys.min()-3),xs.max()+4,ys.max()+4; q=small(p[b:d,a:c],f); it.append((n,q)); an[n]=(round((cx+cw/2-a)*f,1),round((top-b)*f+TOP,1),[[round(u*CW,1),round(v*CW-TOP,1)] for u,v in ey])
    at=pack(it,out,1200 if k==0 else 1400)
    for n,q in it: art['P'][n]=[k,*map(int,at[n]),q.shape[1],q.shape[0],*an[n]]
p=load('ring'); ys,xs=np.where(p[...,3]>60); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; r=max(xs.max()-xs.min(),ys.max()-ys.min())/2*1.03; im=Image.fromarray(ghost(p,.12).astype('uint8')).crop((int(cx-r),int(cy-r),int(cx+r),int(cy+r))); q=small(np.asarray(im).astype(float),512/im.width); Image.fromarray(q.astype('uint8')).save(O+'sa_ring2_z_a.webp',quality=90,method=6)
wide(art); save(art)
# 对齐看一眼：几张叠着、排着
if os.environ.get('LOOK'):
    Z=np.zeros((760,11*330,3),'uint8')+np.array([96,140,190],'uint8'); S=Image.fromarray(Z); ims=[Image.open(O+f'{n}.webp').convert('RGBA') for n in art['img']]
    from PIL import ImageDraw
    d=ImageDraw.Draw(S)
    for i,(n,v) in enumerate(art['P'].items()):
        t=ims[v[0]].crop((v[1],v[2],v[1]+v[3],v[2]+v[4])); X,Y=i*330+165,740; S.paste(t,(int(X-v[5]),int(Y-v[6])),t)
        for e in v[7]: d.ellipse((X+e[0]-3,Y+e[1]-3,X+e[0]+3,Y+e[1]+3),outline=(255,0,0),width=2)
    d.line((0,740-TOP,S.width,740-TOP),fill=(255,255,0)); d.line((0,740-TOP+126,S.width,740-TOP+126),fill=(255,255,0)); S.save(os.environ['LOOK'])
