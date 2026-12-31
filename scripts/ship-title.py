#!/usr/bin/env python3
# 雾海传说头顶称号的图：art-inbox/2026-12-31-title/out/ → public/sprites/dun/tt_<牌子>.webp（空牌子）、tp_<特效>.webp（会动的小零件），坐标写进 public/js/dun/title-art.js（别手改）
#   python3 scripts/ship-title.py [名字…]  不写就是全部（约 30 秒）；写了只切这几张，别的坐标留着
#   python3 scripts/ship-title.py 看       只出一张带框的检查图 /tmp/th/look.png
# 放字的地方自动量：牌子正中那块深色底，四边往里收；认错了写进 FIX（原图像素 [左,上,右,下]）。零件一行一行、从左到右排，要换顺序写 ORDER
import json,os,sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..'); A=R+'/art-inbox/2026-12-31-title/out/'; O=R+'/public/sprites/dun/'
# 画面里多宽（人高 118）
W={'oak':106,'iron':122,'sky':124,'whale':126,'icefire':124,'card':122,'map':126,'case':116,'wind':126,'break':122,'fog':116,'star':122,'combo':122,'master':122,'brave':114,'king':122,'slayer':126,'war':126,'vault':124,'saint':110,'fist':110,'gun':110,'plus15':124,'plus20':130}
FIX={'plus15':[282,495,1254,654],'plus20':[299,487,1195,642],'oak':[285,440,1240,680],'whale':[425,495,1200,672],'master':[319,420,1269,592],'slayer':[362,447,1180,593],'war':[267,446,1272,613],'vault':[290,495,1240,649],'iron':[225,470,1310,660],'wind':[420,235,1690,505],'combo':[290,385,1250,642],'king':[227,471,1309,685],'saint':[255,335,1278,674]}
BODY={'plus15':[461,691],'plus20':[440,692],'vault':[417,687],'brave':[412,683],'oak':[360,745],'iron':[410,715],'wind':[160,580],'combo':[345,685],'king':[417,753],'saint':[315,700]}
PTS={'star':[(540,423),(768,405),(994,423)],'combo':[[146,522],[445,360],[1009,360],[1390,522],[1153,657]]}; GEM={'plus15':[768,341],'plus20':[765,432],'gun':[768,332],'brave':[769,389],'fog':[771,380],'vault':[769,417],'king':[768,358],'saint':[765,286]}
# 特效零件：哪张图、几件、缩到几成
PART={'wind':('p_wind',7,.34),'combo':('p_bolt',9,.26),'king':('p_flame',10,.22),'saint':('p_sword',7,.22),'shard':('p_shard',9,.24),'fog':('p_fog',6,.3),'star':('p_star',7,.26),'ink':('p_ink',7,.3),'cape':('p_cape',2,.34),'chain':('p_chain',10,.3),'scar':('p_scar',11,.26),'gold':('p_gold',11,.26),'fist':('p_fist',9,.26),'gun':('p_gun',9,.26)}
ORDER={'gold':[0,1,2,3,4,5,6,7,9,8,10],'saint':[1,0,3,4,2,5,6]}; GAP={'chain':13,'ink':13,'fist':16,'gun':22}
M=os.path.join(R,'scripts/title-measure.json')
if os.path.exists(M):
    for k,v in json.load(open(M)).items(): {'fix':FIX,'body':BODY,'pts':PTS,'gem':GEM,'order':ORDER,'gap':GAP}[k].update(v)
def halve(im,w): # 先乘透明度再缩，边上不会带出白边、黑边
    a=np.asarray(im).astype(float); a[...,:3]*=a[...,3:]/255; h=max(1,round(im.height*w/im.width)); b=np.stack([np.asarray(Image.fromarray(a[...,i].astype('float32'),'F').resize((w,h),Image.LANCZOS)) for i in range(4)],-1); al=np.clip(b[...,3:],0,255); b[...,:3]=np.where(al>.5,b[...,:3]*255/np.maximum(al,.5),0); b[...,3:]=al; return Image.fromarray(np.clip(b,0,255).astype('uint8'),'RGBA')
def dark(im): # 从正中往四边走，碰到亮的（边框）就停：放字的地方
    im=im.reduce(4); a=np.asarray(im).astype(float); x0,y0,x1,y1=im.getbbox(); ok=(a[...,3]>200); cy=int((y0+y1)/2); cx=int((x0+x1)/2); best=None
    for yy in range(cy-int((y1-y0)*.14),cy+int((y1-y0)*.16),5):
        c0=np.median(a[yy-1:yy+2,cx-15:cx+15,:3],axis=(0,1)); 
        same=(np.abs(a[...,:3]-c0).sum(2)<150)&ok; lab,_=nd.label(nd.binary_opening(same,iterations=1)); k=lab[yy,cx]
        if k:
            m=lab==k; n=m.sum(); 
            if best is None or n>best[0]: best=(n,m)
    m=best[1]; rows=m.sum(1); cols=m.sum(0); ys=np.where(rows>rows.max()*.72)[0]; xs=np.where(cols>cols.max()*.72)[0]; return [int(xs.min())*4,int(ys.min())*4,int(xs.max())*4+3,int(ys.max())*4+3]
def biggest(im):
    a=np.asarray(im).copy(); L,k=nd.label(a[...,3]>40); s=nd.sum(np.ones(L.shape),L,range(1,k+1)); m=nd.binary_dilation(L==1+int(np.argmax(s)),iterations=3); a[~m]=0; return Image.fromarray(a)
art={'plate':{},'part':{}}; look='看' in sys.argv; tiles=[]; ONLY=[a for a in sys.argv[1:] if a!='看']; JS=R+'/public/js/dun/title-art.js'
if ONLY and os.path.exists(JS): art=json.loads(open(JS).read().split('ART = ')[1].strip().rstrip(';'))
for n,w in W.items():
    if ONLY and n not in ONLY: continue
    if not os.path.exists(A+n+'.png'): print('还没画',n); continue
    im=biggest(Image.open(A+n+'.png').convert('RGBA')); x0,y0,x1,y1=im.getbbox(); b=FIX.get(n) or dark(im)
    if n in BODY: bd=BODY[n]
    else: # 板子上下沿：正中间那一竖条里，不透明的一整段
        al=np.asarray(im)[...,3]>120; cx=(b[0]+b[2])//2; col=al[:,int(b[0]+(b[2]-b[0])*.3):int(b[0]+(b[2]-b[0])*.7)].mean(1)>.6; yy=(b[1]+b[3])//2; t=yy
        while t>0 and col[t]: t-=1
        q=yy
        while q<len(col)-1 and col[q]: q+=1
        bd=[int(t),int(q)]
    if look:
        s=im.copy(); d=ImageDraw.Draw(s); d.rectangle(b,outline=(255,0,0,255),width=6); d.line([(x0,bd[0]),(x1,bd[0])],fill=(0,255,0,255),width=4); d.line([(x0,bd[1]),(x1,bd[1])],fill=(0,255,0,255),width=4)
        for i,p in enumerate(PTS.get(n,[])+([GEM[n]] if n in GEM else [])): d.ellipse([p[0]-22,p[1]-22,p[0]+22,p[1]+22],outline=(255,0,255,255),width=6)
        s=s.crop((x0,y0,x1,y1)); s=s.resize((480,round(s.height*480/s.width))); d=ImageDraw.Draw(s); d.text((4,4),f'{n} {x0},{y0} x{480/(x1-x0):.3f}',fill=(255,255,255,255)); tiles.append(s); continue
    im=im.crop((x0,y0,x1,y1)); IW=460; z=IW/im.width; im=halve(im,IW); im.save(O+f'tt_{n}.webp',quality=90,method=6); f=lambda p:[round((p[0]-x0)*z,1),round((p[1]-y0)*z,1)]
    e=dict(w=w,iw=im.width,ih=im.height,box=[*f(b[:2]),round((b[2]-b[0])*z,1),round((b[3]-b[1])*z,1)],body=[round((v-y0)*z,1) for v in bd])
    if n in PTS: e['pts']=[f(p) for p in PTS[n]]
    if n in GEM: e['gem']=f(GEM[n])
    art['plate'][n]=e
if look and tiles:
    B=Image.new('RGB',(1500,190*((len(tiles)+2)//3)),(120,130,120))
    for i,t in enumerate(tiles): B.paste(t,((i%3)*500+5,(i//3)*190+3),t)
    B.save('/tmp/th/look.png'); print('/tmp/th/look.png')
for n,(src,cnt,k) in PART.items():
    if ONLY and src not in ONLY: continue
    if not os.path.exists(A+src+'.png'): print('还没画',src); continue
    a=np.asarray(Image.open(A+src+'.png').convert('RGBA')).copy(); al=a[...,3]; g=GAP.get(n,7); L,_=nd.label(nd.maximum_filter(al>30,size=2*g-1));  it=[]
    for i,b in enumerate(nd.find_objects(L)):
        m=(L[b]==i+1)&(al[b]>30)
        if m.sum()<350: continue
        c=a[b].copy(); c[~(L[b]==i+1)]=0; ys,xs=np.where(c[...,3]>10); c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]; it.append((b[0].start+ys.min(),b[1].start+xs.min(),Image.fromarray(c)))
    it.sort(key=lambda q:q[0]+q[2].height/2); rows=[]
    for q in it:
        cy=q[0]+q[2].height/2
        if rows and cy-rows[-1][0]<rows[-1][2]*.5+60: rows[-1][1].append(q)
        else: rows.append([cy,[q],q[2].height])
    fl=[q for r in rows for q in sorted(r[1],key=lambda q:q[1])]
    if len(fl)!=cnt: print('!!',n,'切出',len(fl),'件，要',cnt,'件')
    if look:
        s=Image.open(A+src+'.png').convert('RGBA'); d=ImageDraw.Draw(s)
        for i,q in enumerate(fl): d.rectangle([q[1],q[0],q[1]+q[2].width,q[0]+q[2].height],outline=(255,0,0,255),width=4); d.text((q[1]+4,q[0]+4),str(i),fill=(0,0,0,255),font_size=60)
        s.thumbnail((740,520)); B=Image.new('RGB',s.size,(120,130,120)); B.paste(s,(0,0),s); B.save(f'/tmp/th/look_{n}.png'); continue
    if n in ORDER: fl=[fl[i] for i in ORDER[n]]
    S=[halve(q[2],max(14,round(q[2].width*k))) for q in fl]; WW=max(440,max(s.width for s in S)+4); x=y=2; h=0; pos=[]
    for s in S:
        if x+s.width+2>WW: x=2; y+=h+3; h=0
        pos.append([x,y,s.width,s.height]); x+=s.width+3; h=max(h,s.height)
    B=Image.new('RGBA',(WW,y+h+2))
    for s,p in zip(S,pos): B.paste(s,(p[0],p[1]))
    B.save(O+f'tp_{n}.webp',quality=88,method=6); art['part'][n]=pos
if not look:
    open(R+'/public/js/dun/title-art.js','w').write('// scripts/ship-title.py 出的，别手改\nexport const ART = '+json.dumps(art,separators=(',',':'))+';\n'); fs=[f for f in sorted(os.listdir(O)) if f[:3] in('tt_','tp_')]; print(len(fs),'张，共',sum(os.path.getsize(O+f) for f in fs)//1024,'KB，最大',max((os.path.getsize(O+f)//1024,f) for f in fs))
