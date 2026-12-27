// 坏记录自测（12-27）：node scripts/test-baddata.mjs。正常数据里掺进各种坏记录，derive 不能报错，正常记录算出来的阳光等数字要和不掺时一模一样
// 出过的事：一条 rdup 记录的 key 写成 mg:end（少了游戏名），整个应用打不开，同步以后全家设备都这样（store.js 的 usable / rescue / compute）
import { fileURLToPath } from 'node:url';
const mem = new Map(); globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
globalThis.location = { search: '', origin: 'http://x', href: 'http://x/' }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, hidden: false };
globalThis.fetch = () => Promise.reject(new Error('自测不连网'));
const J = fileURLToPath(new URL('../public/js/', import.meta.url)); const NOW = new Date(2027, 0, 20, 15, 0, 0).getTime(); const realNow = Date.now; Date.now = () => NOW;
const said = []; const realErr = console.error; console.error = (...a) => said.push(a.map(String).join(' '));
const D = await import(`${J}data.js`);
let bad = 0; let n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗', t); } };

// ---------- 一份正常数据：两个孩子，四十多种记录 ----------
const dayOf = (ts) => { const d = new Date(ts); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const good = []; let seq = 0;
const add = (ago, kid, type, o = {}) => { const ts = NOW - ago * 864e5 + (++seq) * 1000 - 6 * 36e5; const e = { id: `g${seq}`, ts, day: dayOf(ts), device: '自测', kid, type, ...o }; good.push(e); return e; };
const plants = Object.keys(D.PLANTS); const lv1 = D.LEVELS[0].id; const lv2 = D.LEVELS[1].id; const fu = D.FUSIONS[0];
for (const kid of ['k1', 'k2']) {
  add(30, kid, 'bonus', { kind: 'gift', label: '新手礼包', sun: 2000 });
  for (let d = 25; d >= 0; d--) {
    add(d, kid, 'task', { key: 'hw_all', label: '作业', cat: 'study', sun: 10 });
    add(d, kid, 'task', { key: 'read', label: '阅读', cat: 'study', sun: 5 });
    if (d % 2) add(d, kid, 'task', { key: 'dishes', label: '洗碗', cat: 'chore', sun: 4 });
    if (d % 3 === 0) add(d, kid, 'task', { key: 'help', label: '帮忙', cat: 'family', sun: 3 });
    if (d % 4 === 0) add(d, kid, 'exercise', { key: d % 8 ? 'jack' : 'squat', label: '运动', cat: 'sport', sun: 6, reps: 30 });
    if (d % 5 === 0) add(d, kid, 'sport', { key: 'football', label: '足球', cat: 'sport', sun: 8, amount: 30 });
    if (d % 6 === 0) add(d, kid, 'lesson', { unit: `4a${1 + (d % 3)}`, correct: 4 + (d % 2), total: 5, sun: 6, cat: 'study', key: 'lesson', label: '课堂', wrong: d % 12 ? [] : [{ q: '1+1', a: '3' }], seeds: { pea: 1 }, insp: 1 });
    if (d % 7 === 0) add(d, kid, 'rdup', { key: 'mg:go:tank', label: '', sun: 0 });
    if (d % 7 === 0) add(d, kid, 'rdup', { key: 'mg:end:tank', lv: 1 + (d % 5), win: true, label: '', sun: 0 });
    if (d % 9 === 0) add(d, kid, 'battle', { label: '对战', sun: 5, won: true, wave: 5, map: 'lawn', shards: { pea: 3, nut: 2 }, kills: { pea: 12 }, mk: { z1: 4 }, looks: ['z1', 'boss:big'], bonds: ['a'], mvp: 'pea', seeds: 1, calc: 2 });
  }
  add(24, kid, 'lesson', { unit: '4a1', cls: 'c1', sun: 0, practice: true, label: '小节课' });
  add(23, kid, 'lesson', { review: true, ru: { '4a1': [3, 4] }, correct: 3, total: 4, sun: 4, cat: 'study', key: 'lesson', label: '复习', wrong: [] });
  add(22, kid, 'lesson', { raid: true, why: 'ok', lv: 2, keep: ['star'], ru: { '4a2': [2, 2] }, correct: 2, total: 2, sun: 0, practice: true, label: '行动', wrong: [] });
  add(22, kid, 'gquiz', { src: 'battle', ru: { '4a1': [1, 2] }, wrong: [{ q: '2+2', a: '5' }] });
  add(22, kid, 'mguide', { unit: '4a1' }); add(21, kid, 'quiz', { correct: 3 });
  const z = add(20, kid, 'zombie', { key: 'late', label: '晚睡', sun: 10 }); add(19, kid, 'redeem', { ref: z.id, label: '赶走', sun: 5 });
  add(19, kid, 'card', { label: '夸夸卡', note: '真棒', sun: 5 });
  add(18, kid, 'spend', { kind: 'game', minutes: 20, label: '游戏 20 分钟', sun: 40 });
  add(18, kid, 'spend', { kind: 'reward', key: 'ice', label: '冰淇淋', sun: 100 });
  add(18, kid, 'spend', { kind: 'money', yuan: 3, keep: true, label: '零花钱', sun: 300 }); add(17, kid, 'purse', { yuan: 2, label: '买本子' });
  add(17, kid, 'plan', { keys: ['hw_all', 'read'] }); add(17, kid, 'restday'); add(17, kid, 'growth', { note: '长高了' });
  const w = add(16, kid, 'wish', { note: '足球' }); add(16, kid, 'wish_price', { ref: w.id, price: 300 });
  add(16, kid, 'adventure', { key: lv1, stars: 3, plant: 'pea', reps: { jack: 20, squat: 10, arms: 5 }, label: '冒险' });
  add(15, kid, 'adventure', { key: lv2, stars: 2, mode: 'hard', plant: 'nut', reps: { jack: 12 }, label: '冒险' });
  add(15, kid, 'upgrade', { key: 'pea', level: 3, shards: 4, sun: 60, label: '升级' }); add(15, kid, 'star', { key: 'pea', star: 2, shards: 2, sun: 50, label: '升星' });
  add(15, kid, 'talent', { key: 'pea', lv: 3, pick: 1, sun: 0 }); add(14, kid, 'awaken', { key: 'pea', seeds: 1, sun: 80, label: '觉醒' });
  add(14, kid, 'dg_start', { items: [{ id: 'i1', slot: 'weapon', set: 'x' }] });
  add(14, kid, 'dg_run', { mode: 'dungeon', theme: 'forest', cleared: true, xp: 50, stones: 3, sun: 12, spent: 4, items: [{ id: 'i2', slot: 'armor' }], salvaged: [], mk: { m1: 6 }, kills: 9, bless: 2, label: '地下城' });
  add(13, kid, 'dg_run', { mode: 'tower', reached: 23, xp: 30, stones: 2, sun: 6, label: '爬塔' });
  add(13, kid, 'dg_equip', { item: 'i2', slot: 'armor' }); add(13, kid, 'dg_enhance', { item: 'i2', ok: true, to: 2, stones: 1, sun: 10, label: '强化' });
  add(13, kid, 'dg_salvage', { items: ['i1'], stones: 1 }); add(13, kid, 'dg_team', { keys: ['pea'] });
  add(12, kid, 'chess', { rank: 12, wins: 4, star3: 1, rounds: 6, sun: 8, mk: { m2: 3 }, label: '棋局' });
  add(12, kid, 'piggy', { amount: 150, label: '存', sun: 0 }); add(11, kid, 'bank', { op: 'plant', slot: 0, n: 100, t: 7, r: 15, label: '', sun: 0 }); add(3, kid, 'bank', { op: 'pick', label: '', sun: 0 });
  const ex = add(11, kid, 'expedition', { keys: ['nut'], end: NOW - 9 * 864e5 }); add(9, kid, 'exp_claim', { ref: ex.id, sun: 9, shards: { nut: 2 }, seeds: { nut: 1 }, label: '派遣' });
  add(10, kid, 'activate', { key: 'nut' }); add(10, kid, 'raid', { won: true, sun: 7, label: '夜袭' }); add(10, kid, 'graduate', { key: 'read' });
  add(9, kid, 'fusion', { key: fu.result, cost: { [fu.need[0]]: 1 }, label: '融合' }); add(9, kid, 'lab_try', { a: 'pea', b: 'star', cost: { pea: 1 }, wild: 1, insp: 2 });
  add(9, kid, 'seed_swap', { from: 'pea', to: 'star', n: 1 }); add(9, kid, 'lab_hint', { r: fu.result, i: 0, c: 1 }); add(8, kid, 'gift', { to: kid === 'k1' ? 'k2' : 'k1', seed: 'pea', n: 2 });
  add(8, kid, 'rdup', { key: 'mg:open:tank', sun: 0 }); add(8, kid, 'rdup', { key: 'work:kite', sun: 0 }); add(8, kid, 'play', { mode: 'battle', sec: 300 });
  add(7, kid, 'mfix', { ref: 'g1:0', v: 2 }); add(6, kid, 'team_chest', { week: '2027-01-11', tier: 0, sun: 15, label: '宝箱' });
  const t = add(5, kid, 'task', { key: 'tidy', label: '整理', cat: 'life', sun: 4, pending: true }); add(5, kid, 'approve', { ref: t.id });
  const t2 = add(5, kid, 'task', { key: 'tidy', label: '整理', cat: 'life', sun: 4, pending: true }); add(5, kid, 'reject', { ref: t2.id });
  const t3 = add(4, kid, 'bonus', { key: 'x', label: '多给的', sun: 77 }); add(4, kid, 'undo', { ref: t3.id });
  add(4, kid, 'pledge', { key: 'trip', sun: 30, label: '合买' });
}
add(6, 'k1', 'boss', { key: 'small' });
good.sort((a, b) => a.ts - b.ts);
const KIDS = { k1: { nickname: '甲', grade: '四年级', createdAt: NOW - 40 * 864e5, updatedAt: 1 }, k2: { nickname: '乙', grade: '二年级', createdAt: NOW - 40 * 864e5, updatedAt: 1 } };

// ---------- 用一份数据打开应用（和真的一样：从本机存储读出来，不经过合并） ----------
let ver = 0;
const open = async (events) => { mem.clear(); mem.set('garden-guard-state-v1', JSON.stringify({ version: 1, profile: null, kids: KIDS, settings: { pinHash: 'x', updatedAt: 1 }, events })); mem.set('garden-guard-kid', 'k1'); return import(`${J}store.js?v=${++ver}`); };
// 把算出来的东西摆平成能比的文字（集合排好序、函数不要、原始记录只留编号）
const flat = (v, depth = 0) => {
  if (v instanceof Set) return [...v].map((x) => flat(x, depth + 1)).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (v instanceof Map) return [...v].map(([k, x]) => [k, flat(x, depth + 1)]);
  if (Array.isArray(v)) return v.map((x) => flat(x, depth + 1));
  if (typeof v === 'function') return undefined;
  if (typeof v === 'number' && !Number.isFinite(v)) return `坏数:${v}`;
  if (v && typeof v === 'object') { if (typeof v.id === 'string' && typeof v.ts === 'number' && depth > 1) return `#${v.id}`; return Object.fromEntries(Object.keys(v).sort().map((k) => [k, flat(v[k], depth + 1)])); }
  return v;
};
// 钱和成长：坏记录怎么掺都不能变
const MONEY = ['balance', 'totalEarned', 'level', 'todayEarned', 'streak', 'bestStreak', 'beans', 'seeds', 'shards', 'stars', 'talents', 'plantLevels', 'adv', 'advMode', 'purse', 'piggy', 'awakened', 'activated', 'unlockedPlants', 'plansDone', 'bossesDefeated', 'lvClaimed'];
const tidy = (v) => (v instanceof Set ? new Set([...v].filter((x) => x != null)) : v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Map) && Object.values(v).every((x) => typeof x === 'number') ? Object.fromEntries(Object.entries(v).filter(([, x]) => x)) : v); // 没写名字的坏记录会留下「数是 0」的空格子，不算变了
const money = (d) => JSON.stringify(flat({ ...Object.fromEntries(MONEY.map((k) => [k, tidy(d[k])])), plantLevels: Object.fromEntries(Object.entries(d.plantLevels).filter(([, v]) => v > 1)) /* 1 级就是没升过 */, ledger: d.ledger.filter((e) => e.delta).map((e) => [e.id, e.delta]), dg: [d.dg.xp, d.dg.stones, d.dg.towerBest, [...d.dg.items.keys()]], chess: [d.chess.rankPts, d.chess.best, d.chess.star3], lab: [d.lab.insp, d.lab.wild], mg: d.mg, math: [d.stats.mathRight, d.stats.mathUnits] }));
// 全部数字：只掺「完全不算数」的坏记录时，连勋章、统计都要一样（原始记录的清单不比，坏记录本来就在里面）
const SKIP = new Set(['events', 'plays', 'growth', 'undoOf', 'verdict']);
const whole = (d) => JSON.stringify(flat(Object.fromEntries(Object.keys(d).filter((k) => !SKIP.has(k)).map((k) => [k, d[k]]))));
// 找算坏的数（NaN、无穷大）在哪：比摆平成文字快，一千多种弄坏法都要过一遍
const badNum = (v, at = 'd', depth = 0) => {
  if (typeof v === 'number') return Number.isFinite(v) ? '' : at;
  if (!v || typeof v !== 'object' || depth > 6) return '';
  if (v instanceof Map) { for (const [k, x] of v) { const r = badNum(x, `${at}.${k}`, depth + 1); if (r) return r; } return ''; }
  if (v instanceof Set) return '';
  if (typeof v.id === 'string' && typeof v.ts === 'number' && depth > 1 && !('delta' in v)) return ''; // 原始记录不看（账本那一份要看 delta）
  for (const k of Object.keys(v)) { const r = badNum(v[k], `${at}.${k}`, depth + 1); if (r) return r; }
  return '';
};
const both = (S, f) => ['k1', 'k2'].map((k) => f(S.derive(k))).join('\n');
const diff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 60), i + 60)}… / …${b.slice(Math.max(0, i - 60), i + 60)}…`; };

const S0 = await open(good); const baseMoney = both(S0, money); const baseWhole = both(S0, whole);
ok(!/坏数/.test(baseWhole), '正常数据里没有算坏的数'); ok(S0.badData.dropped === 0 && S0.badData.fixed === 0 && !said.length, `正常数据一条都不动（没算 ${S0.badData.dropped}、改了 ${S0.badData.fixed}、报了 ${said.length} 句）`);
ok(S0.derive('k1').balance > 1000 && S0.derive('k1').stats.mgTop >= 3 && S0.derive('k1').dg.towerBest === 23 && S0.derive('k1').lab.insp > 0, '正常数据算得出东西（阳光、小游戏、地下城、实验室）');

// ---------- 第一批：完全不算数的坏记录（不是记录、缺编号 / 时间 / 类型、小游戏 key 不对、指到不存在的东西） ----------
const X = (o) => ({ id: `b${++seq}`, ts: NOW - 5 * 864e5 + seq, day: dayOf(NOW - 5 * 864e5), kid: 'k1', device: '自测', ...o });
const junk = [
  null, 42, 'abc', true, [], [1, 2], {},
  { ts: NOW, day: '2027-01-10', type: 'bonus', sun: 500, kid: 'k1' }, // 缺 id
  X({ id: 7, type: 'bonus', sun: 500 }), X({ id: '', type: 'bonus', sun: 500 }),
  X({ ts: 'abc', type: 'bonus', sun: 500 }), X({ ts: null, type: 'bonus', sun: 500 }), X({ ts: undefined, type: 'task', key: 'read', sun: 500 }),
  X({ type: undefined, sun: 500 }), X({ type: 9, sun: 500 }), X({ type: null, key: 'read', sun: 500 }),
  X({ type: 'rdup', key: 'mg:end', win: true, lv: 9 }), X({ type: 'rdup', key: 'mg:', win: true, lv: 9 }), X({ type: 'rdup', key: 'mg:end:', win: true, lv: 9 }), X({ type: 'rdup', key: 'mg:go' }), X({ type: 'rdup', key: 'mg:open' }),
  X({ type: 'rdup', key: 12345, win: true, lv: 9 }), X({ type: 'rdup', win: true, lv: 9 }), X({ type: 'rdup', key: null }), X({ type: 'rdup', key: { a: 1 } }), X({ type: 'rdup', key: ['mg', 'end'] }),
  X({ type: 'undo', ref: '没有这条' }), X({ type: 'undo' }), X({ type: 'approve', ref: '没有这条' }), X({ type: 'reject', ref: 5 }), X({ type: 'redeem', ref: '没有这条', sun: 50 }),
  X({ kid: '没有这个孩子', type: 'task', key: 'read', cat: 'study', sun: 500 }), X({ kid: '没有这个孩子', type: 'bonus', sun: 500 }), X({ kid: 5, type: 'bonus', sun: 500 }), X({ kid: { a: 1 }, type: 'zombie', sun: 500 }),
  X({ type: '没有这种记录', sun: 500, key: 5, day: 7, items: 'x' }), X({ type: 'testpack', sun: 9999 }),
];
const mix = (list, extra) => { const out = [...list]; extra.forEach((e, i) => out.splice(Math.floor(((i + 1) * out.length) / (extra.length + 1)), 0, e)); return out; };
{ const S = await open(mix(good, junk)); let err = ''; let w = ''; let m = ''; try { w = both(S, whole); m = both(S, money); } catch (e) { err = e.stack; }
  ok(!err, `掺 ${junk.length} 条完全不算数的：derive 不报错 ${err}`); ok(m === baseMoney, `阳光、种子、碎片、等级一模一样 ${m === baseMoney ? '' : diff(m, baseMoney)}`); ok(w === baseWhole, `勋章、统计也一模一样 ${w === baseWhole ? '' : diff(w, baseWhole)}`);
  ok(S.badData.dropped >= 16 && S.badData.skipped === 0 && S.badData.soft === 0, `样子不对的 ${S.badData.dropped} 条没算，用不着后面两层`); ok(S.getRaw().events.length === good.length + junk.length, '存着的数据一条没删');
  ok(said.length > 0 && said.length <= 3, `说了 ${said.length} 句，没有刷屏`); let e2 = ''; try { S.addEvent({ type: 'bonus', key: 'x', label: '自测', sun: 5 }); ok(S.derive('k1').balance === S0.derive('k1').balance + 5, '还能照常记一笔'); } catch (e) { e2 = e.message; } ok(!e2, `掺了以后还能记录 ${e2}`); }

// ---------- 第二批：是记录，但里面的字段缺了、类型错了（阳光都没写对，所以钱不能变） ----------
const G = { a: 'abc', o: {}, l: [], n: null, t: true };
const half = [
  X({ type: 'lesson', unit: '4a1' }), X({ type: 'lesson' }), X({ type: 'lesson', unit: 5, correct: 'x', total: {}, wrong: 7, keep: 'star', seeds: 'abc', insp: 'x', wild: [], ru: 'q', sun: 'abc', raid: true, paper: 'p', pr: { 0: 5, 1: 'x' } }),
  X({ type: 'lesson', sprint: true, n: 'x', sun: {} }), X({ type: 'gquiz', wrong: 'x', ru: 9 }), X({ type: 'gquiz', wrong: { length: 5 }, ru: { '4a1': 'x' } }),
  X({ type: 'task' }), X({ type: 'task', key: 5, cat: 9, sun: 'abc' }), X({ type: 'task', key: 'read', sun: G.o, day: '2027/01/15' }), X({ type: 'task', key: 'read', sun: G.n, day: 20270115 }),
  X({ type: 'exercise', key: 'jack', reps: 'x', sun: G.l }), X({ type: 'reps', reps: {} }), X({ type: 'sport', key: 'football', sun: 'x' }), X({ type: 'sport', key: 'football', amount: 'x', sun: G.n }),
  X({ type: 'bonus' }), X({ type: 'bonus', sun: 'abc' }), X({ type: 'bonus', sun: G.o }), X({ type: 'card', sun: 'abc' }), X({ type: 'team_chest' }), X({ type: 'zombie' }), X({ type: 'zombie', sun: 'x', day: null }),
  X({ type: 'spend' }), X({ type: 'spend', kind: 'game', minutes: 'x', sun: G.n }), X({ type: 'spend', kind: 'money', yuan: 'x', keep: true, sun: 'q' }), X({ type: 'purse', yuan: 'x' }), X({ type: 'pledge', key: '没有这个' }),
  X({ type: 'plan', keys: 'abc' }), X({ type: 'plan', keys: 5 }), X({ type: 'wish_price', price: 'x' }), X({ type: 'wish_price', ref: 5 }),
  X({ type: 'adventure' }), X({ type: 'adventure', key: 5, stars: 'x', reps: 5, mode: 'zz', plant: 7 }), X({ type: 'adventure', key: lv1, stars: G.o, reps: 'abc' }),
  X({ type: 'upgrade' }), X({ type: 'upgrade', key: 'nut', level: 'x', shards: 'x', sun: 'x' }), X({ type: 'star', key: 'nut', star: 'x', sun: 'x' }), X({ type: 'star' }), X({ type: 'awaken' }), X({ type: 'talent' }),
  X({ type: 'dg_start', items: 5 }), X({ type: 'dg_start', items: [null, 3, 'x'] }), X({ type: 'dg_run', mode: 'tower', reached: 'x', items: 'x', salvaged: 5, mk: 'q', xp: 'x', stones: {}, spent: 'x', sun: 'x' }), X({ type: 'dg_run' }),
  X({ type: 'dg_token', item: 'x', stones: 'x' }), X({ type: 'dg_enhance', item: 'i2', ok: true, to: 'x', stones: 'x' }), X({ type: 'dg_salvage', items: 5 }), X({ type: 'dg_team', keys: 5 }), X({ type: 'dg_equip' }), X({ type: 'dg_tree', lv: 5, slots: 'x' }),
  X({ type: 'chess', rank: 'x', wins: {}, star3: 'x', rounds: 'x', boards: 'x', mk: 5, sun: 'x' }), X({ type: 'chess' }),
  X({ type: 'battle' }), X({ type: 'battle', sun: 'x', shards: 'abc', kills: 7, mk: 'q', looks: 'zzz', bonds: 5, mvp: {}, wave: 'x', seeds: [], calc: 'x', map: 5, day: 5 }), X({ type: 'battle', looks: [5, null, {}], shards: { pea: 'x' }, kills: { pea: null } }),
  X({ type: 'piggy', amount: 'x' }), X({ type: 'piggy' }), X({ type: 'bank' }), X({ type: 'bank', op: 'plant', n: 'x', t: 'x', r: 'x', slot: 'x' }), X({ type: 'bank', op: 'take', ref: 5 }),
  X({ type: 'expedition', keys: 5, end: 'x' }), X({ type: 'exp_claim', shards: 'x', seeds: 5, sun: 'x' }), X({ type: 'skin' }), X({ type: 'cskin', key: 5, sun: 'x' }),
  X({ type: 'lv_reward', from: 'a', to: 'b', seeds: 'x', wild: 'x' }), X({ type: 'lv_reward' }), X({ type: 'fusion', cost: 'x' }), X({ type: 'fusion' }),
  X({ type: 'gift', to: 'k2', seed: 'pea', n: 'x' }), X({ type: 'gift', to: 5, seed: {} }), X({ type: 'gift_thanks', to: 'k2', seed: 'pea', n: 'x' }), X({ type: 'seed_wish', seed: 5 }),
  X({ type: 'lab_try', a: 5, b: {}, cost: 'x', insp: 'x', wild: 'x', mystery: 'm', mInsp: 'x', mWild: 'x' }), X({ type: 'lab_try' }), X({ type: 'lab_shiny', cost: 5, wild: 'x' }), X({ type: 'wild_use', n: 'x' }), X({ type: 'seed_swap', from: 'pea', to: 'star' }), X({ type: 'seed_swap', from: 'pea', to: 'star', n: 'x' }),
  X({ type: 'family_buy', key: '没有这个', refund: 'x', parts: 'x' }), X({ type: 'family_buy', key: '没有这个', refund: { kid: 'k1' }, parts: { k1: 'x' } }), X({ type: 'family_buy', key: '没有这个', refund: { kid: 'k1', sun: 'x' } }),
  X({ type: 'paper', items: 7 }), X({ type: 'paper' }), X({ type: 'paper_off' }), X({ type: 'mfix' }), X({ type: 'mfix', ref: 5, v: 'x', day: 5 }), X({ type: 'mguide' }), X({ type: 'quiz', correct: 'x' }), X({ type: 'boss' }), X({ type: 'boss', key: 5, day: 'x' }),
  X({ type: 'graduate' }), X({ type: 'activate' }), X({ type: 'restday', day: 'x' }), X({ type: 'wish' }), X({ type: 'confess_reply' }), X({ type: 'arena' }), X({ type: 'mboss' }), X({ type: 'play', sec: 'x' }), X({ type: 'deliver' }), X({ type: 'raid', sun: 'x', won: 0 }),
];
{ const S = await open(mix(good, [...junk, ...half])); let err = ''; let w = ''; let m = ''; try { w = both(S, whole); m = both(S, money); } catch (e) { err = e.stack; }
  ok(!err, `再掺 ${half.length} 条字段不对的：derive 不报错 ${err}`); ok(m === baseMoney, `阳光、种子、碎片、等级一模一样 ${m === baseMoney ? '' : diff(m, baseMoney)}`); ok(!/坏数/.test(w), `没有算出坏的数 ${w.match(/.{60}坏数.{20}/)?.[0] || ''}`);
  ok(S.badData.fixed > 30 && S.badData.skipped === 0 && S.badData.soft === 0, `字段不对的 ${S.badData.fixed} 条改成能算的，用不着后面两层（跳过 ${S.badData.skipped}、当空 ${S.badData.soft}）`);
  // 页面上常用的几个算法也得能跑
  let e3 = ''; try { for (const k of ['k1', 'k2']) { const d = S.derive(k); d.todayCount('read'); d.habitStreak('read'); d.worldUnlocked('w1'); d.advUnlocked(lv1); d.advModeOpen('w1', 'hard'); } S.allPending(); S.exportCsv(); S.taskCounts?.('k1'); } catch (e) { e3 = e.stack; } ok(!e3, `掺了以后页面上用的几个算法照常 ${e3}`); }

// ---------- 第三批：正常记录挨个弄坏一个字段（删掉、换成别的类型），一千多种，都得第一层就接住 ----------
{ const S = await open(good); const valsFor = (v) => (typeof v === 'string' ? [undefined, null, 7, {}] : typeof v === 'number' ? [undefined, null, 'abc', {}] : Array.isArray(v) ? [undefined, 'abc', 7, {}] : typeof v === 'object' ? [undefined, 'abc', 7, []] : [undefined, 'abc']); /* 每个字段换成几种不该有的类型 */ const CROSS = /^(undo|approve|reject|deliver|pledge|family_buy|boss|task|exercise|sport|adventure|zombie|gift|gift_thanks|seed_wish)$/; /* 这几种别的孩子也会读到，两个孩子都算一遍 */ const seen = new Set(); let cases = 0; let threw = ''; let deep = 0; let nan = '';
  const samples = good.filter((e) => { const k = `${e.type}:${Object.keys(e).sort()}`; if (seen.has(k)) return false; seen.add(k); return true; });
  for (const e of samples) for (const f of Object.keys(e)) for (const v of valsFor(e[f])) {
    if (v !== undefined && /^(id|ts|type|kid|device|label|note)$/.test(f)) continue; // 编号、时间、类型只试「没有」；孩子换了是另一份正常数据；设备名、文字不拿来算
    const i = good.indexOf(e); const list = [...good]; list[i] = { ...e, [f]: v }; if (v === undefined) delete list[i][f];
    list[i] = JSON.parse(JSON.stringify(list[i])); S.getRaw().events = list; S.setCurrentKid(cases % 2 ? 'k1' : 'k2', { remember: false }); cases++;
    try { for (const k of CROSS.test(e.type) ? ['k1', 'k2'] : [e.kid]) { const at = badNum(S.derive(k)); if (at && !nan) nan = `${e.type}.${f}=${JSON.stringify(v)}：${at}`; } } catch (x) { threw ||= `${e.type}.${f}=${JSON.stringify(v)}：${x.stack}`; }
    if (S.badData.skipped || S.badData.soft) deep++;
  }
  ok(!threw, `弄坏一个字段 ${cases} 种：都不报错 ${threw}`); ok(!deep, `都在第一层接住（${deep} 种走到了后面两层）`); ok(!nan, `都没算出坏的数 ${nan}`); ok(cases > 800, `试了 ${cases} 种`); }

// ---------- 第二、三层：第一层没想到的坏法（这里用「一读就报错」的记录装一下） ----------
{ const S = await open(good); const trap = (o, f) => Object.defineProperty(X(o), f, { enumerable: false, get() { throw new Error('读不了'); } });
  const ev = S.getRaw().events; ev.splice(40, 0, trap({ type: 'battle', sun: 0 }, 'won')); ev.splice(200, 0, trap({ type: 'raid', sun: 0 }, 'won'));
  let err = ''; let m = ''; try { m = both(S, money); } catch (e) { err = e.stack; } ok(!err, `两条算到一半才出错的记录：derive 不报错 ${err}`); ok(m === baseMoney, `找出来跳过，别的一模一样 ${m === baseMoney ? '' : diff(m, baseMoney)}`); ok(S.badData.skipped === 2 && S.badData.soft === 0, `正好跳过这 2 条（${S.badData.skipped}）`); ok(ev.length === good.length + 2, '存着的没删'); }
{ const S = await open(good); const ev = S.getRaw().events; for (let i = 0; i < 14; i++) ev.splice(20 + i * 9, 0, Object.defineProperty(X({ type: 'chess', kid: 'k1' }), 'boards', { enumerable: false, get() { throw new Error('读不了'); } }));
  let err = ''; let d = null; try { d = S.derive('k1'); } catch (e) { err = e.stack; } ok(!err, `坏的太多找不完：derive 还是不报错 ${err}`); ok(d && d.balance === S0.derive('k1').balance && d.totalEarned === S0.derive('k1').totalEarned, '阳光没清零'); ok(S.badData.soft > 0 && d?.chess.games === 0, '只有棋局那一块先当空的'); }

// ---------- 记一条只清这个孩子算好的那份（store.js 的 OWN_ONLY）：另一个孩子留着的旧结果，要和重新算一遍的一模一样 ----------
{ const S = await open(good); const seen = new Set(); let kept = 0; let wrong = '';
  for (const e of good) { if (seen.has(e.type)) continue; seen.add(e.type);
    for (const [me, other] of [['k1', 'k2'], ['k2', 'k1']]) {
      S.derive(other); const before = S.derive(other); const { id, ts, day, device, ...body } = e; void id; void ts; void day; void device;
      S.setCurrentKid(me, { remember: false }); S.derive(other); const cached = S.derive(other); S.addEvent({ ...body, kid: me });
      const old = S.derive(other); const stale = whole(old); if (old === cached) kept++; void before;
      S.setCurrentKid(other, { remember: false }); const fresh = whole(S.derive(other)); // 换孩子会全部重算
      if (stale !== fresh && !wrong) wrong = `${me} 记了一条 ${e.type}，${other} 留着的旧结果不对：${diff(stale, fresh)}`;
    } }
  ok(!wrong, `记一条以后别的孩子的结果没有过期 ${wrong}`); ok(kept > 20 && kept < seen.size * 2, `${seen.size} 种记录里，${kept / 2} 种不用重算别的孩子（任务、运动这些兄弟也看得到的照旧重算）`); }
Date.now = realNow; console.error = realErr; console.log(bad ? `✗ ${bad} 项没过` : `坏记录 ${n} 项全部通过`); process.exit(bad ? 1 : 0);
