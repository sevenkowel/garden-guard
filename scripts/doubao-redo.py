#!/usr/bin/env python3
"""按「重画提示词」文档用豆包 CLI 出图（2026-12-15）

  python3 scripts/doubao-redo.py                       # 出文档里全部还没出的
  python3 scripts/doubao-redo.py hero_girl_set_frost_cutin.png --note "人物再大一点" --redo
  python3 scripts/doubao-redo.py --jobs 2

文档默认 docs/design/2026-12-15-小园丁第二轮重画5张提示词.md（--doc 换）：每张一个「## N. `文件名`」小节，
里面有「规格：」「参考图：」两行和一个英文提示词代码块；文档开头「改图说明」代码块每张都带。
图先存到 art-inbox/2026-12-15-redo/（验收通过再用 doubao-ship.py --set hero 接进游戏），日志 _log.txt。
"""
import os, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
def opt(name, default=None):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default
DOC = os.path.join(ROOT, opt('--doc', 'docs/design/2026-12-15-小园丁第二轮重画5张提示词.md'))
OUT = os.path.join(ROOT, opt('--out', 'art-inbox/2026-12-15-redo'))
NOTE = opt('--note', '')
JOBS = int(opt('--jobs', '2'))
REDO = '--redo' in args
if REDO: args.remove('--redo')


def tasks():
    md = open(DOC, encoding='utf-8').read()
    edit = re.search(r'\*\*改图说明\*\*.*?```\n(.*?)\n```', md, re.S).group(1).strip()
    out = []
    for sec in re.split(r'\n## (?=\d+\. `)', md)[1:]:
        f = re.match(r'\d+\. `([^`]+)`', sec).group(1)
        spec = re.search(r'规格：(.*)', sec).group(1).strip()
        refs = re.findall(r'`([^`]+\.(?:webp|png))`', re.search(r'参考图：(.*)', sec).group(1))
        fix = re.search(r'\*\*要改：\*\*\s*(.*)', sec).group(1).strip()
        prompt = re.search(r'```\n(.*?)\n```', sec, re.S).group(1).strip()
        out.append({'file': f, 'spec': spec, 'refs': refs, 'fix': fix, 'prompt': prompt, 'edit': edit})
    return out


def log(s):
    line = time.strftime('%H:%M:%S ') + s
    print(line, flush=True)
    with open(os.path.join(OUT, '_log.txt'), 'a', encoding='utf-8') as fp: fp.write(line + '\n')


def run(t):
    refdir = os.path.join(OUT, '_ref'); os.makedirs(refdir, exist_ok=True)
    refs = []
    for r in t['refs']:
        src = os.path.join(ROOT, r)
        if not os.path.exists(src): continue
        shutil.copy(src, os.path.join(refdir, os.path.basename(src))); refs.append('_ref/' + os.path.basename(src))
    out = os.path.join(OUT, t['file'])
    msg = (f'请改一张游戏美术图片，并把图片文件保存到当前目录，文件名 {t["file"]}（PNG）。规格：{t["spec"]}。'
           f'参考图在当前目录，按顺序：{", ".join(refs)}。第一张是要改的底图（同一个女孩同一个姿势），第二张是同一造型男孩的站立图（衣服和武器照它画），其余是装备图标。'
           f'{t["edit"]} 要改的问题：{t["fix"]} 英文提示词：{t["prompt"]}'
           + (f' 这次还要改：{NOTE}' if NOTE else '')
           + ' 完成后只回复保存的文件路径；如果无法生成或无法保存，请直接说明原因。')
    log('开始 ' + t['file'] + (f'（改：{NOTE}）' if NOTE else ''))
    for attempt in range(3):
        mark = time.time(); t0 = mark
        try:
            p = subprocess.run(['doubao', '-C', OUT, '--permission-mode', 'always_allow', '-p', msg], capture_output=True, text=True, timeout=900)
            tail = ' '.join((p.stdout or '').strip().splitlines()[-1:])[:200]; err = (p.stderr or '').strip()[-300:]
        except subprocess.TimeoutExpired:
            tail, err = '', '超时'
        ok = os.path.exists(out) and os.path.getmtime(out) >= mark - 1
        log(('完成 ' if ok else '失败 ') + t['file'] + f'  回复：{tail}' + (f'  错误：{err}' if err and not ok else ''))
        if ok: return True
        if 'Too many requests' in err: return False  # 限流就别再试了
        if time.time() - t0 > 30: return False
        time.sleep(60)
    return False


def main():
    os.makedirs(OUT, exist_ok=True)
    ts = tasks()
    names = [a for a in args if a.endswith('.png')]
    if names: ts = [t for t in ts if t['file'] in names]
    if not REDO: ts = [t for t in ts if not os.path.exists(os.path.join(OUT, t['file']))]
    if not ts: print('没有要出的'); return
    with ThreadPoolExecutor(JOBS) as ex: res = list(ex.map(run, ts))
    log(f'这批结束：成功 {sum(res)} / {len(res)}')


if __name__ == '__main__':
    main()
