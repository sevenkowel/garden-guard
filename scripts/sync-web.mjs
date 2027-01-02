// sync-core.sh 调用：public/js → miniprogram/web/ 和各个分包的 lib/，只做小程序必须的几处替换。内容没变的不写（put-same.mjs）
// 用法：node scripts/sync-web.mjs <public 目录> <miniprogram 目录>    SYNC_CHECK=1 只比不写，不一致就报错
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECK, diff, put, sweep } from './put-same.mjs';

const [, , pub, out] = process.argv;
const HEAD = '// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh\n';
const jsDir = path.join(pub, 'js');
const GLOBALS = ['window', 'self', 'document', 'location', 'navigator', 'localStorage', 'sessionStorage', 'history', 'screen', 'alert', 'confirm', 'fetch', 'Blob', 'File', 'Image', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'matchMedia', 'getComputedStyle', 'performance', 'URL', 'URLSearchParams', 'AbortSignal', 'AudioContext', 'webkitAudioContext', 'Event', 'CustomEvent', 'HTMLElement', 'scrollTo', 'speechSynthesis', 'SpeechSynthesisUtterance', 'Notification'];

// public/js/learn/ 里是课堂内容（2026-12-02）：小程序里放进分包 learn（主包快到 2MB 了），用 require.async 按需加载
const learnDir = path.join(jsDir, 'learn');
const jobs = fs.readdirSync(jsDir).map((f) => ({ f, dir: jsDir, learn: false }));
if (fs.existsSync(learnDir)) for (const f of fs.readdirSync(learnDir)) jobs.push({ f, dir: learnDir, learn: true });
// public/js/play/ 是小游戏屋（2026-12-25）：自己一个分包 play，不占主包和课堂的 2MB，在 miniprogram/play/lib/
const playDir = path.join(jsDir, 'play');
if (fs.existsSync(playDir)) for (const f of fs.readdirSync(playDir)) jobs.push({ f, dir: playDir, learn: false, play: true });
// public/js/cls/ 是小节课（2026-12-26）：也是自己一个分包 cls（课堂分包快满了），在 miniprogram/cls/lib/
const clsDir = path.join(jsDir, 'cls');
if (fs.existsSync(clsDir)) for (const f of fs.readdirSync(clsDir)) jobs.push({ f, dir: clsDir, learn: false, cls: true });
// public/js/tale/ 是木剑传说（2026-12-26）：自己一个分包 tale，在 miniprogram/tale/lib/
const taleDir = path.join(jsDir, 'tale');
if (fs.existsSync(taleDir)) for (const f of fs.readdirSync(taleDir)) jobs.push({ f, dir: taleDir, learn: false, tale: true });
// public/js/evo/ 是万象进化（2026-12-26）：自己一个分包 evo
const evoDir = path.join(jsDir, 'evo');
if (fs.existsSync(evoDir)) for (const f of fs.readdirSync(evoDir)) jobs.push({ f, dir: evoDir, learn: false, evo: true });
// public/js/dun/ 是新地下城（2026-12-27，试玩）：自己一个分包 dun
const dunDir = path.join(jsDir, 'dun');
if (fs.existsSync(dunDir)) for (const f of fs.readdirSync(dunDir)) jobs.push({ f, dir: dunDir, learn: false, dun: true });
for (const { f, dir, learn, play, cls, tale, evo, dun } of jobs) {
  if (!/\.(m?js)$/.test(f)) continue;
  let s = fs.readFileSync(path.join(dir, f), 'utf8');
  // 主包里按需加载课堂内容：import('./learn/xx.js') → require.async('../learn/lib/xx.js')
  s = s.replace(/import\('\.\/learn\/([\w-]+\.js)'\)/g, "require.async('../learn/lib/$1')");
  s = s.replace(/import\('\.\/play\/([\w-]+\.js)'\)/g, "require.async('../play/lib/$1')");
  s = s.replace(/import\('\.\/cls\/([\w-]+\.js)'\)/g, "require.async('../cls/lib/$1')");
  s = s.replace(/import\('\.\/tale\/([\w-]+\.js)'\)/g, "require.async('../tale/lib/$1')");
  s = s.replace(/import\('\.\/evo\/([\w-]+\.js)'\)/g, "require.async('../evo/lib/$1')");
  s = s.replace(/import\('\.\/dun\/([\w-]+\.js)'\)/g, "require.async('../dun/lib/$1')");
  // 小游戏、小节课分包：自己的文件直接按需加载，课堂分包里的画布工具跨分包拿
  if (play || cls || tale || evo || dun) s = s.replace(/import\('\.\.\/learn\/([\w-]+\.js)'\)/g, "require.async('../../learn/lib/$1')").replace(/import\('(\.\/[\w-]+\.js)'\)/g, "require.async('$1')");
  // 分包里引用主包的模块：'../xx.js' → '../../web/xx.js'
  if (learn || play || cls || tale || evo || dun) s = s.replace(/\b(from|import) '\.\.\/([\w-]+\.js)'/g, "$1 '../../web/$2'");
  const name = f.replace(/\.mjs$/, '.js');
  // 平台层用小程序自己的实现
  if (f === 'platform.js') s = "export * from '../platform.js';\n";
  // 摄像头：小程序用微信自带的人体识别（miniprogram/learn/motion/cam.js），接口一样
  if (learn && f === 'cam.js') s = "export * from '../motion/cam.js';\n";
  // 小程序不认 .mjs
  s = s.replace(/(['"])\.\/([\w-]+)\.mjs\1/g, '$1./$2.js$1');
  // import.meta 小程序不支持：音效文件从服务器加载
  s = s.replace("new URL('../audio/', import.meta.url).href", "location.origin + '/audio/'");
  s = s.replace(/import\.meta\.url/g, "(location.href + 'js/')");
  // 动态 import 小程序不支持
  if (f === 'app.js' && s.includes("await import('./exercise.js')")) {
    s = "import * as __exercise from './exercise.js';\n" + s.replace(/await import\('\.\/exercise\.js'\)/g, '__exercise');
  }
  if (/\bimport\(/.test(s.replace(/\/\/.*$/gm, ''))) console.warn(`⚠️ ${f} 里还有动态 import，小程序可能不支持`);
  // 小程序真机上没有全局的 innerWidth / innerHeight（开发者工具里有，所以测不出来）：要写 window.innerWidth
  if (/(?<![.\w$])inner(Width|Height)\b/.test(s.replace(/\/\/.*$/gm, ''))) console.warn(`⚠️ ${f} 里直接用了 innerWidth / innerHeight，小程序真机上会报错，改成 window.innerWidth`);
  // 用到的浏览器全局对象：从迷你浏览器环境导入（小程序会把这些名字屏蔽成 undefined）
  if (f !== 'platform.js') {
    const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const used = GLOBALS.filter((g) => new RegExp(`(?<![.\\w$])${g}\\b(?!\\s*:(?!:))`).test(code));
    const clash = used.filter((g) => new RegExp(`^(?:export\\s+)?(?:const|let|var|function|class)\\s+${g}\\b`, 'm').test(code));
    if (clash.length) console.warn(`⚠️ ${f} 自己声明了 ${clash.join(', ')}，这些不从 globals 导入`);
    const imp = used.filter((g) => !clash.includes(g));
    if (imp.length) s = `import { ${imp.join(', ')} } from '${learn || play || cls || tale || evo || dun ? '../../dom' : '../dom'}/globals.js';\n` + s;
  }
  const pack = learn ? 'learn' : play ? 'play' : cls ? 'cls' : tale ? 'tale' : evo ? 'evo' : dun ? 'dun' : ''; put(path.join(out, pack || 'web', pack && 'lib', name), HEAD + s);
}
// 青青世界（分包 dig）：玩法和画面原样复制，网页外壳 web.js 不要
for (const f of fs.readdirSync(path.join(jsDir, 'dig'))) if (f.endsWith('.js') && f !== 'web.js') put(path.join(out, 'dig/lib', f), `// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改\n${fs.readFileSync(path.join(jsDir, 'dig', f), 'utf8')}`);
for (const p of ['learn', 'play', 'cls', 'tale', 'evo', 'dun', 'dig']) sweep(path.join(out, p, 'lib'));
sweep(path.join(out, 'web'), ['web.wxss', 'svg-css.js']); // 这两个是下面转样式时出的
// 样式
const { spawnSync } = await import('node:child_process');
const css = spawnSync(process.execPath, [fileURLToPath(new URL('build-mini-css.mjs', import.meta.url)), path.join(out, 'web')], { stdio: CHECK ? ['ignore', 'ignore', 'inherit'] : 'inherit' }).status;
if (CHECK) { for (const f of diff.slice(0, 8)) console.log(`  不一致：${path.relative(path.dirname(out), f)}`); if (diff.length > 8) console.log(`  …一共 ${diff.length} 个`); if (css) console.log('  不一致：样式（web.wxss 或 svg-css.js），或者样式没转成'); }
else console.log(`✓ 脚本改了 ${diff.length} 个文件，别的没变，没有重写`);
process.exit(css || (CHECK && diff.length) ? 1 : 0);
