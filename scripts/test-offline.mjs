// 离线清单自测（12-22）：public/js 里每个脚本都要在 sw.js 的 CORE 里（漏一个，发新版后没联网就打不开那一页），清单里的文件都要存在
// 12-27 加：MUST 盖住 app.js 的静态 import；HEAVY 和 sound.js 用的音效对得上
// node scripts/test-offline.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const src = fs.readFileSync(path.join(PUB, 'sw.js'), 'utf8');
const listOf = (name) => { const body = src.split(`const ${name} = [`)[1].split('\n];')[0].replace(/\/\/.*$/gm, ''); return [...body.matchAll(/'([^']+)'/g)].map((m) => m[1]); };
const core = listOf('CORE');
const walk = (d) => fs.readdirSync(path.join(PUB, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.m?js$/.test(e.name) ? [`${d}/${e.name}`] : []));
const miss = walk('js').filter((f) => !core.includes(f));
const gone = core.filter((f) => f !== './' && !fs.existsSync(path.join(PUB, f)));
const dup = core.filter((f, i) => core.indexOf(f) !== i);
if (miss.length) console.log('✗ sw.js 的 CORE 里漏了：', miss.join('、'));
if (gone.length) console.log('✗ CORE 里有、但文件不存在（装新版时会一直补不上）：', gone.join('、'));
if (dup.length) console.log('✗ CORE 里写了两遍：', dup.join('、'));

// 必需的（12-27）：MUST 里有一个没存上，新版就不接管。它要盖住 app.js 一路静态 import 进来的每个文件（import() 的不算），而且都在 CORE 里
const must = listOf('MUST');
const first = new Set(); const todo = ['js/app.js'];
while (todo.length) {
  const f = todo.pop(); if (first.has(f)) continue; first.add(f);
  const js = fs.readFileSync(path.join(PUB, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of js.matchAll(/(?:^|[;\n])\s*(?:import|export)\s*(?:[\w${}\s,*]+?\s*from\s*)?['"](\.{1,2}\/[^'"]+)['"]/g)) todo.push(path.posix.join(path.posix.dirname(f), m[1]));
}
const mustMiss = [...first, 'index.html', 'styles.css'].filter((f) => !must.includes(f));
const mustOut = must.filter((f) => !core.includes(f));
if (mustMiss.length) console.log('✗ app.js 直接用到、但不在 sw.js 的 MUST 里（没存上也会换版，一打开就缺文件）：', mustMiss.join('、'));
if (mustOut.length) console.log('✗ MUST 里有、CORE 里没有（根本不会去存，新版永远装不上）：', mustOut.join('、'));

// 音效（12-27）：sound.js 的 FILES 用到的都要在 HEAVY（或 CORE）里，不然没联网时没声音；HEAVY 里的文件都要存在，也别留着已经不用的
const heavy = listOf('HEAVY').map((f) => (/\.mp3$/.test(f) && !f.startsWith('audio/') ? `audio/${f}` : f)); // 清单里音效写的是 'tap.mp3'，后面统一加 audio/
const snd = fs.readFileSync(path.join(PUB, 'js/sound.js'), 'utf8');
const used = [...new Set([...snd.split('const FILES = {')[1].split('\n};')[0].replace(/\/\/.*$/gm, '').matchAll(/'([^']+\.mp3)'/g)].map((m) => `audio/${m[1]}`)), 'audio/bgm.mp3'];
const sndMiss = used.filter((f) => !heavy.includes(f) && !core.includes(f));
const heavyGone = heavy.filter((f) => !fs.existsSync(path.join(PUB, f)));
const heavyOld = heavy.filter((f) => f.startsWith('audio/') && !used.includes(f));
if (used.length < 20) console.log('✗ 没从 sound.js 里读出音效清单（FILES 的写法变了？改一下 scripts/test-offline.mjs）');
if (sndMiss.length) console.log('✗ sound.js 用到、但不在 sw.js 的 HEAVY 里：', sndMiss.join('、'));
if (heavyGone.length) console.log('✗ HEAVY 里有、但文件不存在：', heavyGone.join('、'));
if (heavyOld.length) console.log('✗ HEAVY 里有、sound.js 已经不用的音效（白下）：', heavyOld.join('、'));

if (miss.length || gone.length || dup.length || mustMiss.length || mustOut.length || used.length < 20 || sndMiss.length || heavyGone.length || heavyOld.length) process.exit(1);
console.log(`✓ 离线清单齐全：${core.length} 个文件（必需 ${must.length} 个，大文件 ${heavy.length} 个）`);
