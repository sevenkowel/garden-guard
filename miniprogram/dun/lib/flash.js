// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家的「闪电连环踢」（12-29，40 级学；照原作一格一格量的）：在怪之间闪来闪去，一脚接一脚。这里只算数，Node 里能跑；画面在 flash-view.js，姿势在 acts2.js
//   怎么跟画面说：ev('flash', { k: 'start|go|back|boom|whiff|end', … })。大王不推、不定：人左右穿过去踢
import { YM, HY } from './deep.js'; import { lvK } from './fist3.js';
const { min, max, abs, floor, sign, hypot } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const eo = (u) => 1 - (1 - cl(u)) ** 3; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const mix = (a, b, u) => a + (b - a) * u;
// ---------- 时间表（毫秒，主人看过样片定的）----------
//   start 起手蹲多久；go 闪过去要多久；stay 踢中以后停多久再去下一只；back、low 只有一只怪时：闪开、蹲着；end 收招；next 收招后几毫秒能接别的招；miss 没有怪时冲踢一脚
export const T4 = { start: 140, go: 50, stay: 105, stay1: 85, back: 50, low: 45, end: 420, next: 110, miss: 560 };
export const R4 = 380; export const KICKS = (lv, more) => min(10, 6 + floor(lv / 2.5)) + (more ? 3 : 0); // 1 级 6 脚，10 级 10 脚；「追风」多 3 脚
export const POW4 = [[40, 2.2], [47, 1.76], [50, 1.61], [60, 1.21]]; // 每脚多疼 [人的等级, 几倍]：和地狱摇篮一样，乘上自己的力气，升级时不往下掉
export const DMG4 = { last: 2, r: 150, para: 1.2 }; // 最后一脚是平常几脚、5 级炸多远、「麻痹」几秒（精英减半，大王没有）
export const FLASH = ['flash', 'fk1', 'fk2', 'fk3', 'fk4', 'fkb', 'fkz', 'fkm']; export const isFlash = (a) => FLASH.includes(a);
export function makeFlash({ g, h, ev, area, hitFoe, stop, stun, bust, skl, pk, up5 }) {
  const PW = () => lvK(POW4, g.stat.lv); let q = null; let numb = []; const e3 = (k, o = {}) => ev('flash', { k, x: h.x, y: h.y, z: h.z, face: h.face, ...o }); const snd = (n, rate = 1) => ev('snd', { n, rate });
  const inB = () => { const [a, b] = g.lock || [0, g.D.w]; return [a + 26, b - 26]; }; const live = (f) => !f.dead && !(f.inv > 0) && f.st !== 'intro' && f.st !== 'trans'; const mid = (f) => f.z + min(f.h * 0.5, f.k === 'boss' ? 84 : 62);
  const pool = () => { const [a, b] = inB(); return g.foes.filter((f) => live(f) && abs(f.x - q.ox) < R4 + f.w * 0.5 && f.x > a - 30 && f.x < b + 30); };
  // 站在怪的哪一边：从哪边来就停在哪边；那边贴着墙就换另一边
  const spot = (f, dir) => { const [a, b] = inB(); const D = f.w * 0.5 + (f.k === 'boss' ? 58 : 42); if (f.x - dir * D < a || f.x - dir * D > b) dir = -dir; return { x: cl(f.x - dir * D, a, b), y: cl(f.y + (f.k === 'boss' ? 10 : 1), 2, YM), z: f.k === 'boss' ? [4, 58, 14, 74][q.i % 4] /* 一脚高一脚低，几段光带才交叉得开 */ : f.z > 20 ? min(80, f.z * 0.8) : 0, dir }; };
  // 镜头对准哪儿（at）：一群怪对准正中；一只怪要来回冲，把来回的路放在正中
  const start = () => { q = { n: KICKS(skl('flash'), pk('flash', 'b')), i: 0, ox: h.x, hits: new Map(), cur: null, from: null, to: null }; const l = pool(); let at = h.x + h.face * 160 + 50; if (l.length === 1 && l[0].k !== 'boss') at = l[0].x - (sign(l[0].x - h.x) || h.face) * 117 + 85; else if (l.length) { const xs = [h.x, ...l.map((f) => f.x)]; at = (min(...xs) + max(...xs)) / 2 + 80; } e3('start', { at }); };
  const pick = () => { const l = pool(); const o = l.filter((f) => f !== q.cur); return (o.length ? o : l).sort((a, b) => (q.hits.get(a) || 0) - (q.hits.get(b) || 0) || hypot(a.x - h.x, a.y - h.y) - hypot(b.x - h.x, b.y - h.y))[0]; };
  const to = (p, act) => { q.from = { x: h.x, y: h.y, z: h.z }; q.to = p; h.face = p.dir; h.act = act; h.t = 0; h.did = 0; };
  const next = () => { if (q.i >= q.n) return end(); const f = pick(); if (!f) return q.i ? end() : miss(); const one = f === q.cur; q.cur = f; /* 大王身边只剩它：每一脚换一边，从它身上闪过去再回身踢 */ const p = spot(f, one && f.k === 'boss' ? -h.face : sign(f.x - h.x) || h.face); to(p, `fk${(q.i % 4) + 1}`); e3('go', { from: q.from, to: p, first: !q.i, n: q.i, last: q.i === q.n - 1, top: f.k === 'boss', boss: f.k === 'boss' ? f : null }); snd('dash', 1.15 + q.i * 0.04); };
  const hit = () => { const f = q.cur; q.i++; const last = q.i >= q.n; q.hits.set(f, (q.hits.get(f) || 0) + 1); if (f.dead) return; const o = { sk: 'flash', heavy: 1, skill: 1, any: 1, ground: 1 }; const r = hitFoe(f, { ...o, dmg: PW() * (last ? DMG4.last : 1), kind: last ? 'blow' : 'light', dir: h.face, ang: 0 }); if (!r) return; f.flash = min(f.flash, f.k === 'boss' ? 0.022 : 0.05); /* 一秒踢五脚，每脚都整个变白会刺眼 */
    const wide = last && up5('flash'); e3('boom', { x: f.x, y: f.y, z: mid(f), last, wide, i: q.i, w: f.w }); if (wide) for (const p of g.foes) if (p !== f && live(p) && abs(p.x - f.x) < DMG4.r && abs(p.y - f.y) / HY < DMG4.r * 0.6) q.hits.set(p, q.hits.get(p) || 0); if (wide) area(f.x, f.y, DMG4.r, { ...o, dmg: PW(), kind: 'push', ang: 60 }, (p) => p !== f);
    bust(f.x, f.y, wide ? DMG4.r : 60); if (!r.last) stop(last ? 0.12 : 0.045); snd(last ? 'kikb' : 'kik', last ? 0.92 : 0.98 + q.i * 0.03); if (wide) snd('gndb'); ev('kick', { dir: h.face, v: wide ? 1.6 : last ? 1 : 0.22 }); if (!last && !f.dead && f.k !== 'boss') f.vx *= 0.25; };
  // 只剩一只普通怪：往回闪开、蹲一下，再冲回来
  const after = () => { if (q.i >= q.n) return end(); const l = pool(); if (l.length !== 1 || l[0] !== q.cur || q.cur.k === 'boss') return next(); const [a, b] = inB(); const f = q.cur; let d = h.face; if (f.x - d * 235 < a || f.x - d * 235 > b) d = -d; to({ x: cl(f.x - d * 235, a, b), y: cl(f.y + 5, 2, YM), z: 0, dir: d }, 'fkb'); e3('back', { to: q.to }); };
  const end = () => { q.z0 = h.z; /* 能接下一招之前一定落地 */ q.from = q.to = null; h.act = 'fkz'; h.t = 0; h.did = 1; h.inv = max(h.inv, 0.25); e3('end'); for (const f of q.hits.keys()) if (!f.dead && f.st === 'hurt') f.stunD = min(f.stunD, f.t + 260); if (pk('flash', 'a')) numb = [...q.hits.keys()].filter((f) => f.k !== 'boss').map((f) => [f, g.T + 2.6]); };
  const miss = () => { h.act = 'fkm'; h.t = 0; h.did = 0; const [a, b] = inB(); q.from = { x: h.x, y: h.y, z: 0 }; q.to = { x: cl(h.x + h.face * 160, a, b), y: h.y, z: 0, dir: h.face }; e3('go', { from: q.from, to: q.to, first: 1, miss: 1 }); snd('dash', 1.1); g.cd.flash = min(g.cd.flash, 2); };
  const acts = { flash: { d: 999, next: 999, inv: 0.3, at: [[1, start], [30, () => snd('whoosh', 0.9)], [T4.start, next]] }, fkb: { d: 999, next: 999, at: [[T4.back + T4.low, next]] }, fkz: { d: T4.end, next: T4.next, out: T4.next, at: [[1, () => {}]] /* 空的一下：烈焰焚步时收招也会变快 */ }, fkm: { d: T4.miss, next: 340, out: 320, at: [[130, () => { e3('whiff'); snd('whoosh', 1.1); bust(h.x + h.face * 60, h.y, 60); }]] } };
  for (let i = 1; i < 5; i++) acts[`fk${i}`] = { d: 999, next: 999, at: [[T4.go, hit], [T4.go + T4.stay1, () => { if (q.i < q.n && pool().length === 1 && pool()[0] === q.cur && q.cur.k !== 'boss') after(); }], [T4.go + T4.stay, after]] };
  // 每一步：人在哪。踢的时候不挨打；踢中的小怪先站着，踢完才缓过来
  const move = () => { const act = h.act; if (!isFlash(act) || !q) return; if (act !== 'fkz' && act !== 'fkm') { h.inv = max(h.inv, 0.12); for (const f of q.hits.keys()) if (!f.dead && f.st === 'hurt' && f.k !== 'boss') f.stunD = max(f.stunD, f.t + 200); } if (act === 'fkz' || act === 'flash') { h.z = act === 'fkz' ? q.z0 * cl(1 - h.t / 100) : 0; return; } const { from: a, to: b } = q; if (!a) return; const D = act === 'fkb' ? T4.back : act === 'fkm' ? 130 : T4.go; const u = act === 'fkm' ? eo((h.t - 30) / 110) : io(h.t / D); h.x = mix(a.x, b.x, u); h.y = mix(a.y, b.y, u); h.z = mix(a.z, b.z, u); if (h.t < D) h.ghost = 0.05; };
  // 「麻痹」：踢飞的等它落地站起来再麻，一只只麻一次
  const tick = () => { if (numb.length) numb = numb.filter(([f, t]) => { if (f.dead || g.T > t) return false; if (f.st !== 'hurt' && f.st !== 'move' && f.st !== 'atk' && f.st !== 'guard') return true; stun(f, DMG4.para); return f.st !== 'stun'; }); };
  return { acts, move, tick };
}
