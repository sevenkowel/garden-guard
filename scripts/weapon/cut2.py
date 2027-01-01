# 切人：B_<种类>_<哪张>.png → tmp/b/<种类>_<哪张><格>.png（假家伙抠掉）+ tmp/b/<种类>.json（脚底中点、手在哪儿、朝哪儿、近手远手）
# python3 cut2.py 种类…；自动认得不对的写进 手工.json：{"kat_a1":{"n":[x,y,度]}}
from PIL import Image;import numpy as np,json,os,sys
from scipy import ndimage as nd
O='tmp/b/';os.makedirs(O,exist_ok=True);FIX=json.load(open('手工.json')) if os.path.exists('手工.json') else {};SCL=json.load(open('比例.json')) if os.path.exists('比例.json') else {}
BAR={'can','xbo','rfl'};LEFT={'xbo_b5'};GRIP={};REST={'a0':'nf','a1':'nf','a2':'f','a3':'f','a4':'nf','b0':'nf','b5':'nf','s0':'nf','s1':'nf','s2':'nf','s3':'nf','s4':'nf','s5':'nf','r0':'nf','r1':'nf','r2':'nf','r3':'nf','r4':'nf','r5':'nf'};FIST={'glv','ton','arm','claw','claw2','ton2'}
def comps(m,minA=30):
    l,n=nd.label(m,structure=np.ones((3,3)));z=nd.sum(m,l,range(1,n+1)) if n else [];return l,[(i+1,z[i]) for i in np.argsort(z)[::-1] if z[i]>=minA] if n else []
def axis(m):
    ys,xs=np.nonzero(m);c=np.array([xs.mean(),ys.mean()]);q=np.c_[xs,ys]-c;w,v=np.linalg.eigh(q.T@q);d=v[:,1];t=q@d;return c,d,t.min(),t.max(),(w[1]/max(w[0],1e-6))**.5
for k in sys.argv[1:]:
    J={}
    for p in 'abcsrq':
        f=f'out/B_{k}_{p}.png'
        if not os.path.exists(f): continue
        a=np.array(Image.open(f).convert('RGBA')).astype(np.int32);H,W=a.shape[:2];al=a[...,3];sol=al>60;R,G,B=a[...,0],a[...,1],a[...,2]
        kg=sol&(G-np.maximum(R,B)>70);km=sol&(np.minimum(R,B)-G>95)&(abs(R-B)<110)&(R>150)
        mk={'n':kg,'f':km}
        l,n=nd.label(nd.binary_dilation(sol,iterations=3));sz=nd.sum(sol,l,range(1,n+1));own={}
        big=[i+1 for i in range(n) if sz[i]>6000];cen={i:nd.center_of_mass(sol,l,i) for i in range(1,n+1)}
        for i in range(1,n+1):
            if sz[i-1]<40: continue
            y,x=cen[i];c=(int(y>H/2))*3+min(2,int(x//(W/3)));own.setdefault(c,[]).append(i)
        if len(big)!=6: print('!',k,p,'大块',len(big))
        for c,ids in sorted(own.items()):
            q=np.isin(l,ids);ys,xs=np.nonzero(q&sol);x0,x1,y0,y1=max(0,xs.min()-3),min(W,xs.max()+4),max(0,ys.min()-3),min(H,ys.max()+4);b=a[y0:y1,x0:x1].copy();qq=q[y0:y1,x0:x1];b[~qq]=0;nm=f'{k}_{p}{c}';h={}
            for s in 'nf':
                m=mk[s][y0:y1,x0:x1]&qq;L,cs=comps(m,60)
                if not cs or m.sum()<150: continue
                if k in FIST:
                    m2=L==cs[0][0]
                    cc,d,t0,t1,r=axis(m2)
                    # 拳头朝哪儿：长的方向，离身子远的那头是拳头
                    body=(b[...,3]>60)&~nd.binary_dilation(kg[y0:y1,x0:x1]|km[y0:y1,x0:x1],iterations=2);near=nd.binary_dilation(m2,iterations=9)&body;ny,nx=np.nonzero(near)
                    w=np.array([nx.mean(),ny.mean()])-cc if len(nx) else -d
                    if w@d>0: d=-d;t0,t1=-t1,-t0
                    if k=='ton': d=-w/max(1e-6,np.hypot(*w)) # 圆圆的一团看不出朝哪，照手腕到拳头的方向
                    e=cc+d*t1;h[s]=[*map(float,cc),float(np.degrees(np.arctan2(d[1],d[0]))),float(t1-t0),float(r),int(m2.sum()),*map(float,e)]
                else:
                    if k in BAR:
                        # 长家伙：挨着身子的那头是枪托；手指挡住、变窄的地方是手
                        cc,d,t0,t1,r=axis(m);bd=(b[...,3]>60)&~nd.binary_dilation(m,iterations=3);by,bx=np.nonzero(bd);bc=np.array([bx.mean(),by.mean()-40]);e0=cc+d*t0;e1=cc+d*t1
                        if (d[0]<0)!=(f'{k}_{p}{c}' in LEFT): d=-d;t0,t1=-t1,-t0
                        ys2,xs2=np.nonzero(m);t=((np.c_[xs2,ys2]-cc)@d-t0).astype(int).clip(0);his=np.convolve(np.bincount(t,minlength=int(t1-t0)+1),np.ones(3)/3,'same');full=np.percentile(his,75);lowm=his<full*.86;lowm[:4]=lowm[-5:]=False;gl,gn=nd.label(nd.binary_closing(lowm,iterations=4));gs=sorted([np.nonzero(gl==i+1)[0] for i in range(gn)],key=len)[::-1];gs=sorted([g for g in gs if len(g)>=8][:2],key=lambda g:g[0]);gr=float(gs[0].mean()) if gs else 40.
                        if len(gs)==1 and gr>90: gr=36.
                        g0=cc+d*(t0+gr);h[s]=[float(g0[0]),float(g0[1]),float(np.degrees(np.arctan2(d[1],d[0]))),float(t1-t0),float(r),int(m.sum()),0,26];h.setdefault('hd',[[float(g[0]-gr),float(g[-1]-gr)] for g in gs]);continue
                    if k=='rev': # 左轮：从枪口往回量到拳头正中
                        cc,d,t0,t1,r=axis(m);bd=(b[...,3]>60)&~nd.binary_dilation(kg[y0:y1,x0:x1]|km[y0:y1,x0:x1],iterations=2);yy,xx=np.mgrid[:b.shape[0],:b.shape[1]];cnt=lambda p:(bd&((xx-p[0])**2+(yy-p[1])**2<26**2)).sum()
                        if cnt(cc+d*t1)>cnt(cc+d*t0): d=-d;t0,t1=-t1,-t0
                        if p=='s' and d[0]<-.3: d=-d;t0,t1=-t1,-t0
                        t=(xx-cc[0])*d[0]+(yy-cc[1])*d[1];mm=m&(t>t1-(55 if p in 'ab' else 40));c2,d2,_,e1,_=axis(mm)
                        if d2@d<0: d2=-d2;e1=-_
                        e=c2+d2*axis(mm)[3] if axis(mm)[1]@d>0 else c2-d2*0+d2*(-axis(mm)[2]);dn=np.array([-d2[1],d2[0]])*(1 if d2[0]>-.2 else -1);DN={'a':4,'b':19,'s':20,'r':7}[p];g0=e-d2*({'a':95,'b':90,'s':54,'r':68}[p])+dn*DN
                        h[s]=[float(g0[0]),float(g0[1]),float(np.degrees(np.arctan2(d2[1],d2[0]))),float(t1-t0),float(r),int(m.sum()),0,26];continue
                    # 棍子：长的一段是尖那头，断口（手指包着的地方）是握的地方
                    cc,d,t0,t1,r=axis(m);ys2,xs2=np.nonzero(m);t=(np.c_[xs2,ys2]-cc)@d;his=np.bincount(((t-t0)).astype(int).clip(0),minlength=int(t1-t0)+1)
                    gap=his<max(3,np.percentile(his[his>0],60)*.35);gl,gn=nd.label(gap);best=None
                    gs=[(np.nonzero(gl==i+1)[0]) for i in range(gn)];gs=[g for g in gs if len(g)>=9 and g[0]>2 and g[-1]<len(his)-3]
                    if gs:
                        lo=min(g[0] for g in gs);hi=max(g[-1] for g in gs)
                        if lo>len(his)-hi: d=-d;t0,t1=-t1,-t0;lo,hi=len(his)-1-hi,len(his)-1-lo
                        g0=cc+d*(t0+(lo+hi)/2);span=(lo,hi)
                    else:
                        # 只露一头：挨着手（人）多的那一头是握的地方
                        bd=(b[...,3]>60)&~nd.binary_dilation(kg[y0:y1,x0:x1]|km[y0:y1,x0:x1],iterations=2);yy,xx=np.mgrid[:b.shape[0],:b.shape[1]];cnt=lambda p:(bd&((xx-p[0])**2+(yy-p[1])**2<20**2)).sum()
                        if cnt(cc+d*(t1+12))>cnt(cc+d*(t0-12)): d=-d;t0,t1=-t1,-t0
                        g0=cc+d*(t0-13);span=(0,26)
                    h[s]=[float(g0[0]),float(g0[1]),float(np.degrees(np.arctan2(d[1],d[0]))),float(t1-t0),float(r),int(m.sum()),float(span[0]),float(span[1])]
            # 抠掉假家伙：连边上那圈混色一起
            km2=((kg|km)[y0:y1,x0:x1])&qq;rr,gg,bb=b[...,0],b[...,1],b[...,2]
            sg=(gg-np.maximum(rr,bb)>14);sm=(np.minimum(rr,bb)-gg>34)&(abs(rr-bb)<120);edge=nd.binary_dilation(km2,iterations=4)&(sg|sm|(b[...,3]<200))
            hole=km2|edge;hole=nd.binary_opening(hole,iterations=1)|km2;b[hole]=0
            L2,cs2=comps(b[...,3]>40,1);keep=np.isin(L2,[i for i,z in cs2 if z>=60]);b[~keep]=0
            ft=np.nonzero((b[int((y1-y0)*.93):,:,3]>99).any(0))[0]
            u=FIX.get(nm,{})
            if k=='ton':
                arm={s:u.get(s,h.get(s))[2] for s in 'nf' if s in h or s in u};u={**u,'arm':{**arm,**u.get('arm',{})}}
                for s in 'nf':
                    if s in h and s not in 'x' and s in REST.get(f'{p}{c}',''): h[s][2]+=180
            for s in u:
                if s in 'nf': h[s]=[*u[s],*(h.get(s,[0]*8)[len(u[s]):])]
            if k in('rev','can'): # 补洞：假枪挡住身子的地方，用上下两边的颜色接起来
                al0=b[...,3]>128
                for x in np.nonzero(hole.any(0))[0]:
                    ys3=np.nonzero(hole[:,x])[0]
                    for g in np.split(ys3,np.nonzero(np.diff(ys3)>1)[0]+1):
                        u0,u1=g[0]-3,g[-1]+3
                        if len(g)<(46 if k=='rev' else 220) and u0>=0 and u1<b.shape[0] and al0[u0,x] and al0[u1,x]:
                            t=np.linspace(0,1,u1-u0+1)[:,None];v=(b[u0,x]*(1-t)+b[u1,x]*t);v[:,:3]*=.8;
                            
                            if k=='can':
                                w3=np.arange(u0,u1+1);w3=w3[b[w3,x,3]<200];b[w3,x]=(38,31,36,255)
                            else: b[u0:u1+1,x]=v.astype(int)
                if k=='can' and 'n' in h: # 握把后面不填
                    yy,xx=np.mgrid[:b.shape[0],:b.shape[1]];an=np.radians(h['n'][2]);bk=(xx-h['n'][0])*np.cos(an)+(yy-h['n'][1])*np.sin(an)<-4;b[bk&(b[...,0]==38)&(b[...,1]==31)&(b[...,2]==36)]=0
                for y in np.nonzero(hole.any(1))[0]: # 横着补：竖着的假枪（头发、衣服前面）
                    xs3=np.nonzero(hole[y]&(b[y,:,3]<60))[0]
                    for g in np.split(xs3,np.nonzero(np.diff(xs3)>1)[0]+1):
                        if not len(g): continue
                        u0,u1=g[0]-3,g[-1]+3
                        if k!='can' and len(g)<34 and u0>=0 and u1<b.shape[1] and al0[y,u0] and al0[y,u1]:
                            t=np.linspace(0,1,u1-u0+1)[:,None];b[y,u0:u1+1]=((b[y,u0]*(1-t)+b[y,u1]*t) if k!='can' else np.array([38,31,36,255])+0*t).astype(int)
            if k in('rev','can'): # 假枪描边剩下的细黑线
                sm2=b[...,3]>60;th=sm2&~nd.binary_dilation(nd.binary_erosion(sm2,iterations=2),iterations=3)&nd.binary_dilation(km2,iterations=8);b[th]=0;gl,gn=nd.label(b[...,3]>40,np.ones((3,3)));sz=np.bincount(gl.ravel());sz[0]=10**9;b[(sz<500)[gl]]=0
            if k not in FIST: # 去绿：手指边上沾的标记色
                nb=nd.binary_dilation(km2,iterations=48 if k in("rev","can") else 22)&(b[...,3]>0);r2,g2,b2=b[...,0].copy(),b[...,1].copy(),b[...,2].copy();gt=nb&(g2>r2-(-3 if k in ('kat','mac','grt','lit') else 14))&(g2>b2+4);lum=np.maximum(g2,r2);b[...,0]=np.where(gt,np.minimum(255,lum*1.06),r2);b[...,1]=np.where(gt,lum*.74,g2);b[...,2]=np.where(gt,lum*.55,b2);mt=nb&(np.minimum(r2,b2)-g2>18)&(abs(r2-b2)<90);lm=np.maximum(r2,b2);b[...,0]=np.where(mt,lm,b[...,0]);b[...,1]=np.where(mt,lm*.72,b[...,1]);b[...,2]=np.where(mt,lm*.55,b[...,2])
            zz=SCL.get(f'{k}_{p}{c}',SCL.get(f'{k}_{p}',1));bi=Image.fromarray(b.astype('uint8'))
            if zz!=1: # 这张大图里人画小了（大了）：整张放大，位置跟着乘
                bi=bi.resize((round(bi.width*zz),round(bi.height*zz)),Image.LANCZOS);ft=np.unique((ft*zz).astype(int));x1=x0+bi.width;y1=y0+bi.height
                for s in 'nf':
                    if s in h and s not in u: h[s]=[v*zz if i in (0,1,3,6,7,8) else v for i,v in enumerate(h[s])]
                if 'hd' in h: h['hd']=[[v*zz for v in q] for q in h['hd']]
            J[f'{p}{c}']={'w':int(x1-x0),'h':int(y1-y0),'fx':float(u.get('fx',(ft.min()+ft.max())/2 if len(ft) else (x1-x0)/2)),**h,**{q:u[q] for q in u if q not in 'nf' and q!='fx'}}
            bi.save(f'{O}{nm}.png')
    for R5 in [v for v in 'rq' if f'{v}5' in J]: # 跑：六格上半身对齐（按头顶），离地那格照别的格子的地面
        hd={}
        for i in range(6):
            q=np.array(Image.open(f'{O}{k}_{R5}{i}.png'))[...,3]>128;y=np.nonzero(q.any(1))[0].min();c=max(0,int(J[f'{R5}{i}']['w']));x=np.nonzero(q[y:y+42].any(0))[0];hd[i]=(float(x.mean()),float(y))
        off=np.mean([hd[i][0]-J[f'{R5}{i}']['fx'] for i in (0,5)])
        for i in range(6): J[f'{R5}{i}']['fx']=hd[i][0]-off
        J[f'{R5}5']['h']=int(hd[5][1]+max(J[f'{R5}{i}']['h']-hd[i][1] for i in range(5)))
    json.dump(J,open(f'{O}{k}.json','w'));print(k,len(J),{q:[(s,*[round(v) for v in J[q][s][:3]]) for s in 'nf' if s in J[q]] for q in J})
