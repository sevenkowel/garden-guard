# 素材盘点第 2 步：把一组图拼成总览图。python3 scripts/art-audit/sheet.py [组号…]（不写全拼）→ public/_mock/素材盘点/sheets/<组>-<页>.webp
# 每格：左边放大的（浅底，看细节），右边深绿底上是手机里真的多大；下面写名字、哪天进的仓库、手机上多大、用在哪
import json,os,re,sys,glob,statistics
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));SP=R+'/public/sprites/';A=R+'/scripts/mini-test/out/audit/';OUT=R+'/public/_mock/素材盘点/sheets/'
os.makedirs(OUT,exist_ok=True); sys.path.insert(0,os.path.dirname(__file__))
FONT='/System/Library/Fonts/Hiragino Sans GB.ttc'
F=lambda s:ImageFont.truetype(FONT,s)
def sizes():
    # 汇总录到的大小：图 → (宽,高,在哪几处,左右翻过没有)
    S={}
    for f in glob.glob(A+'draw/*.json'):
        t=os.path.basename(f)[:-5]
        for p,v in json.load(open(f)).items(): S.setdefault(p,[]).append((v['w'],v['h'],t,v['l'],v['r'],v['sq'],v['n']))
    for f in glob.glob(A+'ui/*.json'):
        t=os.path.basename(f)[:-5].split('-')[-1]; j=json.load(open(f))
        for kind in ('dom','cv'):
            for p,v in j[kind].items(): S.setdefault(p,[]).append((v['w'],v['h'],t,v['l'],v['r'],v.get('sq',1),v['n']))
    return S
def draw_sheet(title,items,S,path,names,cols=6,cell=(262,250),k=2,big=False):
    W,H=cell; rows=-(-len(items)//cols); im=Image.new('RGB',(W*cols*k,(H*rows+34)*k),'#f3efe2'); d=ImageDraw.Draw(im)
    d.text((10*k,7*k),title,font=F(16*k),fill='#3b2b18')
    for i,it in enumerate(items):
        x=(i%cols)*W; y=34+(i//cols)*H; X,Y=x*k,y*k
        d.rectangle([X+3*k,Y+3*k,X+(W-3)*k,Y+(H-4)*k],fill='#fffdf6',outline='#d9cfb4',width=k)
        px,py,pw,ph=x+7,y+7,(int(W*.62) if not big else W-14),H-62
        d.rectangle([px*k,py*k,(px+pw)*k,(py+ph)*k],fill='#c9d2c0')
        ims=[]; 
        for f in it['files'][:6]:
            try: ims.append(Image.open(SP+f).convert('RGBA'))
            except Exception as e: print('打不开',f,e)
        n=len(ims)
        if not n: continue
        # 裁掉四周空的；几种排法里挑能放最大的那种（几张用同一个倍数，大小跳不跳一眼看得出）
        bx=[a.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox() or (0,0,a.width,a.height) for a in ims]; cr=[a.crop(q) for a,q in zip(ims,bx)]
        mw,mh=max(a.width for a in cr),max(a.height for a in cr); best=(0,1,1)
        for c in range(1,n+1):
            r=-(-n//c); s1=min((pw/c-4)*k/mw,(ph/r-4)*k/mh,4)
            if s1>best[0]: best=(s1,c,r)
        s1,c,r=best
        for j,a in enumerate(cr):
            b=a.resize((max(1,round(a.width*s1)),max(1,round(a.height*s1))),Image.LANCZOS)
            im.paste(b,(round((px+(j%c+.5)*pw/c)*k-b.width/2),round((py+(j//c+.5)*ph/r)*k-b.height/2)),b)
        ss=S.get(it['files'][0]) or next((S[f] for f in it['files'] if f in S),None) or ([(it['w']*min(it['size'][0]/it['w'],it['size'][1]/it['h']),it['h']*min(it['size'][0]/it['w'],it['size'][1]/it['h']),'估',0,0,1,1)] if it.get('size') else None)
        txt=''
        if ss:
            m=max(ss,key=lambda v:v[0]*v[1]) if it.get('max') else sorted(ss,key=lambda v:v[0]*v[1])[len(ss)//2]
            dw,dh=m[0],m[1]; it['disp']=(dw,dh); txt=('约 ' if m[2]=='估' else '')+f'{dw:.0f}×{dh:.0f}'
            if not big:
                qx,qw=px+pw+3,W-14-pw-3; d.rectangle([qx*k,py*k,(qx+qw)*k,(py+ph)*k],fill='#4b8371')
                a=ims[0]; s=min(1,(qw-2)/dw,(ph-2)/dh); b=a.resize((max(1,round(dw*s*k)),max(1,round(dh*s*k))),Image.LANCZOS)
                im.paste(b,(round((qx+qw/2)*k-b.width/2),round((py+ph/2)*k-b.height/2)),b)
                if s<1: d.text(((qx+3)*k,(py+2)*k),f'缩到{s*100:.0f}%',font=F(9*k),fill='#fff3cf')
        nm=it['name']; d.text((X+8*k,Y+(H-52)*k),f"{i+1}. {nm}"[:22],font=F(13*k),fill='#3b2b18')
        d.text((X+8*k,Y+(H-35)*k),it['id'][:38],font=F(10*k),fill='#74553a')
        d.text((X+8*k,Y+(H-21)*k),f"{it['d'][5:]} 进库 · 图 {it['w']}×{it['h']} · 手机 {txt or '没录到'}",font=F(10*k),fill='#74553a')
        if it.get('st'):
            c={'重画':'#c0392b','微调':'#c77f12','留用':'#3d8b45'}[it['st']]; d.rectangle([(x+W-46)*k,(y+H-54)*k,(x+W-8)*k,(y+H-37)*k],fill=c); d.text(((x+W-42)*k,(y+H-53)*k),it['st'],font=F(13*k),fill='white')
    im.save(path,quality=84,method=4)
    return im.size
def job(a):
    # 一页：内容和上次一样就不重拼（记在 sheets.json）
    title,its,S,path,kw=a; draw_sheet(title,its,S,path,None,**kw); return os.path.basename(path)
if __name__=='__main__':
    import hashlib; from multiprocessing import Pool; from groups import build
    want=sys.argv[1:]; S=sizes(); V={}; J=[]; KEEP=set(); H=A+'sheets.json'; old=json.load(open(H)) if os.path.exists(H) else {}; new={}
    vf=os.path.join(os.path.dirname(os.path.abspath(__file__)),'verdicts.json')
    if os.path.exists(vf): V=json.load(open(vf))
    for g in build():
        if g.get('skip'): continue
        per=g.get('per',36); its=g['items']; n=-(-len(its)//per)
        for it in its:
            if V.get(it['id']): it['st']=V[it['id']][0]
        for p in range(0,len(its),per):
            f=f"{g['id']}-{p//per+1}.webp"; KEEP.add(f); t=f"{g['title']}（{p//per+1}/{n}）共 {len(its)} 件"; q=its[p:p+per]; kw=dict(cols=g.get('cols',6),cell=g.get('cell',(262,250)),big=g.get('big',False))
            if want and g['id'] not in want: continue
            h=hashlib.md5(json.dumps([t,q,kw,[S.get(x) for i in q for x in i['files']]],ensure_ascii=False,sort_keys=True).encode()).hexdigest(); new[f]=h
            if old.get(f)!=h or not os.path.exists(OUT+f): J.append((t,q,{x:S[x] for i in q for x in i['files'] if x in S},OUT+f,kw))
    for f in os.listdir(OUT):
        if f not in KEEP: os.remove(OUT+f)   # 分组改了以后多出来的旧页
    with Pool(3) as P: done=list(P.imap_unordered(job,J))
    json.dump({**{k:v for k,v in old.items() if k in KEEP},**new},open(H,'w')); print('重拼',len(done),'页，没变的',len(KEEP)-len(done),'页')
