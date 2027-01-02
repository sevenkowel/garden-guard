# 雾海传说：打完一趟那两页里，格斗家用的几张连手带家伙画好的人。从战斗里定稿的整张图原样裁出来，一个像素都不改，不重画
#   python3 -W ignore scripts/ship-dunstill.py
#   臂铠没打赢：弯下腰（g1）、单膝跪地撑着（g0），六款各两张；旋棍打赢：a0 → a2 → a3 → b5 → 站着（s0）。→ sprites/dun/ss_<名>.webp + public/js/dun/still-art.js（自动生成，别手改）
#   战斗里那几张换了（ship-dunworn2.py、ship-dunweapon.py），这里要跟着重跑；test-dun-weapon.mjs 会比位置对不对得上
#   选人页、背包、技能页站着的人不用这里的图（主人 01-02 看过：整张战斗站姿人变小、往前倾，不如原来的站姿）
import json, subprocess; from pathlib import Path; from PIL import Image
R = Path(__file__).resolve().parents[1]; O = R / 'public/sprites/dun'; J = R / 'public/js/dun'
JS = "const u=(f)=>import('file://'+encodeURI(process.argv[1])+'/'+f);const [{WKA},{STAND}]=await Promise.all(['wk-art.js','stand-art.js'].map(u));const o={ton:['wk_ton2',WKA.ton2.p.s0]};for(const k in STAND)if(k.endsWith('_arm'))for(const n of ['g1','g0'])o[k+'_'+n]=['wu_'+k,STAND[k][n]];for(const n of ['a0','a2','a3','b5'])o['ton_'+n]=['wk_ton2',WKA.ton2.p[n]];process.stdout.write(JSON.stringify(o))"
D = json.loads(subprocess.run(['node', '--input-type=module', '-e', JS, str(J)], check=True, capture_output=True, text=True).stdout); out = {}; n = 0
for k, (src, P) in sorted(D.items()):
    im = Image.open(O / f'{src}.webp').convert('RGBA'); P = dict(P); P.pop('at', None); key = 'q' if 'q' in P else 'p'; a = P[key]; parts = [(key, a)] + ([('h', P['h'])] if P.get('h') else [])
    cv = Image.new('RGBA', (sum(q[2] for _, q in parts) + 2 * len(parts) + 2, max(q[3] for _, q in parts) + 4)); x = 2  # 人和单独盖的那只手并排放，隔 2 像素
    for name, q in parts: cv.paste(im.crop((q[0], q[1], q[0] + q[2], q[1] + q[3])), (x, 2)); P[name] = [x, 2, *q[2:]]; x += q[2] + 2
    f = O / f'ss_{k}.webp'; cv.save(f, 'WEBP', quality=92, alpha_quality=100, method=4); n += f.stat().st_size; out[k] = P
(J / 'still-art.js').write_text('// 自动生成（scripts/ship-dunstill.py），别手改。站着那一格在 ss_<名>.webp 里的位置；写法同 stand-art.js、kat-art.js\nexport const STILL = ' + json.dumps(out, separators=(',', ':')) + ';\n'); print(len(out), '张', round(n / 1024), 'KB')
