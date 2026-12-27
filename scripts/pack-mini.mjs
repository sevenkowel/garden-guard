// 小程序打包（2026-12-26 主包减肥）：把 miniprogram/ 复制一份压缩好，预览、上传都用这一份；仓库里的代码不动，照样看得懂
//   node scripts/pack-mini.mjs [输出目录]   不写目录就放系统临时文件夹；最后一行打印目录
//   node scripts/pack-mini.mjs --check      只看各包多大，超过 2MB 报错（在 check.sh 里）
// 为什么不让微信自己压：它把代码转成十年前的老写法再压，越转越大（主包多 180KB，learn 多 270KB）。这里压好，再把它的转换关掉。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { keepExports, isEsm } from './mini-cjs.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)); const LIMIT = 2048 * 1024; const NEAR = 1900 * 1024;
let esbuild;
try { esbuild = createRequire(path.join(ROOT, 'scripts/mini-test/package.json'))('esbuild'); } catch {
  if (process.argv[2] === '--check') { console.log('没装 esbuild（npm ci --prefix scripts/mini-test），跳过'); process.exit(0); }
  console.log('✗ 没装压缩工具，先运行：npm ci --prefix scripts/mini-test'); process.exit(1);
}
const check = process.argv[2] === '--check';
const out = path.resolve((!check && process.argv[2]) || fs.mkdtempSync(path.join(os.tmpdir(), 'gg-mini-pack-')));
if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(path.join(out, 'project.config.json'))) { console.log(`✗ ${out} 里有别的东西，换个空文件夹`); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

const src = path.join(ROOT, 'miniprogram'); const dst = path.join(out, 'miniprogram');
fs.cpSync(src, dst, { recursive: true, filter: (f) => path.basename(f) !== '.DS_Store' });
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.config.json'), 'utf8'));
Object.assign(cfg.setting, { es6: false, enhance: false, minified: false, postcss: false }); // 已经是压好的，微信别再转
fs.writeFileSync(path.join(out, 'project.config.json'), JSON.stringify(cfg, null, 2));

const subs = JSON.parse(fs.readFileSync(path.join(src, 'app.json'), 'utf8')).subpackages.map((s) => s.root.replace(/\/$/, ''));
const size = Object.fromEntries(['主包', ...subs].map((n) => [n, 0]));
for (const e of fs.readdirSync(dst, { recursive: true, withFileTypes: true })) {
  if (!e.isFile()) continue;
  const f = path.join(e.parentPath, e.name); const rel = path.relative(dst, f);
  if (f.endsWith('.js')) {
    // es2018：iOS 12 / 2018 年以后的安卓微信都认；更新的写法（?. ??）会自动换成老的
    const js = fs.readFileSync(f, 'utf8');
    const { code } = esbuild.transformSync(js, { minify: true, charset: 'utf8', format: 'cjs', target: 'es2018', sourcefile: rel });
    fs.writeFileSync(f, isEsm(js) && code.includes('module.exports') ? keepExports(code, rel) : code);
  } else if (f.endsWith('.wxss')) {
    const { code } = esbuild.transformSync(fs.readFileSync(f, 'utf8'), { loader: 'css', minify: true, charset: 'utf8', target: ['chrome80', 'ios12'], sourcefile: rel });
    fs.writeFileSync(f, `/* autoprefixer: off */\n${code}`); // 说明见 build-mini-css.mjs
  }
  const top = rel.split(path.sep)[0]; size[subs.includes(top) ? top : '主包'] += fs.statSync(f).size;
}
const kb = (n) => Math.round(n / 1024);
const over = Object.entries(size).filter(([, n]) => n > LIMIT); const near = Object.entries(size).filter(([, n]) => n > NEAR && n <= LIMIT);
console.log(`${over.length ? '✗ 超过 2MB' : '✓ 小程序包'}：${Object.entries(size).map(([n, v]) => `${n} ${kb(v)}KB`).join('，')}（每个上限 2048KB，主包还剩 ${kb(LIMIT - size['主包'])}KB）${near.length ? `；快满了：${near.map(([n]) => n).join('、')}` : ''}`);
if (check) fs.rmSync(out, { recursive: true, force: true }); else console.log(out);
if (over.length) process.exit(1);
