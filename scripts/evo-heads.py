# -*- coding: utf-8 -*-
"""万象进化主角：零件图里的每一件，在标准像上找到它，量出头、裙甲该多大，存 scripts/evo-heads.json（约 20 秒）：python3 scripts/evo-heads.py"""
import json, os, numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
from scipy.signal import fftconvolve as fc
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; D=R+'art-inbox/2026-12-27-evoA/'; sys.path.insert(0,R+'scripts')
def figs(line):
    im=Image.open(f'{D}{line}_base.png').convert('RGBA'); a=np.asarray(im)[...,3]>40; lab,n=nd.label(nd.binary_dilation(a,iterations=2)); ob=nd.find_objects(lab); s=nd.sum(a,lab,range(1,n+1)); t=sorted(np.argsort(-s)[:4],key=lambda i:ob[i][1].start); return im,[ob[i] for i in t]
def flat(im):
    o=Image.new('RGBA',im.size,(130,130,130,255)); o.alpha_composite(im); return np.asarray(o.convert('RGB')).astype('float32')
def match(fig,part,zs):  # fig 灰底 HxWx3；part RGBA
    best=(-1,)
    for z in zs:
        q=part.resize((max(4,round(part.width*z)),max(4,round(part.height*z))),Image.BOX); A=np.asarray(q).astype('float32'); m=(A[...,3]>128).astype('float32'); h,w=m.shape
        if h>=fig.shape[0] or w>=fig.shape[1]: break
        N=m.sum(); num=0; den1=0; den2=0
        for c in range(3):
            T=A[...,c]; mu=(T*m).sum()/N; T=(T-mu)*m; I=fig[...,c]; num=num+fc(I,T[::-1,::-1],'valid'); s1=fc(I,m[::-1,::-1],'valid'); s2=fc(I*I,m[::-1,::-1],'valid'); den1=den1+np.maximum(s2-s1*s1/N,1); den2+= (T*T).sum()
        r=num/np.sqrt(den1*den2); i=np.unravel_index(r.argmax(),r.shape)
        if r[i]>best[0]: best=(float(r[i]),float(z),int(i[1]),int(i[0]))
    return best
def run(line,n):
    from evoline_auto import cells
    base,f=figs(line); sl=f[n-1]; F=base.crop((sl[1].start-8,sl[0].start-8,sl[1].stop+8,sl[0].stop+8)); H=sl[0].stop-sl[0].start; z0=320/H; F=F.resize((round(F.width*z0),round(F.height*z0)),Image.BOX); fig=flat(F)
    P=Image.open(f'{D}{line}_{n}.png').convert('RGBA'); C,_=cells(P); out={}
    for name in ('head','torso','hip','uarm','farm','thigh','shin'):
        m=C[name]; ys,xs=np.nonzero(m); p=np.asarray(P).copy(); p[~m]=0; p=Image.fromarray(p[ys.min():ys.max()+1,xs.min():xs.max()+1]); h_=fig.shape[0]; reg={'head':fig[:200],'torso':fig[40:235],'hip':fig[110:290],'thigh':fig[140:320],'shin':fig[190:]}.get(name,fig[50:270])
        b=match(reg,p,np.arange(.16,.62,.015) if name!='head' else np.arange(.22,.62,.0125)); out[name]=(round(b[0],2),round(b[1]/320*1000,3),round(p.width*b[1]/320,3),round(p.height*b[1]/320,3))  # 相似度、比例、占全身几成宽/高
    return out
if __name__=='__main__':
    from multiprocessing import Pool; todo=[l+str(n) for l in 'pea nut fire mush star sun ice blade fam'.split() for n in (1,2,3,4) if os.path.exists(f'{D}{l}_{n}.png') and os.path.exists(f'{D}{l}_base.png')]
    with Pool(6) as q: R=q.starmap(run,[(a[:-1],int(a[-1])) for a in todo])
    H={a:[r['head'][2],r['head'][3],r['hip'][2]] for a,r in zip(todo,R)}; OV={'nut3':[.24,.23]}  # 盔甲太花、认不准的头，照标准像手量
    for a,v in OV.items():
        if a in H: H[a][:2]=v
    H['seed1']=[.40,.36,.32]  # 小芽没有标准像，手定的
    json.dump(H,open(R+'scripts/evo-heads.json','w')); [print(a,{k:v[:1]+v[2:] for k,v in r.items()}) for a,r in zip(todo,R)]; print(*{a[:-1] for a in todo})
