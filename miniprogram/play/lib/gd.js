// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画的主角和小角色（2027-01-01，方案 docs/design/2027-01-01-主角和小游戏怪重画.md）：每一格都是整张画的，这里只管哪一刻用哪一格、怎么从这一格到那一格
//   图 /sprites/gd/<名字>.webp 一排几格，格子多大在 gd-map.js（scripts/gd-map.py 生成，别手改）
//   主角：const m = makeHero(old); m.draw(K, { look, wear, weapon, x, y 脚底, h 站直多高, face, act, t, d 走了多少像素, L 跑一圈走多远（图上的单位，默认 250；跑得快写大一点）, bob 头颠多少（默认 1）, key, now, B, n, fin, v: 's 侧 | f 正 | b 背' })；接口和 man.js 一样，图没到齐就用 old（老的零件小人）画
//   小角色：const m = makePal(old)，接口和 pup.js 一样（who、v、act…）
//   走和跑按走了多少路换格（d），着地那只脚钉在地上：胯以下跟着错一点；头顶在两格之间慢慢过渡，不一蹦一蹦
import { GD, GRIP } from './gd-map.js'; export { GD }; import { PARTS } from './man-parts.js';
const { min, max, abs, sin, cos, PI, floor } = Math; const D = PI / 180; const cl = (u) => max(0, min(1, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const out = (u) => 1 - (1 - cl(u)) ** 3;
export const gdSrc = (n) => `/sprites/gd/${n}.webp`; const ARMS = '/sprites/hero/arms.webp';
// 画一格：x y 是脚底中间，k 是缩放；cut 胯多高（图上的单位），sh 胯以下往前错多少
export function gdPic(K, n, i, x, y, k, { face = 1, r = 0, sx = 1, sy = 1, sh = 0, cut = 0, a = 1, mid = 0 } = {}) {
  const g = GD[n]; const src = gdSrc(n); const im = K.img(src); if (!g || !K.ok(src)) return false; const [N, w, h, ax, ay] = g; const { ctx } = K; const sX = (i % N) * w;
  ctx.save(); ctx.translate(x, y); if (a !== 1) ctx.globalAlpha *= a; if (mid) ctx.translate(0, -mid * k); if (r) ctx.rotate(r * D * (face < 0 ? -1 : 1)); if (mid) ctx.translate(0, mid * k); ctx.scale(k * (face < 0 ? -1 : 1) * sx, k * sy);
  if (sh && cut) { const c = ay - cut; ctx.drawImage(im, sX, 0, w, c + 1, -ax, -ay, w, c + 1); ctx.transform(1, 0, sh / cut, 1, sh, 0); ctx.drawImage(im, sX, c, w, h - c, -ax, -cut, w, h - c); } else ctx.drawImage(im, sX, 0, w, h, -ax, -ay, w, h);
  ctx.restore(); return true;
}
// 一圈几格的走、跑：p 是第几圈（小数），回这一刻用哪一格、头顶该多高、脚错多少
//   L：每一格走多少路（图上的单位）；着地的格脚跟着地面往后退，腾空的格不错
function cycle(T, L, p, bob = 1) {
  const all = L.reduce((a, b) => a + abs(b), 0); let q = (((p % 1) + 1) % 1) * all; let i = 0; while (i < L.length - 1 && q >= abs(L[i])) { q -= abs(L[i]); i++; } const u = cl(q / abs(L[i])); const n = L.length; const j = u < 0.5 ? (i + n - 1) % n : (i + 1) % n; const w = u < 0.5 ? 0.5 - u : u - 0.5; const M = T.reduce((a, b) => a + b, 0) / n; const top = M + (mix(T[i], T[j], io(w * 2) / 2) - M) * bob; /* bob：头上下颠多少，跑得快要小一点 */
  return { i, sh: L[i] > 0 ? (0.5 - u) * L[i] : 0, top, own: T[i], air: L[i] < 0 };
}
const loopPose = (n, c) => (c.air ? { n, i: c.i, y: c.top - c.own } : { n, i: c.i, sy: c.top / c.own, sh: c.sh });
const span = (L) => L.reduce((a, b) => a + abs(b), 0);
// 关键姿势：[[从第几毫秒起, 图, 第几格, { x, y, r, sx, sy, ga }], …]；图和格子到点就换，挪动、伸缩在两个之间慢慢过渡
const NUM = { x: 0, y: 0, r: 0, sx: 1, sy: 1, ga: 0, sh: 0 }; const NK = Object.keys(NUM);
const seq = (t, l) => { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; const a = l[i]; const b = l[min(i + 1, l.length - 1)]; const A = a[3] || {}; const B = b[3] || {}; const u = a === b ? 0 : (B.fast ? out : io)((t - a[0]) / (b[0] - a[0])); const o = { n: a[1], i: a[2], tr: null, g: A.g }; for (const k of NK) o[k] = mix(A[k] ?? NUM[k], (B.keep ? A[k] : B[k]) ?? NUM[k], u); return o; };
const breath = (t, a = 0.012) => { const s = sin(t / 390); return { sy: 1 + s * a, sx: 1 - s * a * 0.6, ga: s * 2.5 }; };

/* ---------- 主角 ---------- */
const SET = { set_nut: 'nut', set_frost: 'frost', set_flame: 'flame', set_scarecrow: 'scare' }; const GUN = { '': 'shovel', knight: 'knight', set_nut: 'nut', set_frost: 'frost', set_flame: 'flame', set_scarecrow: 'scare' };
const LEN = { shovel: 270, knight: 250, nut: 230, frost: 330, flame: 250, vine_whip: 300, hammer: 260, frost_hoe: 270, thunder_rake: 300, scare: 260, sword: 280 }; const Z = 0.62; const FIST = 13; const TALL = 214; const HIP = 78;
const runOf = (L) => { const c = min(50, L * 0.156); const a = L / 2 - c * 2; return [c, c, -a, c, c, -a]; }; /* 一圈走 L：着地的两格脚钉在地上，剩下的路在腾空那格走完（跑得快就是步子大，不是腿倒得快） */ const WALK = [32, 40, -24, 32, 40, -24].map(abs); const STEP = [30, 30, 30, 30, 30, 30]; const CLIMB = [40, 40, 40, 40]; const PUSH = [30, 30, 30, 30];
export const RUNL = 250; export const WALKL = span(WALK); // 一圈走多少（图上的单位）
const BASE = ['idle', 'runh', 'cut', 'smash', 'climb', 'hurt', 'joy', 'jump', 'push', 'shoot', 'turn'];
const SETS = new Set(['run', 'runh', 'cut', 'smash', 'shoot', 'hurt', 'joy', 'climb', 'jump', 'idle']);
const nameOf = (look, wear) => (SET[wear] ? `${look}_${SET[wear]}` : look);
// 要先下的图：basic 只要基本动作；list 可以点名要哪几个动作
export const heroImgs = (look, wears = [''], list = BASE) => [ARMS, ...wears.flatMap((w) => list.filter((a) => GD[`${nameOf(look, w)}_${a}`]).map((a) => gdSrc(`${nameOf(look, w)}_${a}`)))];
// 手张着、没有握位的几格：武器先背着；挨打那一格松松地拎着
const LOOSE = { hurt0: [-15, -62, 58], joy0: [8, -76, -62], hurt1: [-62, -80, 62] }; const MORE = { idle5: [40, -69, -25], turn1: [-29, -66, -20], turn2: [-36, -65, -20], turn3: [30, -66, 200] }; /* 另一只手抬起来挠头：武器在前面这只拳头里；转身三格也一直握着，不会空一下 */
const TURN = 130;
const A = {
  idle: (t, o) => { if (o.v === 'f') return { n: 'turn', i: 2, ...breath(t) }; if (o.v === 'b') return { n: 'turn', i: 5, ...breath(t) }; const q = t % 5600; const k = floor(t / 5600); if (q > 4100) { const u = (q - 4100) / 1500; const i = (o.armed ? [1, 5, 1, 5] : [1, 3, 4, 2])[k % 4]; const s = sin(q / 130); return { n: 'idle', i, ...breath(t), r: i === 5 ? s * 1.2 : i === 4 ? s * 0.8 : 0, sy: 1 + 0.03 * sin(cl(u * 4) * PI), ga: i === 1 ? 74 : s * 2 }; /* 手抬到胸口那格：武器放平，别竖到嘴边 */ } return { n: 'idle', i: 0, ...breath(t) }; },
  run: (t, o, T) => { if (o.v === 'f' || o.v === 'b') { const n = o.v === 'f' ? 'down' : 'up'; const c = cycle(T(n), STEP, o.p); return { ...loopPose(n, c), sh: 0 }; } const n = o.armed ? 'runh' : 'run'; return loopPose(n, cycle(T(n), runOf(o.L || RUNL), o.p, o.bob)); },
  walk: (t, o, T) => (o.v === 'f' || o.v === 'b' ? A.run(t, o, T) : loopPose('walk', cycle(T('walk'), WALK, o.p))),
  climb: (t, o, T) => { const c = cycle(T('climb').slice(0, 4), CLIMB, o.p); return { n: 'climb', i: c.i, x: 2.5 * sin(o.p * 2 * PI), r: 1.4 * sin(o.p * 2 * PI), g: 'on' }; },
  push: (t, o, T) => { const c = cycle(T('push').slice(0, 4), PUSH, o.p); return { ...loopPose('push', c), sh: c.sh * 0.8 }; },
  mount: (t) => seq(t, [[0, 'climb', 4, { y: -6, sy: 0.97 }], [70, 'climb', 4, { y: 6, sy: 1.03 }], [150, 'idle', 0, { sy: 0.94, sx: 1.04 }], [240, 'idle', 0]]),
  tired: (t) => { const s = sin(t / 230); return { n: 'hurt', i: 2, sy: 1 + s * 0.022, sx: 1 - s * 0.012, y: 0 }; },
  dizzy: (t) => ({ n: 'hurt', i: 1, r: 5 * sin(t / 150), sx: 1 + 0.01 * sin(t / 75) }),
  ready: (t) => ({ n: 'cut', i: 0, sy: 1 + sin(t / 170) * 0.016, sx: 1 - sin(t / 170) * 0.008, ga: sin(t / 170) * 3 }),
  slash: (t, o) => { const B = o.B || 1; const h = 120 * B; const end = 225 * B; const n = (o.n || 0) % 3;
    if (o.fin) { const r = seq(t, [[0, 'cut', 3, { sy: 0.97, sx: 1.03 }], [h * 0.36, 'smash', 2, { y: 4, x: 0, r: -4 }], [h * 0.92, 'smash', 1, { y: 20, x: 14, r: 6, fast: 1 }], [h * 1.05, 'smash', 1, { x: 18, sy: 0.9, sx: 1.07, fast: 1 }], [h * 1.6, 'smash', 1, { x: 18, sy: 1.02, sx: 0.99 }], [end * 1.5, 'smash', 1, { x: 18 }], [end * 1.5 + 60, 'cut', 0, { x: 16, sy: 0.97 }], [end * 1.5 + 220, 'cut', 0]]); if (t > h * 0.36 && t < h * 0.92) r.y = 4 + 30 * sin(((t - h * 0.36) / (h * 0.56)) * PI * 0.62); if (t > h * 0.9 && t < h * 1.3 + 130) r.tr = { f: -160, g: 62, u: (t - h * 0.9) / (h * 0.4 + 130), big: 1 }; return r; }
    const [a, b] = [[1, 2], [3, 4], [3, 5]][n]; const r = seq(t, [[0, 'cut', o.n ? a : 0, { x: 2 }], [h * 0.14, 'cut', a, { x: 0 }], [h * 0.8, 'cut', b, { x: -7, r: -4, sx: 0.98, sy: 1.02, ga: n ? 6 : -14, keep: 0 }], [h * 1.08, 'cut', b, { x: 15, r: 3, sx: 1.05, sy: 0.96, fast: 1 }], [h * 1.45, 'cut', b, { x: 15, sx: 0.995, sy: 1.01 }], [end, 'cut', b, { x: 16 }], [end + 60, 'cut', 0, { x: 9, sy: 0.98 }], [end + 170, 'cut', 0]]);
    if (t > h * 0.72 && t < h * 1.12 + 130) { const u = (t - h * 0.72) / (h * 0.4 + 130); r.tr = n === 2 ? { jab: 1, u } : n ? { f: 122, g: -66, u } : { f: -140, g: 42, u }; } return r; },
  atk: (t, o) => { const n = (o.n || 0) % 2; const [a, b] = n ? [3, 4] : [1, 2]; const r = seq(t, [[0, 'cut', a, { r: -4, x: -4 }], [48, 'cut', b, { x: 4, r: -2 }], [92, 'cut', b, { x: 15, r: 3, sx: 1.05, sy: 0.96, fast: 1 }], [140, 'cut', b, { x: 15, sx: 0.995, sy: 1.01 }], [215, 'cut', b, { x: 14 }], [255, 'cut', 0, { x: 8, sy: 0.98 }], [340, 'cut', 0]]); if (t > 36 && t < 230) r.tr = n ? { f: 122, g: -66, u: (t - 36) / 194 } : { f: -140, g: 42, u: (t - 36) / 194 }; return r; },
  skill: (t, o) => { const T = o.T || 420; return seq(t, [[0, 'cut', 0], [40, 'cut', 3, { sy: 0.95, sx: 1.04 }], [150, 'shoot', 2, { y: 0, sy: 1.05, sx: 0.97 }], [230, 'shoot', 2, { sy: 1, ga: 4 }], [max(260, T - 90), 'shoot', 2, { sy: 1.015, ga: -6 }], [T, 'cut', 0]]); },
  hurt: (t) => seq(t, [[0, 'hurt', 0, { x: -4, y: 3, r: 2 }], [60, 'hurt', 0, { x: -17, r: -7, sx: 1.03, sy: 0.98, fast: 1 }], [230, 'hurt', 0, { x: -18, r: -2 }], [250, 'cut', 0, { x: -16, sy: 0.96, sx: 1.03 }], [350, 'cut', 0]]),
  block: (t) => seq(t, [[0, 'cut', 0], [26, 'smash', 5, { x: -3, sy: 1.02 }], [60, 'smash', 5, { x: -5, sy: 0.96, sx: 1.03, fast: 1 }], [130, 'smash', 5, { x: -12, sy: 1, fast: 1 }], [260, 'smash', 5, { x: -12 }], [280, 'cut', 0, { x: -10 }], [360, 'cut', 0]]),
  throw: (t) => seq(t, [[0, 'idle', 0], [36, 'shoot', 2, { x: 0, g: 'back' }], [160, 'shoot', 2, { x: -7, r: -6, g: 'back' }], [170, 'shoot', 5, { x: -2, r: -3, g: 'back' }], [215, 'shoot', 5, { x: 12, r: 3, g: 'back', fast: 1 }], [350, 'shoot', 5, { x: 12, g: 'back' }], [390, 'idle', 0, { x: 8, sy: 0.98 }], [470, 'idle', 0]]),
  grab: (t, o) => { const s = o.bare0; return seq(t, [[0, 'idle', 0], [30, s ? 'smash' : 'push', s ? 1 : 4, { g: 'back' }], [90, s ? 'smash' : 'push', s ? 1 : 4, { sy: 0.95, sx: 1.03, g: 'back' }], [170, s ? 'joy' : 'push', s ? 1 : 5, { y: 0, sy: 1.05, sx: 0.97, g: 'back' }], [250, s ? 'joy' : 'push', s ? 1 : 5, { y: s ? 0 : 7, g: 'back' }], [380, s ? 'joy' : 'push', s ? 1 : 5, { g: 'back' }]]); },
  cheer: (t) => { const q = t % 520; if (q < 120) return { n: 'joy', i: 0, ...((s) => ({ sy: 1 - 0.07 * s, sx: 1 + 0.05 * s }))(sin((q / 120) * PI)) }; if (q > 455) { const s = sin(((q - 455) / 65) * PI); return { n: 'joy', i: 0, sy: 0.98 - 0.05 * s, sx: 1.01 + 0.03 * s }; } const u = (q - 120) / 335; const y = 4 * u * (1 - u); return { n: 'joy', i: 1, y: -34 + y * 40 + 8, sy: 1 + 0.03 * (0.5 - abs(u - 0.5)), r: 2 * sin(t / 90) }; },
  warm: (t) => { const s = sin(t / 260); return { n: 'climb', i: 5, sy: 1 + s * 0.014, sx: 1 - s * 0.008, g: 'back' }; },
  talk: (t) => { const q = t % 3600; const s = sin(t / 170); return q < 2100 ? { n: 'joy', i: 4, sy: 1 + s * 0.008, r: s * 0.8 } : { n: 'idle', i: 0, ...breath(t) }; },
  wave: (t) => ({ n: 'joy', i: 3, r: 2 * sin(t / 110), sy: 1 + 0.01 * sin(t / 220) }),
  nope: (t) => ({ n: 'joy', i: 5, x: 3.5 * sin(t / 42) * (1 - cl(t / 420) * 0.5), r: 1.5 * sin(t / 42), g: 'back' }),
  dash: (t) => seq(t, [[0, 'cut', 3, { sy: 0.95 }], [40, 'smash', 4, { x: 6, y: 4, sx: 1.05 }], [140, 'smash', 4, { x: 6, y: 6, sx: 1.02 }]]),
  down: (t) => seq(t, [[0, 'hurt', 0, { x: -4 }], [110, 'hurt', 3, { x: -14, y: 14, r: 4 }], [240, 'hurt', 3, { x: -26, y: 6, r: -6 }], [300, 'hurt', 4, { x: -30, sy: 0.92, sx: 1.05 }], [380, 'hurt', 4, { x: -30 }], [820, 'hurt', 4, { x: -30, r: -5 }], [860, 'hurt', 5, { x: -20, sy: 0.96 }], [960, 'hurt', 5, { x: -20 }]]),
  hop: (t, o) => { const T = o.T || 420; const u = cl(t / T); const i = u < 0.1 ? 0 : u < 0.4 ? 1 : 2; return u > 0.9 ? { n: 'cut', i: 0, sy: 0.95, sx: 1.03 } : { n: 'jump', i, y: sin(cl((u - 0.08) / 0.82) * PI) * 34 - (i ? 6 : 0), r: mix(6, -5, u) }; },
  jump: (t) => seq(t, [[0, 'jump', 1, { sy: 1.04, sx: 0.97 }], [110, 'jump', 2, {}], [260, 'jump', 3, {}]]), fall: (t) => ({ n: 'jump', i: 4, r: 2 * sin(t / 90) }), land: (t) => seq(t, [[0, 'jump', 5, { sy: 0.94, sx: 1.04 }], [110, 'jump', 5, {}], [200, 'idle', 0, {}]]),
};
const LOOPS = /^(run|walk|climb|push)$/;
export function makeHero(old) {
  let id = null; let t0 = 0; let from = null; let cur = null; let last = 0; let on = ''; let shown = null; let pop = -999; let face = 0; let turn = null; let was = null; let way = '';
  function draw(K, o) {
    const who = nameOf(o.look, o.wear); const st = SET[o.wear]; const now = o.now ?? Date.now(); if (on !== who) { const l = o.bare ? ['idle', 'run'] : ['idle', 'cut', 'runh']; l.forEach((a) => K.img(gdSrc(`${who}_${a}`))); if (l.every((a) => K.ok(gdSrc(`${who}_${a}`)))) on = who; else if (on && on.split('_')[0] === o.look) { /* 新的一身还没到：先穿着刚才那身 */ } else return old ? old.draw(K, o) : false; }
    const me = on; const has = (a) => GD[`${me}_${a}`] && (K.img(gdSrc(`${me}_${a}`)), K.ok(gdSrc(`${me}_${a}`))); const T = (a) => (GD[`${me}_${a}`] || GD[`${o.look}_${a}`] || GD.boy_run)[5]; const gun = PARTS.arms.p[o.weapon] ? o.weapon : GUN[o.wear || ''] || (PARTS.arms.p[o.wear] ? o.wear : 'shovel'); const armed = !o.bare; const v = o.v || 's'; const k = o.h / TALL;
    const p = o.d != null ? o.d / (k * (o.act === 'climb' ? o.up || 170 : o.act === 'walk' ? WALKL : o.act === 'push' ? 120 : v === 's' ? o.L || RUNL : (o.L || RUNL) * 0.9)) : o.p || 0; let q = (A[o.act] || A.idle)(o.t || 0, { ...o, p, armed, v, bare0: st && !GD[`${me}_push`] }, T);
    if (!has(q.n)) q = LOOPS.test(o.act) && o.act !== 'push' && armed && v === 's' && has('runh') ? loopPose('runh', cycle(T('runh'), runOf(RUNL), p * WALKL / RUNL)) : LOOPS.test(o.act) && has('run') ? { ...q, n: 'run' } : { n: 'idle', i: 0, sy: q.sy, sx: q.sx, x: q.x, y: max(0, q.y || 0) };
    for (const z of NK) q[z] = q[z] ?? NUM[z]; const f = o.face < 0 ? -1 : 1;
    // 换动作：挪动、伸缩从刚才那一下接过来，格子换掉的瞬间轻轻弹一下
    const now1 = `${o.act}${o.key ?? ''}${v}`; if (now1 !== id) { from = cur && now - last < 400 ? cur : null; id = now1; t0 = now; } const bl = o.blend ?? 80; if (from && now - t0 < bl) { const u = io((now - t0) / bl); const m = { ...q }; for (const z of NK) if (z !== 'sh') m[z] = mix(from[z], q[z], u); if (LOOPS.test(o.act)) { m.sy = q.sy; m.y = q.y; } /* 走跑每一格自己有高低，拿来过渡头会跳 */ q = m; } else from = null;
    const pic = `${q.n}${q.i}`; if (was && was !== pic && !LOOPS.test(o.act)) pop = now; was = pic; if (LOOPS.test(o.act)) pop = -999; cur = q; last = now; const e = now - pop; if (e >= 0 && e < 200) { const b = 0.028 * Math.exp(-e / 70) * cos(e / 32); q.sy *= 1 - b; q.sx *= 1 + b * 0.8; }
    // 转身：侧 → 斜 → 正 → 斜 → 侧，真的转过去，不压扁
    const dir = v === 's' ? (f > 0 ? 'r' : 'l') : v; if (way && dir !== way && (LOOPS.test(o.act) || o.act === 'idle') && has('turn') && now - last < 400) { const l = { rl: [1, 2, 3], lr: [3, 2, 1], rf: [1], lf: [3], fr: [1], fl: [3], rb: [0], lb: [4], br: [0], bl: [4], fb: [0], bf: [0] }[way + dir]; turn = l ? { l, t: now, T: (l.length > 1 ? TURN : 70) * (o.act === 'idle' ? 1 : 0.7), hop: o.act === 'idle' ? 0 : l.length > 1 ? 13 : 7 } : null; } way = dir; face = f;
    let n = `${me}_${q.n}`; let i = q.i; let flip = f; let turning = false; if (turn) { const u = (now - turn.t) / turn.T; if (u >= 1 || u < 0) turn = null; else { turning = true; n = `${me}_turn`; i = turn.l[min(turn.l.length - 1, floor(u * turn.l.length))]; flip = 1; q.sh = 0; q.sy = 1; q.y = turn.hop * sin(u * PI); /* 走着走着转身：轻轻一跳转过去，脚不在地上滑 */ } } if (v !== 's' && !turning) flip = 1;
    const x = o.x + q.x * k * flip; const y = o.y - q.y * k; const opt = { face: flip, r: q.r, sx: q.sx * (o.sx || 1), sy: q.sy * (o.sy || 1), sh: q.sh, cut: HIP }; const act1 = n.slice(me.length + 1); shown = { n, i, y: q.y, sy: q.sy, turning }; /* 真正画出来的是哪张，给自测看 */
    // 武器：握得住的格子跟着拳头；手张开、腾不出手的时候背在背上
    const h = armed && K.ok((K.img(ARMS), ARMS)) && !(o.act === 'down' && (o.t || 0) > 110); const grip = h && q.g !== 'back' && (GRIP[n]?.[i] || MORE[act1 + i] || LOOSE[act1 + i]); const loose = grip && grip === LOOSE[act1 + i];
    const W = (gx, gy, deg) => { const a = PARTS.arms.p[gun]; const { ctx } = K; ctx.save(); ctx.translate(x, y); if (q.r) ctx.rotate(q.r * D * flip); ctx.scale(k * flip * opt.sx, k * opt.sy); ctx.translate(gx, gy); ctx.rotate(deg * D); ctx.drawImage(K.img(ARMS), a[0], a[1], a[2], a[3], -a[4] * Z - 6, -a[5] * Z, a[2] * Z, a[3] * Z); ctx.restore(); };
    const back = act1 === 'climb' && i < 4 || (act1 === 'turn' && i === 5) || act1 === 'up'; if (h && !grip && !back) W(-26, act1 === 'climb' || q.n === 'smash' || (q.n === 'push' && i === 4) ? -112 : -128, 58); if (loose) W(grip[0], grip[1], grip[2] + q.ga);
    if (!gdPic(K, n, i, x, y, k, opt)) return old ? old.draw(K, o) : false;
    if (h && back) W(30, -138, 122); if (grip && !loose) { W(grip[0], grip[1], grip[2] + q.ga + (act1 === 'cut' && i === 0 ? 42 : 0)); const { ctx } = K; ctx.save(); ctx.translate(x, y); if (q.r) ctx.rotate(q.r * D * flip); ctx.scale(k * flip * opt.sx, k * opt.sy); ctx.beginPath(); ctx.arc(grip[0], grip[1], FIST, 0, 6.29); ctx.clip(); const g = GD[n]; ctx.drawImage(K.img(gdSrc(n)), i * g[1], 0, g[1], g[2], -g[3], -g[4], g[1], g[2]); ctx.restore(); }
    if (q.tr) { const { ctx } = K; ctx.save(); ctx.translate(x, y); ctx.scale(k * flip, k); trail(ctx, q.tr, [0, -104], (LEN[gun] || 260) * 0.29 + 66); ctx.restore(); } return true;
  }
  return { draw, get pose() { return cur; }, get shown() { return shown; }, get on() { return on; }, reset() { id = null; cur = null; way = ''; turn = null; } };
}
// 武器划过的光：一条越往后越细越淡的弯月（和 man.js 同一个画法，按新图的大小）
function trail(ctx, tr, [x, y], R0) {
  const u = cl(tr.u); ctx.save(); ctx.translate(x, y); if (tr.jab) { ctx.globalAlpha *= (1 - u) * 0.8; ctx.fillStyle = '#fff4c8'; for (const [d, w] of [[-10, 2], [0, 3.2], [10, 2]]) { ctx.beginPath(); ctx.moveTo(40, d); ctx.lineTo(R0 * (0.75 + 0.45 * out(u)), d - w); ctx.lineTo(R0 * (0.75 + 0.45 * out(u)), d + w); ctx.fill(); } ctx.restore(); return; }
  const R = R0 * (tr.big ? 1.1 : 1); const a1 = mix(tr.f, tr.g, out(u * 3)) * D; const a0 = mix(tr.f, tr.g, out(max(0, u - 0.28) * 1.4)) * D; const N = 16; const al = ctx.globalAlpha * (1 - u * u);
  for (const [c, a, r1, w] of [['#ffd978', 0.5, 1, 36], ['#fff3bd', 0.6, 0.985, 23], ['#ffffff', 0.85, 0.97, 10]]) { ctx.globalAlpha = al * a; ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= N; i++) { const q = mix(a0, a1, i / N); ctx.lineTo(cos(q) * R * r1, sin(q) * R * r1); } for (let i = N; i >= 0; i--) { const p = i / N; const q = mix(a0, a1, p); const z = R * r1 - w * p * (1 - u * 0.5); ctx.lineTo(cos(q) * z, sin(q) * z); } ctx.closePath(); ctx.fill(); } ctx.restore();
}

/* ---------- 小角色 ---------- */
// h：站直多高（图上的单位）；f b：正面、背面走的四拍；其余是「动作 → 图、格子、怎么动」
const PAL = {
  nut: { n: 'nut', h: 208, hip: 62, run: [34, 34, -40, 34, 34, -40], idle: ['mood', 0], idleF: ['mood', 1], idleB: ['walk', 4], f: [0, 1, 2, 1], b: [3, 4, 5, 4], push: ['push', 0, 1], pushF: ['push', 2, 3], pushB: ['push', 4, 5], climb: ['dig', 0, 1], hang: ['dig', 2, 3], dig: ['dig', 4, 5], jump: ['run', 2], fall: ['mood', 2], land: ['mood', 0], hurt: ['mood', 2], dizzy: ['mood', 3], cheer: ['mood', 4, 5] },
  chick: { n: 'chick', h: 172, hip: 50, run: [30, 30, -40, 30, 30, -40], idle: ['mood', 0], idleF: ['mood', 1], idleB: ['walk', 3], f: [0, 1, 2, 1], b: [3, 4, 5, 4], jump: ['fly', 1, 2], fall: ['fly', 3], jumpF: ['walk', 1], fallF: ['walk', 1], landF: ['walk', 2], jumpB: ['walk', 4], fallB: ['walk', 4], landB: ['walk', 5], fly: ['fly', 2, 1], land: ['fly', 5], hurt: ['mood', 4], dizzy: ['mood', 4], cheer: ['mood', 1, 5] },
  snow_a: { n: 'pea_g', h: 186, hip: 58, run: [34, 34, -38, 34, 34, -38], idle: ['jump', 0], push: ['jump', 5, 5], jump: ['jump', 1], fall: ['jump', 2], land: ['mood', 4], throw: ['jump', 3, 4], hit: ['jump', 5, 5], hurt: ['mood', 1], dizzy: ['mood', 2], down: ['mood', 3], cheer: ['mood', 4, 5] },
  fire: { n: 'chili2', h: 208, hip: 60, run: [34, 34, -44, 34, 34, -44], idle: ['act', 0], push: ['act', 3, 3], jump: ['act', 1], fall: ['act', 2], land: ['act', 0], hurt: ['act', 4], dizzy: ['act', 4], cheer: ['act', 0, 5] },
}; PAL.snow_b = { ...PAL.snow_a, n: 'pea_b' }; PAL.ice = { ...PAL.fire, n: 'ice2', h: 224, hip: 64, run: [24, 30, -36, 24, 30, -36] };
const sheets = (w) => { const P = PAL[w]; return ['run', 'walk', 'push', 'dig', 'mood', 'fly', 'jump', 'act'].filter((a) => GD[`${P.n}_${a}`]); };
export const palImgs = (w, list) => (list || sheets(w)).map((a) => gdSrc(`${PAL[w].n}_${a}`)); export const palRun = (w) => span(PAL[w].run);
export function makePal(old) {
  let on = ''; let id = ''; let from = null; let cur = null; let t0 = 0; let was = ''; let pop = -999;
  return {
    get pose() { return cur; }, get on() { return on; },
    draw(K, o) {
      const P = PAL[o.who]; if (!P) return old ? old.draw(K, o) : false; const has = (a) => (K.img(gdSrc(`${P.n}_${a}`)), K.ok(gdSrc(`${P.n}_${a}`))); if (on !== o.who) { if (has(P.idle[0])) on = o.who; else return old ? old.draw(K, o) : false; }
      const v = o.v || 's'; const t = o.t || 0; const now = o.now || 0; const k = o.h / P.h; const act = o.act; const T = (a) => GD[`${P.n}_${a}`][5]; let q; let cut = 0; const s = sin(t / 420); const br = { sy: 1 + 0.014 * s, sx: 1 - 0.009 * s }; const ID = (v === 'f' ? P.idleF : v === 'b' ? P.idleB : 0) || P.idle; const V = v === 'f' ? 'F' : v === 'b' ? 'B' : ''; const E = P[act + V] || P[act]; const step = (L) => (o.d != null ? o.d / (k * L) : o.p || 0);
      if (act === 'run' || act === 'walk') { if (v !== 's' && P[v]) { const l = P[v]; const u = step(o.L || 110); const c = cycle(l.map((i) => T('walk')[i]), [26, 26, 26, 26], u); q = { n: 'walk', i: l[c.i], y: 5 * abs(cos(u * 2 * PI)), r: 2 * sin(u * 2 * PI) }; } else { q = loopPose('run', cycle(T('run'), o.L ? runOf(o.L) : P.run, step(o.L || span(P.run)), o.bob)); cut = P.hip; } }
      else if (act === 'push') { const u = step(o.L || (P.n === 'nut' ? 76 : 60)) % 1; q = { n: E[0], i: u < 0.5 ? E[1] : E[2], x: v === 's' ? 1.5 * sin(u * 4 * PI) : 0, sy: 1 + 0.014 * sin(u * 4 * PI), sx: 1 - 0.01 * sin(u * 4 * PI) }; }
      else if (act === 'climb' || act === 'hang') { const u = step(110) % 1; q = { n: E[0], i: u < 0.5 ? E[1] : E[2], r: (act === 'hang' ? 3 : 1.5) * sin(u * 2 * PI), y: act === 'hang' ? 0 : 2 * abs(sin(u * 2 * PI)) }; }
      else if (act === 'dig') q = seq(t % 260, [[0, 'dig', 4, { r: -3 }], [70, 'dig', 5, { r: 0, sy: 1.02 }], [110, 'dig', 5, { sy: 0.94, sx: 1.05, r: 3, fast: 1 }], [200, 'dig', 5, {}]]);
      else if (act === 'throw' || act === 'hit') q = E ? seq(t, [[0, E[0], E[1], { x: 0 }], [90, E[0], E[2], { x: -8, r: -5 }], [135, E[0], E[2], { x: 10, r: 4, sx: 1.05, sy: 0.96, fast: 1 }], [260, E[0], E[2], { x: 6 }], [300, ID[0], ID[1], {}]]) : null;
      else if (act === 'cheer') { const z = t % 480; const j = z < 110 || z > 430; const u = cl((z - 110) / 320); q = j ? { n: E[0], i: E[1], sy: 0.95, sx: 1.03 } : { n: E[0], i: E[2], y: 4 * u * (1 - u) * 0.17 * P.h * 0.7, r: 3 * sin(t / 90) }; }
      else if (act === 'jump' || act === 'fly') { const i = act === 'fly' ? (floor(t / 70) % 2 ? E[1] : E[2]) : E[2] != null && t > 90 ? E[2] : E[1]; q = { n: E[0], i, r: -3 }; }
      else if (act === 'fall') q = { n: E[0], i: E[1], r: 3 * sin(t / 60), sy: 1.02 };
      else if (act === 'land') q = E ? seq(t, [[0, E[0], E[1], { sy: 0.86, sx: 1.1 }], [80, E[0], E[1], { sy: 0.9, sx: 1.07 }], [170, ID[0], ID[1], { sy: 1.03, sx: 0.98 }], [250, ID[0], ID[1], {}]]) : null;
      else if (act === 'hurt') q = seq(t, [[0, E[0], E[1], { x: -4, y: 6 }], [120, E[0], E[1], { x: -14, y: 4, r: -8 }], [320, E[0], E[1], { x: -10 }]]);
      else if (act === 'dizzy') q = { n: E[0], i: E[1], r: 5 * sin(t / 140), sy: 1 + 0.012 * sin(t / 200) };
      else if (E && act !== 'idle') q = { n: E[0], i: E[1], ...br };
      if (q && !has(q.n)) q = null; /* 这张还没到：先站着 */ if (!q) q = { n: ID[0], i: ID[1], ...br }; for (const z of NK) q[z] = q[z] ?? NUM[z];
      const me = `${act}${o.key ?? ''}${v}`; if (me !== id) { from = cur; id = me; t0 = now; } const B = o.blend ?? 80; if (from && now - t0 < B && now >= t0) { const u = io((now - t0) / B); const m = { ...q }; for (const z of NK) if (z !== 'sh') m[z] = mix(from[z], q[z], u); if (LOOPS.test(o.act)) { m.sy = q.sy; m.y = q.y; } /* 走跑每一格自己有高低，拿来过渡头会跳 */ q = m; } else from = null;
      const pic = `${q.n}${q.i}`; if (was !== pic && !/run|walk|push|climb|hang/.test(act)) pop = now; was = pic; if (LOOPS.test(o.act)) pop = -999; cur = q; const e = now - pop; if (e >= 0 && e < 200) { const b = 0.03 * Math.exp(-e / 70) * cos(e / 32); q.sy *= 1 - b; q.sx *= 1 + b * 0.8; }
      return gdPic(K, `${P.n}_${q.n}`, q.i, o.x + q.x * k * (o.face || 1), o.y - q.y * k, k, { face: o.face || 1, r: q.r + (o.rot || 0) / D * (o.face || 1), sx: q.sx * (o.sx || 1), sy: q.sy * (o.sy || 1), sh: cut ? q.sh : 0, cut, mid: o.mid ? P.h / 2 : 0 }) || (old ? old.draw(K, o) : false);
    },
  };
}

/* ---------- 突击队员（花园突击队）：两只拳头并在前面，枪贴着拳头，拳头再盖在枪上 ---------- */
const TH = { run: [[46, 110], [45, 104], [45, 121], [47, 113], [45, 106], [44, 124]], jump: [[59, 61], [46, 117], [43, 118], 0, 0, [46, 95]], shoot: [[61, 108], [41, 118], [47, 58], [56, 79], [36, 150], 0] };
export const troopImgs = ['run', 'jump', 'shoot'].map((a) => gdSrc(`troop_${a}`));
export function makeTroop() {
  let land = -999; let was = true; let cur = null; let last = 0; let lt = 0;
  // o：x y 脚底、h 站直多高、f 朝哪边、st: 'run' | 'up' | 'fall' | 'down' | 'hurt' | 'win' | 'idle'、d 跑了多少像素、now、fire 正在打（0～1，1 是刚打出去）、flip 翻到第几圈（0～1）、gun(画枪，原点在拳头上，已经翻好方向)、a
  function draw(K, o) {
    if (!troopImgs.every((s) => (K.img(s), K.ok(s)))) return false; const k = o.h / 219; const { ctx } = K; const f = o.f < 0 ? -1 : 1; const now = o.now; const T = (n) => GD[`troop_${n}`][5]; const air = o.st === 'up' || o.st === 'fall'; if (was && !air) land = land > now ? -999 : land; if (!was && !air) land = now; was = !air; const dt = min(60, now - last); last = now;
    if (o.flip != null) { const th = o.flip * 360; const one = (deg, a) => { const [i, r] = deg < 45 ? [2, deg] : deg < 135 ? [3, deg - 90] : deg < 250 ? [4, deg - 180] : [2, deg - 360]; const c = (i === 3 ? 82 : i === 4 ? 92 : 132); ctx.save(); ctx.translate(o.x, o.y - o.h * 0.42); ctx.rotate(r * D * f); gdPic(K, 'troop_jump', i, 0, c * k, k, { face: f, a }); ctx.restore(); }; for (const [d, a] of [[58, 0.16], [29, 0.3], [0, 1]]) one(max(0, th - d), a * (o.a ?? 1)); cur = null; return true; }
    let q; const s = sin(now / 260); const shot = o.fire || 0;
    if (o.st === 'hurt') q = { n: 'shoot', i: 4, x: -4, r: -3 }; else if (o.st === 'win') { const z = now % 560; const u = cl((z - 110) / 380); q = z < 110 || z > 490 ? { n: 'jump', i: 0, sy: 0.97, sx: 1.02 } : { n: 'shoot', i: 5, y: 4 * u * (1 - u) * 40 }; }
    else if (o.st === 'down') q = o.busy ? { n: 'shoot', i: 3, x: -5 * shot, sy: 1 } : { n: 'shoot', i: 2, sy: 1 + s * 0.012 };
    else if (o.st === 'up') q = { n: 'jump', i: o.vy < -150 ? 1 : 2, sy: o.vy < -420 ? 1.05 : 1, sx: o.vy < -420 ? 0.97 : 1 }; else if (o.st === 'fall') q = { n: 'jump', i: o.vy < 170 ? 2 : 5, y: o.vy < 170 ? 0 : 4 };
    else if (o.st === 'run') { const c = cycle(T('run'), runOf(o.L || 300), o.d / (k * (o.L || 300)), 0.7); q = loopPose('run', c); if (now - land < 90) q.sy = (q.sy || 1) * 0.95; }
    else if (now - land < 130) { const u = (now - land) / 130; q = { n: 'jump', i: 0, sy: 0.93 + 0.07 * u, sx: 1.05 - 0.05 * u }; } else q = o.busy ? { n: 'shoot', i: 1, x: -6 * shot, sx: 1 - 0.02 * shot } : { n: 'shoot', i: 0, sy: 1 + s * 0.012, sx: 1 - s * 0.007 };
    for (const z of NK) q[z] = q[z] ?? NUM[z]; const pic = q.n + q.i; if (cur && cur !== pic && q.n !== 'run') lt = now; cur = pic; const e = now - lt; if (e >= 0 && e < 160 && dt) { const b = 0.03 * Math.exp(-e / 60) * cos(e / 30); q.sy *= 1 - b; q.sx *= 1 + b * 0.8; }
    const x = o.x + q.x * k * f; const y = o.y - q.y * k; const opt = { face: f, r: q.r, sx: q.sx, sy: q.sy, sh: q.sh, cut: 74, a: o.a ?? 1 }; gdPic(K, `troop_${q.n}`, q.i, x, y, k, opt); const h = TH[q.n][q.i]; if (!h || !o.gun) return true;
    ctx.save(); ctx.globalAlpha *= o.a ?? 1; ctx.translate(x, y); if (q.r) ctx.rotate(q.r * D * f); ctx.scale(f * q.sx, q.sy); ctx.save(); ctx.translate(h[0] * k, -h[1] * k); o.gun(q.i === 4 && q.n === 'shoot' ? -28 : 0); ctx.restore(); ctx.scale(k, k); ctx.beginPath(); ctx.arc(h[0] - 3, -h[1] + 1, 12, 0, 6.29); ctx.clip(); const G = GD[`troop_${q.n}`]; ctx.drawImage(K.img(gdSrc(`troop_${q.n}`)), q.i * G[1], 0, G[1], G[2], -G[3], -G[4], G[1], G[2]); ctx.restore(); return true;
  }
  return { draw };
}

/* ---------- 从上往下看的坦克（花盆守卫队） ---------- */
// n：tk_xxx；d：0 上 1 右 2 下 3 左；w 走了多少像素；ago 上一炮过了多少毫秒；st：'' | 'charge' 憋气 | 'rage' | 'dizzy'；o.solo 是第几辆（自己的四辆：没有脸，直接转，第 +4 格是开炮）
// 车身（两条履带外边）多宽，图上的单位
const TW = { tk_stove: 237, tk_horn: 206, tk_rocket: 230, tk_chief: 193, tk_frost: 193, tk_ghost: 201 }; export const GDW = (n) => TW[n];
const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const tankImgs = (n) => (n === 'tk_me' ? ['tk_me'] : ['u', 'd', 'l'].map((a) => `${n}_${a}`)).map(gdSrc);
export function tank(K, n, x, y, k, { d = 0, w = 0, ago = 9999, st = '', a = 1, solo = null, t = 0, turned = 9999, big = 1 } = {}) {
  const fire = ago < 150; const back = ago < 260 ? (ago < 45 ? ago / 45 : 1 - (ago - 45) / 215) : 0; const [dx, dy] = DV[d]; const kick = 3.2 * back * big; const X = x - dx * kick; const Y = y - dy * kick; const b = 0.07 * Math.exp(-turned / 60) * cos(turned / 30); const up = d % 2 === 0; const p = st === 'charge' ? 0.05 * sin(t / 45) : 0.05 * back; /* 往后坐：顺着炮管压短一点 */
  if (solo != null) return gdPic(K, n, solo + (fire ? 4 : 0), X, Y, k, { r: d * 90, sx: 1 + b, sy: 1 - b - (fire ? 0 : p), a }); const boss = GD[`${n}_u`][0] === 6; const step = floor(w / 7) % 2;
  if (st === 'dizzy' || d === 0) { const i = st === 'dizzy' ? (boss ? 5 : 3) : fire ? (boss ? 3 : 2) : boss && st === 'charge' ? 2 : boss && st === 'rage' && step ? 4 : step; return gdPic(K, `${n}_u`, i, X, Y, k, { r: st === 'dizzy' ? 4 * sin(t / 120) : 0, sx: 1 + b, sy: 1 - b - p, a }); }
  return gdPic(K, `${n}_${d === 2 ? 'd' : 'l'}`, fire ? 1 : boss && st === 'rage' ? 2 : 0, X, Y, k, { face: d === 1 ? -1 : 1, sx: (1 + b) * (up ? 1 : 1 - p) * (1 + (step && !fire ? 0.012 : 0)), sy: (1 - b) * (up ? 1 - p : 1) * (1 - (step && !fire ? 0.018 : 0)), a });
}

/* ---------- 换格子时轻轻弹一下：o 是谁身上记、id 换了就弹；回 [横向, 竖向] 放大多少 ---------- */
export const popOf = (o, id, t, amp = 0.05) => { if (o.pic !== id) { if (o.pic != null) o.pt = t; o.pic = id; } const e = t - (o.pt ?? -999); const b = e >= 0 && e < 260 ? amp * Math.exp(-e / 70) * cos(e / 34) : 0; return [1 + b * 0.7, 1 - b]; };
// 一个方向上挪得多快（每秒多少），抹平了的；画面每帧叫一次
export const slide = (o, x, t, key = 'mv') => { const m = o[key] || (o[key] = { x, t, v: 0 }); const dt = t - m.t; if (dt > 0) { const v = ((x - m.x) / dt) * 1000; m.v += (v - m.v) * min(1, dt / 90); m.x = x; m.t = t; } return m.v; };
