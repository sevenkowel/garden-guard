#!/usr/bin/env python3
# 旧地下城主角的图登记：python3 -W ignore scripts/od-map.py（约 5 秒；ship-gd.py、gd-hand.py、ship-olddun.py 重跑以后跟着跑）
#   把 public/sprites/gd/（和闯塔共用的那批动作）里地下城用得到的、public/sprites/od/（地下城自己补的）合成 public/js/learn/od-map.js（别手改）：
#   MAN {图名: [几格, 一格宽, 高, 脚底中间 x, 脚底 y, 一行几格]}，GRIP {图名: [每一格握武器的拳头 [x, y, 武器朝哪] 或 0]}，GUN {武器: 在 od/arms.webp 里的 [x, y, 宽, 高, 握把 x, y]}，ART 别的图
#   HAND 是男孩新补两张的拳头位置（离脚底中间）；跑着打的角度由代码挥，转圈的角度就是胳膊指的方向，最后一个 1 = 武器在身子后面（先画）
import importlib.util,json
from pathlib import Path
R=Path(__file__).resolve().parent.parent
sp=importlib.util.spec_from_file_location('gh',R/'scripts/gd-hand.py');gh=importlib.util.module_from_spec(sp);sp.loader.exec_module(gh)
OD=R/'public/sprites/od';GD=R/'public/sprites/gd';O=json.loads((OD/'map.json').read_text());G=json.loads((GD/'map.json').read_text())
HAND={'runatk':[(76,-116,0),(75,-105,0),(72,-131,0),(76,-116,0),(75,-108,0),(73,-132,0)],'turn':[None,(-30,-71,68),(-38,-74,100),None,None,None],'spin':[(-73,-96,180),(-37,-91,150),(51,-94,25),(75,-97,0),(54,-103,-20,1),(-52,-98,-160,1)]}
MINE={} # 自动找偏了的，手写：(图名, 第几格) → 拳头位置
# 平时跑（runh）里拳头记飘了的几格，照放大图量的
FIX={('boy_runh',5):(18,-109),('boy_nut_runh',5):(15,-105),('boy_frost_runh',5):(16,-97),('boy_flame_runh',5):(13,-97),('boy_scare_runh',5):(23,-104),('girl_runh',5):(27,-100),('girl_nut_runh',5):(13,-113),('girl_frost_runh',5):(24,-99),('girl_flame_runh',5):(10,-113),('girl_scare_runh',5):(16,-112),('girl_scare_runh',0):(10,-85),('girl_nut_runh',1):(9,-79)}
def cell(n,i):
    d,m=(OD,O[n]) if n in O else (GD,G[n]);c=m.get('c',m['n']);w,h=m['w'],m['h'];x,y=i%c*w,i//c*h;return gh.Image.open(d/f'{n}.webp').convert('RGBA').crop((x,y,x+w,y+h)),m['ax'],m['ay']
gh.cell=cell;gh.M={**G,**O};gh.HAND={a:[h and h[:3] for h in L] for a,L in HAND.items()};gh.MINE=MINE
WHO=['boy','girl']+[f'{w}_{s}' for w in('boy','girl') for s in('nut','frost','flame','scare')];ACT=['idle','runh','cut','smash','shoot','jump','hurt','joy','turn']
if __name__=='__main__':
    J={k:v for k,v in json.loads((GD/'hand.json').read_text()).items()};N={}
    for w in WHO: N.update(gh.find(w))
    for n,L in N.items():
        for i,h in enumerate(L):
            if len(HAND[n.split('_')[-1]][i] or ())>3: h.append(1)
    for (n,i),(x,y) in FIX.items(): J[n][i]=[x,y,*J[n][i][2:]]
    M={}
    for w in WHO:
        for a in ACT+['runatk','spin']:
            n=f'{w}_{a}';d,m=('od/',O[n]) if n in O else ('gd/',G[n]) if n in G else (0,0)
            if d: M[n]=[m['n'],m['w'],m['h'],m['ax'],m['ay'],m.get('c',m['n']),*(['od'] if d=='od/' else [])]
    for n in sorted(O): # 整张画（连人带家伙）：打架 <人>_f_<武器>，跑着打、挨打、转身 <人>_r_<武器>
        if '_f_' in n or '_r_' in n: m=O[n];M[n]=[m['n'],m['w'],m['h'],m['ax'],m['ay'],m['c'],'od']
    J.update(N);P=O['arms']['p']
    js=lambda o:'{\n'+''.join(f"  {k}: {json.dumps(v,separators=(', ',': '))},\n" for k,v in o.items())+'}'
    A={k:[v['n'],v['w'],v['h'],v['ax'],v['ay'],v['c'],v.get('sz') or v.get('q')] for k,v in sorted(O.items()) if k[:2] in('m_','t_','b_')};C={k:[v['w'],v['h']] for k,v in sorted(O.items()) if k.startswith('cut_') and 'c' not in v};B=O.get('cut_burst')
    (R/'public/js/learn/od-map.js').write_text(f"// 由 scripts/od-map.py 生成，别手改：旧地下城、爬塔新画的图在哪一格，怎么用看 od-man.js / mob-rig.js\nexport const MAN = {js(M)};\nexport const GRIP = {js({n:[[round(h[0]),round(h[1]),*h[2:]] if h else 0 for h in L] for n,L in sorted(J.items()) if n in M})};\nexport const GUN = {js(P)};\nexport const FOE = {js(A)};\nexport const CUT = {js(C)};\nexport const BURST = {json.dumps([B[a] for a in ('n','w','h','ax','ay','c')] if B else None)};\n");print(len(M),'张人',len(A),'张怪',len(C),'张横幅')
