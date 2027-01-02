// 少写硬盘的规矩有没有守（TAI-88，不到 1 秒，在 check.sh 里）：node scripts/test-disk.mjs
//   查仓库里所有脚本：自己开浏览器的，要用共用参数、临时文件夹要登记收尾；录像不许一格一格存成图再合
//   单格的图本身就是要的（后面还要逐格看、逐格剪），在文件里写一行注释「逐帧存盘：为什么」，就放过。怎么改见 scripts/mini-test/README.md「少写硬盘」
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)); const ME = 'scripts/test-disk.mjs';
const SKIP = new Set([ME, 'scripts/open-chrome.mjs', 'scripts/film.mjs', 'scripts/test-film.mjs']); // 共用方法自己和它的自测（要拿老办法来比）
const IMG = '\\.(?:jpe?g|png|webp|bmp)'; const HOW = '怎么改见 scripts/mini-test/README.md「少写硬盘」';
const bare = (t, js) => (js ? t.replace(/(^|[\s;,{(])\/\*[\s\S]*?\*\//g, '$1').replace(/(^|[\s;])\/\/[^\n]*/g, '$1') : t.replace(/(^|\s)#[^\n]*/g, '$1')); // 注释里提到的不算
/** 一个文件有哪几条没守 */
export function look(f, text) {
  const js = /\.[mc]?js$/.test(f); const t = bare(text, js); const bad = [];
  if (/--user-data-dir|--remote-debugging-port/.test(t)) {
    if (!js) bad.push(`自己开浏览器，没用共用参数：改成 .mjs，用 openChrome()（scripts/open-chrome.mjs）`);
    else {
      if (!/\.\.\.\s*lean\(/.test(t)) bad.push(`自己开浏览器，没用共用参数：启动参数里加 ...lean()（scripts/open-chrome.mjs），去掉 --no-first-run；量帧率、量内存、查加载的写 lean({ keepCache: true })`);
      const m = /import\s*\{[^}]*\bown\b(?:\s+as\s+(\w+))?[^}]*\}\s*from\s*['"][^'"]*tidy\.mjs['"]/.exec(t); if (!m || !new RegExp(`(?<![\\w.])${m[1] || 'own'}\\(`).test(t)) bad.push(`浏览器的临时文件夹没登记收尾，中途停掉会留下几十 MB：const dir = newDir('gg-chrome-'); const br = own(spawn(…), dir);（scripts/tidy.mjs）`);
    }
  }
  const why = /(?:\/\/|\/\*|#)\s*逐帧存盘[:：]\s*([^\n*]{6,})/.test(text); if (why) return bad;
  const film = '改用 film()（scripts/film.mjs），一格一格直接送给 ffmpeg；单格的图本身就是要的，写一行注释「逐帧存盘：为什么」';
  if (new RegExp(`%0\\dd${IMG}`).test(t) && /ffmpeg/.test(t)) bad.push(`录像先存成一格一格的图再合：${film}`);
  else if (new RegExp(`(?:writeFile(?:Sync)?|\\.shot)\\([^;\\n]*padStart\\([3-6],\\s*['"]0['"]\\)[^;\\n]{0,20}${IMG}`).test(t) || new RegExp(`(?:\\.save|imwrite)\\([^;\\n]*(?::0[3-6]d?\\}|%0\\dd)${IMG}`).test(t)) bad.push(`一格一格存成图：${film}`);
  return bad;
}
let n = 0; const no = (s) => { n++; console.log(`✗ ${s}`); };
// 先查自己认不认得出来
const OK = "import { lean } from './open-chrome.mjs'; import { own, newDir } from './tidy.mjs'; const d = newDir('x'); own(spawn(c, [`--user-data-dir=${d}`, ...lean()]), d);";
for (const [f, t, want] of [['a.mjs', OK, 0], ['a.mjs', OK.replace(', ...lean()', ''), 1], ['a.mjs', OK.replace('own, newDir', 'tidy'), 1], ['a.mjs', OK.replace('own, newDir', 'own as tie, newDir').replace(' own(', ' tie('), 0], ['a.mjs', `// ...lean() own( 都要写\nspawn(c, ['--headless', '--remote-debugging-port=1'])`, 2], ['a.mjs', '// 以前写 --user-data-dir=/tmp/x\nconst a = 1;', 0], ['a.py', "run([c,'--user-data-dir=/tmp/x'])", 1],
  ['a.mjs', "fs.writeFileSync(`${d}/${String(k++).padStart(4, '0')}.jpg`, b);", 1], ['a.mjs', "fs.writeFileSync(`${d}/${String(k++).padStart(4, '0')}.jpg`, b); // 逐帧存盘：后面要逐格剪", 0], ['a.mjs', "fs.writeFileSync(`${d}/${String(k++).padStart(4, '0')}.jpg`, b); // 逐帧存盘：", 1], ['a.mjs', "execFileSync('ffmpeg', ['-i', `${d}/%04d.jpg`, o]);", 1], ['a.sh', 'ffmpeg -i "$1/%04d.png" o.mp4', 1], ['a.mjs', "fs.writeFileSync(`${out}${name}.jpg`, b);", 0], ['a.py', "im.save(f'{d}/{i:04d}.png')", 1], ['a.py', "im=Image.open(f'{d}/{i:04d}.png')", 0]]) if (look(f, t).length !== want) no(`这条检查自己不准了：${t.slice(0, 90)} 应该报 ${want} 处，报了 ${look(f, t).length} 处`);
const list = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\0').filter((f) => /\.(?:[mc]?js|py|sh)$/.test(f) && !/^(?:public|miniprogram)\//.test(f) && !SKIP.has(f) && fs.existsSync(path.join(ROOT, f)));
for (const f of list) for (const b of look(f, fs.readFileSync(path.join(ROOT, f), 'utf8'))) no(`${f}：${b}`);
console.log(n ? `✗ ${n} 处会多写硬盘。${HOW}` : `✓ ${list.length} 个脚本都守着少写硬盘的规矩`); process.exit(n ? 1 : 0);
