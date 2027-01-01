# triple.py：三胞豆：三兄弟整格是 Codex 画的（没有弹弓），木桩、皮兜是画好的零件，小藤、皮筋现画 → 成/三/*.png
import os
from ice import *
a=np.array(Image.open('out/桩@1.png').convert('RGBA')).astype(float);a[...,3]=np.clip((a[...,3]-120)/110,0,1)*255;Z=Image.fromarray(a.astype('uint8'));POST=Z.crop((0,0,512,1024));q=np.asarray(Z.crop((128,336,240,430))).copy();q[...,3]=np.where((q[...,0]*1.>q[...,1]*1.04)&(q[...,0]>80),0,q[...,3]);LEAF=Image.fromarray(q)
BX,BY=257,900;PK=.659;FOOT=544;KB=1.365;RIM=738
def vine(C,p,w=30):
    p=curve(p,16);L=Image.new('RGBA',C.size);d=ImageDraw.Draw(L);n=len(p)
    wd=[w*(1-.45*i/(n-1)) for i in range(n)]
    def go(k,c,o=0):
        q=shift(p,o) if o else p
        for (x,y),v in zip(q,wd):r=max(.5,(v*k/2))*S;X,Y=(x+OX)*S,(y+OY)*S;d.ellipse([X-r,Y-r,X+r,Y+r],fill=c)
    go(1,DARK);go(.66,(128,184,14,255));go(.4,(176,214,40,255),-1.5);go(.14,(236,246,150,255),-4);C.alpha_composite(L)
def up(C,deg,rim=RIM,push=0):        # 豆荚不动，荚边以上的三兄弟往后（正）往前（负）歪
    a=np.asarray(pm(C),'float32');H_,W_=a.shape[:2];yy,xx=np.mgrid[0:H_,0:W_].astype('float32');Y=(rim+OY)*S-yy;t=np.clip(Y/(60*S),0,1);u=xx-(np.tan(math.radians(deg))*np.maximum(Y,0)*t+push*S*t)
    x0=np.floor(u).astype(int);f=(u-x0)[...,None];g=lambda x:np.where(((x>=0)&(x<W_))[...,None],a[yy.astype(int),np.clip(x,0,W_-1)],0);return un(Image.fromarray((g(x0)*(1-f)+g(x0+1)*f).round().clip(0,255).astype('uint8')))
def tri(im,f):
    B=Image.new('RGBA',(W*S,H*S));im=im.crop(im.getbbox());al=np.asarray(im)[...,3]>120;h=al.shape[0];q=np.nonzero(al[int(h*.955):].any(0))[0];place(B,im,((q.min()+q.max())/2,h-2),(FOOT,900),0,KB)
    if f.get('bro'):B=up(B,f['bro'])
    C=Image.new('RGBA',(W*S,H*S));C.alpha_composite(B);b=f.get('post',0);tip=lambda x,y:add((BX,BY),rot(((x-245)*PK,(y-910)*PK),b));tl,tr=tip(160,196),tip(326,226)
    po,pa=f['pouch'],f.get('pa',0);e1=add(po,rot((-42,-6),pa));e2=add(po,rot((40,-6),pa))
    if f.get('ahead'):                # 皮兜甩到木桩前面（左边）
        rope(C,[tl,add(po,rot((-36,8),pa))],15);rope(C,[tr,add(po,rot((-42,-6),pa))],15);place(C,POST,(245,910),(BX,BY),b,PK);part(C,'皮兜空',po,pa)
    else:
        place(C,POST,(245,910),(BX,BY),b,PK);full=f.get('full');l,r=(e1,add(po,rot((-36,10),pa))) if full else (e1,e2)
        rope(C,[tl,*f.get('b1',[]),r if full else l],15);rope(C,[tr,*f.get('b2',[]),l if full else r],15);part(C,'皮兜满' if full else '皮兜空',po,pa)
    tail(C,(0,0),f['vine']);return un(pm(C).resize((W,H),Image.LANCZOS))
def tail(C,o,p=None):
    v=[add(q,o) for q in (p or F[0]['vine'])];vine(C,v);rx,ry=v[0];place(C,LEAF,(100,82),(rx+14,ry+12),62,.62);place(C,LEAF,(100,82),(rx+6,ry+14),-8,.55)
R=(560,764)
F=[dict(pouch=(186,694),pa=6,b1=[(160,560)],b2=[(288,560)],vine=[R,(520,800),(478,798),(470,770),(492,764),(496,782)]),
   dict(pouch=(372,742),pa=4,full=1,post=1,bro=3,b1=[(268,600)],b2=[(330,590)],vine=[R,(520,794),(462,792),(420,776),(408,748),(428,738)]),
   dict(pouch=(446,786),pa=12,full=1,post=3,bro=11,vine=[R,(556,806),(520,816),(494,796),(484,774),(502,764)]),
   dict(pouch=(66,400),pa=66,ahead=1,post=-5,bro=-4,vine=[R,(600,812),(650,800),(668,766),(646,752),(636,772)]),
   dict(pouch=(150,640),pa=30,post=-1,bro=-3,b1=[(138,520)],b2=[(266,520)],vine=[R,(540,812),(500,822),(470,800),(482,780),(498,792)]),
   dict(pouch=(190,690),pa=0,post=0,bro=1,b1=[(158,556)],b2=[(290,560)],vine=[R,(524,804),(482,804),(468,778),(488,766),(496,784)])]
if __name__=='__main__':
    os.makedirs('成/三',exist_ok=True);b=sheet('out/三身@2.png',2,3)
    for n,im,f in zip(['平','备','拉','放','荡','收'],b,F):tri(im,f).save(f'成/三/{n}.png')
    c=sheet('out/三情@1.png',2,3);N=['站一','站二','挨打','生气','高兴','睡着']
    if '情' in sys.argv or not os.path.exists('成/三/睡着.png'):
        for n,im in zip(N,c):
            x0,y0,x1,y1=im.getbbox();al=np.asarray(im)[...,3]>120;q=np.nonzero(al[y1-40:y1,x0:x0+150].any(0))[0];put(im.crop((x0,y0,x1,y1)),1.69,foot=112-32,dx=257-500).save(f'成/三/{n}.png');g=Image.open(f'成/三/{n}.png');C=Image.new('RGBA',(W*S,H*S));C.alpha_composite(g.resize(C.size,Image.LANCZOS));tail(C,{'高兴':(14,-22),'生气':(8,0)}.get(n,(8,0)));un(pm(C).resize((W,H),Image.LANCZOS)).save(f'成/三/{n}.png')
    board('成/三',['平','备','拉','放','荡','收']+N,'看/三.jpg')
