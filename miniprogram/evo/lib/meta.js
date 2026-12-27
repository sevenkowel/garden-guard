// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的局外成长（12-27）：进化果、图鉴、成就、装备、难度，全部从 rdup 事件里推，不存额外状态。只算数，Node 里能测（scripts/test-evo.mjs）
//   evo:end 打完一局（kills win t lv met fruit kings clean dun rank）、evo:line 解锁一条线、evo:train 练主属性、evo:make 拼装备、evo:star 升星、evo:subs 换副属性、evo:wear 穿哪几件
//   两台设备重复买同一样：后来的那次不算，也不扣东西（不够买的也不算）
import { LINES, LINE_KEYS, FREE, FORMS, STATS, SETS, SET_KEYS, PART_KEYS, DUNS, DUN_KEYS, LV_MAX, MAIN } from './data.js';
const { min, max, floor } = Math;

export const MAKE = 5; export const STAR = [0, 0, 5, 10]; export const STAR_LV = [0, 1, 4, 7]; export const STAR_K = [0, 1, 1.5, 2]; export const STAR_MAIN = [0, 4, 7, 10]; // 拼一件 5 个碎片；升 2 星 5 个、3 星 10 个，分别要通过难度 4、7
export const TRAIN = 5; export const trainCost = (n) => 15 + 8 * n; // 主属性一次练 5 点，越往后越贵；每通过一档难度能多练一次
export const FIRST = { fruit: 40, any: 10 }; export const shardsAt = (lv) => (lv >= 7 ? 10 : lv >= 4 ? 8 : 5); const KILLS = [1, 5, 10, 20]; // 同一个副本大王打倒这么多次，各加一点对大王伤害和破甲
export const RANK_LV = 2; // 比赛局固定打难度 2

// 打完一局给几颗进化果：每 200 只 1 颗，三只大王 3、5、8 颗；比最高的低两档以上减半
export const fruitOf = (r, best) => { const n = floor(r.kills / 200) + [3, 5, 8].slice(0, r.kings).reduce((a, b) => a + b, 0); return r.lv <= best - 2 ? floor(n / 2) : n; };

// ---------- 成就 24 个：give 给哪个属性多少 ----------
const A = (k, n, t, to, get, give) => ({ k, n, t, to, get, give });
export const ACH = [
  A('k1', '割草新手', '一共打倒 1 万只', 1e4, (m) => m.kills, ['grow', 0.5]), A('k5', '割草高手', '一共打倒 5 万只', 5e4, (m) => m.kills, ['crit', 0.04]), A('k20', '割草之王', '一共打倒 20 万只', 2e5, (m) => m.kills, ['go', 1]), A('o3', '一口气', '一局打倒 3000 只', 3000, (m) => m.best, ['start', 10]), A('o5', '停不下来', '一局打倒 5000 只', 5000, (m) => m.best, ['grow', 0.5]),
  A('f10', '变变变', '变成过 10 种样子', 10, (m) => m.forms.size, ['luck', 0.01]), A('f30', '百变高手', '变成过 30 种样子', 30, (m) => m.forms.size, ['luck', 0.02]), A('f72', '万象', '72 种样子全部变过', 72, (m) => m.forms.size, ['num', 1]), A('z1', '第一次终极', '变成过 1 种终极', 1, (m) => m.finals, ['reroll', 1]), A('z5', '五种终极', '变成过 5 种终极', 5, (m) => m.finals, ['start', 30]), A('z18', '终极大全', '18 种终极全部变过', 18, (m) => m.finals, ['ult2', 1]),
  A('c1', '一下没挨', '不挨打打倒一只大王', 1, (m) => m.clean, ['dodge', 0.02]), A('c5', '走位大师', '不挨打打倒 5 只大王', 5, (m) => m.clean, ['shield', 1]), A('w1', '通关', '赢 1 局', 1, (m) => m.wins, ['boss', 0.03]), A('w10', '常胜', '赢 10 局', 10, (m) => m.wins, ['reroll', 1]), A('w30', '老将', '赢 30 局', 30, (m) => m.wins, ['critD', 0.2]),
  A('l3', '难度 3', '打过难度 3', 3, (m) => m.top, ['def', 0.03]), A('l5', '难度 5', '打过难度 5', 5, (m) => m.top, ['def', 0.05]), A('l7', '难度 7', '打过难度 7', 7, (m) => m.top, ['revive', 1]), A('l10', '难度 10', '打过难度 10', 10, (m) => m.top, ['chase', 0.05]),
  A('d1', '第一个副本', '打赢 1 次副本', 1, (m) => m.dunWins, ['pick', 0.3]), A('d6', '六门全开', '6 个副本都打赢过', 6, (m) => Object.keys(m.dun).length, ['dash', 0.5]), A('d20', '副本老手', '打赢 20 次副本', 20, (m) => m.dunWins, ['pier', 0.1]), A('s1', '穿齐一套', '同一套的 4 件都拼好', 1, (m) => m.full, ['spd', 0.03]),
];

export function metaOf(events, { free = false } = {}) {
  const m = { fruit: 0, any: 0, shards: {}, lines: new Set(FREE), train: { str: 0, agi: 0, int: 0 }, forms: new Set(), top: 0, kills: 0, best: 0, runs: 0, wins: 0, clean: 0, dun: {}, dunWins: 0, gear: {}, wear: {}, full: 0, finals: 0, endless: 0, open: false };
  for (const e of events.filter((q) => q.type === 'rdup' && String(q.key).startsWith('evo:')).sort((a, b) => a.ts - b.ts)) {
    const what = e.key.slice(4);
    if (what === 'end') {
      const lv = e.lv || 1; m.runs++; m.kills += e.kills || 0; if (!e.rank) m.best = max(m.best, e.kills || 0); m.fruit += e.fruit ?? floor((e.kills || 0) / 200); m.clean += e.clean || 0; for (const f of e.met || []) if (String(f).includes(':')) m.forms.add(f); if (e.endless) { m.endless = max(m.endless, e.t || 0); continue; }
      if (e.win) { m.wins++; if (!e.rank && lv > m.top) { m.top = lv; m.fruit += FIRST.fruit; m.any += FIRST.any; } } if (e.dun?.win && DUNS[e.dun.k]) { m.dunWins++; m.dun[e.dun.k] = (m.dun[e.dun.k] || 0) + 1; const s = DUNS[e.dun.k].set; m.shards[s] = (m.shards[s] || 0) + shardsAt(lv); }
    } else if (what === 'line') { const c = LINES[e.id]?.cost; if (c && !m.lines.has(e.id) && m.fruit >= c) { m.lines.add(e.id); m.fruit -= c; } }
    else if (what === 'train') { const n = m.train[e.id]; if (n != null && n === e.n && n < m.top && m.fruit >= trainCost(n)) { m.fruit -= trainCost(n); m.train[e.id]++; } }
    else if (what === 'make') { const k = `${e.set}:${e.part}`; if (SETS[e.set] && SETS[e.set].sub[e.part] && !m.gear[k] && pay(m, e.set, MAKE)) { m.gear[k] = { set: e.set, part: e.part, star: 1, subs: okSubs(e.set, e.part, e.subs) }; if (!m.wear[e.part]) m.wear[e.part] = e.set; } }
    else if (what === 'star') { const g = m.gear[`${e.set}:${e.part}`]; if (g && g.star === e.n && g.star < 3 && m.top >= STAR_LV[g.star + 1] && pay(m, e.set, STAR[g.star + 1])) g.star++; }
    else if (what === 'subs') { const g = m.gear[`${e.set}:${e.part}`]; if (g) g.subs = okSubs(e.set, e.part, e.subs); } else if (what === 'wear' && PART_KEYS.includes(e.part)) { if (m.gear[`${e.set}:${e.part}`]) m.wear[e.part] = e.set; }
  }
  if (free) { m.fruit += 2000; m.any += 200; m.top = max(m.top, LV_MAX); } // 试玩模式多给一些，好试
  m.open = m.top > 0; m.finals = [...m.forms].filter((f) => /:5\d$/.test(f)).length; m.full = SET_KEYS.filter((s) => PART_KEYS.every((p) => m.gear[`${s}:${p}`])).length; m.ach = ACH.map((a) => ({ ...a, v: a.get(m), ok: m.open && a.get(m) >= a.to })); m.lvOpen = min(LV_MAX, m.top + 1);
  return m;
}
const okSubs = (s, p, subs) => { const l = SETS[s].sub[p]; const q = [...new Set(subs || [])].filter((k) => l.includes(k)).slice(0, 2); for (const k of l) if (q.length < 2 && !q.includes(k)) q.push(k); return q; };
export const shardsFor = (m, s) => (m.shards[s] || 0) + m.any; // 这一套自己的先用，不够再用万能的
function pay(m, s, n) { if (shardsFor(m, s) < n) return false; const a = min(n, m.shards[s] || 0); m.shards[s] = (m.shards[s] || 0) - a; m.any -= n - a; return true; }
export const wornSets = (m) => { const n = {}; for (const p of PART_KEYS) if (m.wear[p]) n[m.wear[p]] = (n[m.wear[p]] || 0) + 1; return n; };
export const formsOf = (m, l) => FORMS.filter((f) => m.forms.has(`${l}:${f}`)).length;

// ---------- 属性从哪儿来：一条一条列出来，出发页「属性」点开就是这些 ----------
export function sourcesOf(m) {
  const out = []; const add = (k, v, from) => { if (v) out.push({ k, v, from }); }; if (!m.open) return out;
  for (const k of Object.keys(MAIN)) add(k, m.train[k] * TRAIN, '练出来的'); for (const l of LINE_KEYS) { const n = formsOf(m, l); add(LINES[l].main, n, `图鉴 ${LINES[l].n}`); if (n === FORMS.length) add(...LINES[l].full, `点满 ${LINES[l].n}`); } for (const a of m.ach) if (a.ok) add(...a.give, `成就 ${a.n}`);
  for (const p of PART_KEYS) { const g = m.gear[`${m.wear[p]}:${p}`]; if (!g) continue; const n = SETS[g.set].n; add(SETS[g.set].main, STAR_MAIN[g.star], `装备 ${n}`); for (const k of g.subs) add(k, k === 'shield' ? 1 : STATS[k][5] * STAR_K[g.star], `装备 ${n}`); }
  for (const [s, n] of Object.entries(wornSets(m))) if (n >= 2) add(...SETS[s].two, `${SETS[s].n} 2 件`); for (const k of DUN_KEYS) { const n = KILLS.filter((x) => (m.dun[k] || 0) >= x).length; add('boss', n * 0.01, `打倒${DUNS[k].big.n}`); add('pier', n * 0.015, `打倒${DUNS[k].big.n}`); }
  return out;
}
export function statsOf(m) { const s = {}; for (const q of sourcesOf(m)) s[q.k] = (s[q.k] || 0) + q.v; for (const k of Object.keys(s)) if (STATS[k]) s[k] = min(STATS[k][2], s[k]); return s; }
export const setsOf = (m) => (m.open ? Object.entries(wornSets(m)).filter(([, n]) => n >= 4).map(([s]) => s) : []);

// ---------- 比赛局：一周一个种子，两个孩子打同一批怪、同一种光环，局外的属性都关掉 ----------
export const weekSeed = (day) => { const t = Date.parse(`${day}T00:00:00Z`) / 864e5; return floor((t + 3) / 7); }; // 周一换
export const rankScore = (e) => (e.win ? 1e6 - (e.t || 0) : e.kills || 0);
export const rankBest = (events, week) => events.filter((e) => e.type === 'rdup' && e.key === 'evo:end' && e.rank === week).sort((a, b) => rankScore(b) - rankScore(a) || a.ts - b.ts)[0] || null;
