// 雾海传说藏宝馆自测（12-30，约 6 秒）：node scripts/test-dun-foes.mjs [小怪|收集|间数]，不写就全部；check.sh 里一段一项
//   起因：藏宝馆里 20 种小怪，打倒多少只都不亮——一趟只记一共打倒几只，没分是哪种。以前的自测是手写一份「什么都有」的存档，所以查不出「根本没人记」
//   所以这里不手写数：真的开局、真的把怪打倒、用那一趟交出来的记录去推存档，再看亮没亮。以后加新怪、新大王、新装备忘了接，这里会不过
import * as D from '../public/js/dun/data.js'; import * as I from '../public/js/dun/items.js'; import * as M from '../public/js/dun/meta.js'; import { makeRun, FOE } from '../public/js/dun/core.js'; import { oldFoes, oldRooms } from '../public/js/dun/old-foes.js'; import { useCls } from '../public/js/dun/cls.js'; import { play, statAt } from './sim-dun.mjs';
const PART = process.argv[2] || ''; if (PART && !['小怪', '收集', '间数'].includes(PART)) { console.log(`✗ 没有「${PART}」这一段，有：小怪、收集、间数`); process.exit(1); } let bad = 0; let n = 0; const ok = (v, t) => { n++; if (!v) { bad++; if (bad < 25) console.log('✗', t); } }; const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0); const DAY = '2026-12-30'; const O = { free: true, day: DAY }; let id = 0; const ev = (e) => { id++; return { type: 'rdup', id: `t${id}`, ts: 1e12 + id, day: DAY, ...e }; }; const end = (r) => ev({ key: 'dn:end', ...r }); const strip = ({ foes, ...r }) => { void foes; return r; }; const older = (r) => ({ ...strip(r), rooms: r.rooms - (r.hidden ? 1 : 0) }); /* 老版本的记录：没分种类，找到暗门的那间没算进打完几间（12-30 才修） */
const same = (m) => { const { foes, ids, ...r } = m; void foes; void ids; return JSON.stringify(r, (k, v) => (v instanceof Set ? [...v] : typeof v === 'function' ? 0 : v)); }; // 除了打倒几只，别的都要一样
const nameOf = (k) => D.BOSS[k]?.n || D.FOES[k[0]]?.[k.slice(2)] || k;

// ---------- 名单：藏宝馆、怪物卡、会出场的怪，三份要对得上 ----------
ok(new Set(D.FOE_IDS).size === D.FOE_IDS.length && D.FOE_IDS.every((k) => nameOf(k) !== k), '藏宝馆的名单有重复，或者有怪没名字'); ok([...D.FOE_IDS].sort().join() === [...I.CARD_IDS].sort().join(), '藏宝馆和怪物卡的名单不一样');
ok(Object.keys(D.BOSS).every((k) => D.FOE_IDS.includes(k)), '有大王没进藏宝馆'); for (const r of D.REGS) ok(Object.keys(FOE).filter((k) => k !== 'boss').every((k) => D.FOES[r][k]), `${D.REG[r].n}：core.js 里会打架的怪，data.js 的 FOES 里没写名字，藏宝馆就没有这一格`);

// ---------- 真的打：每一处从第一间清到大王。each 是暗门找不找、走哪扇门 ----------
const clear = ({ dun, diff = 0, seed, cls = 'sword', secret = 0, door = 0, stop = 9, quit = '', each = null }) => {
  const g = makeRun({ seed, dun, diff, cls, stat: { atk: 9e6, hp: 9e9 } }); const seen = {}; const kill = {}; const has = new Set(); let i = 0;
  for (; i < 60 * 400 && !g.done && !(g.room >= stop) && !(quit && g.D.kind === quit); i++) {
    const { h } = g; h.inv = 9; g.input = { mx: 0, my: 0 }; for (const f of g.foes) if (f.k !== 'boss' && !has.has(f)) { has.add(f); seen[f.k] = (seen[f.k] || 0) + 1; }
    for (const f of g.foes) if (!f.dead && f.st !== 'intro' && f.z <= 0) { f.inv = 0; f.armor = 0; g.hitFoe(f, { dmg: 9, kind: 'blow', dir: 1, any: 1, ground: 1 }); }
    const s = secret && g.open && g.st === 'fight' && g.props.find((p) => p.k === 'secret'); if (s && !s.broken) { h.x += Math.max(-9, Math.min(9, s.x - 40 - h.x)); h.y = s.y + 14; h.face = 1; if (Math.abs(s.x - 40 - h.x) < 12 && i % 20 === 0) g.press('atk'); } else if (s && g.hid) { h.x = g.hid; h.y = 10; } else if (!g.lock || g.open) { h.x += 7; if (g.open) h.y = door ? 80 : 30; }
    const tally = () => { for (const e of g.ev) if (e.ev === 'dead') kill[e.k] = (kill[e.k] || 0) + 1; g.ev.length = 0; }; tally(); g.step(1 / 60); if (each) each(g); tally();
  } return { g, r: g.result(), seen, kill };
};
const runs = []; const met = new Set(); const T0 = Date.now(); let k = 0;
for (const d of D.DUN) for (const diff of [0, 1, 2]) { k++; const { r, seen, kill } = clear({ dun: d.id, diff, seed: k * 7717 + 3, cls: ['sword', 'fist', 'gun'][k % 3], secret: k % 2, door: k % 4 > 1 }); const T = `${d.n}·${D.DIFF[diff].n}`; ok(r.win, `${T} 没打完`); ok(JSON.stringify(Object.entries(r.foes).sort()) === JSON.stringify(Object.entries(kill).sort()), `${T} 记的 ${JSON.stringify(r.foes)}，真的打倒 ${JSON.stringify(kill)}`); ok(sum(r.foes) + 1 === r.kills, `${T} 每种加起来 ${sum(r.foes)} + 大王，和总数 ${r.kills} 对不上`); for (const q in seen) met.add(`${d.reg}_${q}`); met.add(r.bossK); runs.push(r); }
for (const q of D.FOE_IDS) ok(met.has(q), `${D.REG[q[0]].n}的${nameOf(q)}在游戏里遇不到，藏宝馆这一格永远不亮`); for (const q of met) ok(D.FOE_IDS.includes(q), `${q} 会出场，藏宝馆里却没有`);
ok(runs.some((r) => r.hidden) && new Set(runs.map((r) => r.fork)).size > 2, '暗门、三种岔路都要走到');

if (!PART || PART === '间数') {
// ---------- 打完几间：找没找到暗门都一样，每一帧都对（暴击、经验、半路存的都用这个数） ----------
const rec = { win: 0, half: 0, sec: 0, host: new Set() }; const watch = (T, seen) => { let clears = 0; let was = ''; return (g) => { for (const e of g.ev) if (e.ev === 'clear' && !g.D.boss) clears++; const r = g.result().rooms; if (r !== clears) seen.bad ||= `${T}：清完 ${clears} 间，记的是 ${r}（${g.D.kind || '第 ' + g.room}，${g.st}）`; const at = `${g.room}${g.D.kind === 'secret' ? 's' : ''}`; if (at !== was) { was = at; const want = g.room + (g.D.kind === 'secret' ? 1 : 0); if (g.D.kind === 'secret') { rec.sec++; rec.host.add(g.room); } if (g.s.rooms !== want) seen.bad ||= `${T}：走进${g.D.kind === 'secret' ? '暗室' : `第 ${g.room + 1} 间`}时前面打完 ${want} 间，暴击按 ${g.s.rooms} 间算`; } }; };
for (let i = 0; i < 45; i++) { const d = D.DUN[i % 15]; const diff = i % 3; const seed = i * 7919 + 13; const l = [0, 1].map((secret) => { const seen = {}; const { r } = clear({ dun: d.id, diff, seed, secret, door: i % 2, each: watch(`${d.n}${secret ? '（找暗门）' : ''}`, seen) }); ok(!seen.bad, seen.bad); return r; }); ok(l[0].win && l[1].win && l[0].rooms === 5 && l[1].rooms === 5 && !l[0].hidden, `${d.n} 打赢了：没找暗门 ${l[0].rooms} 间，找了 ${l[1].rooms} 间，都该是 5`); const w = (r) => JSON.stringify(M.rewardOf({ dun: d.id, diff, win: true, grade: 'A', rooms: r.rooms, lv: 20 })); ok(w(l[0]) === w(l[1]) && w(l[1]) === w({ rooms: 4 }), `${d.n} 打赢的奖励跟着间数变了`); rec.win += l[1].hidden; }
for (let i = 0; i < 60; i++) { const d = D.DUN[i % 15]; const stop = 1 + (i % 4); const l = [0, 1].map((secret) => clear({ dun: d.id, diff: i % 3, seed: i * 6007 + 3, secret, stop: stop + 1 }).r); ok(l[0].rooms === stop + 1 && l[1].rooms === stop + 1, `${d.n} 打完 ${stop + 1} 间就走：没找暗门 ${l[0].rooms}，找了 ${l[1].rooms}`); const g = (r) => JSON.stringify(M.rewardOf({ dun: d.id, diff: i % 3, win: false, rooms: r.rooms, lv: 20 })); ok(g(l[0]) === g(l[1]), `${d.n} 打完一样多间，半路走人的奖励不一样`); rec.half += l[1].hidden; }
for (let i = 0; i < 15; i++) { const { g, r } = clear({ dun: D.DUN[i].id, seed: i * 50021 + 9, secret: 1, quit: 'secret' }); ok(g.D.kind === 'secret' && r.rooms === g.room + 1, `${D.DUN[i].n} 在暗室里直接退出：该算 ${g.room + 1} 间，记了 ${r.rooms}`); }
ok(rec.win > 20 && rec.half > 15 && rec.host.size === 3, `暗门走得太少，查不出来：${rec.win} ${rec.half} ${[...rec.host]}`);
// 以前存的记录：写着几间就是几间，不回头补经验
for (const win of [false, true]) for (const rooms of [0, 1, 3, 4]) { const a = M.metaOf([end({ dun: 's2', diff: 0, win, rooms, grade: 'A', kills: 9, seed: 5, hidden: 1 })], O); const b = M.metaOf([end({ dun: 's2', diff: 0, win, rooms, grade: 'A', kills: 9, seed: 5, hidden: 0 })], O); ok(a.lv === b.lv && a.exp === b.exp && a.gold === b.gold && a.mats.stone === b.mats.stone, `老记录找过暗门的，经验或金币被改了（${win ? '打赢' : `半路 ${rooms} 间`}）`); }
console.log(`间数：找到暗门打赢 ${rec.win} 趟、半路走 ${rec.half} 趟，暗门藏过第 ${[...rec.host].sort().map((x) => x + 1).join('、')} 间`);
}
if (!PART || PART === '小怪') {
// ---------- 记进存档：每种都亮，只数一次；一只没打的地方不亮 ----------
{ const evs = runs.map(end); const m = M.metaOf(evs, O); for (const q of D.FOE_IDS) { const want = D.BOSS[q] ? runs.filter((r) => r.bossK === q).length : runs.filter((r) => r.dun[0] === q[0]).reduce((a, r) => a + (r.foes[q.slice(2)] || 0), 0); ok(want > 0 && m.foes[q] === want, `${nameOf(q)} 打倒 ${want} 只，藏宝馆写着 ${m.foes[q] || 0}`); } ok(sum(m.foes) === m.kills, `藏宝馆加起来 ${sum(m.foes)}，一共打倒 ${m.kills}`);
  ok(same(M.metaOf([...evs, ...evs, ...runs.map(end)], O)) === same(m) && sum(M.metaOf([...evs, ...runs.map(end)], O).foes) === sum(m.foes), '同一趟交了两遍，数了两次'); let s = M.metaOf([], O); for (const e of evs) s = M.stepOf(s, e); ok(JSON.stringify(s.foes) === JSON.stringify(m.foes), '一条一条接着算，和整份重放不一样');
  for (const r of D.REGS) { const one = M.metaOf(runs.filter((x) => x.dun[0] === r).map(end), O).foes; ok(Object.keys(one).every((q) => q[0] === r) && Object.keys(one).length === D.FOE_IDS.filter((q) => q[0] === r).length, `只打${D.REG[r].n}，亮的不对：${Object.keys(one)}`); }
  const t = end({ dun: 'z1', diff: 0, win: false, seed: 5, rooms: 0, kills: 2, foes: { bee: 2 } }); const u = M.metaOf([t], O).foes; ok(u.z_bee === 2 && Object.keys(u).length === 1, '一间没清完就倒下，打倒的也算');
  for (const foes of [{ grunt: -3, bee: 'x', stump: null }, [], 'x', 7, { __proto__: null, zz: 3, boss: 9 }, JSON.parse('{"__proto__":{"grunt":3}}')]) { const z = M.metaOf([end({ dun: 'f1', diff: 0, win: false, rooms: 0, kills: 9, foes })], O).foes; ok(!Object.keys(z).length, `坏记录也算了 ${JSON.stringify(foes)}`); } ok(M.metaOf([end({ dun: 'f1', diff: 0, kills: 5, foes: { grunt: 1e9 } })], O).foes.f_grunt === 5, '一种比总数还多'); }

// ---------- 老记录（没分种类的）：能数回来的补上，一只都不多补；别的一点不变 ----------
{ const evs = runs.map((r) => end(older(r))); const m = M.metaOf(evs, O); const now = M.metaOf(evs.map((e, i) => ({ ...e, foes: runs[i].foes })), O); ok(same(m) === same(now), '补数以后，金币、材料、卡、成就变了'); let a = 0; let b = 0; for (const q of D.FOE_IDS) { ok(m.foes[q] > 0 && m.foes[q] <= now.foes[q] && (!D.BOSS[q] || m.foes[q] === now.foes[q]), `${nameOf(q)}：老记录补 ${m.foes[q] || 0}，真的 ${now.foes[q]}`); if (!D.BOSS[q]) { a += m.foes[q]; b += now.foes[q]; } } console.log(`老记录补回 ${a} / ${b} 只小怪（取一定有的那么多）`);
  // 半路倒下、找到暗门、岔路没记下来、手慢手快的假人：都不许多补
  let more = 0; const chk = (r, t, old = older(r)) => { const o = oldFoes(old); for (const q in o) if (o[q] > (r.foes[q] || 0)) { more++; ok(false, `${t} 多补了：${JSON.stringify(o)}，真的 ${JSON.stringify(r.foes)}`); } }; for (let i = 0; i < 90; i++) { const d = D.DUN[i % 15]; const { r } = clear({ dun: d.id, diff: i % 3, seed: i * 104729 + 11, secret: i % 2, door: i % 4 > 1, stop: 1 + (i % 5) }); chk(r, `${d.n} 打到第 ${1 + (i % 5)} 间`); } for (let i = 0; i < 15; i++) { const d = D.DUN[i]; const { g } = play({ seed: i * 977 + 5, dun: d.id, diff: i % 3, stat: statAt(D.dunLv(d.id, i % 3), 0.5), slow: 1 }); chk(g.result(), `假人打${d.n}`); }
  for (let i = 0; i < 30; i++) { const d = D.DUN[i % 15]; const { g, r } = clear({ dun: d.id, diff: i % 3, seed: i * 50021 + 9, secret: 1, quit: 'secret' }); ok(g.D.kind === 'secret', `${d.n} 没走进暗室`); chk(r, `${d.n} 在暗室里直接退出`, strip(r)); /* 老版本在暗室里退出时，藏暗门的那间是算上的 */ } ok(!more, '老记录多补了');
  // 抄下来的排法：现在的 layRooms 没改过时要一模一样；改了以后这一条可以删，old-foes.js 不许跟着改（下面那串数看着它）
  const C = { grunt: 'g', stump: 't', shaman: 's', bee: 'b' }; let off = 0; for (const d of D.DUN) for (const diff of [0, 1, 2]) for (let s = 1; s < 12; s++) { const seed = s * 99991; const now2 = makeRun({ seed, dun: d.id, diff }).rooms.slice(0, 5).map((r, i) => (i === 2 ? '' : r.waves.flatMap((w) => w.foes).map((f) => C[f.toLowerCase()]).join(''))).join('|'); if (![2, 3, 4].some((q) => oldRooms(d.id, diff, seed, q).join('|') === now2)) off++; } ok(!off, `抄的排法有 ${off} 份对不上`);
  let h = ''; for (const d of D.DUN) for (const diff of [0, 1, 2]) for (const q of [2, 3, 4]) h += oldRooms(d.id, diff, 20261230, q).join('|'); ok(M.hash(h) === 3378164745, `old-foes.js 的排法被改了，孩子以前补上的数会变（${M.hash(h)}）`);
  { const e = older(runs[0]); ok(oldFoes(e) === oldFoes({ ...e }) && Object.isFrozen(oldFoes(e)), '同一条老记录每次重放都重新数一遍，存档一多就卡'); }
  // 一只都算不出来的不猜；掉过卡的那种至少打倒过一只；大王照旧
  const z = (e) => M.metaOf([end({ dun: 'f1', diff: 0, win: false, kills: 9, ...e })], O).foes; ok(!Object.keys(z({ rooms: 3 })).length && !Object.keys(z({ seed: 7, rooms: 0 })).length && !Object.keys(z({ seed: 7, rooms: 'x' })).length, '没有种子、一间没清完的，不该补'); ok(JSON.stringify(z({ rooms: 0, cards: ['bee', 'x'] })) === '{"f_bee":1}', '掉过卡的那种要亮'); ok(!Object.keys(z({ seed: 7, rooms: 5, kills: 0 })).length, '一只没打倒的也补了');
  // 两台设备：一台新一台旧，混在一起
  const mix = M.metaOf(evs.map((e, i) => (i % 2 ? e : { ...e, foes: runs[i].foes })), O).foes; ok(D.FOE_IDS.every((q) => mix[q] >= m.foes[q] && mix[q] <= now.foes[q]), '新旧记录混着，数不对'); }

}
if (!PART || PART === '收集') {
// ---------- 别的格子用同样的办法查：装备、整套、怪物卡、成就，全从记录推，不手写 ----------
for (const cls of ['sword', 'fist', 'gun']) {
  useCls(cls); const L = [ev({ key: 'dn:book' })]; let m = M.metaOf(L, O); const push = (e) => { L.push(e); m = M.stepOf(m, e); }; const act = (op) => { const e = M.eventOf(m, op); if (e) push(ev(e)); return !!e; }; const T = (t) => `${cls}：${t}`;
  for (const r of [...runs, ...runs.map((x) => ({ ...x, seed: x.seed + 1 }))]) push(end(r)); // 打倒几只、暗门、过关都是真打出来的
  for (const [i, it] of I.NAMED_IDS.entries()) { const X = I.ITEMS[it]; push(end({ dun: X.dun, diff: 2, win: false, seed: 9e5 + i, rooms: 0, loot: [{ id: it, q: Math.max(X.q, 3), lv: 40, r: i }] })); ok(m.have[it] != null && m.by[m.book[it]]?.id === it, T(`捡到${X.n}，图鉴没亮`)); }
  for (const s of Object.keys(I.SETS)) { const v = M.setInfo(s, m); ok(v.parts.length === v.max && v.parts.every((p) => p.got), T(`${v.n}收齐了，没算齐`)); } ok(m.achSet.has('i_75') && m.achSet.has('i_set') && m.achSet.has('i_5'), T('收齐装备的成就没亮'));
  for (const c of I.CARD_IDS) { const boss = !!D.BOSS[c]; push(end({ dun: D.DUN.find((d) => (boss ? d.boss === c : d.reg === c[0])).id, diff: 0, win: false, seed: 8e5 + I.CARD_IDS.indexOf(c), rooms: 0, cards: [c === 'f_tree' ? 'boss' : c[0] === 'f' && !boss ? c.slice(2) : c] })); /* 局里记的是图名 */ ok(m.cardSeen[c], T(`捡到${I.CARDS[c].n}没记上`)); }
  { const q = M.metaOf([end({ dun: 'f3', diff: 2, win: true, seed: 1, cards: ['grunt', 'stump', 'shaman', 'bee', 'boss'] })], O); ok(Object.keys(q.cards).length === 5, T(`一趟掉了五张卡，只收到 ${Object.keys(q.cards).length} 张`)); }
  // 剩下的成就：交一批「打得很好」的记录，再把铺子里的事真的做一遍
  for (let i = 0; i < 120; i++) { const d = D.DUN[i % 15]; push(end({ dun: d.id, diff: 2, win: true, t: 150, grade: 'SSS', best: 210, hurt: 1, kills: 45, elites: 5, breaks: 5, perfect: 4, hidden: 1, rooms: 5, bossK: d.boss, seed: 7e5 + i, mats: { stone: 40, ore: 40, frag: 9, gold: 2000, gems: ['red', 'red', 'red'] } })); }
  act({ k: 'best' }); for (let i = 0; i < 60 && m.maxPlus < 10; i++) act({ k: 'plus', slot: 'weapon' }); for (let l = 1; l < 5; l++) while (m.gems.red[l - 1] >= 3 && act({ k: 'merge', c: 'red', l })); act({ k: 'gem', slot: 'weapon', i: 0, c: 'red', l: m.gems.red.findIndex((v) => v > 0) + 1 }); act({ k: 'craft', it: 'f_head', q: 3 }); act({ k: 'card', slot: 'head', card: 'f_grunt' }); for (const lv of [5, 10]) for (const s of D.ownSkills(60).slice(0, lv === 5 ? 99 : 1)) for (let l = (m.sk.lv[s] || 1) + 1; l <= lv; l++) act({ k: 'sk', s, lv: l });
  for (let i = 0; i < 1500 && m.maxPlus < 20; i++) if (!act({ k: 'plus', slot: 'weapon' })) push(end({ dun: 'f1', diff: 0, win: false, seed: 5e5 + i, rooms: 0, mats: { stone: 40, gold: 2000 } })); /* 最后才敲到 +20，免得花光了钱，上面几样做不成；石头、金币不够：再交一趟只带材料的，别的数不涨 */
  act({ k: 'awq' }); act({ k: 'awaken' }); for (const a of I.ACH) ok(m.achSet.has(a.id), T(`成就「${a.n}」该拿到却没亮（${a.get(m)} / ${a.to}）`)); for (const q of I.QUEST) ok(q.get(m) >= q.to, T(`任务「${q.n}」做了却不算（${q.get(m)} / ${q.to}）`));
  ok(I.DAILY.filter((q) => q.id !== 'd_break').every((q) => q.get(m.T) >= q.to), T(`每天的小事做了却不算：${I.DAILY.filter((q) => q.get(m.T) < q.to).map((q) => q.n)}`)); push(end({ dun: 'f1', diff: 0, win: false, seed: 6e5, rooms: 0, loot: Array.from({ length: 6 }, (_, i) => ({ id: 'b_ring', q: 0, lv: 1, r: i })) })); act({ k: 'break', uids: m.bag.map((p) => p.uid) }); ok(m.T.broke >= 5, T('分解了不算'));
} useCls('sword');
// 上面用到的每个数，局里真的会涨：连击、破招、精英是假人自己打出来的，完美闪避也是
{ const t = { best: 0, breaks: 0, perfect: 0, elites: 0, kills: 0, rooms: 0 }; for (const cls of ['sword', 'fist', 'gun']) { const u = { ...t }; for (let i = 0; i < 4; i++) { useCls(cls); const r = play({ seed: i * 31 + 9, dun: ['f1', 'f3', 's1', 'w1'][i], diff: 1, cls, stat: statAt(20) }).g.result(); for (const q in u) u[q] += r[q] || 0; } for (const q in u) ok(u[q] > 0, `${cls} 打了四趟，${q} 一直是 0`); } useCls('sword'); }
}
console.log(bad ? `✗ ${bad} 处不对` : `✓ 藏宝馆 ${D.FOE_IDS.length} 种怪都遇得到、记得上，${n} 项都对（${((Date.now() - T0) / 1000).toFixed(1)} 秒）`); process.exit(bad ? 1 : 0);
