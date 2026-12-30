// 网页版打包（2026-12-27 性能）：把 public/ 压缩一份到 dist/public，发布传的是这一份；仓库里的代码不动，照样看得懂
//   node scripts/pack-web.mjs [输出目录]   不写目录就放 dist/public（已在 .gitignore）；最后一行打印目录
//   node scripts/pack-web.mjs --check      只算不写：打印首屏脚本和样式压缩前后多大，超过下面的预算就报错
// 怎么压：
//   js/ 里的脚本      一个文件压成一个文件，名字、路径都不变（不合并）。所以 sw.js 的清单、import('./learn/x.js')、sync-core.sh 都不用动
//   styles.css、door.css  一样只压不改名
//   sw.js、index.html 等  原样复制。sw.js 不压：服务器发它的时候要找「const CACHE = 'garden-guard-v数字'」这一行把代码指纹拼进去
//                     （server.js 的 codeVersion），压过以后引号、空格会变，就找不到了；它本来也只有 17KB
//   sprites audio vendor fonts（约 300MB）  不复制，做硬链接（和原文件是同一份，不多占地方）；做不了硬链接（跨磁盘）才复制
// 压出来的文件，修改时间和原文件一样：原文件没动，服务器算出来的代码指纹就不变，rsync 也不会重传
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';

// 预算（gzip 以后的字节数）：12-27 量出来首屏脚本 276KB、样式 179KB，各加一成。
// 超了先看是不是真的需要（首屏脚本 = app.js 一路静态 import 进来的文件，能改成用到再 import() 的就别放首屏）；确实要涨，把这里的数改大，在 PR 里写原因
const BUDGET = { js: 304 * 1024, css: 197 * 1024 };
// 和小程序一样（pack-mini.mjs）：2018 年以后的浏览器、微信都认；更新的写法（?. ??）自动换成老的
const JS_TARGET = 'es2018'; const CSS_TARGET = ['chrome80', 'ios12'];
// 这两样是模块脚本本来就有的（能跑 <script type="module"> 的浏览器都认），照原样留着。不写的话 es2018 会把 import.meta 换成空对象，
// sound.js、learn/cam.js 里 new URL('../audio/', import.meta.url) 就坏了（12-27 第一次压出来就是这样，冒烟时撞到的）
const KEEP = { 'import-meta': true, 'dynamic-import': true };
const LINK = new Set(['sprites', 'audio', 'vendor', 'fonts', 'img']); // 这几个文件夹不压、不复制
const SKIP = new Set(['.DS_Store', '_mock']);

const ROOT = fileURLToPath(new URL('..', import.meta.url)); const SRC = path.join(ROOT, 'public');
const check = process.argv[2] === '--check';
let esbuild;
try { esbuild = createRequire(path.join(ROOT, 'scripts/mini-test/package.json'))('esbuild'); } catch {
  if (check) { console.log('没装 esbuild（npm ci --prefix scripts/mini-test），跳过'); process.exit(0); }
  console.log('✗ 没装压缩工具，先运行：npm ci --prefix scripts/mini-test'); process.exit(1);
}
const out = path.resolve(ROOT, (!check && process.argv[2]) || 'dist/public');
if (!check) {
  if (out === SRC || SRC.startsWith(out + path.sep) || out.startsWith(SRC + path.sep)) { console.log('✗ 输出目录不能是 public 自己（或在它里面、包着它）'); process.exit(1); }
  if (fs.existsSync(out) && fs.readdirSync(out).length && !(fs.existsSync(path.join(out, 'sw.js')) && fs.existsSync(path.join(out, 'js/app.js')))) { console.log(`✗ ${out} 里有别的东西，换个空文件夹`); process.exit(1); }
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); // 硬链接删掉的只是这边的名字，原文件不受影响
}

// 首屏脚本：app.js 一路静态 import 进来的文件（import() 的不算）。test-offline.mjs 里有同样的一段，用来查 sw.js 的 MUST
function firstScreen() {
  const seen = new Set(); const todo = ['js/app.js'];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f)) continue; seen.add(f);
    const s = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of s.matchAll(/(?:^|[;\n])\s*(?:import|export)\s*(?:[\w${}\s,*]+?\s*from\s*)?['"](\.{1,2}\/[^'"]+)['"]/g)) todo.push(path.posix.join(path.posix.dirname(f), m[1]));
  }
  return seen;
}
const first = firstScreen();
const sum = { js: [0, 0, 0, 0], css: [0, 0, 0, 0] }; // 原始、原始 gzip、压缩后、压缩后 gzip
const gz = (s) => zlib.gzipSync(s).length;
const count = (k, a, b) => { const t = sum[k]; t[0] += Buffer.byteLength(a); t[1] += gz(a); t[2] += Buffer.byteLength(b); t[3] += gz(b); };
let nJs = 0; let nLink = 0; let nCopy = 0; let all = [0, 0];

function walk(rel) {
  for (const e of fs.readdirSync(path.join(SRC, rel), { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name; const from = path.join(SRC, r); const to = path.join(out, r);
    if (e.isDirectory()) { if (!check) fs.mkdirSync(to, { recursive: true }); walk(r); continue; }
    if (!e.isFile()) continue;
    const top = r.split('/')[0];
    if (LINK.has(top)) {
      if (check) continue;
      try { fs.linkSync(from, to); nLink++; } catch { fs.copyFileSync(from, to); keepTime(from, to); nCopy++; }
      continue;
    }
    const isJs = top === 'js' && /\.m?js$/.test(r); const isCss = r === 'styles.css' || r === 'door.css';
    if (!isJs && !isCss) { if (!check) { fs.copyFileSync(from, to); keepTime(from, to); } continue; }
    const src = fs.readFileSync(from, 'utf8'); let code;
    try {
      const res = esbuild.transformSync(src, isJs ? { minify: true, charset: 'utf8', format: 'esm', target: JS_TARGET, supported: KEEP, sourcefile: r } : { loader: 'css', minify: true, charset: 'utf8', target: CSS_TARGET, sourcefile: r });
      // 压缩工具的提醒一律当错：比如「这个写法目标浏览器不认，我给你换成空的了」，不拦住就是线上坏掉
      if (res.warnings.length) throw new Error(res.warnings.map((w) => `${w.text}（第 ${w.location?.line || '?'} 行）`).join('；'));
      code = res.code;
    } catch (err) { console.log(`✗ ${r} 压缩不了：${String(err.message).split('\n').slice(0, 3).join(' ')}`); process.exit(1); }
    if (isJs) { nJs++; all[0] += Buffer.byteLength(src); all[1] += Buffer.byteLength(code); if (first.has(r)) count('js', src, code); } else count('css', src, code);
    if (!check) { fs.writeFileSync(to, code); keepTime(from, to); }
  }
}
function keepTime(from, to) { const st = fs.statSync(from); fs.utimesSync(to, st.atime, st.mtime); }
walk('');

const kb = (n) => Math.round(n / 1024);
const line = (name, t, lim) => `${name} ${kb(t[0])}→${kb(t[2])}KB（gzip ${kb(t[1])}→${kb(t[3])}KB，预算 ${kb(lim)}KB）`;
const over = [sum.js[3] > BUDGET.js && '首屏脚本', sum.css[3] > BUDGET.css && '样式'].filter(Boolean);
console.log(`${over.length ? `✗ 超过预算（${over.join('、')}）` : '✓ 网页压缩'}：${line(`首屏脚本 ${first.size} 个`, sum.js, BUDGET.js)}，${line('样式', sum.css, BUDGET.css)}；全部脚本 ${nJs} 个 ${kb(all[0])}→${kb(all[1])}KB`);
if (over.length) { console.log('  怎么办：见 scripts/pack-web.mjs 开头 BUDGET 那一段'); process.exit(1); }
if (!check) { console.log(`  大文件 ${nLink} 个做了硬链接${nCopy ? `，${nCopy} 个做不了、复制了一份` : ''}`); console.log(out); }
