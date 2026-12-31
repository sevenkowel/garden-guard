# 雾海传说的套装光环、背后虚影、飘的小东西（12-31）：Codex 画在纯黑底上的发光画，把黑底换成透明，切成游戏里用的
#   python3 -W ignore scripts/ship-dunaura.py [套装…]     不写就全切（约 20 秒），例：s_a i_a
#   原图 art-inbox/2026-12-31-setaura/out/ → public/sprites/dun/sa_ring_<套装> 光环 | sa_ph_、sa_ph2_ 虚影 | sa_bit_ 小东西（一行三格）
#   最亮的一路当透明度，颜色除回去，所以边缘天生是软的。虚影另外垫一层自己的深色：天空、海面很亮，只有光会看不见
import os,sys,colorsys,numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=R+'/art-inbox/2026-12-31-setaura/out/'; O=R+'/public/sprites/dun/'; ONLY=sys.argv[1:]
def cut(n,gain=1.18,lo=10):
    a=np.asarray(Image.open(A+n+'.png').convert('RGB')).astype(float); m=a.max(-1); al=np.clip((m-lo)/(255-lo)*gain,0,1); c=np.where(m[...,None]>1,a/np.maximum(m,1)[...,None]*255,0)
    k=np.clip(m/255*1.15,0,1)**.35; return np.dstack([c*(.55+.45*k)[...,None],al*255])   # 暗的地方往深里收，别变成荧光色
def tint(p,hue=None,sat=1.,mix=1.,val=1.):
    if hue is None and sat==1 and val==1: return p
    h=np.asarray(Image.fromarray(np.clip(p[...,:3],0,255).astype('uint8')).convert('HSV')).astype(float).copy()
    if hue is not None: h[...,0]=(h[...,0]+(((hue/360*255-h[...,0]+128)%256)-128)*mix)%256
    h[...,1]*=sat; h[...,2]*=val; return np.dstack([np.asarray(Image.fromarray(np.clip(h,0,255).astype('uint8'),'HSV').convert('RGB')).astype(float),p[...,3]])
def small(p,w):
    q=p.copy(); q[...,:3]*=q[...,3:]/255; h=max(1,round(p.shape[0]*w/p.shape[1])); b=np.stack([np.asarray(Image.fromarray(q[...,i].astype('float32')).resize((w,h),Image.LANCZOS)) for i in range(4)],-1); al=np.clip(b[...,3:],0,255); b[...,:3]=np.where(al>.6,b[...,:3]*255/np.maximum(al,.6),0); b[...,3:]=al; return Image.fromarray(np.clip(b,0,255).astype('uint8'),'RGBA')
def box(p,t=26): ys,xs=np.where(nd.binary_opening(p[...,3]>t,iterations=1)); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
def save(i,n): i.save(O+n+'.webp',quality=90,method=6); print(n,i.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def body(p,rgb,v):
    m=nd.binary_fill_holes(nd.binary_closing(p[...,3]>46,iterations=5)); m=nd.binary_opening(m,iterations=2); f=np.clip(nd.gaussian_filter(m.astype(float),2.2)*2-1,0,1)*v; a=p[...,3]/255; o=a+f*(1-a); c=np.where(o[...,None]>.004,(p[...,:3]*a[...,None]+np.array(rgb)*(f*(1-a))[...,None])/np.maximum(o,.004)[...,None],0); return np.dstack([c,o*255])
def ring(s,gain=1.18,w=512,thin=1,**k): # thin：往外边收窄成几成
    p=tint(cut('ring_'+s,gain),**k); x0,y0,x1,y1=box(p,60); cx,cy=(x0+x1)/2,(y0+y1)/2; r=max(x1-x0,y1-y0)/2*1.06; n=int(r*2); q=np.zeros((n,n,4)); X,Y=int(cx-r),int(cy-r); a,b=max(0,X),max(0,Y); c,d=min(p.shape[1],X+n),min(p.shape[0],Y+n); q[b-Y:d-Y,a-X:c-X]=p[b:d,a:c]; 
    if thin<1:
        from scipy import ndimage as nd
        Y,X=np.mgrid[0:n,0:n]-(n-1)/2.; d=np.hypot(X,Y)+1e-6; e=r-(r-d)/thin; f=np.where(e>0,e/d,0); m=q.copy(); m[...,:3]*=m[...,3:]/255; g=np.stack([nd.map_coordinates(m[...,i],[Y*f+(n-1)/2.,X*f+(n-1)/2.],order=1) for i in range(4)],-1)*(e>0)[...,None]; g[...,:3]=np.where(g[...,3:]>1,g[...,:3]*255/np.maximum(g[...,3:],1),0); q=g
    save(small(q,w),'sa_ring_'+s)
def ph(src,name,w,deep,v=.66,mid=False,**k):
    p=body(tint(cut(src),**k),deep,v); x0,y0,x1,y1=box(p); x0,y0,x1,y1=max(0,x0-6),max(0,y0-6),x1+6,y1+6
    if mid: # 王冠：从裂缝正中分成两半，两边一样宽，游戏里各拿一半
        m=(p[...,3]>40)[y0:y1].sum(0); u=(x0+x1)//2; g=u-80+int(np.argmin(np.convolve(m,np.ones(9),'same')[u-80:u+80])); r=max(g-x0,x1-g); x0,x1=g-r,g+r; L=max(0,-x0); p=np.pad(p,((0,0),(L,max(0,x1-p.shape[1])),(0,0))); x0+=L; x1+=L
    save(small(p[y0:y1,x0:x1],w),name)
def bits(src,row,s,Z=84,same=False,**k):
    # 一张大图三行三列，认出一块一块再按位置排：每行一套
    p=cut(src); m=p[...,3]>50; L,_=nd.label(nd.binary_dilation(m,iterations=9)); it=[]
    for i,b in enumerate(nd.find_objects(L)):
        if ((L[b]==i+1)&m[b]).sum()<700: continue
        q=p[b].copy(); q[L[b]!=i+1]=0; it.append((b[0].start+q.shape[0]/2,b[1].start+q.shape[1]/2,q))
    it.sort(key=lambda v:v[0]); assert len(it)==9,(src,'认出',len(it),'块'); r=sorted(it[row*3:row*3+3],key=lambda v:v[1]); B=Image.new('RGBA',(Z*3,Z)); g=max(max(v[2].shape[:2]) for v in r)
    for i,v in enumerate(r):
        q=tint(v[2],**k); f=(Z-(22 if s=='f_b' else 4))/(g if same else max(q.shape[:2])); t=small(q,max(1,round(q.shape[1]*f))); x,y=i*Z+(Z-t.width)//2,(Z-t.height)//2
        if s=='f_b': # 萤火虫三格照发光的肚子对齐，翅膀扇的时候身子不跳
            e=np.asarray(t).astype(float); h=(e[...,0]>225)&(e[...,1]>190)&(e[...,2]<190)&(e[...,3]>200); yy,xx=np.where(nd.binary_opening(h,iterations=2)); x,y=int(i*Z+Z*.56-np.median(xx)),int(Z*.62-np.median(yy))
        C=Image.new('RGBA',(Z,Z)); C.paste(t,(x-i*Z,y)); B.paste(C,(i*Z,0))
    save(B,'sa_bit_'+s)
# 每套怎么切：颜色只微调（同一个地方的三套、能一起穿的两套要分得开）
DO={
 'f_a':lambda:(ring('f_a',thin=.66,hue=112,sat=.82,mix=.45),bits('bits',0,'f_a',same=True,hue=112,sat=.82,mix=.45),ph('wing_f_a','sa_ph_f_a',520,(14,66,40),hue=118,sat=.8,mix=.4)),
 'f_b':lambda:(ring('f_b',gain=1.7,hue=55,mix=.8),bits('bits',2,'f_b',same=True)),
 'f_c':lambda:(ring('f_c',gain=1.6,sat=.76,val=.86),bits('bits_1',0,'f_c',sat=.8,val=.92)),
 's_a':lambda:(ring('s_a',sat=.42),bits('bits_1',1,'s_a',sat=.6),ph('wing_s_a','sa_ph_s_a',520,(62,92,150),.62,sat=.62)),
 's_b':lambda:(ring('s_b',hue=246,sat=.6,mix=.6),bits('bits_1',2,'s_b',hue=246,sat=.7,mix=.6)),
 's_c':lambda:(ring('s_c'),bits('bits_2',0,'s_c')),
 'w_a':lambda:(ring('w_a',thin=.66,sat=.9),bits('bits',1,'w_a'),ph('whale2_w_a','sa_ph_w_a',560,(8,38,104),.72,sat=.88)),
 'w_b':lambda:(ring('w_b',sat=.8),bits('bits_2',1,'w_b')),
 'w_c':lambda:(ring('w_c',sat=.92),bits('bits_2',2,'w_c')),
 'i_a':lambda:(ring('i_a'),bits('bits_3',0,'i_a'),ph('wolfa_i_a','sa_ph_i_a',420,(16,58,120),.68),ph('wolfb_i_a','sa_ph2_i_a',420,(104,22,20),.68)),
 'i_b':lambda:(ring('i_b'),bits('bits_3',1,'i_b')),
 'i_c':lambda:(ring('i_c'),bits('bits_3',2,'i_c')),
 'z_a':lambda:(ring('z_a',thin=.66,hue=279,mix=.6),bits('bits_4',0,'z_a',hue=279,mix=.6),ph('crown_z_a','sa_ph_z_a',520,(46,14,92),.7,mid=True,hue=279,mix=.6),ph('sword_z_a','sa_ph2_z_a',170,(46,14,92),.7,hue=279,mix=.6)),
 'z_b':lambda:(ring('z_b'),bits('bits_4',1,'z_b')),
 'z_c':lambda:(ring('z_c'),bits('bits_4',2,'z_c',same=True)),
}
for s,f in DO.items():
    if not ONLY or s in ONLY: f()
