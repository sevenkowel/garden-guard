// 后台用的孩子头像（2027-01-02，TAI-131）：把每株植物现在的样子缩成 96 像素的小图，放进 admin/public/av/，名单写进 admin/public/faces.js
//   node scripts/admin-faces.mjs     约 5 秒。加了新植物、换了植物的图就重跑一遍；没重跑也不会坏，那个孩子的头像先写一个字
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const nop = () => {};
Object.assign(globalThis, { window: globalThis, location: { search: '', href: '' }, addEventListener: nop, matchMedia: () => ({ matches: false, addEventListener: nop }), localStorage: { getItem: () => null, setItem: nop }, document: { createElement: () => ({ getContext: () => null, style: {} }), addEventListener: nop, documentElement: { style: {}, classList: { toggle: nop, add: nop, remove: nop } }, querySelector: () => null } });
const { plantImgUrl } = await import('../public/js/art.js'); const { PLANTS } = await import('../public/js/data.js');
const list = Object.keys(PLANTS).filter((k) => /^\w{1,30}$/.test(k)).map((k) => [k, path.join(ROOT, 'public', plantImgUrl(k) || '-')]).filter(([, f]) => fs.existsSync(f));
const out = path.join(ROOT, 'admin/public/av'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const PY = `import sys,json
from PIL import Image
for k,f in json.load(sys.stdin):
    im=Image.open(f).convert('RGBA'); im=im.crop(im.getchannel('A').point(lambda a:255 if a>24 else 0).getbbox()); s=max(im.size); o=Image.new('RGBA',(s,s)); o.paste(im,((s-im.width)//2,(s-im.height)//2)); o.resize((96,96),Image.LANCZOS).save(sys.argv[1]+'/'+k+'.webp',quality=82,method=4)`;
const r = spawnSync('python3', ['-W', 'ignore', '-c', PY, out], { input: JSON.stringify(list), encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'admin/public/faces.js'), `// 有头像图的植物（scripts/admin-faces.mjs 写的，别手改）\nexport const FACES = new Set('${list.map(([k]) => k).join(' ')}'.split(' '));\n`);
console.log(`${list.length} 张，${Math.round(fs.readdirSync(out).reduce((a, f) => a + fs.statSync(path.join(out, f)).size, 0) / 1024)} KB；没有图的：${Object.keys(PLANTS).filter((k) => !list.some((x) => x[0] === k)).join('、') || '没有'}`); process.exit(0);
