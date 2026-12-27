#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只传图给手机开发版试（不部署）：python3 scripts/ship-sprites.py（约 30 秒；加 --dry 只看要传什么）
· 线上没有的新图 → 直接传到 public/sprites/（线上的代码用不到，不影响孩子）
· 会盖掉线上同名图的 → 传到 public/sprites/_next/，名单写进 miniprogram/next-list.js，只有手机开发版去那里拿；体验版和网页版照旧用原来的图
正式部署（deploy/upload.sh）会把 _next 整个清掉，部署前先跑一次 python3 scripts/ship-sprites.py --clear 把名单清空。"""
import hashlib, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = ROOT + '/public/sprites/'; R = '/opt/garden-guard/public/sprites/'
def host():
    """服务器地址不写在仓库里：读环境变量 GG_HOST，没有就读 deploy/.host（一行：ubuntu@服务器IP，这个文件不进仓库）"""
    h = os.environ.get('GG_HOST', '').strip()
    if not h and os.path.isfile(ROOT + '/deploy/.host'): h = next((l.strip() for l in open(ROOT + '/deploy/.host', encoding='utf8') if l.strip() and not l.lstrip().startswith('#')), '')
    if not h: sys.exit("✗ 不知道服务器地址。在 deploy 文件夹里建一个叫 .host 的文件，里面只写一行：ubuntu@服务器IP（把「服务器IP」换成真的；这个文件不会进仓库）")
    return h
def write(names):
    by = {}
    for f in sorted(names): d, n = f.rsplit('/', 1); by.setdefault(d, []).append(n[:-5] if n.endswith('.webp') else n)
    body = ',\n'.join(f"  '{d}': '{' '.join(v)}'" for d, v in by.items())
    open(ROOT + '/miniprogram/next-list.js', 'w', encoding='utf8').write("// 自动生成（scripts/ship-sprites.py）：还没发布、和线上同名的新图，手机开发版去 /sprites/_next/ 拿；空的就是没有\nconst L = {" + (f'\n{body},\n' if body else '') + "};\nexport const NEXT = new Set(Object.keys(L).flatMap((d) => L[d].split(' ').map((n) => `${d}/${n}${n.includes('.') ? '' : '.webp'}`)));\n")
if '--clear' in sys.argv: write([]); print('✓ 名单清空了'); sys.exit()
H = host()
out = subprocess.run(['rsync', '-rtcn', '--itemize-changes', '--exclude', '.DS_Store', SP, H + ':' + R], capture_output=True, text=True, errors='surrogateescape', check=True).stdout
new, cover = [], []
for l in out.splitlines():
    a, _, f = l.partition(' '); f = f.strip()
    if len(a) < 4 or a[1] != 'f': continue
    if '+++' in a: new.append(f)
    elif a[2] == 'c' or a[3] == 's': cover.append(f)
A = ROOT + '/public/audio/'; RA = '/opt/garden-guard/public/audio/'  # 小游戏的声音（12-26）：新名字的一起传；和线上同名的不传，换声音要换名字
au = [l.split(' ', 1)[1].strip() for l in subprocess.run(['rsync', '-rtcn', '--itemize-changes', '--exclude', '.DS_Store', A, H + ':' + RA], capture_output=True, text=True, errors='surrogateescape', check=True).stdout.splitlines() if l[1:2] == 'f' and '+++' in l]
print(f'新声音 {len(au)} 段')
print(f'新图 {len(new)} 张，同名换图 {len(cover)} 张（放 _next）')
if '--dry' in sys.argv: sys.exit()
def send(files, dst, SP=SP):
    if not files: return
    for f in files: os.chmod(SP + f, 0o644); os.chmod(os.path.dirname(SP + f), 0o755)
    with tempfile.NamedTemporaryFile('w', suffix='.txt') as t:
        t.write('\n'.join(files) + '\n'); t.flush(); subprocess.run(['rsync', '-rtcpz', '--files-from', t.name, SP, H + ':' + dst], check=True)
    want = '\n'.join(f"{hashlib.md5(open(SP + f, 'rb').read()).hexdigest()}  {dst}{f}" for f in files) + '\n'
    r = subprocess.run(['ssh', '-o', 'BatchMode=yes', H, 'md5sum --check --quiet -'], input=want, capture_output=True, text=True); print('✓' if r.returncode == 0 else '✗', dst, len(files), '张', r.stdout[-300:], r.stderr[-200:])
    if r.returncode: sys.exit(1)
send(au, RA, A); send(new, R); send(cover, R + '_next/'); write(cover)
