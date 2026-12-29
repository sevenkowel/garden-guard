// 出图用量（2026-12-29，TAI-32）：数一数新画了几张，归到用途，记进 .ai-use.jsonl，./deploy/admin.sh use 会先跑它再一起报到后台
//   node scripts/art-use.mjs                      数 art-inbox/ 里新到的图（Codex、豆包 App 画的，拿不到价钱：只记张数，不编金额）
//   node scripts/art-use.mjs --dry                只看，不记
//   node scripts/art-use.mjs add 图… --for play --by ark --model 模型编号 --yuan 0.26
//                                                 用接口画的、知道花了多少的：画完马上报。不写 --yuan 就只记张数；报过的图上面那条不会再数
// 图放在别处时用环境变量 ART_INBOX。数过哪些记在 .art-use.json（不进仓库）：同一个名字、大小变了，算重画了一张
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { report } from './ai-report.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const inbox = path.resolve(process.env.ART_INBOX || path.join(root, 'art-inbox')); const file = process.env.ART_USE_FILE || path.join(root, '.art-use.json');
export const FOR = { role: 'img_role', play: 'img_play', home: 'img_home', class: 'img_class', other: 'img' };
const BY = { ark: '', codex: 'codex', doubao: 'doubao-app', hand: 'art-tool' }; // 供应商 → 没写 --model 时记成什么
// 文件夹名（去掉日期）→ 用途。认不出的算「别的」，不猜
const KIND = [
  ['class', /^(cls|study)/], ['home', /^(home|room|shop|task|ui|evoui|me|medal|rank|stage|banner|lobby|report|card|lab|bank|workshop|make|style)/],
  ['play', /^(play|plane|gear|road|hill|tower|dig|tale|raid|walk|dungeon|dg|evo|adv|battle_maps|sport|lvroad)/],
  ['role', /^(plants|gameplants|awaken|skin|reskin|hero|foes|monsters|cannon|kid|own|moves|redo|duo|mush|shot|bolt|ltn|elem|psn|gl|knock|skillfx|fill|xmas)/],
];
export const kindOf = (dir) => KIND.find(([, r]) => r.test(dir.replace(/^\d{4}-\d\d-\d\d-/, '')))?.[0] || 'other';
const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const die = (t) => { console.log(`✗ ${t}`); process.exit(1); };
const load = () => { let s; try { s = fs.readFileSync(file, 'utf8'); } catch { return {}; } try { return JSON.parse(s); } catch { return die('.art-use.json 读坏了：先看看它，别直接删，删了会把以前的图再数一遍'); } };
const save = (o) => { fs.writeFileSync(`${file}.tmp`, JSON.stringify(o)); fs.renameSync(`${file}.tmp`, file); };
const keyOf = (f) => path.relative(inbox, path.resolve(f));

function scan(dry) {
  if (!fs.existsSync(inbox)) { console.log(`这台电脑上没有 ${path.basename(inbox)} 文件夹，没有图要数`); return; }
  const seen = load(); const sum = new Map();
  for (const dir of fs.readdirSync(inbox, { withFileTypes: true })) {
    if (!dir.isDirectory() || /^[._]/.test(dir.name)) continue;
    for (const f of fs.readdirSync(path.join(inbox, dir.name), { withFileTypes: true })) { // 只数这一层：里面的 _ref、对比图不是新画的
      if (!f.isFile() || /^[._]/.test(f.name) || !/\.(png|jpe?g|webp)$/i.test(f.name)) continue;
      const k = path.join(dir.name, f.name); const st = fs.statSync(path.join(inbox, k)); if (seen[k] === st.size) continue; seen[k] = st.size;
      const g = `${dayOf(st.mtimeMs)}|${kindOf(dir.name)}`; sum.set(g, (sum.get(g) || 0) + 1);
    }
  }
  const all = [...sum.values()].reduce((a, b) => a + b, 0); if (!dry && all) { save(seen); for (const [g, n] of sum) { const [day, kind] = g.split('|'); report({ use: FOR[kind], p: 'hand', model: BY.hand, n, yuan: null, day }); } }
  console.log(all ? `${dry ? '会记' : '记下了'} ${all} 张新图（只有张数，不知道花了多少钱）` : '没有新的图');
}
function add(a) {
  const o = { for: 'other', by: 'hand', model: '', yuan: null }; const files = [];
  for (let i = 0; i < a.length; i++) { const m = /^--(for|by|model|yuan)$/.exec(a[i]); if (m) o[m[1]] = a[++i] ?? ''; else if (a[i].startsWith('--')) die(`不认识 ${a[i]}`); else files.push(a[i]); }
  if (!Object.hasOwn(FOR, o.for)) die(`--for 要写 ${Object.keys(FOR).join(' / ')} 里的一个`); if (!Object.hasOwn(BY, o.by)) die(`--by 要写 ${Object.keys(BY).join(' / ')} 里的一个`);
  const model = o.model || BY[o.by]; if (!/^[\w.:/-]{2,60}$/.test(model)) die('用接口画的要写 --model 模型编号'); if (o.yuan !== null) { const y = Number(o.yuan); if (o.yuan === '' || !Number.isFinite(y) || y < 0) die('--yuan 要写数字；不知道就别写'); o.yuan = y; }
  if (!files.length) die('要写上画出来的图'); for (const f of files) if (!fs.existsSync(f)) die(`没有这个文件：${f}`);
  const seen = load(); for (const f of files) { const k = keyOf(f); if (!k.startsWith('..')) seen[k] = fs.statSync(f).size; } save(seen);
  report({ use: FOR[o.for], p: o.by, model, n: files.length, yuan: o.yuan }); console.log(`记下了 ${files.length} 张，${o.yuan === null ? '不知道多少钱' : `${o.yuan} 元`}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const a = process.argv.slice(2); if (a[0] === 'add') add(a.slice(1)); else if (a.some((x) => x !== '--dry')) die('用法见文件开头'); else scan(a.includes('--dry')); }
