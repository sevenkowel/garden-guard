# 每类六把：out/WP_<种类>.png → 成品（手里的 wh_<地方>_<后缀>.webp、握点数据、图标）。python3 武器切.py [种类…]
from PIL import Image,ImageDraw;import numpy as np,json,os,sys
from scipy import ndimage as nd
O='../../public/_mock/武器重做/成品/';os.makedirs(O+'手里',exist_ok=True);os.makedirs(O+'图标',exist_ok=True);os.makedirs('tmp/wp',exist_ok=True)

def 描边(r,w=2):
    # 图标小，外面加一圈深色边，和现在的图标一样粗
    from PIL import ImageFilter
    b=Image.new('RGBA',(r.width+2*w,r.height+2*w));b.paste(r,(w,w));a=b.getchannel('A').filter(ImageFilter.MaxFilter(2*w+1)).filter(ImageFilter.GaussianBlur(.6));o=Image.new('RGBA',b.size,(18,20,30,255));o.putalpha(a);o.alpha_composite(b);return o

SUF={'kat':'katana','grt':'great','mac':'mace','lit':'beam','glv':'glove','arm':'arm','claw':'claw','ton':'tonfa','rev':'revolver','can':'cannon','xbo':'bow','rfl':'rifle'}
COL={'kat','grt','mac','lit','can','rfl'}
# 长多少（站直的人 400）、握在长的几成、高的几成（None：量那一列的正中）、枪口高的几成
from 武器数据 import C
MID={'kat','grt','mac','lit'}
J=json.load(open(O+'握点.json')) if os.path.exists(O+'握点.json') else {}
FX=json.load(open('武器手工.json')) if os.path.exists('武器手工.json') else {}
def cells(a,cols,rows,n=6):
    H,W=a.shape[:2];m=a[...,3]>60;l,c=nd.label(nd.binary_dilation(m,iterations=5));out={i:np.zeros_like(m) for i in range(n)}
    ix=np.arange(1,c+1);z=nd.sum(m,l,ix);yx=nd.center_of_mass(m,l,ix);t=np.full(c+1,-1)
    for i,(q,(y,x)) in enumerate(zip(z,yx),1):
        if q>=30: t[i]=min(rows-1,int(y//(H/rows)))*cols+min(cols-1,int(x//(W/cols)))
    w=t[l];return {i:(w==i)&m for i in range(n)}
def save(b,k,id,suf):
    al=b[...,3].astype(float);b[...,3]=np.clip((al-60)*255/195,0,255);m=b[...,3]>60;l,c=nd.label(nd.binary_dilation(m,iterations=4));z=nd.sum(m,l,range(1,c+1));m&=np.isin(l,[i+1 for i in range(c) if z[i]>z.max()*.003]);b[~nd.binary_dilation(m,iterations=1)]=0;ys,xs=np.nonzero(m);b=b[ys.min():ys.max()+1,xs.min():xs.max()+1];L,gx,gy=C[k]
    zz=np.nonzero(b[...,3]>60);Image.fromarray(b[zz[0].min():zz[0].max()+1,zz[1].min():zz[1].max()+1]).save(f'tmp/wp/大_{id}_{suf}.png')
    q=FX.get(id+'_'+suf,{});L=q.get('L',L);s=L*1.5/b.shape[1];im=Image.fromarray(b).resize((round(L*1.5),max(1,round(b.shape[0]*s*(1.25 if suf=='revolver' else 1)))),Image.LANCZOS);im.save(f'tmp/wp/{id}_{suf}.png');a=np.array(im)[...,3]>99;w,h=im.size;x=w*q.get('gx',gx)
    if k in MID and 'gy' not in q: c0=np.nonzero(a[:,max(0,int(x)-8):int(x)+8].any(1))[0];y=float((c0.min()+c0.max())/2)
    else: y=h*q.get('gy',gy)
    tp=np.nonzero(a[:,int(w*.965):].any(1))[0];ty=float((tp.min()+tp.max())/2)
    if suf=='beam':  # 光剑：发光。外面多留一圈放柔光，握点跟着挪
        P=26;im=Image.fromarray(发光(np.array(im),LX.get(id,.38),P));x+=P;y+=P;ty+=P;w,h=im.size;im.save(f'tmp/wp/{id}_{suf}.png');z=b[...,:].copy();Image.fromarray(发光(z,LX.get(id,.38),60)).save(f'tmp/wp/大_{id}_{suf}.png')
    J[f'{id}_{suf}']={'w':w,'h':h,'k':round(1/1.5,4),'gx':round(x,1),'gy':round(y,1),'ty':round(ty,1)}
    c=Image.new('RGBA',(w+12,h+12));c.alpha_composite(im,(6,6));c.save(f'{O}手里/wh_{id}_{suf}.webp',quality=90,method=6)
    r=im.rotate({'rev':24,'can':34,'xbo':38}.get(k,45),expand=True,resample=Image.BICUBIC);r=r.crop(r.getchannel('A').point(lambda v:255*(v>(70 if suf=='beam' else 40))).getbbox());f=136/max(r.size);r=r.resize((round(r.width*f),round(r.height*f)),Image.LANCZOS);r=r if suf=='beam' else 描边(r);ic=Image.new('RGBA',(148,148));ic.alpha_composite(r,((148-r.width)//2,(148-r.height)//2));ic.save(f'{O}图标/{id}_{suf}.webp',quality=92,method=6)
LX={'b':.36,'f':.385,'s':.43,'w':.41,'i':.40,'z':.36}  # 剑身从长的几成开始（护手以右）
def 发光(b,x0,pad=0):
    # 剑身：中间一条最亮、往边上过渡到自己的颜色；黑边换成亮边；外面一圈柔光。返回 (加了边的图, 四周多出来的像素)
    P=pad;h,w=b.shape[:2];X=int(w*x0);R=b[:,int(w*.6):int(w*.85),3]>99;rows=np.nonzero(R.mean(1)>.5)[0];t,bo=rows[0],rows[-1]+1;H=bo-t;c=(t+bo)/2
    a=np.pad(b.astype(float),((P,P),(P,P),(0,0)));t+=P;bo+=P;c+=P;X+=P;yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];soft=np.clip((xx-X)/(H*.35),0,1);m=(a[...,3]/255)*soft*((yy>=t-1)&(yy<=bo))
    v=nd.gaussian_filter1d;rgb=a[...,:3];mid=(yy>t+H*.16)&(yy<bo-H*.16)&(a[...,3]>200);sm=lambda q:v((q*mid).sum(0)/np.maximum(mid.sum(0),1),H*.5,mode='nearest');col=np.stack([sm(rgb[...,i]) for i in range(3)],-1);mx,mn=col.max(1,keepdims=True),col.min(1,keepdims=True);g=col.mean(1,keepdims=True);col=np.clip(g+(col-g)*2.3,0,255);col=col*250/np.maximum(col.max(1,keepdims=True),1);col=np.broadcast_to(col[None],rgb.shape)
    d=nd.distance_transform_edt(np.pad(a[...,3]>120,1))[1:-1,1:-1]/(H/2);core=np.clip((d-.30)/.55,0,1);core=core*core*(3-2*core);lum=rgb.max(2,keepdims=True)/255;base=col*(.80+.30*(lum-.6));q=base*(1-core[...,None])+np.array([255,255,252.])*core[...,None];q=np.where(d[...,None]<.12,col*.55+255*.45*0+col*.35,q)
    q=q*.88+rgb*np.array([.12])*1.0+core[...,None]*10;M=m[...,None];a[...,:3]=rgb*(1-M)+np.clip(q,0,255)*M
    sd=(a[...,3]/255)*soft*((yy>=t-1)&(yy<=bo));halo=np.clip(nd.gaussian_filter(sd,H*.16)*.75+nd.gaussian_filter(sd,H*.42)*.95,0,.92);hc=np.minimum(255,col*.85+48)
    A=a[...,3:]/255;B=halo[...,None];o=A+B*(1-A);a[...,:3]=(a[...,:3]*A+hc*B*(1-A))/np.maximum(o,1e-6);a[...,3:]=o*255
    # 护手、握把被剑身照亮一点
    near=np.clip(nd.gaussian_filter(sd,H*.5),0,1)*(1-soft)*(A[...,0]);a[...,:3]=np.clip(a[...,:3]+near[...,None]*hc*.55,0,255);return a.clip(0,255).astype('uint8')
def 旋棍换头(b):
    # 有装饰的一头原来朝手肘，被胳膊挡住：横棍左右翻过来，竖把不动，装饰就到了朝前那头
    ys,xs=np.nonzero(b[...,3]>60);b=b[ys.min():ys.max()+1,xs.min():xs.max()+1].copy();h,w=b.shape[:2];x0,x1=int(w*.225),int(w*.445);col=b[:,int(w*.21),3]>99;top=int(np.median([np.nonzero(b[:,int(w*q),3]>99)[0][0] for q in (.50,.54,.58)]))
    fl=top+int(h*.055);H=np.zeros_like(b);H[:fl,x0:x1]=b[:fl,x0:x1]
    # 竖把的底座压在棍子上的那几行：两边的颜色接过来
    k=b.copy();k[:top-3,x0-9:x1+7]=0;X0,X1=x0-9,int(w*.462);P=int(w*.165);u=(X1-1-np.arange(X0,X1))%(2*P);u=np.where(u<P,u,2*P-1-u);Y0,Y1=top-14,fl+18
    r=b[Y0:Y1][:,X1+u].astype(float);g=(np.clip(np.arange(X1-X0)/12,0,1)[None,:]*np.clip((Y1-np.arange(Y0,Y1))/14,0,1)[:,None])[...,None];q=b[Y0:Y1,X0:X1].astype(float);L=b[Y0:Y1,X0-1:X0].astype(float);v=np.clip((np.arange(Y0,Y1)-fl-3)/3,0,1)[:,None,None];q=q*v+L*(1-v);k[Y0:Y1,X0:X1]=(r*g+q*(1-g)).astype('uint8')
    m=H[...,3]>99;l,c=nd.label(m);z=nd.sum(m,l,range(1,c+1));keep=nd.binary_dilation(l==1+int(np.argmax(z)),iterations=1);
    e=np.zeros(m.shape,bool)
    for y in range(top-3,fl):  # 底座下沿是一条弧，弧外面的棍子不算竖把
        t=(y-top+3)/(fl-top+3);r=.5*(x1-x0)*(.86-.24*t**4);cx=w*.347;v=np.arange(w)-cx;e[y,:]=(v<-r)|(v>r)
    H[~keep|e]=0;k=k[:,::-1];o=Image.fromarray(k.copy());o.alpha_composite(Image.fromarray(H));return np.array(o)
if __name__=='__main__':
    for k in (sys.argv[1:] or [*SUF,'first']):
        if k=='rev':  # 左轮是拼的（左轮拼.py）
            for p in 'abfswiz': save(np.array(Image.open(f'tmp/rv/{p}.png').convert('RGBA')),k,p,'revolver')
            print('rev 好');continue
        if k=='xbo': # 弩是代码画的（画弩.py）
            for p in 'bfswiz': save(np.array(Image.open(f'tmp/xb/{p}.png').convert('RGBA')),k,p,'bow')
            print('xbo 好');continue
        f=f'out/WP_{k}.png'
        if not os.path.exists(f): continue
        if os.path.exists(f'改/WP_{k}.png'): f=f'改/WP_{k}.png'
        a=np.array(Image.open(f).convert('RGBA'));g=(2,1,2) if k=='first' else (2,3,6) if k in COL else (3,2,6)
        for i,m in cells(a,*g).items():
            if m.sum()<500: print('!',k,i,'空');continue
            b=a.copy();b[~nd.binary_dilation(m,iterations=2)]=0
            if k=='first': kk,id,suf=[('kat','a','katana'),('glv','a','glove')][i]
            else: kk,id,suf=k,'bfswiz'[i],SUF[k]
            if k=='ton': b=旋棍换头(b)
            save(b,kk,id,suf)
        if k=='mac' and os.path.exists('out/WP1_mac_w.png'):  # 船锚大锤单独重画过
            b=np.array(Image.open('out/WP1_mac_w.png').convert('RGBA'));save(b,'mac','w','mace')
        print(k,'好')
    json.dump(J,open(O+'握点.json','w'),ensure_ascii=False,indent=0)
    # 一览：手里的（真实大小：3 倍屏）+ 图标 74 像素
    ks=[k for k in SUF if f'b_{SUF[k]}' in J];W=1560;im=Image.new('RGB',(W,len(ks)*230),(92,100,112));d=ImageDraw.Draw(im)
    for r,k in enumerate(ks):
        for i,p in enumerate('bfswiz'):
            n=f'{p}_{SUF[k]}'
            if n not in J: continue
            t=Image.open(f'tmp/wp/{n}.png');t.thumbnail((250,140));im.paste(t,(i*260+5,r*230+4+(140-t.height)//2),t);c=Image.open(f'{O}图标/{n}.webp').resize((74,74),Image.LANCZOS);im.paste(c,(i*260+90,r*230+150),c)
        d.text((4,r*230+4),k,fill='white')
    if ks: im.save('tmp/武器一览.jpg',quality=90)
