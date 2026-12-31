# 雾海传说的虚影拆成会动的零件（12-31，主人：虚影要动起来、收敛一点）
#   python3 -W ignore scripts/ship-dunaura-parts.py [f_a w_a]      原图和 ship-dunaura.py 同一批
#   翅膀：一片叶子一块，按叶根转 → sa_wg_f_a；鲸：沿着脊背拉直成横着游的，鳍、尾巴另放 → sa_wh_w_a。每块在图里哪儿、绕哪一点转，写进 public/js/dun/aura-art.js（别手改）
import sys,os,json,re,numpy as np,importlib.util
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ONLY=[a for a in sys.argv[1:]]; sys.argv=['x','没有']
sp=importlib.util.spec_from_file_location('s',R+'/scripts/ship-dunaura.py'); S=importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
def mask(shape,pts,soft=1.6):
    m=Image.new('L',(shape[1]*2,shape[0]*2)); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in pts],fill=255); return nd.gaussian_filter(np.asarray(m.resize((shape[1],shape[0]),Image.LANCZOS)).astype(float)/255,soft)
GR,BL,PU=(10,58,34),(6,22,70),(34,6,72)   # 外边的深色
def ghost(p,tint,deep,lo=.8,e=7,up=.06,hot=.42,rim=8):   # 半透明的影子：里面也有颜色（lo 是里面留几成），边和纹路亮一点；外面一圈很细的深色边，天空、海面、窗户前面都认得出
    a=np.clip(p[...,3]/255,0,1); l=p[...,:3].max(-1)*.5+p[...,:3].mean(-1)*.5; edge=1-np.clip(nd.distance_transform_edt(a>.5)/e,0,1); hi=np.clip((l-nd.gaussian_filter(l,14))/34,0,1); k=np.clip(np.maximum(edge,hi),0,1); k=nd.gaussian_filter(k,1.2); A=a*(lo+(1-lo)*k); m=(up+hot*k)[...,None]; C=p[...,:3]*(1-m)+np.array(tint,float)*m
    o=np.clip(1-(nd.distance_transform_edt(a<.5)-rim+1.5)/3,0,1)*.9; o=nd.gaussian_filter(o,1); T=A+o*(1-a); C=(C*A[...,None]+np.array(deep,float)*(o*(1-a))[...,None])/np.maximum(T,.004)[...,None]; return np.dstack([C,T*255])
def curve(pts,n=24):   # 点连成顺滑的边
    p=np.array(pts+[pts[0]],float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],len(pts)*n); f=CubicSpline(d,p,bc_type='periodic'); return [tuple(v) for v in f(t)]
def atlas(name,parts,k):   # parts: [(名字, 图, 转轴)]，k 是缩小多少。排成几行
    out={}; it=[]
    for n,p,(ax,ay) in parts:
        x0,y0,x1,y1=S.box(p,10); x0,y0,x1,y1=max(0,x0-6),max(0,y0-6),min(p.shape[1],x1+6),min(p.shape[0],y1+6); im=S.small(p[y0:y1,x0:x1],max(1,round((x1-x0)*k))); it.append((n,im,ax,ay,x0,y0))
    W=max(512,max(i[1].width for i in it)+4); x=y=h=0; pos=[]
    for i in it:
        if x+i[1].width>W: x=0; y+=h+2; h=0
        pos.append((x,y)); x+=i[1].width+2; h=max(h,i[1].height)
    B=Image.new('RGBA',(W,y+h))
    for (n,im,ax,ay,x0,y0),(x,y) in zip(it,pos): B.paste(im,(x,y)); out[n]=[x,y,im.width,im.height,round((ax-x0)*k,1),round((ay-y0)*k,1),round(ax*k,1),round(ay*k,1)]
    S.save(B,name); return out
def wing():
    p=S.body(S.tint(S.cut('wing_f_a'),hue=118,sat=.8,mix=.4),(14,66,40),.66); sh=p.shape[:2]; P=[]
    # 每片：外形（从叶尖绕一圈），叶根
    L=[('a',[(127,82),(160,150),(225,205),(310,238),(380,250),(450,280),(540,350),(600,392),(660,418),(610,430),(560,432),(500,452),(430,457),(372,442),(300,395),(225,310),(165,215),(135,130)],(640,405)),
       ('b',[(127,400),(180,432),(260,450),(340,452),(430,430),(520,415),(640,420),(760,455),(850,530),(790,520),(720,528),(650,575),(580,600),(500,608),(410,600),(310,565),(230,515),(165,455)],(800,480)),
       ('c',[(208,630),(280,634),(350,626),(430,604),(520,585),(640,545),(740,500),(850,520),(880,590),(820,592),(760,602),(700,645),(630,700),(560,724),(500,729),(420,718),(330,690),(260,658)],(850,560)),
       ('d',[(340,806),(420,806),(480,782),(540,740),(620,690),(700,630),(800,570),(900,600),(900,690),(830,715),(780,760),(720,805),(650,832),(560,845),(470,838),(400,822)],(880,630)),
       ('e',[(507,967),(560,940),(610,900),(650,850),(700,800),(780,740),(860,680),(960,690),(950,770),(900,790),(870,840),(810,895),(740,930),(660,948),(580,956)],(930,700)),
       ('f',[(672,1080),(720,1040),(755,985),(775,925),(800,880),(850,820),(920,770),(1000,760),(1000,830),(965,850),(955,900),(920,955),(860,1010),(780,1048),(720,1066)],(985,760)),
       ('g',[(923,1009),(950,960),(958,900),(975,850),(1000,800),(1050,760),(1090,770),(1070,820),(1055,870),(1030,920),(985,965),(950,992)],(1065,760)),
       ('h',[(1044,940),(1055,900),(1056,850),(1066,800),(1090,765),(1110,790),(1097,820),(1095,850),(1080,895)],(1095,775)),
       ('m',[(1030,690),(985,655),(960,600),(890,555),(850,560),(815,530),(820,575),(840,620),(880,665),(930,692),(985,707),(1030,712)],(1035,705)),
       ('n',[(778,673),(840,670),(900,665),(960,675),(1010,695),(1060,720),(1080,735),(1020,735),(980,750),(930,758),(880,752),(835,728),(800,695)],(1070,732)),
       ('o',[(868,844),(905,800),(930,770),(980,748),(1040,738),(1100,748),(1085,762),(1045,775),(1020,805),(980,830),(930,838)],(1090,752))]
    for n,o,r in L: q=p.copy(); q[...,3]*=mask(sh,curve(o,8)); P.append((n,ghost(q,(206,255,150),GR),r))
    # 藤：从肩膀到梢，连着小芽
    v=[(1115,815),(1085,800),(1100,765),(1060,735),(1025,690),(1005,640),(965,590),(885,560),(905,545),(955,560),(930,520),(860,480),(780,464),(690,440),(610,405),(540,345),(470,293),(390,255),(320,205),(295,140),(330,92),(380,82),(425,115),(410,155),(375,145),(390,115),(350,110),(325,150),(350,200),(410,240),(445,255),(410,180),(455,215),(525,178),(500,240),(475,275),(560,345),(640,395),(720,425),(765,428),(700,408),(745,395),(770,400),(735,342),(800,365),(812,410),(800,440),(880,465),(945,505),(990,565),(1025,640),(1050,690),(1100,712),(1070,630),(1115,665),(1122,690),(1145,665),(1140,715),(1155,760),(1145,805)]
    q=p.copy(); q[...,3]*=mask(sh,v,1.2); P.append(('v',ghost(q,(214,255,160),GR,.9),(1110,760))); return atlas('sa_wg_f_a',P,.33)
def whale():
    raw=S.cut('whale2_w_a'); p=S.body(S.tint(raw,sat=.88),(8,38,104),.72); sh=p.shape[:2]
    fin=[(92,112),(125,108),(175,150),(270,170),(370,200),(460,250),(560,285),(660,310),(745,322),(735,345),(650,350),(570,370),(490,396),(420,388),(340,378),(300,340),(230,310),(215,275),(155,255),(145,220),(105,190)]
    q=p.copy(); q[...,3]*=mask(sh,curve(fin,8)); F=('fin',ghost(q,(196,246,255),BL,.86,8,.06,.55,13),(725,332))
    tail=[(150,880),(175,865),(215,900),(300,905),(380,930),(450,990),(495,1092),(430,1062),(360,1060),(300,1050),(245,1020),(215,1080),(170,1092),(110,1140),(95,1195),(55,1130),(52,1040),(85,960),(130,925)]
    q=p.copy(); q[...,3]*=mask(sh,curve(tail,8)); 
    # 尾巴原来朝下，转成朝左
    q=np.pad(q,((0,0),(300,0),(0,0))); im=Image.fromarray(np.clip(q,0,255).astype('uint8'),'RGBA').rotate(-98,Image.BICUBIC,center=(472,890)); q=np.asarray(im).astype(float); T=('tail',ghost(q,(196,246,255),BL,.86,8,.06,.55,13),(472,890))
    # 身子：背上的水花不要，鳍底下补成身子的颜色，再沿脊背拉直
    out=[(1196,185),(1150,145),(1060,143),(960,155),(850,168),(730,190),(640,222),(540,272),(430,330),(330,385),(240,465),(165,545),(110,640),(82,740),(92,830),(135,920),(170,935),(205,895),(178,830),(182,750),(230,670),(320,600),(450,550),(560,520),(700,515),(810,500),(920,455),(1020,385),(1100,310),(1170,240)]
    m=mask(sh,curve(out,8)); f=mask(sh,curve(fin,8),6)>.02; b=p.copy(); good=((~f)&(m>.6)).astype(float); s=46
    w=nd.gaussian_filter(good,s)+1e-4
    for i in range(4): fill=nd.gaussian_filter(b[...,i]*good,s)/w; b[...,i]=np.where(f,fill,b[...,i])
    b[...,3]=np.where(f,np.maximum(b[...,3],185),b[...,3])*m
    spine=np.array([(150,925),(128,800),(150,700),(235,570),(350,480),(490,410),(640,355),(800,315),(960,285),(1090,245),(1200,190)],float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(spine,axis=0).T))]; cs=CubicSpline(d,spine); N=int(d[-1]); H=210
    u=np.arange(N); c=cs(u); t=cs(u,1); t/=np.hypot(*t.T)[:,None]; n=np.stack([-t[:,1],t[:,0]],1); v=np.arange(-H,H); X=c[:,0][None]+n[:,0][None]*v[:,None]; Y=c[:,1][None]+n[:,1][None]*v[:,None]
    a=b.copy(); a[...,:3]*=a[...,3:]/255; g=np.stack([nd.map_coordinates(a[...,i],[Y,X],order=1,cval=0) for i in range(4)],-1); g[...,:3]=np.where(g[...,3:]>1,g[...,:3]*255/np.maximum(g[...,3:],1),0)
    # 背和肚子补一道亮边（补过的地方没有）
    e=nd.gaussian_filter((g[...,3]>90).astype(float),2); rim=np.clip(4*e*(1-e),0,1)**1.5*.8; g[...,:3]=g[...,:3]*(1-rim[...,None])+np.array([128,238,255])*rim[...,None]; g[...,3]=np.maximum(g[...,3],rim*235)
    g=ghost(g,(196,246,255),BL,.86,8,.06,.55,13); A=atlas('sa_wh_w_a',[('body',g,(0,H)),F,T],.3); A['joint']=[round(d[-1]*.3,1)]; dd=cs(d); # 鳍的根在拉直以后的哪儿
    k=np.argmin(np.hypot(X-725,Y-332)); A['fin0']=[round(float(k%N)*.3,1),round(float(k//N-H)*.3,1)]; return A
def crown():
    p=S.cut('crown_z_a'); p=S.tint(p,hue=279,mix=.6); x0,y0,x1,y1=S.box(p,24); p=ghost(p[y0:y1,x0:x1],(248,220,255),PU,.84,8,.06,.62,12); S.save(S.small(p,400),'sa_cr_z_a'); return None
F=R+'/public/js/dun/aura-art.js'; A=json.loads(re.search(r'= (\{.*\});',open(F).read(),re.S)[1]) if os.path.isfile(F) else {}
for s,f in {'f_a':wing,'w_a':whale,'z_a':crown}.items():
    if not ONLY or s in ONLY:
        a=f()
        if a: A[s]=a
open(F,'w').write('// 自动生成（scripts/ship-dunaura-parts.py），别手改：虚影的零件在图里 [x, y, 宽, 高, 转轴离左上角多远 x, y, 转轴在整只里的位置 x, y]\nexport const PARTS = '+json.dumps(A,separators=(',',':'))+';\n')
