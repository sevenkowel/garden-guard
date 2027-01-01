#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""发布前最后一步：这一版会用到的图、声音、视频、字体，逐个和服务器对（约 10 秒，只读，不传也不删）：python3 scripts/check-online.py [--gone]
· 缺一个就报 ✗，先补传（python3 scripts/ship-sprites.py）再发布；内容对不上的同名文件只列出来，发布时会一起换
· --gone 列出发布时会从服务器清掉的文件：里面要是有别组先传好、还没合并的图，先别发"""
import hashlib, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = '/opt/garden-guard/public/'
EXT = {'.webp', '.png', '.jpg', '.jpeg', '.svg', '.mp3', '.m4a', '.wav', '.mp4', '.woff2', '.ttf', '.wasm', '.task'}
# 仓库里留着、但游戏从来不读的：不算缺。换掉的旧配音写在这里，写之前先查清代码里播的是哪一版
UNUSED = {f'sprites/voice/line/b_houqing_{k}b.mp3' for k in ('in0', 'in1', 'half0', 'half1')}  # 黄符大王「小声说」那一版，主人选的是带 c 的
def host():
    h = os.environ.get('GG_HOST', '').strip(); p = ROOT + '/deploy/.host'
    if not h and os.path.isfile(p): h = next((l.strip() for l in open(p, encoding='utf8') if l.strip() and not l.lstrip().startswith('#')), '')
    if not h: sys.exit('✗ 不知道服务器地址：见 scripts/ship-sprites.py 开头的说明')
    return h
def here():
    out = subprocess.run(['git', '-C', ROOT, '-c', 'core.quotepath=off', 'ls-files', 'public'], capture_output=True, text=True, check=True).stdout.splitlines()
    return {f[7:]: os.path.getsize(f'{ROOT}/{f}') for f in out if os.path.splitext(f)[1].lower() in EXT and not f.startswith('public/_mock/')}
def there():
    r = subprocess.run(['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', host(), f"cd {R} && find . -type f -printf '%s %P\\n'"], capture_output=True, text=True)
    if r.returncode: sys.exit('✗ 连不上服务器，没法对')   # 不把报错原样打出来：里面有服务器地址
    return {p: int(n) for n, p in (l.split(' ', 1) for l in r.stdout.splitlines() if ' ' in l) if os.path.splitext(p)[1].lower() in EXT}
def same_size():
    """上个发布版以后换过、大小又正好一样的：逐个比内容"""
    git = lambda *a: subprocess.run(['git', '-C', ROOT, '-c', 'core.quotepath=off', *a], capture_output=True, text=True)
    vs = [v for v in git('tag', '-l', 'v*').stdout.split() if all(x.isdigit() for x in v[1:].split('.'))]
    if not vs: sys.exit('✗ 没有发布版的标签，先 git fetch --tags')
    l = [f[7:] for f in git('diff', '--name-only', '--no-renames', '--diff-filter=M', max(vs, key=lambda v: [int(x) for x in v[1:].split('.')]), '--', 'public').stdout.splitlines()]
    l = [f for f in l if f in A and A[f] == B.get(f)]
    if not l: return []
    r = subprocess.run(['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', host(), f"cd {R} && xargs -d '\\n' sha1sum --"], input='\n'.join(l), capture_output=True, text=True)
    if r.returncode: sys.exit('✗ 服务器上比内容没成，没法对')
    H = {x[42:]: x[:40] for x in r.stdout.splitlines()}
    return [f for f in l if H.get(f) != hashlib.sha1(open(f'{ROOT}/public/{f}', 'rb').read()).hexdigest()]
A, B = here(), there()
if len(A) < 1000 or len(B) < 1000: sys.exit(f'✗ 数目不对（仓库 {len(A)}，服务器 {len(B)}），没法对')
miss = sorted(f for f in A if f not in B and f not in UNUSED); diff = sorted(f for f in A if f in B and A[f] != B[f]); diff += same_size(); gone = sorted(f for f in B if f not in A and not f.startswith('_mock/'))
print(f'这一版用到 {len(A)} 个，服务器上有 {len(A) - sum(f not in B for f in A)} 个')
if diff: print(f'- 同名、内容不一样 {len(diff)} 个，发布时一起换：' + '、'.join(diff[:20]))
print(f'- 发布时会清掉 {len(gone)} 个' + ('：\n' + '\n'.join(gone) if '--gone' in sys.argv else '（--gone 看名单）'))
if miss: print(f'✗ 服务器上缺 {len(miss)} 个：\n' + '\n'.join(miss[:60])); sys.exit(1)
print('✓ 一个都不缺')
