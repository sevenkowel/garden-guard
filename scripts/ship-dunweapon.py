# 雾海传说的十二种武器（12-31 主人看过点头）：python3 scripts/ship-dunweapon.py [哪几种，如 kat can claw]（三种约 3 秒；不写就全部，约 10 秒）
#   原料 public/_mock/武器重做/成品/（不进仓库，由 scripts/weapon/导出.py 收成一份）
#   → sprites/dun/wk_<种类>.webp  这一种的人（站、跑、跳、挨打、普攻的整张姿势）、盖在武器上的手指、普攻的光，拼成一张；wk_<种类>_s.webp 旧手机用的小一号
#   → sprites/dun/wd_<地方>_<种类>.webp 手里的武器，一把一张，只下手里那把；iw_<职业>.webp 图标（6 列，格子顺序见 items.js 的 wpIc）；fw_<职业>_<格>.webp 铁匠铺用的大图标
#   → public/js/dun/wk-art.js（自动生成，别手改）。换了图要换文件名（同名的手机不会重下）
import json, sys, os; from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageFilter
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品'; O = R / 'public/sprites/dun'; P = 6
KS = {'kat': ('sword', 'katana'), 'mac': ('sword', 'mace'), 'grt': ('sword', 'great'), 'lit': ('sword', 'beam'), 'glv': ('fist', 'glove'), 'arm': ('fist', 'arm'), 'claw': ('fist', 'claw'), 'claw2': ('fist', 'claw'), 'ton': ('fist', 'tonfa'), 'ton2': ('fist', 'tonfa'), 'rev': ('gun', 'revolver'), 'can': ('gun', 'cannon'), 'xbo': ('gun', 'bow'), 'rfl': ('gun', 'rifle')}
ROW = {'sword': ['katana', 'great', 'mace', 'beam'], 'fist': ['glove', 'arm', 'tonfa', 'claw'], 'gun': ['revolver', 'rifle', 'cannon', 'bow']}  # 图标一种一段，前三段的先后和以前一样
K1 = {'sword': 0.17902796522879116, 'fist': 0.17319840170377518, 'gun': 0.18085791716452324}  # 零件小人一个像素多大（rig.js 的 k，站直 118）
# 剑客普攻是整张重画的，画里的剑和原来手里那把宽窄、长短对不上：站着、跑着手里拿的按画里的来 (长几倍, 宽几倍)。光剑的在 ship-dunlit.py 的 FIT。别的款式重画完也要在这里各配一行
FIT = {'b_katana': (.92, .56), 'b_great': (.9, .8), 'b_mace': (.8, .8)}
TURN = {'claw_s0': {'n': -40}, 'claw_s1': {'n': -47}, 'claw_s2': {'n': -50}, 'claw_a0': {'n': -36, 'f': 84}, 'claw_b5': {'n': -28}, 'claw_s5': {'f': 148}}  # 手腕折得太狠的几张：爪子朝哪边顺着小臂一些（01-01）
Q = 118 / 400  # 整张姿势一个像素多大
# 只出还在用的格子（01-01 剑客、格斗家的普攻换成新画的以后）：剑客的站、跑、跳、普攻在 kt_*（scripts/kat/），拳套、臂铠整个人在 wu_*（ship-dunworn2.py），手爪、旋棍站直的在 wk_claw2、wk_ton2
# 这里剩下冲刺、上挑、起身、倒地和几样光。要多用一格，先写进来再重跑；没写进来的种类全出
USE = {'kat': ('a0 a1 a2 a3 c1 c2 c3 c4 c5 s5', ''), 'mac': ('a1 a2 a4 a5 b0 b1 b2 b3 b5 s5', '4'), 'grt': ('a1 a2 a3 a4 a5 b1 b3 b4 b5 s5', ''), 'lit': ('a0 a1 a2 a5 b1 b2 b3 b4 b5 s5', ''), 'glv': ('', '0234'), 'arm': ('', '01234567'), 'claw': ('a3 b1 b2 s1 s2 s3 s4 s5', '012345'), 'ton': ('b1 b2 s1 s2 s3 s4 s5 r0 r1 r2 r3 r4 r5', '012345')}
NOHAND = {'glv', 'arm', 'claw', 'claw2'}  # 套在手上的，没有盖在外面的手指
sys.path.insert(0, str(R / 'scripts/weapon')); import 左轮握法 as RV, 长枪握法 as LG  # 四种枪的手过一遍它们：虎口顶住枪身、食指进扳机圈
import 剑手指 as SW  # 剑客四种的手只留手，不带衣服
r1 = lambda v: round(v, 1)
def clean(im):
    # 几乎看不见的脏点全抹成透明：强化光是照着整把武器往外描的，边上有脏点就会描出一圈淡淡的直边
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 10 else v)); return im
def save(a):
    im, p, q = a; im.save(p, quality=q, alpha_quality=100, method=4); return p.name, p.stat().st_size // 1024
def cut(im, a=6):
    b = im.getchannel('A').point(lambda v: 255 if v > a else 0).getbbox(); return b
def big(p):
    r = Image.open(p).convert('RGBA').rotate(45, expand=True, resample=Image.BICUBIC); r = r.crop(cut(r, 60)); f = 224 / max(r.size); r = r.resize((round(r.width * f), round(r.height * f)), Image.LANCZOS)
    b = Image.new('RGBA', (240, 240)); b.paste(r, ((240 - r.width) // 2, (240 - r.height) // 2)); a = b.getchannel('A').filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8)); o = Image.new('RGBA', b.size, (18, 20, 30, 255)); o.putalpha(a); o.alpha_composite(b); return clean(o)
def pack(l, W=2048):
    l = sorted(l, key=lambda t: -t[1].height); x = y = h = 0; pos = {}
    for n, im in l:
        if x + im.width + 2 > W: x = 0; y += h + 2; h = 0
        pos[n] = (x, y); x += im.width + 2; h = max(h, im.height)
    H = y + h; assert H <= 4096, H; out = Image.new('RGBA', (W, H))
    for n, im in l: out.paste(im, pos[n])
    return out.crop((0, 0, max(pos[n][0] + im.width for n, im in l), H)), pos
def main():
    HEAD = json.loads((R / 'scripts/weapon/头.json').read_text()); JOB = []; want = [a for a in sys.argv[1:] if a in KS] or list(KS); D = json.loads((A / '数据.json').read_text())['种类']; G = json.loads((A / '握点.json').read_text()); f = R / 'public/js/dun/wk-art.js'
    old = json.loads(f.read_text().split('/*D*/')[1]) if f.exists() else {'kind': {}, 'held': {}}
    for k in want:
        cls, suf = KS[k]; gun = cls == 'gun'; ps = {} if gun else D[k]['姿势']; l = []; M = {}  # 枪手四种的人是零件小人（rev-pose.js、big-pose.js），只出手里的枪和图标，不出 wk_<种类>
        hand = RV.hand(Image.open(A / '手/rev_b1.webp').convert('RGBA'), D['rev']['姿势']['b1']['n']) if k in ('rev', 'can') else None; fix = RV if k == 'rev' else LG
        def long(n):  # 步枪、弩：盖在枪上的手重新抠
            b = Image.open(A / f'人/{k}_{n}.webp').convert('RGBA'); f = A / f'手/{k}_{n}.webp'; q = {**ps[n], 'size': b.size}; return LG.hands(k, n, b, Image.open(f).convert('RGBA') if f.exists() else Image.new('RGBA', b.size), q, long), q
        for n, p in ps.items():
            if k in USE and n not in USE[k][0].split(): continue
            im = Image.open(A / f'人/{k}_{n}.webp').convert('RGBA'); size0 = im.size
            if hand: im = fix.body(n, im, p); p = fix.move(n, p)
            b = cut(im); l.append((n, im.crop(b))); M[n] = {'p': [b[0], b[1], b[2] - b[0], b[3] - b[1]], 'o': [r1(p['脚']), p['h']], **({'e': HEAD[k][n]} if n in HEAD.get(k, {}) else {}), **{q: p[q] for q in 'nf' if q in p}}
            for q, v in TURN.get(f'{k}_{n}', {}).items(): M[n][q] = [*M[n][q][:2], v]
            if p.get('z'): M[n]['z'] = [p['z'].get('n', 1), p['z'].get('f', -1)]
            hf = A / f'手/{k}_{n}.webp'
            if k not in NOHAND and (hf.exists() or hand):
                hm = RV.hands(hand, size0, p) if hand else long(n)[0] if k in ('rfl', 'xbo') else Image.open(hf).convert('RGBA'); hm = SW.hands(hm, p, SW.worn(k, n))[0] if k in ('kat', 'grt', 'mac', 'lit') else hm; hb = cut(hm); q0 = RV.PAD if hand else 0
                if hb and (hb[2] - hb[0]) * (hb[3] - hb[1]) > 30: l.append((f'H{n}', hm.crop(hb))); M[n]['h'] = [hb[0] - q0, hb[1] - q0, hb[2] - hb[0], hb[3] - hb[1]]
        nf = 0 if gun else len(list((A / '效果').glob(f'{k}_?.webp')))  # 一般六样光，臂铠多两样（横扫的弧）
        for i in range(nf):
            if k in USE and str(i) not in USE[k][1]: continue
            e = Image.open(A / f'效果/{k}_{i}.webp').convert('RGBA'); l.append((f'F{i}', e))
        im, pos = pack(l) if l else (None, {}); size = dict(l)
        for n, m in M.items(): m['p'] = [*pos[n], *m['p'][2:], *m['p'][:2]]; m.update({'h': [*pos[f'H{n}'], *m['h'][2:], *m['h'][:2]]} if 'h' in m else {})
        if not gun: JOB += [(im, O / f'wk_{k}.webp', 84), (im.resize((im.width // 2, im.height // 2), Image.LANCZOS), O / f'wk_{k}_s.webp', 84)]
        if not gun: old['kind'][k] = {'p': M, 'fx': [[*pos[f'F{i}'], *size[f'F{i}'].size] if f'F{i}' in pos else 0 for i in range(nf)], 'px': D[k]['每次打中的机会乘几']}
        if k in ('claw2', 'ton2'): continue  # 手爪站直打的新姿势：只有人，爪子、棍子还是那六款
        s = Q * .6667 / K1[cls]
        for t in ['a', *'bfswiz']:
            key = f'{t}_{suf}'
            if key not in G or (suf == 'beam' and key in old['held']): continue  # 光剑手里那把由 ship-dunlit.py 出，别拿老样子盖回去
            g = G[key]; im1 = Image.open(A / f'手里/wh_{key}.webp').convert('RGBA'); assert im1.width == g['w'] + P * 2, (key, im1.width, g['w'])
            if hand: im1, g = RV.gun(im1, g, 22 if t == 'i' or k == 'can' else 16)
            if g.get('cells'):  # 手爪：手和护圈一起画的，竖着四格（近手、远手、只有近手的手、只有远手的手），scripts/weapon/手爪.py 切的；最后一个数是一格多高
                src = Image.open(A / f'手里/whh_{key}.webp').convert('RGBA'); H0 = src.height // 4; w, h = round(g['w'] * s), round(g['h'] * s); c = Image.new('RGBA', (w + P * 2, (h + P * 2) * 4))
                for j in range(4): c.paste(src.crop((P, H0 * j + P, src.width - P, H0 * (j + 1) - P)).resize((w, h), Image.LANCZOS), (P, P + (h + P * 2) * j))
                JOB.append((clean(c), O / f'wd_{key}.webp', 90)); gy = r1(g['gy'] * s); old['held'][key] = [P, P, w, h, r1(g['gx'] * s), gy, r1(w - 1.2), gy, r1(w * .5), gy, r1(g['ty'] * s), h + P * 2]; continue
            fx, fy = FIT.get(key, (1, 1)); s1, s = s, s * fx; sy = s1 * fy; body = im1.crop((P, P, im1.width - P, im1.height - P)); w, h = round(g['w'] * s), round(g['h'] * sy); c = Image.new('RGBA', (w + P * 2, h + P * 2)); c.paste(body.resize((w, h), Image.LANCZOS), (P, P)); JOB.append((clean(c), O / f'wd_{key}.webp', 90))
            old['held'][key] = [P, P, w, h, r1(g['gx'] * s), r1(g['gy'] * sy), r1(w - 1.2), r1(g['gy'] * sy), r1(w * .5), r1(g['gy'] * sy), r1(g['ty'] * sy)]; s = s1
    for cls, row in ROW.items():
        if not any(KS[k][0] == cls for k in want): continue
        im = Image.new('RGBA', (148 * 6, 148 * 5)); l = ([f'a_{row[0]}'] if (A / f'图标/a_{row[0]}.webp').exists() else [None]) + [f'{t}_{s}' for s in row for t in 'bfswiz']
        for i, n in enumerate(l): im.paste(Image.open(A / f'图标/{n}.webp').convert('RGBA'), (i % 6 * 148, i // 6 * 148))
        JOB.append((im, O / f'iw_{cls}.webp', 90))
        for i, n in enumerate(l): JOB.append((big(A / f'大图/{n}.png'), O / f'fw_{cls}_{i}.webp', 84))  # 铁匠铺炉子上的大图标，一律斜 45 度（那边会转平）
    with ProcessPoolExecutor(min(4, os.cpu_count() or 2)) as ex:
        for n, kb in ex.map(save, JOB): print(n, kb, 'KB') if n[:2] not in ('wd', 'fw') else None
    f.write_text('// 自动生成（scripts/ship-dunweapon.py），别手改。kind：每种的姿势 p[图里的 x y 宽 高, 左上角离原图左上多远] o[脚在哪儿, 脚底多高] n f 近手远手[x, y, 角度] h 盖在武器上的手指 e 头的正中（scripts/weapon/头.py 量的）；fx 几样光（0 是不用的）；px 每次打中的机会乘几。held：手里的武器，写法同 gear-art.js，最后一个数是枪口（刀尖）多高\nconst D = /*D*/' + json.dumps(old, separators=(',', ':')) + '/*D*/; export const WKA = D.kind; export const HELD = D.held;\n', encoding='utf8')
if __name__ == '__main__': main()
