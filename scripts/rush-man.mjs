// 大王连战量难度用的三种人：rushMan(职业, 'base' 刚满级 | 'mid' 练了一阵 | 'top' 练到头) → { stat, power }
//   base 就是试玩面板「跳到 60 级」那一身；top 每套、每顶王冠、每种武器都试一遍，挑最厉害的；mid 两头中间：技能满级、武器衣服 +12、宝石 3 级
import { useCls } from '../public/js/dun/cls.js'; import * as M from '../public/js/dun/meta.js'; import * as I from '../public/js/dun/items.js';
const day = '2026-01-01';
function mk(c, who, k = 1) { useCls(c); let id = 0; const e = (o) => ({ type: 'rdup', id: 'j' + ++id, ts: id, day, ...o });
  const m = M.metaOf([e({ key: 'dn:book' }), e(M.cheat(60, 2, 1))], { free: true, day }); if (who === 'base') return { m, s: m.stat };
  let cur = m; const act = (op) => { const r = M.can(cur, op); if (!r.ok) return r.why; cur = M.stepOf(cur, e(M.eventOf(cur, op))); return 1; };
  act({ k: 'try', w: 'fill' }); act({ k: 'try', w: 'book' }); const [PL, FG, GL] = who === 'mid' ? [12, Math.round(M.FORGE_MAX / 2), 3] : [20, M.FORGE_MAX, 5];
  // 技能、被动点满
  for (let n = 0; n < 200; n++) { const l = Object.keys(cur.stat.sk).sort((a, b) => (cur.sk.lv[a] || 1) - (cur.sk.lv[b] || 1)); if (!l.some((s) => act({ k: 'sk', s, lv: (cur.sk.lv[s] || 1) + 1 }) === 1)) break; }
  // 每套、每顶王冠、每种武器都试一遍，挑最厉害的（和 meta 里同一个算法：一下多疼 × 快 × 结实）
  const worth = M.rushPower;
  for (const s of Object.keys(cur.slot)) { const q = cur.slot[s]; q.plus = PL; q.fail = 0; if (s === 'weapon') q.forge = FG; q.gem = [0, 1, 2].map(() => ({ c: 'red', l: GL })); }
  if (who !== 'mid') { cur.title = 'k_15'; for (const a of I.ACH) if (!cur.achSet.has(a.id)) { cur.achSet.add(a.id); cur.achOk.push(a); } cur.pet = { on: 'fox', n: 1, fx: { dmg: 2 } }; }
  const ids = Object.keys(I.ITEMS).filter((i) => cur.book[i]); const eq = { ...cur.on }; const ev = (on) => { for (const s in on) { const p = cur.by[on[s]]; const q = cur.slot[s]; p.plus = q.plus; p.forge = q.forge; p.gem = q.gem.slice(0, I.Q[p.q].hole); p.card = q.card; p.af = null; } return M.statOf(cur, on); };
  let on = null; let bw = 0; for (const S of Object.keys(I.SETS)) { const t = { ...eq }; for (const i of ids) if (I.ITEMS[i].set === S && I.ITEMS[i].q < 6) t[I.ITEMS[i].slot] = cur.book[i]; const w = worth(ev(t)); if (w > bw) { bw = w; on = t; } }
  for (let r = 0; r < 3; r++) for (const i of ids) { const p = cur.by[cur.book[i]]; const sl = I.ITEMS[i].slot; if (I.ITEMS[i].type && !M.metaOf) continue; const t = { ...on, [sl]: p.uid }; let w = 0; try { w = worth(ev(t)); } catch { continue; } if (w > bw) { bw = w; on = t; } }
  for (const s of Object.keys(cur.slot)) for (let i = 0; i < 3; i++) for (const c of I.GEM_KEYS) { const q = cur.slot[s]; const o = q.gem[i]; q.gem[i] = { c, l: GL }; const w = worth(ev(on)); if (w > bw) bw = w; else q.gem[i] = o; }
  if (who !== 'mid') for (const s of Object.keys(cur.slot)) for (const c of I.CARD_IDS) { const q = cur.slot[s]; const o = q.card; q.card = c; const w = worth(ev(on)); if (w > bw) bw = w; else q.card = o; }
  const s = ev(on); s.atk = Math.round(s.atk * k); s.hp = Math.round(s.hp * k); return { m: cur, s, on: Object.fromEntries(Object.entries(on).map(([a, u]) => [a, cur.by[u].id + '/' + cur.by[u].q])) }; }
export const powerOf = M.rushPower;
const made = {}; export const rushMan = (cls, who) => made[cls + who] ||= (() => { const r = mk(cls, who); return { stat: r.s, power: powerOf(r.s) }; })();
