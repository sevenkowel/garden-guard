# 人 + 武器拼起来看：python3 look2.py 种类 [放大] → tmp/l_<种类>.jpg；同时存“手”那一层（H_）
from PIL import Image,ImageDraw;import numpy as np,json,sys,os,math
FIST={'glv','ton','arm','claw'};O='tmp/b/'
def aff(im,gx,gy,k,deg,flip,cx,cy,size):
    t=math.radians(deg);c,s=math.cos(t),math.sin(t);f=-1 if flip else 1
    # 屏幕 → 图：反过来算
    a=c/k;b=s/k;d=-s*f/k;e=c*f/k;return im.transform(size,Image.AFFINE,(a,b,gx-a*cx-b*cy,d,e,gy-d*cx-e*cy),Image.BICUBIC)
def hand(k,n,p):
    b=np.array(Image.open(f'{O}{k}_{n}.png').convert('RGBA'))
    o=np.zeros_like(b);yy,xx=np.mgrid[:b.shape[0],:b.shape[1]]
    for s in 'nf':
        if s not in p: continue
        if k=='ton': # 握着横把的手：另外画好的，盖在棍子上
            h=Image.open(f'tmp/手{int(p.get("hv",{}).get(s,0))}.png');x,y,d=p[s][:3];d=p.get('arm',{}).get(s,d);H=Image.fromarray(o);H.alpha_composite(aff(h,h.width*.60,h.height*.5,46/h.width,d,abs((d+180)%360-180)>90,x,y,H.size));o=np.array(H);continue
        if k=='claw': # 护手圈里的拳头：攥着竖把，盖在把上、露在圈里
            h=Image.open(f'tmp/手{0 if s=="n" else 1}.png');x,y,d=p[s][:3];H=Image.fromarray(o);H.alpha_composite(aff(h,h.width*.60,h.height*.5,40/h.width,d,abs((d+180)%360-180)>90,x,y,H.size));o=np.array(H);continue
        if k=='rev': # 握枪的手：另外画好的
            h=Image.open(f'tmp/枪手{0 if s=="n" else 1}.png');x,y,d=p[s][:3];H=Image.fromarray(o);H.alpha_composite(aff(h,h.width*.60,h.height*.5,54/h.width,d,abs((d+180)%360-180)>90,x,y,H.size));o=np.array(H);continue
        if k in FIST: continue
        x,y,d=p[s][:3];t=math.radians(d);u=(xx-x)*math.cos(t)+(yy-y)*math.sin(t);v=-(xx-x)*math.sin(t)+(yy-y)*math.cos(t)
        if p.get('hd'):
            for q0,q1 in p['hd']: m=(u>q0-9)&(u<q1+9)&(v>-13)&(v<36);o[m]=b[m]
            continue
        hw=max(20,(p[s][7]-p[s][6])/2+7) if len(p[s])>7 else 24;m=(abs(u)<hw)&(abs(v)<30);o[m]=b[m]
    if k=='can': # 补的阴影不许盖到炮上面
        q=np.abs(o[...,:3].astype(int)-(38,31,36)).max(2)<14;o[q&(np.abs(o[...,0].astype(int)-38)<9)]=0
    Image.fromarray(o).save(f'{O}H_{k}_{n}.png')
def compose(k,n,p,W,weap,pad=330):
    b=Image.open(f'{O}{k}_{n}.png');S=(b.width+2*pad,b.height+2*pad);o=Image.new('RGBA',S);w=Image.open(O+f'W_{weap}.png')
    def put(s):
        x,y,d=p[s][:3];fl=(abs((d+180)%360-180)>90)!=bool(p.get('m'));o.alpha_composite(aff(w,W['gx'],W['gy'],W['k'],d,fl,x+pad,y+pad,S))
    beh=p.get('z',{})
    if 'f' in p and beh.get('f',-1)<0: put('f')
    if 'n' in p and beh.get('n',1)<0: put('n')
    o.alpha_composite(b,(pad,pad))
    if 'f' in p and beh.get('f',-1)>0: put('f')
    if 'n' in p and beh.get('n',1)>0: put('n')
    if beh.get('n',1)>0 or beh.get('f',-1)>0: o.alpha_composite(Image.open(f'{O}H_{k}_{n}.png'),(pad,pad))
    return o
if __name__=='__main__':
    k=sys.argv[1];J=json.load(open(f'{O}{k}.json'));W=json.load(open(O+'武器.json'))[k];ns=list(J);only=sys.argv[2].split(',') if len(sys.argv)>2 else None
    if only: ns=[n for n in ns if n[0] in only or n in only]
    C=6;cw,ch=330,330;im=Image.new('RGB',(C*cw,(len(ns)+C-1)//C*ch),(96,104,112));dr=ImageDraw.Draw(im)
    for i,n in enumerate(ns):
        hand(k,n,J[n]);o=compose(k,n,J[n],W,k);g=0.52;x0=330+J[n]['fx'];y0=330+J[n]['h'];o=o.resize((int(o.width*g),int(o.height*g)),Image.LANCZOS);cx,cy=i%C*cw+cw//2,i//C*ch+ch-30;t=Image.new('RGBA',(cw,ch));t.paste(o,(int(cw//2-x0*g),int(ch-30-y0*g)));im.paste(t,(i%C*cw,i//C*ch),t);dr.text((i%C*cw+5,i//C*ch+4),n,fill='white')
    im.save(f'tmp/l_{k}.jpg',quality=88);print(im.size)
