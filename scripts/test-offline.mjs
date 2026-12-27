// 离线清单自测（12-22）：public/js 里每个脚本都要在 sw.js 的 CORE 里（漏一个，发新版后没联网就打不开那一页），清单里的文件都要存在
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
if (gone.length) console.log('✗ CORE 里有、但文件不存在（会让整份清单都存不上）：', gone.join('、'));
if (dup.length) console.log('✗ CORE 里写了两遍：', dup.join('、'));
if (miss.length || gone.length || dup.length) process.exit(1);
console.log(`✓ 离线清单齐全：${core.length} 个文件`);
