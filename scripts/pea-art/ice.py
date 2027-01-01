# ice.py：冰霜豆：整格是 Codex 画好的，这里只对齐脚、前后仰（蓄力后仰、扔出去前倾）→ 成/冰/*.png；觉醒四张 → 成/冰醒/*.png
import os
from kit import *
def sheet(path,R,C):
    a=np.array(Image.open(path).convert('RGBA')).astype(float);a[...,3]=np.clip((a[...,3]-120)/110,0,1)*255;im=Image.fromarray(a.astype('uint8'));al=np.asarray(im)[...,3]>60;H_,W_=al.shape
    ys=[0]+[int(H_*r/R-50+np.argmin(al[H_*r//R-50:H_*r//R+50].sum(1))) for r in range(1,R)]+[H_];o=[]
    for r in range(R):
        s=al[ys[r]:ys[r+1]].sum(0);xs=[0]+[int(W_*c/C-70+np.argmin(s[W_*c//C-70:W_*c//C+70])) for c in range(1,C)]+[W_]
        o+=[im.crop((xs[c],ys[r],xs[c+1],ys[r+1])) for c in range(C)]
    return o
def put(im,k,turn=0,sy=1,sx=1,foot=None,up=0,legs=95,dx=0):   # foot：两脚正中在这格里的 x（自己认不出来的才写）；up 离地多高
    im=im.crop(im.getbbox());al=np.asarray(im)[...,3]>120;h=al.shape[0]
    if foot is None:f=np.nonzero(al[int(h*.965):].any(0))[0];foot=(f.min()+f.max())/2
    C=Image.new('RGBA',(W*S,H*S));place(C,im,(foot,h-2),(500+dx,900-up),0,k)
    if turn or sy!=1:C=lean(C,turn,sy,sx,legs=legs)
    return un(pm(C).resize((W,H),Image.LANCZOS))
def board(D,names,out):
    w=Image.new('RGB',(700*6,700*((len(names)+5)//6)),(120,170,96))
    for i,n in enumerate(names):g=Image.open(f'{D}/{n}.png');q=g.resize((700,700));w.paste(q,(i%6*700,i//6*700),q);ImageDraw.Draw(w).line((i%6*700+40,i//6*700+594,i%6*700+660,i//6*700+594),fill=(80,120,60),width=3)
    w.resize((w.width//2,w.height//2)).save(out,quality=90)
if __name__=='__main__':
    os.makedirs('成/冰',exist_ok=True);os.makedirs('成/冰醒',exist_ok=True)
    a=sheet('out/冰身@1.png',2,3);b=sheet('out/冰情@1.png',2,3);ka=760/433;kb=760/456
    for n,im,kw in (('平',a[0],{}),('备',a[1],{'turn':3}),('拉',a[2],{'turn':7}),('放',a[3],{'turn':-8,'sy':.96,'sx':1.02}),('荡',a[4],{'turn':-3}),('收',a[5],{'turn':1})):put(im,ka,**kw).save(f'成/冰/{n}.png')
    for n,im,kw in (('站一',b[0],{}),('站二',b[1],{}),('挨打',b[2],{'foot':174}),('生气',b[3],{'foot':132}),('高兴',b[4],{'up':34}),('睡着',b[5],{})):put(im,kb,**kw).save(f'成/冰/{n}.png')
    board('成/冰',['平','备','拉','放','荡','收','站一','站二','挨打','生气','高兴','睡着'],'看/冰.jpg')
    c=sheet('out/冰醒@1.png',2,2);kc=760/467
    for n,im,kw in (('a',c[0],{}),('c',c[1],{'turn':5}),('b',c[2],{'turn':-7,'sy':.97}),('r',c[3],{})):put(im,kc,**{'foot':None,**kw}).save(f'成/冰醒/{n}.png')
    board('成/冰醒',['a','c','b','r'],'看/冰醒.jpg')
