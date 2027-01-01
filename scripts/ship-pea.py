#!/usr/bin/env python3
# ship-pea.py：豌豆一家（弹弓小豆 / 三胞豆 / 冰霜豆）重新设计以后切进游戏；只用 numpy、PIL
#   python3 -W ignore scripts/ship-pea.py [pea|triple|ice|snow|shot …]   不写就全部；原图在 art-inbox/2027-01-01-pea/（拼好的在 成/，拼法在 scripts/pea-art/）
#   全是新名字：plants/<名>_own.webp（画像、平时）、_own_b（出手，旧手机用）、_own_p0…p5、p7 一格格动作、_own_p6 正面、_own_i2|ow|mad|joy|nap 表情；battle/fx_bean_*、fx_beanhit_*；adventure/fx_bean_*。旧图线上还在用，别删
#   脚底都在 85% 高、两脚正中在画布正中；一个人 1148 底稿 → 480 画布，和以前的大小一样
import sys,os
import numpy as np
from PIL import Image
D='art-inbox/2027-01-01-pea/';P='public/sprites/'
def pm(im):a=np.asarray(im.convert('RGBA'),'float32');return Image.fromarray(np.dstack([a[...,:3]*a[...,3:]/255,a[...,3]]).round().astype('uint8'),'RGBA')
def un(im):a=np.asarray(im,'float32');k=np.maximum(a[...,3:],1);return Image.fromarray(np.dstack([(a[...,:3]*255/k).clip(0,255),a[...,3]]).round().astype('uint8'),'RGBA')
def fit(im,box,size,at,k):            # im 里 box 这块缩放 k，box 左上角放到画布 at
    w,h=box[2]-box[0],box[3]-box[1];g=pm(im.crop(box)).resize((max(1,round(w*k)),max(1,round(h*k))),Image.LANCZOS);c=Image.new('RGBA',size);c.paste(g,(round(at[0]),round(at[1])));return un(c)
def save(im,name,q=90):
    os.makedirs(os.path.dirname(P+name),exist_ok=True);im.save(P+name+'.webp',quality=q,method=6,alpha_quality=95);print(name,im.size,os.path.getsize(P+name+'.webp')//1024,'KB')
def clean(path):                      # Codex 出的图：去掉外面那层淡光，边收实
    a=np.array(Image.open(D+path).convert('RGBA')).astype('float32');a[...,3]=np.clip((a[...,3]-120)/110,0,1)*255;return Image.fromarray(a.astype('uint8'),'RGBA')
def cells(im,R,C):                    # 按空白切格
    al=np.asarray(im)[...,3]>60;H,W=al.shape;ys=[0]+[int(H*r/R-50+np.argmin(al[H*r//R-50:H*r//R+50].sum(1))) for r in range(1,R)]+[H];o=[]
    for r in range(R):
        s=al[ys[r]:ys[r+1]].sum(0);xs=[0]+[int(W*c/C-70+np.argmin(s[W*c//C-70:W*c//C+70])) for c in range(1,C)]+[W];o+=[im.crop((xs[c],ys[r],xs[c+1],ys[r+1])) for c in range(C)]
    return o
BIG=1148;K=480/BIG
def grow(im,m):                         # 以脚底为准整个放大（三胞豆矮，放大一成多脸才看得清；真对战量过，不碰旁边格）
    if m==1:return im
    n=round(BIG*m);c=Image.new('RGBA',(BIG,BIG));c.paste(pm(im).resize((n,n),Image.LANCZOS),(round(BIG/2-n/2),round(976-976*m)));return un(c)
def plant(key,src,port,throw,names,m=1):  # src 底稿名 → 游戏里的名字
    for f,n in names.items():
        if not os.path.exists(f'{D}成/{src}/{f}.png'):print('还没有',src,f);continue
        im=Image.open(f'{D}成/{src}/{f}.png');assert im.size==(BIG,BIG),f;im=grow(im,m);save(fit(im,(0,0,BIG,BIG),(480,480),(0,0),K),f'plants/{key}_own_{n}')
    # 画像、旧手机用的平时和出手：384 画布，人在正中（两张脚的位置一样，换图不跳）
    a,b=Image.open(f'{D}成/{src}/{port}.png'),Image.open(f'{D}成/{src}/{throw}.png');ba,bb=a.getbbox(),b.getbbox();k=min(.4,372/(max(ba[2],bb[2])-min(ba[0],bb[0])))
    cx=(ba[0]+ba[2])/2;cx=min(max(cx,bb[2]-190/k),bb[0]+190/k);top=192/k
    for im,n in ((a,''),(b,'_b')):save(fit(im,(round(cx-top),0,round(cx+top),BIG),(384,384),(0,326-976*k),k),f'plants/{key}_own{n}')
ALL={'平':'p0','备':'p1','拉':'p2','放':'p3','荡':'p4','收':'p5','正':'p6','甩':'p7','站二':'i2','挨打':'ow','生气':'mad','高兴':'joy','睡着':'nap'}
def wake(key,src):                    # 觉醒四张：a 平时用 448 画布，c 蓄力、b 出手、r 收回用大一号的画布（游戏里按宽度比例放，人一样大）
    k=.471;big=541
    for n in 'acbr':
        im=Image.open(f'{D}成/{src}/{n}.png');g=fit(im,(0,0,BIG,BIG),(big,big),(0,0),k)
        if n=='a':
            b=g.getbbox();o=(big-448)//2;print('a',b,'左右留白',b[0]-o,448+o-b[2]);g=g.crop((o,big*85//100-381,o+448,big*85//100+67))
        save(g,f'awaken/{key}_own_{n}')
def shot():
    im=clean('out/弹四@2.png');g=[x.transpose(Image.FLIP_LEFT_RIGHT) for x in cells(im,2,2)]      # 画的是往左飞，翻成头朝右
    sz={0:180,1:300,2:300,3:180};S=480                                                              # 豆子正中对准画布正中：每格取 430 见方
    w,h=512,512
    for i,x in enumerate(g):
        b=x.getbbox();a=np.asarray(x)[...,3]>120
        if i<2:                                                                                       # 豆子（最右边那一大块）的正中
            col=a.sum(0);xs=np.nonzero(col>col.max()*.5)[0];cx=(b[2]+xs.min())/2 if 0 else b[2]-120;ys=np.nonzero(a[:,b[2]-130:b[2]].any(1))[0];cy=(ys.min()+ys.max())/2;cx-=60
        else:cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2
        n={0:'fx_bean_f0',1:'fx_bean_v2',2:'fx_bean_f2',3:'fx_bean_f3'}[i];save(fit(x,(round(cx-S/2),round(cy-S/2),round(cx+S/2),round(cy+S/2)),(sz[i],)*2,(0,0),sz[i]/S),f'battle/{n}')
        if i==1:save(fit(x,(round(cx-S/2),round(cy-S/2),round(cx+S/2),round(cy+S/2)),(256,256),(0,0),256/S),'battle/fx_pea_shot_own')   # 别的游戏里的那颗
        if i<2:                                                                                       # 冒险：256×121 的扁画布，豆子在右边
            k=100/250;save(fit(x,(0,0,x.width,x.height),(256,121),(252-b[2]*k,60-cy*k),k),f'adventure/fx_bean_shot_f{1-i}')
    im=clean('out/爆@1.png');g=[x.transpose(Image.FLIP_LEFT_RIGHT) for x in cells(im,2,3)]
    a=np.array(g[2])
    C=[None]*6
    for i,x in enumerate(g):b=x.getbbox();C[i]=((b[0]+b[2])/2,(b[1]+b[3])/2)
    # 六格同一个爆开的中心：第 1、2 格中心在贴着墙的那一边，后面几格在正中
    for i,x in enumerate(g):
        cx,cy=C[i];S=470;cx+=[20,10,0,0,0,0][i];save(fit(x,(round(cx-S/2),round(cy-S/2),round(cx+S/2),round(cy+S/2)),(300,300),(0,0),300/S),f'battle/fx_beanhit_f{i}')
    save(Image.open(P+'battle/fx_beanhit_f2.webp').convert('RGBA'),'battle/fx_beanhit')
    for i,j in ((0,2),(1,4)):x=g[j];cx,cy=C[j];save(fit(x,(round(cx-235),round(cy-235),round(cx+235),round(cy+235)),(320,320),(0,0),320/470),f'adventure/fx_bean_hit_f{i}')
def snow():                            # 冰霜豆的带叶雪球：飞两格、碎开、散掉；画的是往左飞，翻成头朝右
    g=[x.transpose(Image.FLIP_LEFT_RIGHT) for x in cells(clean('out/雪弹@1.png'),2,2)]
    k=None
    for i in (0,1):
        x=g[i];b=x.getbbox();a=np.asarray(x)[...,3]>120;col=a[:,:].sum(0);r=b[2];d=int(col[max(0,r-400):r].max());ys=np.nonzero(a[:,r-d//2])[0];cy=(ys.min()+ys.max())/2;k=k or 112/d      # d 雪球多高；两格雪球一样大、球心同一个地方
        print('雪球',i,b,'直径',d);im=fit(x,(0,0,x.width,x.height),(256,150),(250-r*k,75-cy*k),k);save(im,f'battle/fx_icebean_shot_f{i}')
        if i==0:save(im,'battle/fx_icebean_shot')
    for i in (2,3):
        x=g[i];b=x.getbbox();cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2;S=max(b[2]-b[0],b[3]-b[1],440)+20;im=fit(x,(round(cx-S/2),round(cy-S/2),round(cx+S/2),round(cy+S/2)),(320,320),(0,0),320/S);save(im,f'battle/fx_icebean_hit_f{i-2}')
        if i==2:save(im,'battle/fx_icebean_hit')
if __name__=='__main__':
    w=sys.argv[1:] or ['pea','triple','ice','snow','shot']
    if 'pea' in w:plant('pea','甲','站一','放',ALL)
    if 'triple' in w:plant('triple_pea','三','站一','放',{k:v for k,v in ALL.items() if k!='甩'},1.12)
    if 'ice' in w:plant('ice_pea','冰','站一','放',{k:v for k,v in ALL.items() if k!='甩'});wake('ice_pea','冰醒')
    if 'snow' in w:snow()
    if 'shot' in w:shot()
