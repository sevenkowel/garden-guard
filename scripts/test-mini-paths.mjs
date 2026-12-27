// 小程序里每个引用的文件都要存在（12-22：路径写错时网页版正常，小程序一打开那个功能就报错）
// node scripts/test-mini-paths.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MINI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../miniprogram');
let bad = 0; let n = 0;
for (const dir of ['', 'web', 'learn/lib', 'learn/stub', 'learn/motion', 'play/lib', 'play/stub', 'cls/lib', 'cls/stub', 'tale/lib', 'tale/stub', 'dig/lib', 'dig/game', 'dom', 'pages/web']) {
  for (const f of fs.readdirSync(path.join(MINI, dir)).filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(MINI, dir, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const m of s.matchAll(/(?:\bfrom|\bimport|\brequire\(|require\.async\()\s*'(\.{1,2}\/[^']+)'/g)) {
      n++; const p = path.join(MINI, dir, m[1]);
      if (![p, `${p}.js`].some((x) => fs.existsSync(x))) { bad++; console.log(`✗ ${dir}/${f} 引用的 ${m[1]} 不存在`); }
    }
  }
}
console.log(bad ? `${bad} 处` : `✓ 小程序里 ${n} 处引用的文件都在`);
if (bad) process.exit(1);
