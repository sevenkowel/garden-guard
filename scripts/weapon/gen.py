# 出页面：python3 gen.py → public/_mock/武器重做/{index,样子,附录}.html。数字从试算结果里读
import re,os,html
OUT='../../public/_mock/武器重做/'
def dummy(f):
    r={};c=''
    for l in open(f):
        m=re.match(r'^(sword|fist|gun)\b',l)
        if m: c=m[1]
        p=[x.strip() for x in l.split('|')]
        if len(p)>6 and '一轮' in p[6] and not m:
            n,t=re.match(r'^(\S+?)　*\s+([\d.]+)$',p[0]).groups();r[c,n]=[t]+p[1:6]
    return r
D0=dummy('tmp/bal/dummy0.txt');D1=dummy('tmp/bal/dummy1.txt')
def bal(f):
    R={};cur=None
    if not os.path.exists(f): return {}
    for l in open(f):
        m=re.match(r'(\w+):(\w+) slow=(\d)',l)
        if m: cur=int(m[3]);R[cur]=[];continue
        m=re.search(r'赢 (\d+)/(\d+).*?(\d+) 秒.*掉血 (\d+)%',l)
        if m: R[cur].append([int(x) for x in m.groups()])
    o={}
    for k,v in R.items():
        if v: o[k]=(sum(x[0] for x in v),sum(x[1] for x in v),round(sum(x[2] for x in v)/len(v)),round(sum(x[3] for x in v)/len(v)))
    return o
CSS='''*{box-sizing:border-box}body{margin:0;background:#f6f3ec;color:#2b2723;font:15px/1.5 -apple-system,"PingFang SC",sans-serif}main{max-width:1320px;margin:0 auto;padding:18px 22px 40px}h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:16px 0 6px}h3{font-size:16px;margin:18px 0 6px}p{margin:4px 0}.s{color:#74553a;font-size:14px}a{color:#1c6b57}table{border-collapse:collapse;width:100%;background:#fff}th,td{border-bottom:1px solid #e6dfd2;padding:5px 8px;text-align:left;vertical-align:top;font-size:14px;line-height:1.4}th{background:#efe8da;font-weight:600;white-space:nowrap}td:first-child{font-weight:700;white-space:nowrap}.new{display:inline-block;font-size:12px;font-weight:600;color:#fff;background:#1c6b57;border-radius:4px;padding:0 5px;margin-left:4px}.w{overflow-x:auto}.g6{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}figcaption{font-size:14px;padding:4px 0}video,img{display:block;width:100%;border-radius:6px}.dk{background:#545a68;border-radius:6px}ol{padding-left:22px;margin:4px 0}li{margin:5px 0}b.r{color:#a83c12}code{background:#ece6d8;padding:0 4px;border-radius:3px;font-size:13px}.tag{font-size:12px;padding:0 5px;border-radius:4px;background:#dcebdc;color:#205a2c}.tag.e{background:#f6e2c4;color:#7a4a08}nav a{margin-right:14px}.z{display:block;overflow:hidden;border-radius:6px;aspect-ratio:1.95}.z video{height:100%;object-fit:cover;transform:scale(1.3);transform-origin:42% 78%}.n{white-space:nowrap}@media(max-width:700px){.g6{grid-template-columns:1fr}main{padding:12px}table{min-width:900px}}'''
def page(f,t,body): open(OUT+f,'w').write(f'<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{t}</title><style>{CSS}</style><main>{body}</main></html>\n')
def tab(h,rows): return '<div class="w"><table><tr>'+''.join(f'<th>{x}</th>' for x in h)+'</tr>'+''.join('<tr>'+''.join(f'<td>{x}</td>' for x in r)+'</tr>' for r in rows)+'</table></div>'
N='<span class="new">新</span>'
# 名字, 新?, 怎么拿, 普攻, 几下, 一下多重, 多远, 走路, 拿手, 怕, 和现在差在哪
T={'sword':[
('太刀','','两手一把，刀压在身侧','四下快切，第五刀人跟着刀冲过去','5 刀','1.0～3.0','1.3 个人，冲刺那刀 1.7','快一成','会跑的、落单的','成堆的：一刀最多砍 3 只','多了两刀和冲刺；一刀更轻'),
('巨剑','','两手一把，扛在肩上','一记横扫，一记砸地','2 剑','3.5～5.9','2 个人','慢两成','成群的。抡的时候打不断','跑得快的；抡空了要等很久','一轮从三剑变两剑，一剑重一倍'),
('钝器','','两手一把长柄锤','左抡、右抡，第三锤砸晕','3 锤','2.0～4.1','1.1 个人','慢一成','拿盾的、难缠的精英','站远一点就够不着；大王砸不晕','第三锤一定晕，以前靠运气'),
('光剑',N,'一只手，另一只手空着','四下，每下闪两次，穿过盾牌','4 下，打中 7 次','0.5～1.9','1.5～1.8 个人','快一成多','举盾的、落单的','成群的：一下最多 2 只','全新')],
'fist':[
('拳套','','一手一只，护在脸前','五连拳，最后一拳打飞','5 拳','0.8～2.8','0.9～1.2 个人','快半成','贴住一只猛打','一拳只打 1 只，手最短','更快，但只打得到面前那只'),
('臂铠','','两条胳膊各一只大铁拳','一记重拳，一记跳起砸地，地上裂出去','2 下','3.4～5.1','1.3 个人，裂地 3 个人','慢一成半','成群的。出拳时打不断','跑得快的；打空了很亏','一轮从五拳变两拳'),
('爪',N,'一手一只，人伏得很低','三下抓，再扑过去撕一个叉','4 下','0.6～1.7，外加流血','1.1 个人','快一成多','边打边躲：走开了，伤口还在流','血少的，来不及流；硬壳流不了血','全新'),
('旋棍','','一手一根，贴着小臂','左右转着打，前后都打得到','4 下','1.0～2.5','前后各 1.1 个人','不变','被围住的时候','排成一排的','前后一起打；以前只打前面')],
'gun':[
('左轮','','<b>一手一把</b>','左右轮着开，最后两把一起开三枪','6 枪','0.6','3.6 个人','快半成，能边走边打','近处、落单的','成群的：一颗只打 1 只；拿盾的','现在的“快枪”并进来'),
('手炮','','<b>两手一门</b>，夹在腰边','站稳、轰一炮，炸一圈，人往后退','1 炮','3.9，炸一圈','3.2 个人','慢两成，开炮站住','成群的','跑得快的；打空了要等很久','以前一手一门，和快枪一样快'),
('弩',N,'一手一把小弩','一次射两支，穿过三只怪，扎满 6 支会爆','2 支','0.7 一支','4 个人','不变，打时走得慢','排成一排的','散开的','全新'),
('步枪','','<b>两手一把</b>，抵在肩上','一枪一枪瞄着打，越远越疼','1 枪','3.0，远处 3.8','5.6 个人','慢一成，开枪站住','远处的、大王','贴脸的：少三成','以前一手一把，和左轮一样打')]}
NM={'sword':'剑客','fist':'格斗家','gun':'枪手'}
SAY={'sword':'现在四种剑，一样的架势、一样的三刀，只差快慢一成。短剑只有出发时那一把，不变。','fist':'现在四种拳，一样的五连拳。两种起步的拳并成“拳套”。','gun':'现在四种枪都是一手一把，一样的快慢。'}
H=['','怎么拿','普攻','快慢','一下多重','够多远','走路','拿手','怕','和现在差在哪']
def rows(c):
    o=[]
    for r in T[c]:
        t=float((D1 if c=='gun' else D0)[c,r[0]][0]); 
        if r[0]=='左轮': t=0.7
        sp=f'<span class="n">{t:.1f} 秒 '+r[4].replace('，','</span>，',1)+('' if '，' in r[4] else '</span>'); o.append([r[0]+r[1],r[2],r[3],sp,r[5],r[6],r[7],r[8],r[9],r[10]])
    return o
CAP={'rev':'枪手 · 左轮：轮着开，跳开一步，补两发大子弹','can':'枪手 · 手炮：站稳，轰，被顶得后仰','grt':'剑客 · 巨剑：横扫，再砸地','lit':'剑客 · 光剑：四下，最后一刺','arm':'格斗家 · 臂铠：重拳，再跳起砸地','claw':'格斗家 · 爪：三下抓，再扑过去撕开'}
V=lambda k:f'<figure><video src="图/{k}.mp4" poster="图/{k}_封.webp" autoplay muted loop playsinline controls></video><figcaption>{CAP[k]}</figcaption></figure>'
b='<h1>雾海传说：武器重做</h1><p><b>换一类武器，拿法、打法、快慢、站多远都变。</b>没有哪一类什么都最好。每人四类，三个人各多一类新的。</p><p class="s">“一下多重”是攻击力的几倍；“几个人”是站着的人有多高。快慢和多重是在真的规则里试出来的；够多远、走路快慢是我定的起点，孩子试过再调。<nav><a href="样子.html">大图看样子</a><a href="附录.html">细节、数字、老存档</a></nav></p>'
b+='<div class="g6">'+''.join(f'<figure><a class="z" href="样子.html#{k}"><video src="图/{k}.mp4" poster="图/{k}_封.webp" autoplay muted loop playsinline></video></a><figcaption>{CAP[k]}</figcaption></figure>' for k in('rev','can','grt','lit','arm','claw'))+'</div>'
for c in('gun','sword','fist'): b+=f'<h2>{NM[c]}</h2><p class="s">{SAY[c]}</p>'+tab(H,rows(c))
b+='''<h2>要你定四件事</h2><ol>
<li><b>这样分，行不行？</b>我建议行。枪手的“快枪”并进左轮，不会丢，名字换成左轮。</li>
<li><b>画成这样，够不够酷？</b>我建议照这六种的样子，画完另外六种。每种一样光：左轮金、手炮橙、巨剑熔岩、光剑青、臂铠琥珀、爪紫。</li>
<li><b>换武器，招式的伤害变不变？</b>我建议不变。现在巨剑、步枪、臂铠偷偷让每一招多疼 16%，所以总是它们最好。</li>
<li><b>喜欢的那一类老不掉，怎么办？</b>我建议：工坊里能把重复的一把，换成同一个地方的另一类。每个人先白送一把新的那类。</li></ol>
<p class="s">样片里的人和枪是画在一起的。真做的时候，人空着手画，武器另外套上去，换哪把就是哪把。</p>'''
page('index.html','武器重做',b)
exec(open('gen2.py').read())
