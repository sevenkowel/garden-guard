#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只传图给手机开发版试（不部署）：python3 scripts/ship-sprites.py（约 30 秒；加 --dry 只看要传什么，--list 图已经传过、只重写名单，--check 不连服务器查名单有没有漏）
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
def changed():
    """上一个发布版以后改过的同名图（拿发布标签和现在比，不连服务器）。没有标签就去 GitHub 拿一个（只拿目录，不拿图），拿不到返回 None"""
    git = lambda *a: subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True)
    vs = [l.split('refs/tags/')[1] for l in git('ls-remote', '--tags', '--refs', 'origin', 'v*').stdout.splitlines()] or git('tag', '-l', 'v*').stdout.split()
    vs = [v for v in vs if all(x.isdigit() for x in v[1:].split('.'))]
    if not vs: return None, ''
    v = max(vs, key=lambda x: [int(n) for n in x[1:].split('.')])
    if git('rev-parse', '-q', '--verify', f'refs/tags/{v}').returncode: git('fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', f'refs/tags/{v}:refs/tags/{v}')
    r = git('-c', 'core.quotepath=off', 'diff', '--name-only', '--no-renames', '--diff-filter=M', v, '--', 'public/sprites')
    return (None if r.returncode else {l[len('public/sprites/'):] for l in r.stdout.splitlines()}), v
def listed():
    import re
    s = open(ROOT + '/miniprogram/next-list.js', encoding='utf8').read()
    return {f'{d}/{n}' + ('' if '.' in n else '.webp') for d, v in re.findall(r"'([^']+)': '([^']+)'", s) for n in v.split()}
if '--check' in sys.argv:  # 名单漏了新图就报（在 check.sh 里，不连服务器）：漏了的话手机开发版拿到的还是旧图
    ch, v = changed(); L = listed()
    if ch is None: print('- 跳过：拿不到上一个发布版的标签'); sys.exit()
    if not L and ch:  # 发布前最后一步会清空名单（那时离线缓存版本号也加一了）：只有这时候空着才对
        no = lambda t: int(t.split('garden-guard-v')[1].split("'")[0])
        old = subprocess.run(['git', '-C', ROOT, 'show', f'{v}:public/sw.js'], capture_output=True, text=True).stdout
        if old and no(open(ROOT + '/public/sw.js', encoding='utf8').read()) > no(old): print(f'✓ 名单清空了，准备发布（{v} 以后换过 {len(ch)} 张同名图，发布时一起上）'); sys.exit()
    lost = sorted(ch - L); gone = sorted(f for f in L if not os.path.isfile(SP + f))
    for f in lost: print(f'✗ {f}：{v} 以后换过图，名单里没有，手机开发版看到的还是旧的')
    for f in gone: print(f'✗ {f}：名单里有，仓库里没有这张图')
    if lost or gone: print('  修法：python3 scripts/ship-sprites.py（传图，顺手重写名单）；图已经传过、只是名单漏了，用 --list'); sys.exit(1)
    print(f'✓ {v} 以后换过的 {len(ch)} 张同名图都在名单里（名单一共 {len(L)} 张）'); sys.exit()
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
if '--list' in sys.argv:  # 只重写名单，一张都不传：先逐张核对 _next 里的和仓库里的一样，有缺的、不一样的就停下
    md = lambda t: {l[34:]: l[:32] for l in t.splitlines()}
    q = subprocess.run(['ssh', '-o', 'BatchMode=yes', H, f'cd {R}_next && xargs -d "\\n" md5sum 2>/dev/null'], input='\n'.join(cover), capture_output=True, text=True).stdout; got = md(q)
    bad = [f"{'没有' if f not in got else '不一样'} {f}" for f in cover if got.get(f) != hashlib.md5(open(SP + f, 'rb').read()).hexdigest()]
    if bad: sys.exit('✗ 名单没动，_next 里这些对不上：\n' + '\n'.join(bad))
    L = listed(); write(cover); print(f'✓ {len(cover)} 张逐张核对过，都和仓库一样；名单从 {len(L)} 张改成 {len(cover)} 张'); print('  多了：', *sorted(set(cover) - L)); print('  少了：', *sorted(L - set(cover))); sys.exit()
def send(files, dst, SP=SP):
    if not files: return
    for f in files: os.chmod(SP + f, 0o644); os.chmod(os.path.dirname(SP + f), 0o755)
    with tempfile.NamedTemporaryFile('w', suffix='.txt') as t:
        t.write('\n'.join(files) + '\n'); t.flush(); subprocess.run(['rsync', '-rtcpz', '--files-from', t.name, SP, H + ':' + dst], check=True)
    want = '\n'.join(f"{hashlib.md5(open(SP + f, 'rb').read()).hexdigest()}  {dst}{f}" for f in files) + '\n'
    r = subprocess.run(['ssh', '-o', 'BatchMode=yes', H, 'md5sum --check --quiet -'], input=want, capture_output=True, text=True); print('✓' if r.returncode == 0 else '✗', dst, len(files), '张', r.stdout[-300:], r.stderr[-200:])
    if r.returncode: sys.exit(1)
send(au, RA, A); send(new, R); send(cover, R + '_next/'); write(cover)
