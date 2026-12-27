// 试玩自测一起跑（12-26）：假人把每个游戏、每个页面真的走一遍，就是 scripts/mini-test/ 里的 bg*.mjs
//   node scripts/test-play.mjs          全部（本机约 10 分钟）
//   node scripts/test-play.mjs battle   只跑一组；GitHub 上每组一台机器，同时跑
// 加了新的 bg-xxx.mjs：写进 GROUPS 的一组，或者写进 SKIP 并写原因，两边都没有会报错。跟着时间走的（量走位、手感）放 alone，那一组一个一个跑
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); const DIR = path.join(ROOT, 'scripts/mini-test');
export const GROUPS = {
  alone: ['bg', 'bg-enter', 'bg-gun', 'bg-spots'],
  // bg-play 一口气跑完要五分钟，拆成四份；加了新游戏要写进其中一份
  play: ['bg-play runlv run slice brick2', 'bg-play mushlv mush snake snow bomb', 'bg-play plane runboss road pac link go', 'bg-play rules tank bubble gold box match sudoku five xq jungle two', 'bg-playquiz', 'bg-stick', 'bg-tune', 'bg-rank'],
  boss: ['bg-playboss', 'bg-playsim', 'bg-planesim', 'bg-play2', 'bg-race', 'bg-bridge', 'bg-evo', 'bg-evogate', 'bg-tower', 'bg-dig', 'bg-tale'],
  battle: ['bg-battle', 'bg-ults', 'bg-gameplants', 'bg-skins', 'bg-skin3', 'bg-skinhall', 'bg-skinlook', 'bg-pose', 'bg-wide', 'bg-chessfx'],
  adv: ['bg-adv', 'bg-adv2', 'bg-cam', 'bg-dgman', 'bg-dgmob', 'bg-man', 'bg-land'],
  pages: ['bg-card', 'bg-exped', 'bg-fuse', 'bg-lesson', 'bg-teaching', 'bg-me', 'bg-onboard', 'bg-parent', 'bg-room', 'bg-shop', 'bg-study', 'bg-task'],
};
const SKIP = { 'bg-lib': '公用的工具', 'bg-planeview': '只拍照，给人看的', 'bg-playlv': '只拍照，给人看的' };
const all = fs.readdirSync(DIR).filter((f) => /^bg.*\.mjs$/.test(f)).map((f) => f.slice(0, -4)); const known = new Set([...Object.values(GROUPS).flat().map((n) => n.split(' ')[0]), ...Object.keys(SKIP)]);
const lost = [...all.filter((f) => !known.has(f)).map((f) => `${f} 没写进任何一组`), ...[...known].filter((f) => !all.includes(f)).map((f) => `${f} 的文件没有了`)];
{ const has = new Set(GROUPS.play.filter((n) => n.startsWith('bg-play ')).flatMap((n) => n.split(' '))); for (const [, k] of fs.readFileSync(path.join(DIR, 'bg-play.mjs'), 'utf8').matchAll(/want\('(\w+)'\)/g)) if (!has.has(k)) lost.push(`bg-play 里的 ${k} 没写进 play 组`); }
if (lost.length) { console.log(lost.map((x) => `✗ ${x}（scripts/test-play.mjs）`).join('\n')); process.exit(1); }
const want = process.argv.slice(2); for (const g of want) if (!GROUPS[g]) { console.log(`✗ 没有「${g}」这一组：${Object.keys(GROUPS).join(' ')}`); process.exit(1); }
if (process.env.LIST) process.exit(0);
for (const d of ['', 'ults', 'skin3', 'gp', 'play2', 'man', 'ui']) fs.mkdirSync(path.join(DIR, 'out', d), { recursive: true });

const MAX = 10 * 60e3; const bad = []; const shaky = []; const T0 = Date.now();
const run = (n, again) => new Promise((ok) => {
  const t0 = Date.now(); let out = ''; const p = spawn(process.execPath, [path.join(DIR, `${n.split(' ')[0]}.mjs`), ...n.split(' ').slice(1)], { cwd: ROOT }); const k = setTimeout(() => { out += '\n✗ 超过 10 分钟，停掉了'; p.kill('SIGKILL'); }, MAX);
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (c) => { clearTimeout(k); const good = c === 0 && !/^✗/m.test(out); if (!good) bad.push(n); else if (again) shaky.push(n); console.log(`${good ? '✓' : '✗'} ${n}（${Math.round((Date.now() - t0) / 1000)} 秒）`); if (!good) console.log([...out.split('\n').filter((l) => /^\s*✗/.test(l)), ...out.split('\n').filter((l) => l && !/^\s*[✓✗]/.test(l)).slice(-15)].map((l) => `    ${l.slice(0, 600)}`).join('\n')); ok(); });
});
for (const g of want.length ? want : Object.keys(GROUPS)) { const q = [...GROUPS[g]]; await Promise.all(Array.from({ length: g === 'alone' ? 1 : Number(process.env.N || 2) }, async () => { while (q.length) await run(q.shift()); })); }
// 自测里有不少「等一小会儿再看」，机器一忙就会看早了：没过的单独再跑一次，还不过才算错；第二次才过的写出来，常常这样的要去改那个自测
if (bad.length) { const list = bad.splice(0); console.log(`—— 没过的 ${list.length} 项，一个一个再跑一次`); for (const n of list) await run(n, true); }
if (shaky.length) console.log(`! 第二次才过：${shaky.join('、')}（老是这样就去改这个自测）`);
console.log(bad.length ? `✗ ${bad.length} 项没过：${bad.join('、')}` : `✓ 试玩全部通过（${Math.round((Date.now() - T0) / 1000)} 秒）`); process.exit(bad.length ? 1 : 0);
