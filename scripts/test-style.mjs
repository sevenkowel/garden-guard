// 样式规矩（12-28，设计评审的一环，在 check.sh 里）：styles.css 里颜色、字号、圆角、层级的「种类数」只许少、不许多。
//   node scripts/test-style.mjs            比一比，多了就不过
//   node scripts/test-style.mjs --write    收拾完变少了，把新数字记下来（只会往小里记）
//   node scripts/test-style.mjs --new      列出和 main 比新冒出来的值（要先 git fetch）
// 为什么：第三轮 review 数出来 1500 多种颜色、70 多种字号，大多只用过一次，就是「差不多的棕色」一个个加出来的。
// 新写样式请用 styles.css 开头 :root 里的变量和 docs/wiki/rule-ui.md 里的那几档；真要加新值，先在这份文件里把预算改大并在 PR 里说明原因。
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = `${ROOT}scripts/style-budget.json`;
const css = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const count = (s) => {
  const set = (re, g = 0) => new Set([...s.matchAll(re)].map((m) => m[g].toLowerCase().replace(/\s+/g, '')));
  return {
    颜色: set(/#[0-9a-f]{3,8}\b/gi),
    字号: set(/font-size:\s*([^;}!]+)/gi, 1),
    圆角: set(/border-radius:\s*([^;}!]+)/gi, 1),
    层级: set(/z-index:\s*([^;}!]+)/gi, 1),
    强制: new Set([...s.matchAll(/!important/g)].map((_, i) => i)),
    一直动的动画: new Set([...s.matchAll(/infinite/g)].map((_, i) => i)),
  };
};
const now = count(css(fs.readFileSync(`${ROOT}public/styles.css`, 'utf8')));
const size = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v.size]));
const args = process.argv.slice(2);
const budget = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;

if (args.includes('--new')) {
  let old = '';
  try { old = execSync('git show origin/main:public/styles.css', { cwd: ROOT, maxBuffer: 64e6 }).toString(); } catch { console.log('跳过：拿不到 main 上的样式（先 git fetch origin）'); process.exit(0); }
  const was = count(css(old));
  for (const k of ['颜色', '字号', '圆角', '层级']) { const add = [...now[k]].filter((x) => !was[k].has(x)); console.log(`${k}：新冒出来 ${add.length} 种${add.length ? `：${add.slice(0, 40).join('、')}` : ''}`); }
  process.exit(0);
}
if (args.includes('--write') || !budget) {
  const next = Object.fromEntries(Object.entries(size).map(([k, n]) => [k, budget ? Math.min(n, budget[k] ?? n) : n]));
  fs.writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`记下了：${Object.entries(next).map(([k, n]) => `${k} ${n}`).join('、')}`);
  process.exit(0);
}
let bad = 0; const less = [];
for (const [k, n] of Object.entries(size)) {
  const cap = budget[k];
  if (cap === undefined) continue;
  if (n > cap) { bad++; console.log(`✗ ${k}多了：现在 ${n} 种，预算 ${cap}。请用 :root 里的变量和 docs/wiki/rule-ui.md 里的那几档；看是哪几个：node scripts/test-style.mjs --new`); }
  else if (n < cap) less.push(`${k} ${cap}→${n}`);
}
if (bad) process.exit(1);
console.log(`样式没有变杂：${Object.entries(size).map(([k, n]) => `${k} ${n}`).join('、')}${less.length ? `（变少了：${less.join('、')}，跑一下 --write 记下来）` : ''}`);
