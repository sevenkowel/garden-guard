// 试玩自测一起跑（12-26）：假人把每个游戏、每个页面真的走一遍，就是 scripts/mini-test/ 里的 bg*.mjs
//   node scripts/test-play.mjs          全部（本机约 9 分钟）
//   node scripts/test-play.mjs battle   只跑一组；GitHub 上每组一台机器，同时跑
// 加了新的 bg-xxx.mjs：写进 GROUPS 的一组，或者写进 SKIP 并写原因，两边都没有会报错。跟着时间走的（量走位、手感）放 alone，那一组一个一个跑
//   LIST=1 node scripts/test-play.mjs [组]   只查分组对不对（加了组名就列出那一组）；SEED=数字 换随机数种子；DRAW=1 假人每一帧都真画（慢，对比用）
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); const DIR = path.join(ROOT, 'scripts/mini-test');
// 分组（12-27 重新配平）：GitHub 上一组一台机器、一组里两项同时跑，所以按「每组加起来差不多久」分，不按内容分；组名只是个名字。
//   估法：本机秒数，费 CPU 的（假人一直算、一直画）乘 3，等真实时间的（等动画、等弹框）不乘；每组约 350，两项同时跑约 3 分钟。
//   一组里排在前面的先跑，长的放前面。加了新自测，放进最短的那组；GitHub 那次运行的摘要页里有每项实际用了几秒
export const GROUPS = {
  // 跟着真实时间走的（量走位、手感、进场）：一个一个跑，旁边有别的在抢 CPU 会量不准。不相干的别放进来
  alone: ['bg', 'bg-enter', 'bg-gun', 'bg-spots', 'bg-camp'],
  // bg-play、bg-playboss 一口气跑完太久，按游戏切成几片；加了新游戏要写进其中一片（没写会报错）
  play: ['bg-play plane', 'bg-play go pac road link brick2 slice', 'bg-play mushlv mush snake', 'bg-play runlv run runboss', 'bg-play rules tank bubble gold box match sudoku five xq jungle two snow bomb', 'bg-planesim', 'bg-tune', 'bg-rank', 'bg-playquiz'],
  boss: ['bg-tower', 'bg-gameplants', 'bg-play2', 'bg-playboss snow bomb mush pac', 'bg-playboss gear', 'bg-playboss tank run', 'bg-dun 7 gun', 'bg-dun 7 fist', 'bg-dun 7 sword', 'bg-dunboss 看 667x375', 'bg-dunboss 看 390x844', 'bg-dunboss2 f2 看 390x844', 'bg-dunboss2 f3 看 390x844', 'bg-dunboss2 f2 看 375x667', 'bg-dunboss2 f3 看 375x667', 'bg-dunboss3 i1 看 390x844', 'bg-dunboss3 i1 看 375x667', 'bg-dunboss3 i2 看 390x844', 'bg-dunboss3 i2 看 375x667', 'bg-dunboss3 i3 看 390x844', 'bg-dunboss3 i3 看 375x667', 'bg-race'],
  battle: ['bg-ults', 'bg-skin3', 'bg-skinhall', 'bg-skinlook', 'bg-dun 7 boss1', 'bg-dun 7 boss2', 'bg-dun 7 rule', 'bg-dunboss 死', 'bg-dunboss 会', 'bg-dunboss 字 sword', 'bg-dunboss 字 fist', 'bg-dunboss 字 gun', 'bg-dunboss2 f2 死 sword', 'bg-dunboss2 f2 死 fist', 'bg-dunboss2 f2 死 gun', 'bg-dunboss2 f3 死 sword', 'bg-dunboss2 f3 死 fist', 'bg-dunboss2 f3 死 gun', 'bg-dunboss2 f2 会 sword 1', 'bg-dunboss2 f2 会 sword 2', 'bg-dunboss2 f2 会 fist 1', 'bg-dunboss2 f2 会 fist 2', 'bg-dunboss2 f2 会 gun 1', 'bg-dunboss2 f2 会 gun 2', 'bg-dunboss2 f3 会 sword 1', 'bg-dunboss2 f3 会 sword 2', 'bg-dunboss2 f3 会 fist 1', 'bg-dunboss2 f3 会 fist 2', 'bg-dunboss2 f3 会 gun 1', 'bg-dunboss2 f3 会 gun 2', 'bg-dunboss2 f2 字 sword', 'bg-dunboss2 f2 字 fist', 'bg-dunboss2 f2 字 gun', 'bg-dunboss2 f3 字 sword', 'bg-dunboss2 f3 字 fist', 'bg-dunboss2 f3 字 gun', 'bg-dunboss3 i1 死 sword', 'bg-dunboss3 i1 死 fist', 'bg-dunboss3 i1 死 gun', 'bg-dunboss3 i2 死 sword', 'bg-dunboss3 i2 死 fist', 'bg-dunboss3 i2 死 gun', 'bg-dunboss3 i3 死 sword', 'bg-dunboss3 i3 死 fist', 'bg-dunboss3 i3 死 gun', 'bg-dunboss3 i1 会 sword 1', 'bg-dunboss3 i1 会 sword 2', 'bg-dunboss3 i1 会 fist 1', 'bg-dunboss3 i1 会 fist 2', 'bg-dunboss3 i1 会 gun 1', 'bg-dunboss3 i1 会 gun 2', 'bg-dunboss3 i2 会 sword 1', 'bg-dunboss3 i2 会 sword 2', 'bg-dunboss3 i2 会 fist 1', 'bg-dunboss3 i2 会 fist 2', 'bg-dunboss3 i2 会 gun 1', 'bg-dunboss3 i2 会 gun 2', 'bg-dunboss3 i3 会 sword 1', 'bg-dunboss3 i3 会 sword 2', 'bg-dunboss3 i3 会 fist 1', 'bg-dunboss3 i3 会 fist 2', 'bg-dunboss3 i3 会 gun 1', 'bg-dunboss3 i3 会 gun 2', 'bg-dunboss3 i1 字 sword', 'bg-dunboss3 i1 字 fist', 'bg-dunboss3 i1 字 gun', 'bg-dunboss3 i2 字 sword', 'bg-dunboss3 i2 字 fist', 'bg-dunboss3 i2 字 gun', 'bg-dunboss3 i3 字 sword', 'bg-dunboss3 i3 字 fist', 'bg-dunboss3 i3 字 gun', 'bg-dunbook', 'bg-dunshop look', 'bg-dunshop tap1', 'bg-dunshop tap2', 'bg-dunshop buy', 'bg-dunforge', 'bg-evoui'],
  adv: ['bg-adv2', 'bg-dunskill', 'bg-dunpet town', 'bg-dunpet sword', 'bg-dunpet fist', 'bg-dunpet gun', 'bg-duncard sword', 'bg-duncard fist', 'bg-duncard gun', 'bg-duntap cell', 'bg-duntap page', 'bg-dunhud', 'bg-dunpose', 'bg-dunach', 'bg-dunnums', 'bg-dun 7 foe1', 'bg-dun 7 foe2', 'bg-dun 7 foe3', 'bg-dunboss 看 430x932', 'bg-dunboss 看 820x1180', 'bg-dunboss 网', 'bg-dunboss2 f2 看 430x932', 'bg-dunboss2 f3 看 430x932', 'bg-dunboss2 f2 看 820x1180', 'bg-dunboss2 f3 看 820x1180', 'bg-dunboss2 f2 网', 'bg-dunboss2 f3 网', 'bg-dunboss3 i1 看 430x932', 'bg-dunboss3 i1 看 820x1180', 'bg-dunboss3 i1 网', 'bg-dunboss3 i2 看 430x932', 'bg-dunboss3 i2 看 820x1180', 'bg-dunboss3 i2 网', 'bg-dunboss3 i3 看 430x932', 'bg-dunboss3 i3 看 820x1180', 'bg-dunboss3 i3 网', 'bg-cam', 'bg-battle', 'bg-dgman', 'bg-dgmob', 'bg-skins', 'bg-skingone', 'bg-chessfx', 'bg-land', 'bg-man', 'bg-adv'],
  pages: ['bg-login', 'bg-load', 'bg-shop', 'bg-fuse', 'bg-teaching', 'bg-room', 'bg-lesson', 'bg-task', 'bg-me', 'bg-evo', 'bg-study', 'bg-ask', 'bg-make', 'bg-make2', 'bg-stick', 'bg-card', 'bg-whole', 'bg-bridge', 'bg-playsim', 'bg-pose', 'bg-tale', 'bg-onboard', 'bg-wide', 'bg-exped', 'bg-usage', 'bg-dig', 'bg-parent', 'bg-evogate', 'bg-kid'],
};
const SKIP = { 'bg-lib': '公用的工具', 'bg-planeview': '只拍照，给人看的', 'bg-playlv': '只拍照，给人看的' };
// 别的分支正在加的自测：先在这里占好位置，文件还没合并进来就先跳过（会提示），到了自动跑
const LATER = new Set(); // 文件还没到的自测先写这里，到了就删掉
const all = fs.readdirSync(DIR).filter((f) => /^bg.*\.mjs$/.test(f)).map((f) => f.slice(0, -4)); const known = new Set([...Object.values(GROUPS).flat().map((n) => n.split(' ')[0]), ...Object.keys(SKIP)]);
const lost = [...all.filter((f) => !known.has(f)).map((f) => `${f} 没写进任何一组`), ...[...known].filter((f) => !all.includes(f) && !LATER.has(f)).map((f) => `${f} 的文件没有了`)];
const here = (n) => all.includes(n.split(' ')[0]); // LATER 里的文件到了没有
{ const seen = new Set(); for (const n of Object.values(GROUPS).flat()) { if (seen.has(n)) lost.push(`「${n}」写了两遍`); seen.add(n); } }
for (const f of ['bg-play', 'bg-playboss']) { const has = new Set(Object.values(GROUPS).flat().filter((n) => n.startsWith(`${f} `)).flatMap((n) => n.split(' ').slice(1))); const keys = new Set([...fs.readFileSync(path.join(DIR, `${f}.mjs`), 'utf8').matchAll(/(?:want|await each)\('(\w+)'|only\.includes\('(\w+)'\)/g)].map((x) => x[1] || x[2])); for (const k of keys) if (!has.has(k)) lost.push(`${f} 里的 ${k} 没写进任何一组`); for (const k of has) if (!keys.has(k)) lost.push(`${f} 没有 ${k} 这一样（分组里写错了，会什么都不跑就算过）`); if (Object.values(GROUPS).flat().includes(f)) lost.push(`${f} 要写成带参数的几片，不带参数会整个再跑一遍`); }
if (lost.length) { console.log(lost.map((x) => `✗ ${x}（scripts/test-play.mjs）`).join('\n')); process.exit(1); }
const want = process.argv.slice(2); for (const g of want) if (!GROUPS[g]) { console.log(`✗ 没有「${g}」这一组：${Object.keys(GROUPS).join(' ')}`); process.exit(1); }
if (process.env.LIST) { for (const g of want) console.log(GROUPS[g].filter(here).join('\n')); process.exit(0); } // LIST=1 加组名：列出这一组跑哪些（check.yml 用它看要不要装 ffmpeg）
for (const d of ['', 'ults', 'skin3', 'gp', 'play2', 'man', 'ui']) fs.mkdirSync(path.join(DIR, 'out', d), { recursive: true });

// 随机数的种子（12-27，bg-lib.mjs）：这一趟每个自测用同一个，红了照着下面这行重跑就是同样的怪、同样的掉落
const SEED = process.env.SEED || '20261228'; console.log(`· 随机数种子 SEED=${SEED}${SEED === '0' ? '（没固定）' : ''}，单独重跑一项：SEED=${SEED} node scripts/mini-test/名字.mjs`);
const MAX = 10 * 60e3; const bad = []; const shaky = []; const took = []; const T0 = Date.now();
const run = (n, again) => new Promise((ok) => {
  const t0 = Date.now(); let out = ''; const p = spawn(process.execPath, [path.join(DIR, `${n.split(' ')[0]}.mjs`), ...n.split(' ').slice(1)], { cwd: ROOT, env: { ...process.env, SEED } }); const k = setTimeout(() => { out += '\n✗ 超过 10 分钟，停掉了'; p.kill('SIGKILL'); }, MAX);
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (c) => { clearTimeout(k); const good = c === 0 && !/^✗/m.test(out); if (!good) bad.push(n); else if (again) shaky.push(n); took.push([n, Math.round((Date.now() - t0) / 1000), good, again]); console.log(`${good ? '✓' : '✗'} ${n}（${Math.round((Date.now() - t0) / 1000)} 秒）`); if (!good) console.log([...out.split('\n').filter((l) => /^\s*✗/.test(l)), ...out.split('\n').filter((l) => l && !/^\s*[✓✗]/.test(l)).slice(-15)].map((l) => `    ${l.slice(0, 600)}`).join('\n')); ok(); });
});
for (const g of want.length ? want : Object.keys(GROUPS)) { const q = GROUPS[g].filter(here); for (const n of GROUPS[g].filter((x) => !here(x))) console.log(`– ${n}：文件还没有，先跳过（scripts/test-play.mjs 的 LATER）`); await Promise.all(Array.from({ length: g === 'alone' ? 1 : Number(process.env.N || 2) }, async () => { while (q.length) await run(q.shift()); })); }
// 自测里有不少「等一小会儿再看」，机器一忙就会看早了：没过的单独再跑一次，还不过才算错；第二次才过的写出来，常常这样的要去改那个自测
if (bad.length) { const list = bad.splice(0); console.log(`—— 没过的 ${list.length} 项，一个一个再跑一次`); for (const n of list) await run(n, true); }
if (shaky.length) console.log(`! 第二次才过：${shaky.join('、')}（老是这样就去改这个自测）`);
// GitHub 上把结果写进这次运行的摘要页：第二次才过的、每项几秒（配平分组时看）
if (process.env.GITHUB_STEP_SUMMARY) { try { const name = want.join(' ') || '全部'; fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`### 试玩 ${name}：${bad.length ? `${bad.length} 项没过` : '全部通过'}，${Math.round((Date.now() - T0) / 1000)} 秒（种子 ${SEED}）`, '', shaky.length ? `**第二次才过（老是这样就去改这个自测）：** ${shaky.map((n) => `\`${n}\``).join('、')}` : '没有「第二次才过」的。', bad.length ? `**没过：** ${bad.map((n) => `\`${n}\``).join('、')}` : '', '', '| 自测 | 秒 | 结果 |', '|---|---:|---|', ...took.map(([n, sec, good, again]) => `| \`${n}\` | ${sec} | ${good ? (again ? '第二次才过' : '过') : again ? '再跑还是没过' : '没过，再跑一次'} |`), ''].join('\n')); } catch (e) { console.log(`! 摘要没写进去：${e.message}`); } }
console.log(bad.length ? `✗ ${bad.length} 项没过：${bad.join('、')}` : `✓ 试玩全部通过（${Math.round((Date.now() - T0) / 1000)} 秒）`); process.exit(bad.length ? 1 : 0);
