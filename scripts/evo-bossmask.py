# -*- coding: utf-8 -*-
# 万象进化：量大王、强力怪每张姿势的身子形状（12×12 小格，盖住一半以上算有），写成 public/js/evo/boss-mask.js。大王盖住主角的脸才变淡，靠它判断（view.js 的 fadeOf）
#   python3 scripts/evo-bossmask.py     约 2 秒。换了大王的图、加了新大王要重跑，再 ./scripts/sync-core.sh
import json, subprocess
from PIL import Image
N = 12
L = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import * as D from './public/js/evo/data.js'; import { PS } from './public/js/evo/pose-art.js'; const o = {}; for (const d of [...Object.values(D.BIG), ...Object.values(D.DUNS).map((q) => q.big)]) if (PS[d.ps]) o[d.ps] = { sh: d.sh || 'evo/ps_' + d.ps, f: PS[d.ps].f }; console.log(JSON.stringify(o))"]))
out = {}
for k, d in L.items():
    im = Image.open(f"public/sprites/{d['sh']}.webp").convert('RGBA').getchannel('A'); m = {}
    for n, q in d['f'].items():
        g = im.crop((q[0], q[1], q[0] + q[2], q[1] + q[3])).resize((N, N), Image.BOX).load()
        m[n] = ''.join('%03x' % sum((1 << x) for x in range(N) if g[x, y] > 127) for y in range(N))
    out[k] = m
open('public/js/evo/boss-mask.js', 'w', encoding='utf8').write(f"// 自动生成（scripts/evo-bossmask.py），别手改：每张姿势的身子形状，{N} 行，一行 3 个十六进制字，第几位是 1 就是那一格有身子\nexport const MASK = {json.dumps(out, separators=(',', ':'))};\n")
print('✓', len(out), '只，', sum(len(m) for m in out.values()), '张')
