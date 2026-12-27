#!/usr/bin/env python3
"""用豆包 CLI 按出图提示词文档批量出图（2026-12-13）

  python3 scripts/doubao-art.py list                     # 列出全部任务和分组、哪些已经出了
  python3 scripts/doubao-art.py run cellar mush          # 出这几组里还没出的
  python3 scripts/doubao-art.py run --only mob_ice_yeti.png --note "more evil" --redo
  python3 scripts/doubao-art.py run --jobs 2 seal fx     # 同时跑 2 张

提示词从 docs/design/2026-12-13-怪物精修出图提示词.md 的表格里拼（规则见文档「二、通用提示词」）。
图存到 art-inbox/2026-12-13-monsters/（不进仓库），日志写在那里的 _log.txt。
豆包 CLI 只在那个文件夹里干活（-C），参考图拷到 _ref/ 给它看。
"""
import json, os, re, shutil, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# --set cannon：口算炮皮肤（docs/design/2026-12-13-口算炮皮肤出图提示词.md，图存 art-inbox/2026-12-13-cannon/）
SET = 'monsters'
if '--set' in sys.argv:
    _i = sys.argv.index('--set'); SET = sys.argv[_i + 1]; del sys.argv[_i:_i + 2]
# --set hero：小园丁武器和套装（docs/design/2026-12-14-小园丁武器和套装出图提示词.md，图存 art-inbox/2026-12-14-hero/）
DOC = os.path.join(ROOT, {'monsters': 'docs/design/2026-12-13-怪物精修出图提示词.md', 'cannon': 'docs/design/2026-12-13-口算炮皮肤出图提示词.md',
                          'hero': 'docs/design/2026-12-14-小园丁武器和套装出图提示词.md'}[SET])
OUT = os.path.join(ROOT, 'art-inbox/2026-12-14-hero' if SET == 'hero' else f'art-inbox/2026-12-13-{SET}')
SP = os.path.join(ROOT, 'public/sprites')

def code_block_after(md, title):
    i = md.index(title)
    m = re.search(r'```\n(.*?)\n```', md[i:], re.S)
    return m.group(1).strip()

def build_cannon():
    md = open(DOC, encoding='utf-8').read()
    head = code_block_after(md, '**画风**'); tail = code_block_after(md, '**结尾**')
    tasks = []
    for line in md.splitlines():
        m = re.match(r'\|\s*`(cskin_(\w+?)_(\w+)\.png)`\s*\|(.*)\|\s*$', line)
        if not m: continue
        f, group, part = m.group(1), m.group(2), m.group(3)
        last = [c.strip() for c in m.group(4).split('|')][-1]
        spec, size = {'base': ('4:3 横图（1024x768），透明背景；顶部正中一个 U 形凹槽托炮管', '1024x768'),
                      'barrel': ('2:1 横图（1024x512），透明背景；炮管水平、炮口朝右，左端是转轴', '1024x512'),
                      'shot': ('1:1（512x512），透明背景', '512x512') if group != 'laser' else ('2:1 横图（1024x512），透明背景，光束横贯整张图', '1024x512'),
                      'boom': ('1:1（1024x1024），透明背景', '1024x1024'),
                      'plane': ('1:1（512x512），透明背景，侧面、机头朝右', '512x512'),
                      'bomb': ('1:1（512x512），透明背景，弹头朝下', '512x512')}[part]
        ref = {'base': 'battle/skill_cannon_base.webp', 'barrel': 'battle/skill_cannon_barrel.webp', 'shot': 'battle/skill_cannon_ball.webp',
               'boom': 'battle/fx_cannon_boom.webp', 'plane': 'battle/skill_cannon_ball.webp', 'bomb': 'battle/skill_cannon_ball.webp'}[part]
        tasks.append({'file': f, 'group': group, 'size': size, 'prompt': f'{head} {last}. {tail}', 'refs': [ref, 'battle/skill_cannon_barrel.webp'] if part != 'barrel' else [ref], 'spec': spec})
    return tasks

HERO_POSES = ['idle', 'windup', 'strike', 'attack', 'skill', 'hurt', 'win', 'cutin']
def build_hero():
    md = open(DOC, encoding='utf-8').read()
    edit = code_block_after(md, '**改图说明'); style = code_block_after(md, '**画风**'); tail = code_block_after(md, '**结尾**')
    rows = lambda: [[c.strip() for c in l.strip().strip('|').split('|')] for l in md.splitlines() if l.startswith('| `')]
    vars_ = []; poses = {}; icons = []
    for c in rows():
        k = re.match(r'`([^`]+)`', c[0]).group(1)
        if len(c) == 5 and c[2] in ('melee', 'shoot', 'magic', 'pour'): vars_.append({'key': k, 'name': c[1], 'kind': c[2], 'desc': c[3], 'icon': c[4]})
        elif len(c) == 6 and k in HERO_POSES: poses[k] = dict(zip(['melee', 'shoot', 'magic', 'pour'], c[2:6]))
        elif k.startswith('eq_weapon_'): icons.append((k, c[1].strip('`')))
    tasks = []
    for f, desc in icons:
        tasks.append({'file': f, 'group': 'icon', 'size': '512x512', 'prompt': f'Game item icon, same style as the reference icons: {desc}. Single object, tilted diagonally, thick dark outline, soft shading, transparent background, no text, no character.',
                      'refs': ['icons/eq_weapon_shovel.webp', 'icons/eq_weapon_can.webp', 'icons/eq_weapon_slingshot.webp'], 'spec': '512x512，透明背景（做不到就纯白），只画这一件物品'})
    for look in ('boy', 'girl'):
        for v in vars_:
            for pose in HERO_POSES:
                pd = poses[pose][v['kind']]
                if pd == 'same': pd = poses[pose]['melee']
                if v['key'].startswith('set_'):
                    what = f"Change the outfit and the weapon: {v['desc']}. Keep the same face, hair and body."
                else:
                    what = f"Replace the shovel with {v['desc']}. The outfit stays exactly the same as the reference (straw hat with a green leaf, light green shirt, green overalls, brown boots)."
                refs = [f'dungeon/hero_{look}_{pose}.webp']
                if not (look == 'boy' and pose == 'idle'): refs.append(f'art-inbox/2026-12-14-hero/hero_boy_{v["key"]}_idle.png')
                ic = v['icon'].strip('`')
                if ic.endswith('_*.webp'): refs += [ic.replace('*', p) for p in ('hat', 'cloth')]
                elif ic.endswith('.webp'): refs.append(ic)
                f = f'hero_{look}_{v["key"]}_{pose}.png'
                cut = pose == 'cutin'
                tasks.append({'file': f, 'group': f'{look}idle' if pose == 'idle' else 'pose', 'size': '1536x1024' if cut else '1024x1024', 'edit': edit,
                              'prompt': f'{style} {what} Pose: {pd}. {tail}',
                              'refs': refs, 'spec': '1536x1024 横图，人物半身特写' if cut else '1024x1024，透明背景（做不到就纯白），人物位置和大小和底图一样'})
    return tasks

def build():
    if SET == 'cannon': return build_cannon()
    if SET == 'hero': return build_hero()
    md = open(DOC, encoding='utf-8').read()
    head = code_block_after(md, '**开头（画风）**')
    body = code_block_after(md, '**怪物都带**')
    tail = code_block_after(md, '**结尾（不要的东西）**')
    ui = code_block_after(md, '### 界面：开头带这一段')
    badge = code_block_after(md, '规格：256 × 256')
    tasks = []
    sec = sub = ''
    for line in md.splitlines():
        if line.startswith('## '): sec = line
        if line.startswith('### '): sub = line
        m = re.match(r'\|\s*`([\w]+\.png)`\s*\|(.*)\|\s*$', line)
        if not m: continue
        f = m.group(1); cols = [c.strip() for c in m.group(2).split('|')]
        last = cols[-1].strip('`')
        refs = []; size = '1024x1024'; prompt = ''
        if f.startswith('mob_'):
            prompt = f'{head} {body} {last}. {tail}'
            refs = ['battle/zombie_normal.webp']
            theme = f.split('_')[1]
            dmap = {'cellar': 'cellar', 'mush': 'mush', 'ice': 'ice', 'lava': 'lava', 'castle': 'castle'}
            if theme in dmap:
                refs += [f'dungeon/{x}' for x in sorted(os.listdir(os.path.join(SP, 'dungeon'))) if x.startswith(f'mob_{theme}_')]
                group = theme
            else:
                bg = {'meadow': 'meadow', 'farm': 'farm', 'volcano': 'volcano', 'orchard': 'orchard', 'beach': 'beach', 'snow': 'snow', 'moon': 'mushroom'}[theme]
                refs.append(f'battle/bg2_{bg}.webp')
                group = 'map'
            spec = '1024x1024，透明背景（做不到就纯白背景），角色四周留 10% 空白，不要文字、不要底板、不要地面'
        elif f.startswith('zcard_'):
            group = 'frame'; size = '768x1024'
            prompt = f'{ui} {last}'
            refs = ['ui/shop_frame_wood.webp', 'ui/panel9.webp']
            spec = '768x1024 竖图，透明背景。四边是框、中间一大块干净纸面没有任何图案；装饰只在四个角，四条边中段均匀（要切九宫格拉伸）'
        elif f.startswith('zseal_'):
            group = 'seal'; size = '512x512'
            prompt = f'{ui} {last}'
            spec = '512x512，透明背景，正面俯视，图上不要任何字母'
        elif f.startswith('zd_'):
            group = 'detail'
            size = '768x1152' if f == 'zd_paper.png' else '512x512'
            prompt = f'{ui} {last}'
            spec = '768x1152（2:3），不透明' if f == 'zd_paper.png' else '512x512，透明背景，界面里只有 20px 左右大，形状要简单粗'
        elif f.startswith('mskill_') or f.startswith('trait_'):
            group = 'skill' if f.startswith('mskill_') else 'trait'; size = '256x256'
            rim = 'purple medallion rim,' if group == 'skill' else 'teal turquoise medallion rim,'
            prompt = f'{ui} {badge} {rim} {last}'
            refs = ['icons/mskill_dash.webp']
            spec = '256x256（做不到就 512x512），透明背景，24px 大小也要认得出'
        elif f.startswith('fx_'):
            group = 'fx'; size = '512x512'
            prompt = f'{ui} {last}'
            refs = ['battle/fx_spore_cloud.webp', 'battle/fx_warn_ring.webp']
            spec = '512x512，透明背景，只画特效本身，不要怪物'
        else:
            continue
        tasks.append({'file': f, 'group': group, 'size': size, 'prompt': prompt, 'refs': refs, 'spec': spec})
    return tasks

LOG_LOCK = threading.Lock()
def log(msg):
    line = time.strftime('%H:%M:%S ') + msg
    print(line, flush=True)
    with LOG_LOCK, open(os.path.join(OUT, '_log.txt'), 'a', encoding='utf-8') as fp: fp.write(line + '\n')

def run_one(t, note='', extra_refs=()):
    os.makedirs(os.path.join(OUT, '_ref'), exist_ok=True)
    refs = []
    for r in list(t['refs']) + list(extra_refs):
        src = r if os.path.isabs(r) else os.path.join(SP, r)
        if r.startswith('art-inbox/'): src = os.path.join(ROOT, r)
        if not os.path.exists(src): continue  # 还没出的（比如男孩站姿）就不带
        name = os.path.basename(src)
        dst = os.path.join(OUT, '_ref', name)
        if not os.path.exists(dst) or r.startswith('art-inbox/'): shutil.copy(src, dst)  # 刚出的图可能重出过，每次重拷
        refs.append(f'_ref/{name}')
    out = os.path.join(OUT, t['file'])
    tmp_mark = time.time()
    if t.get('edit'):
        msg = (f'请改一张游戏美术图片，并把图片文件保存到当前目录，文件名 {t["file"]}（PNG）。规格：{t["spec"]}。'
               + f'参考图在当前目录：{", ".join(refs)}。{t["edit"]}'
               + ('第二张是同一个造型已经画好的站姿，武器和衣服的样子要和它一模一样。' if len(refs) > 1 and 'art-inbox' not in refs[1] and '_idle' in refs[1] else '')
               + f'英文提示词：{t["prompt"]}'
               + (f' 这次要改的地方：{note}' if note else '')
               + ' 完成后只回复保存的文件路径；如果无法生成或无法保存，请直接说明原因。')
    else:
        msg = (f'请生成一张游戏美术图片，并把图片文件保存到当前目录，文件名 {t["file"]}（PNG）。规格：{t["spec"]}。'
               + (f'参考图在当前目录：{", ".join(refs)}（第一张对整体画风，其余是同一套里的其它图，用来统一风格；不要照抄它们的造型）。' if refs else '')
               + f'英文提示词：{t["prompt"]}'
               + (f' 这次要改的地方：{note}' if note else '')
               + ' 不要照搬任何现成游戏、动画的角色或标志。完成后只回复保存的文件路径；如果无法生成或无法保存，请直接说明原因。')
    log(f'开始 {t["file"]}' + (f'（改：{note}）' if note else ''))
    for attempt in range(3):  # 12-14：豆包偶尔一下子全拒（「所选权限模式不可用」），等一分钟再试
        ok = call_doubao(t, msg, out, tmp_mark)
        if ok is not None: return ok
        time.sleep(60)
    return False

def call_doubao(t, msg, out, tmp_mark):
    """成功 True；出错但值得马上再试（几秒就被拒）None；别的失败 False"""
    t0 = time.time()
    try:
        p = subprocess.run(['doubao', '-C', OUT, '--permission-mode', 'always_allow', '-p', msg], capture_output=True, text=True, timeout=900)
        tail = (p.stdout or '').strip().splitlines()[-1:] if p.stdout else []
        err = (p.stderr or '').strip()[-300:]
    except subprocess.TimeoutExpired:
        log(f'超时 {t["file"]}'); return False
    ok = os.path.exists(out) and os.path.getmtime(out) >= tmp_mark - 1
    log(('完成 ' if ok else '失败 ') + t['file'] + f'  回复：{" ".join(tail)[:200]}' + (f'  错误：{err}' if (err and not ok) else ''))
    if not ok and time.time() - t0 < 30: return None
    return ok

def main():
    args = sys.argv[1:]
    tasks = build()
    if not args or args[0] == 'list':
        groups = {}
        for t in tasks: groups.setdefault(t['group'], []).append(t)
        for g, ts in groups.items():
            done = [t for t in ts if os.path.exists(os.path.join(OUT, t['file']))]
            print(f'{g:7s} {len(done)}/{len(ts)}  ' + ' '.join(t['file'][:-4] + ('✓' if t in done else '') for t in ts))
        print('合计', len(tasks))
        return
    if args[0] == 'json':
        print(json.dumps(tasks, ensure_ascii=False, indent=1)); return
    assert args[0] == 'run'
    args = args[1:]
    def opt(name, default=None):
        if name in args:
            i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
        return default
    jobs = int(opt('--jobs', '1')); note = opt('--note', ''); only = opt('--only'); refs = opt('--ref')
    redo = '--redo' in args
    if redo: args.remove('--redo')
    pick = [t for t in tasks if (only and t['file'] in only.split(',')) or (not only and t['group'] in args)]
    if not redo: pick = [t for t in pick if not os.path.exists(os.path.join(OUT, t['file']))]
    extra = refs.split(',') if refs else []
    log(f'这一轮 {len(pick)} 张：' + ' '.join(t['file'] for t in pick))
    with ThreadPoolExecutor(max_workers=jobs) as ex:
        res = list(ex.map(lambda t: run_one(t, note, extra), pick))
    log(f'这一轮结束：成功 {sum(res)} / {len(res)}')

if __name__ == '__main__':
    main()
