// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的局外部分（12-22 总方案）：行动币、特勤处、枪和配件、装备、工时生产、三个部门、契约、大红保底、难度、兄弟背包、每周行动榜。只算数，界面在 raid-hub.js / raid-pages.js
//   全从记录里推出来，不另存状态：带出来的东西 = lesson（raid: true）的 keep + pay；买、卖、升级、造、出发带走、理赔都是 rdup 记录
//   rdup 的字段：use 花掉的物资、pay 得到的物资、coin 行动币（花掉是负的）、gear 装备。key 见 base() 里的 step
//   第一次打开新版大厅记一条 eco:start（送 5 万）；从那以后的答题才算工时、门禁卡、部门任务。以前的记录照样算物资、设施、枪
//   每天前 3 局算数，之后是练习局（free: true）：照样玩，东西不入库、不花钱、没有行动币
import * as S from '../../web/store.js';
import { LESSON } from '../../web/data.js';
import { ITEMS, FINDS, REDS } from './raid-map.js';
const FKEY = new Set(FINDS.map((f) => f.k)); // 收集册里有的
import { START, FIND_COIN, BUYK, LEVELS, HQ_NEED, ST_COIN, GUN_COIN, MOD_COIN, GEAR, GK, gearWorth, HOURS_DAY, CARDS_DAY, profLv } from './raid-eco.js';
import { art, opSheet } from './raid-walk.js';
import { WORKS, works } from './wk.js';
import { isDev } from '../../web/platform.js';
import { learnFast } from './raid-calc.js';

export const PER_DAY = 3; // 每天算数的局数

// mag 弹匣、rate 两发隔多久、dmg 一发几点、range 打多远、spread 散布、move 开火时走多快、pel 一次几颗、push 打退、pierce 打穿
export const GUNS = [
  { key: 'rifle', name: '突击步枪', tip: '什么都能打', mag: 18, rate: 150, dmg: 1, range: 330, spread: 0.07, move: 0.75, bar: [3, 3, 3] },
  { key: 'smg', name: '冲锋枪', tip: '射得快，边跑边打', mag: 30, rate: 88, dmg: 0.65, range: 245, spread: 0.15, move: 1, bar: [2, 5, 2], need: 1, cost: { shard: 2, pencil: 1 } },
  { key: 'shotgun', name: '霰弹枪', tip: '贴近了一枪一片', mag: 6, rate: 620, dmg: 0.75, range: 200, spread: 0.4, move: 0.8, pel: 7, push: 24, bar: [5, 1, 1], need: 1, cost: { shard: 2, bear: 1 } },
  { key: 'sniper', name: '狙击枪', tip: '打得远，能打穿', mag: 6, rate: 900, dmg: 5.5, range: 540, spread: 0, move: 0.5, pierce: true, bar: [5, 1, 5], need: 2, cost: { compass: 2, key: 1 } },
  { key: 'lmg', name: '轻机枪', tip: '弹匣大，走得慢', mag: 42, rate: 115, dmg: 0.95, range: 310, spread: 0.12, move: 0.5, bar: [3, 4, 3], need: 3, cost: { radio: 2, hoe: 1, staff: 1 } },
];
export const MODS = [
  { key: 'mag', name: '扩容弹匣', tip: '子弹多四分之一', need: 1, cost: { rope: 2, shard: 1 } },
  { key: 'bolt', name: '快速枪机', tip: '射得快一点', need: 1, cost: { pencil: 2, compass: 1 } },
  { key: 'grip', name: '稳定握把', tip: '子弹不乱飘', need: 2, cost: { book: 1, burger: 2 } },
  { key: 'barrel', name: '长枪管', tip: '打得更远', need: 2, cost: { radio: 1, map: 1 } },
  { key: 'sight', name: '红点瞄准', tip: '暴击多一成', need: 3, cost: { seed: 1, hat: 1 } },
];
for (const g of GUNS) g.img = `/sprites/raid/gun_${g.key}.webp`; for (const m of MODS) m.img = `/sprites/raid/mod_${m.key}.webp`;
// 特制枪（12-25）：局里捡样枪，在花园工坊学会一个本领才归自己。每把长在一种普通枪上（熟练度也算在那种枪上），多一样打法，伤害差不多；没有专属改装
export const SGUNS = [
  { key: 'fire', base: 'shotgun', name: '火焰霰弹枪', tip: '打中会烧，倒下时点着旁边的', dmg: 0.5, push: 10, c: '#ff8a3c' },
  { key: 'ice', base: 'smg', name: '冰霜冲锋枪', tip: '打中变慢，打多了会冻住', dmg: 0.57, c: '#7fd8ff' },
  { key: 'bolt', base: 'rifle', name: '闪电步枪', tip: '电会跳到旁边两只怪身上', dmg: 0.92, c: '#ffe066' },
].map((g) => { const b = GUNS.find((x) => x.key === g.base); return { ...b, ...g, need: 0, cost: null, sp: g.key, img: ITEMS[`g_${g.key}`].img }; });
const GK2 = Object.fromEntries([...GUNS, ...SGUNS].map((g) => [g.key, g])); // gunOf：不认识的当突击步枪；baseOf：特制枪长在哪种枪上
export const gunOf = (k) => GK2[k] || GUNS[0]; export const baseOf = (k) => gunOf(k).base || gunOf(k).key;
export const opImg = (op, gun = 'rifle') => art(`op_${op}_${gun}`, `/sprites/raid/op_${op}_${gunOf(gun).key}.webp`); // 干员拿着这把枪的样子（4 个干员 × 8 把枪）
export const sheetOf = (op, gun) => opSheet(op, gun) || opSheet(op, baseOf(gun));
// 门票（12-25）：先学再玩。今天做 1 个任务开第 1 局、作业写完开第 2 局、课堂过关一组开第 3 局；练习局要作业写完
//   返回 { open 开了几局, free 能不能打练习局, next 下一局怎么开 { t, go } }
export function ticketOf({ task, gate, cls, dev }) { if (dev) return { open: PER_DAY, free: true, next: null, list: [] }; const l = [[task, '完成 1 个任务，开 1 局', 'task'], [gate, '作业写完，再开 1 局', 'task'], [cls, '课堂过关一组，再开 1 局', 'class']]; const no = l.find((x) => !x[0]); return { open: l.filter((x) => x[0]).length, free: !!gate, next: no ? { t: no[1], go: no[2] } : null, list: l.map((x) => ({ ok: !!x[0], t: x[1] })) }; }
export const STATIONS = [
  { key: 'bench', name: '工作台', img: '/sprites/raid/st_bench.webp', ups: ['能造冲锋枪、霰弹枪和 2 种配件', '能造狙击枪和 2 种配件', '能造轻机枪和红点瞄准'], cost: [{ shard: 2, rope: 1 }, { radio: 1, shard: 3 }, { hoe: 1, radio: 2, staff: 1 }] },
  { key: 'range', name: '靶场', img: '/sprites/raid/st_range.webp', ups: ['暴击 +6%，开放闪光弹', '两种投掷物各多带 1 个，开放冰冻弹', '暴击 +8%'], cost: [{ sticker: 2, pencil: 1 }, { ball: 1, compass: 1 }, { map: 1, ball: 2, hat: 1 }] },
  { key: 'med', name: '医疗站', img: '/sprites/raid/st_med.webp', ups: ['生命 +15', '医疗包多带 1 个', '生命 +20'], cost: [{ snack: 2, drink: 2 }, { burger: 3, book: 1 }, { seed: 2, book: 1, ring: 1 }] },
  { key: 'store', name: '仓库', img: '/sprites/raid/st_store.webp', ups: ['背包加一列', '安全箱加一列', '背包再加一行'], cost: [{ bear: 1, pencil: 2 }, { book: 2, bear: 1 }, { lego: 1, key: 2, pig: 1 }] },
  { key: 'hq', name: '指挥中心', img: art('st_hq', '/sprites/hall1/b_tasks.webp'), ups: ['开放「机密」难度', '开放「绝密」难度', '契约的行动币多一半'], cost: [{ shard: 2, pencil: 2 }, { map: 1, compass: 2 }, { key: 2, radio: 2, ring: 1 }] },
];

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
export const rng = (seed) => { let a = hash(seed); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const runsOf = (kid) => S.derive(kid).lessons.filter((l) => l.raid);

// 保底：连着几局没见到大红，从第 4 局起概率往上加，第 10 局必出
export const pityP = (n) => (n >= 9 ? 1 : n < 3 ? 0 : (n - 2) * 0.1);
// 难度：撤出来就难一点，没撤出来就容易一点；三档各算各的，稳定下来大约撤出 75% / 65% / 55%
export function easeOf(runs, lv = 0) { const L = LEVELS[lv]; let e = L.from; for (const l of runs) if (l.why !== 'quit' && (l.lv || 0) === lv) e = Math.max(0.55, Math.min(2.2, e + (l.why === 'ok' ? L.ease[0] : -L.ease[1]))); return e; }
const count = (l) => { const o = {}; for (const k of l || []) o[k] = (o[k] || 0) + 1; return o; };
// 一天答对几题：课堂、复习、对战前答题、游戏里的题、行动，都算
const rightOf = (e) => (e.type === 'lesson' || e.type === 'quiz' ? e.correct || 0 : e.type === 'gquiz' ? Object.values(e.ru || {}).reduce((a, r) => a + (r[0] || 0), 0) : 0);

export function base(kid = S.currentKid()) {
  const d = S.derive(kid); const runs = d.lessons.filter((l) => l.raid); const have = {}; const ever = {}; const lv = { bench: 0, range: 0, med: 0, store: 0, hq: 0 }; const own = new Set(['rifle']); const claimed = new Set(); const gear = {}; const jobs = []; const paid = new Set(); const finds = new Set(); const wk = works(kid); const camps = {}; let nights = 0; let coin = 0; let since = null;
  const add = (k, n = 1) => { if (!ITEMS[k]) return; have[k] = (have[k] || 0) + n; ever[k] = (ever[k] || 0) + n; };
  const pay = (o) => { for (const [k, n] of Object.entries(o || {})) have[k] = Math.max(0, (have[k] || 0) - n); };
  const gears = (l, n) => { for (const k of l || []) if (GK[k]) gear[k] = Math.max(0, (gear[k] || 0) + n); };
  // 兄弟帮忙带回来的：同一次倒下只算一次；自己已经捡回来的不重复给
  const helped = []; const seen = new Set(); const mine = new Set(runs.map((l) => l.back).filter(Boolean));
  for (const k of S.kids()) if (k.id !== kid) for (const l of runsOf(k.id)) if (l.help?.kid === kid && !seen.has(l.help.ref) && !mine.has(l.help.ref)) { seen.add(l.help.ref); helped.push({ by: k.id, day: l.day, ts: l.ts, ref: l.help.ref, items: l.help.items || [] }); }
  const log = [...d.events.filter((e) => (e.type === 'lesson' && e.raid) || e.type === 'rdup'), ...helped.map((h) => ({ type: 'back', ts: h.ts, items: h.items }))].sort((a, b) => a.ts - b.ts);
  const back = new Set(log.map((e) => e.go).filter(Boolean)); // 有下文的出发（结算了，或者一进去就退出来了）
  for (const e of log) {
    if (e.type === 'back') { e.items.forEach((k) => add(k)); continue; }
    if (e.type === 'lesson') { if (e.camp?.m) { camps[e.camp.m] = e.camp; nights = Math.max(nights, e.camp.n || 0); } if (!e.free) (e.keep || []).forEach((k) => add(k)); (e.pay || []).forEach((k) => add(k)); pay(e.use); coin += e.coin || 0; gears(e.got, 1); if (!e.free) for (const f of e.found || []) if (FKEY.has(f) && !finds.has(f)) { finds.add(f); coin += FIND_COIN; } continue; }
    const [t, k] = String(e.key).split(':');
    if (t === 'eco') { if (since == null) { since = e.ts; coin += START; } continue; }
    pay(e.use); (e.pay || []).forEach((x) => add(x)); coin += e.coin || 0;
    if (t === 'st' && k in lv) lv[k] = Math.min(3, lv[k] + 1); else if (t === 'gun' || t === 'mod') own.add(t === 'gun' ? k : `mod_${k}`); else if (t === 'team') claimed.add(k); else if (t === 'make') jobs.push({ k, ts: e.ts }); else if (t === 'claim' || t === 'dept') paid.add(e.key);
    else if (t === 'back') gears(e.gear, 1); else if (t === 'go') { gears(e.buy, 1); gears(e.gear, -1); if (!back.has(e.id)) coin += Math.round(gearWorth(e.gear || []) / 2); } // 玩到一半手机关了：装备按一半赔
  }
  // 工时：一天最多 30，攒着不会浪费；生产按下单的先后，一件一件做
  const days = {}; let cardIn = 0; if (since != null) { const pass = new Set(); for (const e of d.events) { if (e.ts < since) continue; const n = rightOf(e); if (n) days[e.day] = (days[e.day] || 0) + n; if (e.type === 'lesson' && !e.raid && !e.review && !e.side && !e.sprint && (e.correct || 0) >= LESSON.pass && e.unit) pass.add(`${e.day}|${e.unit}`); } const by = {}; for (const x of pass) { const day = x.split('|')[0]; by[day] = (by[day] || 0) + 1; } cardIn = Object.values(by).reduce((a, n) => a + Math.min(CARDS_DAY, n), 0); }
  const hours = Object.values(days).reduce((a, n) => a + Math.min(HOURS_DAY, n), 0); let used = 0; for (const j of jobs) { j.need = GK[j.k]?.make?.[2] || 0; const from = used; used += j.need; j.done = hours >= used; j.at = Math.max(0, Math.min(j.need, hours - from)); if (j.done) gears([j.k], 1); }
  const cards = Math.max(0, cardIn - runs.filter((l) => l.card).length); const prof = {}; for (const l of runs) { const g = baseOf(l.gun || 'rifle'); prof[g] = (prof[g] || 0) + (l.correct || 0) + (l.why === 'ok' ? 5 : 0); }
  if (d.testAll) { for (const k of Object.keys(ITEMS)) have[k] = (have[k] || 0) + 30; for (const g of SGUNS) have[`g_${g.key}`] = (have[`g_${g.key}`] || 0) + 1; coin += 5000000; } // 体验包（只在测试模式有）：物资、行动币管够，好试升级和枪
  let dry = 0; let best = 0; let out = 0; for (const l of runs) { if (l.free) continue; const red = l.red || [...(l.keep || []), ...(l.gone || [])].some((k) => ITEMS[k]?.q === 5); dry = red ? 0 : dry + 1; if (l.why === 'ok') out++; best = Math.max(best, l.value || 0); }
  const today = runs.filter((l) => l.day === d.day && !l.free).length + d.events.filter((e) => (e.key === 'dig:go' || e.key === 'tale:go' || e.key === 'evo:go' || e.key === 'dn:go') && e.day === d.day).length; /* 青青世界（dig-gate.js）、木剑传说（tale/gate.js）、万象进化（evo/gate.js）和这里合用局数 */ const last = runs[runs.length - 1]; const total = sum(lv); for (const g of SGUNS) if (wk.done.has(`g_${g.key}`)) own.add(g.key);
  const over = S.playOver(d); // 今天的游戏时间用完了（playtime.js 计时）：不再开新的一局，练习局也不行
  const tk = over ? { open: 0, free: false, next: null, list: [], over } : ticketOf({ task: d.todayEarnings.length > 0, gate: d.gateOpen, cls: d.lessons.some((l) => l.day === d.day && !l.raid && !l.review && !l.side && !l.sprint && (l.correct || 0) >= LESSON.pass), dev: d.testAll || isDev });
  const lost = last && !seen.has(last.id) ? (last.gone || []).filter((k) => ITEMS[k]).slice(0, 5) : [];
  return { kid, day: d.day, runs: runs.length, last, lost, lostRef: lost.length ? last.id : null, have, ever, lv, total, own, best, out, today, left: Math.max(0, Math.min(PER_DAY, tk.open) - today), tk, wk, dry, pity: pityP(dry), ease: LEVELS.map((x) => easeOf(runs.slice(-40), x.key)), helped: helped.filter((h) => h.day >= S.addDays(d.day, -1)), claimed,
    camps, nights: d.testAll ? Math.max(9, nights) : nights, // 守到天亮：每张图最后存的营地、最多守到第几夜（练习局也存，营地不算带回家的东西）
    since, coin: Math.max(0, Math.round(coin)), gear, jobs, finds, hours, hourToday: Math.min(HOURS_DAY, days[d.day] || 0), bank: Math.max(0, hours - used), cards, prof, paid, open: lv.hq >= 2 ? 2 : lv.hq >= 1 ? 1 : 0, test: !!d.testAll,
    value: Object.entries(have).reduce((a, [k, n]) => a + n * (ITEMS[k]?.v || 0), 0),
    perk: { crit: 0.05 + (lv.range >= 1 ? 0.06 : 0) + (lv.range >= 3 ? 0.08 : 0), nade: lv.range >= 2 ? 1 : 0, hp: (lv.med >= 1 ? 15 : 0) + (lv.med >= 3 ? 20 : 0), meds: lv.med >= 2 ? 1 : 0, bag: [5 + (lv.store >= 1 ? 1 : 0), 4 + (lv.store >= 3 ? 1 : 0)], safe: [2 + (lv.store >= 2 ? 1 : 0), 2] } };
}
const log1 = (key, o, label) => S.addEvent({ type: 'rdup', key, ...o, label, sun: 0 });
export const startEco = (b) => (b.since == null && b.kid ? log1('eco:start', {}, '花园行动：领到 5 万行动币') : null);
export const canPay = (b, cost, coin = 0) => b.coin >= coin && Object.entries(cost).every(([k, n]) => (b.have[k] || 0) >= n);
const spend = (b, key, cost, coin, label) => { if (!canPay(b, cost, coin)) return false; log1(key, { use: cost, coin: -coin }, label); return true; };
// 指挥中心：还要看部门任务完成了几步（steps），花钱跳不过去
export const stCoin = (b, s) => ST_COIN[b.lv[s.key]] || 0;
export const hqWait = (b, s, steps) => (s.key === 'hq' && b.lv.hq < 3 && !b.test ? Math.max(0, HQ_NEED[b.lv.hq] - steps) : 0);
export const upStation = (b, s, steps = 0) => b.lv[s.key] < 3 && !hqWait(b, s, steps) && spend(b, `st:${s.key}`, s.cost[b.lv[s.key]], stCoin(b, s), `特勤处·${s.name}升到 ${b.lv[s.key] + 1} 级`);
export const makeGun = (b, g) => !b.own.has(g.key) && b.lv.bench >= g.need && spend(b, `gun:${g.key}`, g.cost, GUN_COIN[g.key], `特勤处·造${g.name}`);
export const makeMod = (b, m) => !b.own.has(`mod_${m.key}`) && b.lv.bench >= m.need && spend(b, `mod:${m.key}`, m.cost, MOD_COIN[m.key], `特勤处·造${m.name}`);
// 生产：挂上一件，答对题就往前走
export const canMake = (b, g) => !!g.make && b.lv[g.make[0]] >= g.make[1];
export const makeGear = (b, g) => (canMake(b, g) && b.jobs.filter((j) => !j.done).length < 5 ? (log1(`make:${g.key}`, {}, `特勤处·开始做${g.name}`), true) : false);

// 练熟了哪些题型：{ 编号: { n, on, x } }，从每局的 qt 里一条条推出来
export function fastOf(kid = S.currentKid()) { const o = {}; for (const l of runsOf(kid)) for (const [k, log] of Object.entries(l.qt || {})) o[k] = learnFast(o[k], log); return o; }

// ---------- 军需处 ----------
// 以后升级、造枪一共还要用多少（每样取最多的一次）；多余的 = 仓库里减去要留的
export function keepOf(b) { const need = {}; const see = (c) => { for (const [k, n] of Object.entries(c)) need[k] = Math.max(need[k] || 0, n); }; STATIONS.forEach((s) => s.cost.slice(b.lv[s.key]).slice(0, 2).forEach(see)); GUNS.forEach((g) => g.cost && !b.own.has(g.key) && see(g.cost)); MODS.forEach((m) => !b.own.has(`mod_${m.key}`) && see(m.cost)); for (const k of REDS) need[k] = Math.max(1, need[k] || 0); WORKS.forEach((w) => !b.wk?.done.has(w.key) && see(w.cost)); return need; }
export function spare(b) { const need = keepOf(b); return Object.fromEntries(Object.entries(b.have).map(([k, n]) => [k, n - (need[k] || 0) - (ITEMS[k]?.q < 2 ? 1 : 0)]).filter(([k, n]) => ITEMS[k] && n > 0)); }
export const worthOf = (o) => Object.entries(o).reduce((a, [k, n]) => a + ITEMS[k].v * n, 0);
export function sell(b, o) { o = Object.fromEntries(Object.entries(o).filter(([k, n]) => ITEMS[k] && n > 0 && (b.have[k] || 0) - (ITEMS[k].q === 5 ? 1 : 0) >= n)); const v = worthOf(o); if (!v) return 0; log1('sell', { use: o, coin: v }, `军需处·卖出 ${sum(o)} 件物资`); return v; }
export const buyPrice = (k) => Math.round(ITEMS[k].v * BUYK);
export const canBuy = (k) => ITEMS[k].q <= 2; // 紫色以上只能自己搜
export function buy(b, k, n = 1) { const c = buyPrice(k) * n; if (!canBuy(k) || b.coin < c) return false; log1(`buy:${k}`, { pay: Array(n).fill(k), coin: -c }, `军需处·买${ITEMS[k].n}`); return true; }
// 缺的里面能买的，一次买齐：返回 { 物资: 几个 }、要几个币、有没有买不到的
export function lack(b, cost) { const l = {}; let coin = 0; let no = false; for (const [k, n] of Object.entries(cost)) { const m = n - (b.have[k] || 0); if (m <= 0) continue; if (!canBuy(k)) { no = true; continue; } l[k] = m; coin += buyPrice(k) * m; } return { l, coin, no }; }

// ---------- 出发、回来、理赔 ----------
// 要带的装备：仓库里有的先用，没有的当场买。返回 { gear, buy, coin 还要花几个币, worth 战备值 }
export function packGear(b, kit) { const l = [kit.arm ? `arm${kit.arm}` : 0, kit.ammo ? `ammo${kit.ammo}` : 0, ...(kit.sup || [])].filter((k) => GK[k]); const buyL = l.filter((k) => !(b.gear[k] > 0)); return { gear: l, buy: buyL, coin: gearWorth(buyL), worth: gearWorth(l) }; }
export function setOff(b, p) { if (b.coin < p.coin) return null; if (!p.gear.length) return { id: null }; return log1('go', { gear: p.gear, ...(p.buy.length ? { buy: p.buy, coin: -p.coin } : {}) }, '花园行动：带着装备出发'); }
export const comeBack = (go, gear) => go && gear.length && log1('back', { go, gear }, '花园行动：一进去就回来了，装备退回');
// 理赔：倒下的那一局丢了多少装备（lossV）；这局答错的都订正对，赔一半
export const claimOf = (b) => { const l = b.last; return l && l.lossV > 0 && l.why !== 'ok' && !b.paid.has(`claim:${l.id}`) ? { id: l.id, coin: Math.round(l.lossV / 2), wrong: (l.fix || l.wrong || []).slice(0, 5) } : null; };
export function claim(b, id) { const c = claimOf(b); if (!c || c.id !== id) return 0; log1(`claim:${id}`, { coin: c.coin }, '装备理赔：错题都订正了'); return c.coin; }

// ---------- 三个部门 = 三科：每个单元一个任务，三步：学（课堂过关）、练（行动里答对 5 题）、守（隔 3 天以上再答对 2 题） ----------
export const DEPTS = [
  { key: 'math', name: '装备研发部', sub: '数学', img: art('dept_math', '/sprites/icons/ui_math_star.webp') },
  { key: 'eng', name: '情报通讯部', sub: '英语', img: art('dept_eng', '/sprites/icons/ui_speaker.webp') },
  { key: 'chn', name: '档案文书部', sub: '语文', img: art('dept_chn', '/sprites/icons/reward_book.webp') },
];
export const IN_CLASS = new Set(['4a7', '4b2']); // 条形统计图、观察物体（二）要看图，练和守在课堂里做
export const DO_N = 5; export const DO_DAY = 3; export const KEEP_N = 2; export const KEEP_GAP = 3; // 练：一共几题、一天最多算几题；守：几题、隔几天
// units：{ math: [{ id, name }], … } 本年级、按课本顺序。返回 { tasks: { math: [{ id, name, s: [学, 练, 守], n: [练了几题, 守了几题], wait 还要等几天, real 能领奖的步 }] }, steps 一共完成几步, due 能领的 }
export function deptOf(b, units, kid = b.kid) {
  const d = S.derive(kid); const cls = {}; const ran = {}; const from = b.since ?? Infinity;
  for (const e of d.events) { if (e.type !== 'lesson' || e.side || e.sprint) continue; if (e.raid) { if (e.ts >= from) for (const [u, r] of Object.entries(e.ru || {})) if (r[0]) (ran[u] ||= []).push({ day: e.day, n: r[0], f: e.focus === u }); continue; } if (e.review) continue; const c = (cls[e.unit] ||= { first: null, l: [] }); if ((e.correct || 0) >= LESSON.pass) { c.first ??= e.ts; if (e.ts >= from) c.l.push({ day: e.day, n: e.correct, f: true }); } }
  const tasks = {}; let steps = 0; const due = [];
  for (const [sj, list] of Object.entries(units)) {
    const at = list.reduce((m, u, i) => (cls[u.id]?.first != null ? i : m), -1);
    tasks[sj] = list.map((u, i) => {
      const c = cls[u.id]; const learn = c?.first != null || i < at; const real1 = c?.first != null && c.first >= from; const src = (IN_CLASS.has(u.id) ? c?.l.slice(real1 ? 1 : 0) : ran[u.id]) || []; let n = 0; let n2 = 0; let day2 = null; const per = {}; let end = null;
      if (learn) for (const x of src) { if (n < DO_N) { if (!x.f) continue; const k = Math.min(x.n, DO_DAY - (per[x.day] || 0)); if (k <= 0) continue; per[x.day] = (per[x.day] || 0) + k; n += k; if (n >= DO_N) { n = DO_N; day2 = x.day; } } else if (n2 < KEEP_N && x.day >= S.addDays(day2, KEEP_GAP)) { n2 = Math.min(KEEP_N, n2 + x.n); if (n2 >= KEEP_N) end = x.day; } }
      const s = [learn, n >= DO_N, n2 >= KEEP_N]; const real = [real1, s[1], s[2]]; real.forEach((x, j) => { if (!x) return; steps++; const key = `dept:${u.id}:${j + 1}`; if (!b.paid.has(key)) due.push({ key, unit: u.id, name: u.name, step: j + 1, sj }); });
      return { id: u.id, name: u.name, s, real, n: [n, n2], today: per[b.day] || 0, wait: s[1] && !s[2] ? Math.max(0, Math.round((Date.parse(S.addDays(day2, KEEP_GAP)) - Date.parse(b.day)) / 864e5)) : 0, end };
    });
  }
  return { tasks, steps, due };
}
// 正在做的任务：自己选过的优先（kit.task），不然是学过、还没练完、今天还能算的第一个；都练完了就找能守的
export function focusOf(dept, sj, pick) { const l = dept.tasks[sj] || []; const go = l.filter((t) => t.s[0] && !IN_CLASS.has(t.id)); const mine = go.find((t) => t.id === pick && !(t.s[1] ? t.s[2] || t.wait : t.today >= DO_DAY)); return mine || go.find((t) => !t.s[1] && t.today < DO_DAY) || go.find((t) => t.s[1] && !t.s[2] && !t.wait) || go.find((t) => !t.s[1]) || null; }
// 一步给几个币：看这是第几步（前 3 步 2 万、到第 9 步 4 万、以后 6 万），和指挥中心同一套步数；攒着不领也不会变多
export const deptPay = (b, n) => { const had = [...b.paid].filter((k) => k.startsWith('dept:')).length; let c = 0; for (let i = had; i < had + n; i++) c += LEVELS[i < HQ_NEED[0] ? 0 : i < HQ_NEED[1] ? 1 : 2].step; return c; };
export function claimDept(b, due) { let c = 0; for (const x of due) if (!b.paid.has(x.key)) { const n = deptPay(b, 1); log1(x.key, { coin: n }, `部门任务：${x.name}「${['学', '练', '守'][x.step - 1]}」`); b.paid.add(x.key); c += n; } return c; }

// 还差哪些物资（下一级升级、能造还没造的）：契约的报酬从这里挑
export function wants(b) {
  const need = {}; const see = (cost) => { for (const [k, n] of Object.entries(cost)) { const m = n - (b.have[k] || 0); if (m > 0) need[k] = Math.max(need[k] || 0, m); } };
  STATIONS.forEach((s) => b.lv[s.key] < 3 && see(s.cost[b.lv[s.key]])); GUNS.forEach((g) => g.cost && !b.own.has(g.key) && b.lv.bench >= g.need && see(g.cost)); MODS.forEach((m) => !b.own.has(`mod_${m.key}`) && b.lv.bench >= m.need && see(m.cost)); if (b.wk?.target) see(b.wk.target.cost); return need;
}

// ---------- 契约：每局 3 张（一张搜、一张打、一张学），同一局退出去再进来还是这 3 张 ----------
// end：要撤出来才算。prog(x)：x = 这一局的统计（raid-game.js 的 stat）
const CON = [
  { g: 'find', k: 'place', n: () => 1, t: (c) => `搜一次「${c.name}」旁边的箱子`, prog: (x, c) => (x.places.includes(c.place) ? 1 : 0) },
  { g: 'find', k: 'boxes', n: (l) => (l ? 4 : 6), t: (c) => `搜 ${c.n} 个箱子`, prog: (x) => x.boxes },
  { g: 'find', k: 'q3', n: () => 1, end: true, t: () => '带出 1 件稀有以上的东西', prog: (x) => x.q3 },
  { g: 'find', k: 'worth', n: (l) => (l ? 12000 : 25000), end: true, t: (c) => `带出价值 ${String(c.n).replace(/(\d{3})$/, ',$1')} 的物资`, prog: (x) => x.worth },
  { g: 'find', k: 'air', n: () => 1, t: () => '打开空投箱', prog: (x) => x.air, ev: 'air' },
  { g: 'find', k: 'gate', n: () => 1, end: true, t: (c) => `从「${c.gate}」撤离`, prog: (x) => (x.exit === 'gate' ? 1 : 0) },
  { g: 'hit', k: 'kill', n: (l) => (l ? 8 : 12), t: (c) => `击倒 ${c.n} 个敌人`, prog: (x) => x.kills },
  { g: 'hit', k: 'elite', n: () => 1, t: () => '打倒 1 个精英怪', prog: (x) => x.elite },
  { g: 'hit', k: 'nade', n: (l) => (l ? 1 : 2), t: (c) => `用投掷物击倒 ${c.n} 个`, prog: (x) => x.nade },
  { g: 'hit', k: 'night', n: (l) => (l ? 1 : 2), t: (c) => `守住 ${c.n} 夜`, prog: (x) => x.nights || 0 },
  { g: 'hit', k: 'boss', n: () => 1, t: () => '打倒首领', prog: (x) => x.boss, hard: true },
  { g: 'learn', k: 'streak', n: (l) => (l ? 2 : 3), t: (c) => `连着答对 ${c.n} 题`, prog: (x) => x.best },
  { g: 'learn', k: 'right', n: (l) => (l ? 2 : 3), t: (c) => `答对 ${c.n} 题`, prog: (x) => x.correct },
  { g: 'learn', k: 'crack', n: () => 1, t: () => '破译花园密匣', prog: (x) => x.crack },
  { g: 'learn', k: 'hard', n: () => 1, t: () => '用 3 张密码卡开保险箱', prog: (x) => x.hard, hard: true },
];
const CK = Object.fromEntries(CON.map((c) => [c.k, c]));
export function contracts(b, { low, map }) {
  const r = rng(`${b.kid}|${b.day}|${b.today}`); const pick = (l) => l[Math.floor(r() * l.length)]; const need = wants(b); const pool = Object.keys(need).filter((k) => ITEMS[k].q <= 3); const used = new Set();
  return ['find', 'hit', 'learn'].map((g) => {
    const c = pick(CON.filter((x) => x.g === g && !(low && x.hard) && !(b.runs < 2 && (x.hard || x.k === 'elite')))); const lead = map.exits.find((e) => e.lever);
    const p = pick(map.buildings.filter((x) => x.key !== 'gate')); const left = pool.filter((k) => !used.has(k) && ITEMS[k].q >= (c.hard ? 2 : 1)); const any = Object.keys(ITEMS).filter((k) => ITEMS[k].q === (c.hard ? 3 : 2)); const pay = pick(left.length ? left : any); used.add(pay);
    const o = { k: c.k, n: c.n(low), place: p.key, name: p.name, gate: lead.name, pay, end: !!c.end, ev: c.ev || null }; o.text = c.t(o); return o;
  });
}
export const progress = (c, x) => Math.min(c.n, CK[c.k].prog(x, c));

// ---------- 兄弟的背包：最近两天里倒下、自己还没再玩、也没人帮过的 ----------
export function matePack(kid = S.currentKid()) {
  const day = S.derive(kid).day; const others = S.kids().filter((k) => k.id !== kid); const done = new Set(S.kids().flatMap((k) => runsOf(k.id).map((l) => l.help?.ref).filter(Boolean))); const l = [];
  for (const k of others) { const x = runsOf(k.id).slice(-1)[0]; const items = (x?.gone || []).filter((i) => ITEMS[i]).slice(0, 5); if (x && items.length && !x.free && !done.has(x.id) && x.day >= S.addDays(day, -2)) l.push({ kid: k.id, name: S.kidName(k.id), ref: x.id, items }); }
  return l.length ? l[Math.floor(Math.random() * l.length)] : null;
}

// ---------- 每周行动榜：比契约和进步，不比年级和总价值。三兄弟的契约加起来够数，每人领一件珍品 ----------
export function board(kid = S.currentKid()) {
  const day = S.derive(kid).day; const ws = S.weekStart(day); const pre = S.addDays(ws, -7);
  const rows = S.rankKids(kid).map((k) => { const l = runsOf(k.id); const w = l.filter((x) => x.day >= ws); const p = l.filter((x) => x.day >= pre && x.day < ws); const right = w.reduce((a, x) => a + (x.correct || 0), 0); const was = p.reduce((a, x) => a + (x.correct || 0), 0); return { kid: k.id, name: S.kidName(k.id), con: w.reduce((a, x) => a + (x.con || []).length, 0), right, up: right - was, help: w.filter((x) => x.help).length, runs: w.length }; })
    .sort((a, b) => b.con - a.con || b.up - a.up);
  const goal = rows.length * 8; const sumC = rows.reduce((a, x) => a + x.con, 0); const r = rng(`team|${ws}`); const g4 = Object.keys(ITEMS).filter((k) => ITEMS[k].q === 4);
  return { ws, rows, goal, sum: sumC, prize: g4[Math.floor(r() * g4.length)], ok: sumC >= goal, got: base(kid).claimed.has(ws), mine: rows.find((x) => x.kid === kid)?.con || 0 };
}
export function claimTeam(b) { const t = board(b.kid); if (!t.ok || t.got || !t.mine) return null; S.addEvent({ type: 'rdup', key: `team:${t.ws}`, pay: [t.prize], label: '特勤处·三兄弟一起完成的契约奖励', sun: 0 }); return t.prize; }
export const redOne = () => REDS[Math.floor(Math.random() * REDS.length)];
