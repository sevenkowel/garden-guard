// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改
// 青青世界的地标：做到哪儿了、碰到什么会发生什么、做完给什么、上天入地、传送。样子和内容在 marks.js
//   规矩：不弹框、不倒计时、不会失败；没学过那一课也能做完，学过的（S.know）多一点提示
import { clamp, lerp, hex } from './gl.js'; import { sfx } from './sound.js';
import { at, layerOf, LAYERS, RIDES, rideAt, GATES, areaAt } from './map.js'; import { MARKS, byId, wp, apply, markAt, gateOf, BOARD, WARPS, SHOP } from './marks.js'; import { STOPS } from './marks2.js';
import { S, NM, MT, MATS, pop, burst, landAt, getOn, freeSpot, isOpen, toss, smash, under } from './play.js';
export const Q = (id) => S.q[id]; const has = (m) => !!(m.unit && S.know && S.know[m.unit]);
export const plats = []; // 会动的台子：{m, x, k, w, y(t), last}
export function newQuests() { S.q = {}; plats.length = 0; for (const m of MARKS) { S.q[m.id] = { s: m.it.map(() => 0), z: m.it.map(() => 0), cd: m.it.map(() => 0), done: 0, in: 0 }; for (const p of m.plats || []) plats.push({ m, x: m.c[0] + p.p[0] + 0.5, k: m.c[2] - p.p[1] + 0.5, w: p.w, f: p.y, when: p.when, h: 0 }); } S.know = S.know || {}; S.drago = S.beam = S.glow = 0; S.dx = S.x; S.dk = S.k; }
// 去的路开了没有：做完哪座，或者挖通了哪道大墙
export const warpOn = (w) => (w.m ? !!Q(w.m).done : isOpen(GATES[w.gate])); const warpTo = (L) => WARPS.find((w) => w.L === L);
// 从第 L 层去第 to 层，下一步走哪条路；back 是先回去
const hop = (L, to) => { let c = to; while (c) { const w = warpTo(c); if (w.L0 === L) return { w }; c = w.L0; } return { w: warpTo(L), back: 1 }; };
export const some = (L) => MARKS.some((m) => m.L === L && Q(m.id).done); export const trainOn = () => some(3) && some(4) && some(5); // 环线小火车
const open = (p) => (p.when ? p.when(Q(p.m.id)) : !(p.m.id === 'volcano' && Q('volcano').done));
export const platOn = (p) => open(p);
export function platY(x, k, y) { let t = null; for (const p of plats) if (Math.abs(p.k - k) < p.w + 0.2 && Math.abs(p.x - x) < p.w + 0.2 && open(p) && p.h <= y + 0.35 && (t === null || p.h > t)) t = p.h; return t; }
// 推得动的石头现在在哪儿
export const stoneAt = (m, i) => { const q = Q(m.id), it = m.it[i], a = wp(m, it.p), b = wp(m, it.to); return { x: a.x, k: lerp(a.k, b.k, q.z[i]) }; };
export function pushAt(x, k) { const m = byId.temple; if (layerOf(k) !== 2 || Math.abs(k - m.c[2] + 9) > 9 || !S.q) return null; for (let i = 0; i < m.it.length; i++) { const p = stoneAt(m, i); if (Math.abs(p.x - x) < 1.25 && Math.abs(p.k - k) < 1.25) return i + 1; } return null; }
const reach = (p, r = 1.5, h = 1.9) => Math.abs(p.x - S.x) < r && Math.abs(p.k - S.k) < r && Math.hypot(p.x - S.x, p.k - S.k) < r && Math.abs(p.y - S.y) < h;
export const ready = (m, i) => { const q = Q(m.id), it = m.it[i]; return !q.s[i] && (!it.need || it.need.every((j) => q.s[j])); };
export const allDone = (m) => m.it.every((it, i) => it.opt || Q(m.id).s[i]);
export const left = (m) => m.it.reduce((a, it, i) => a + (it.opt || Q(m.id).s[i] ? 0 : 1), 0);
const gift = (g) => { const w = []; for (const m in g) { S[m] += g[m]; w.push(`${NM[m]} +${g[m]}`); } return w.join('　'); };
function got(m, i, src = i) { // 做完一件（src：抱过去的是哪一件）
  const q = Q(m.id), it = m.it[i]; q.s[i] = 1; const p = it.k === 'carry' ? wp(m, it.to) : wp(m, it.p); q.look = 0; burst(p.x, p.y + 1, p.k, [1.2, 1, 0.4], 18, 1.2); sfx('find'); const n = m.it.length - left(m), know = has(m) || !/^(dino|tree|dragon)$/.test(m.id); pop((has(m) && ((m.kws && m.kws[n - 1]) || it.kw)) || (m.ws && m.ws[n - 1]) || (know && it.w) || (m.id === 'tree' ? '灯笼亮了' : it.n + '！'), p.x, p.y - S.y + 2.8, p.k); if (it.g) gift(it.g); apply(m, q);
  if (allDone(m)) { if (m.fin.auto) finish(m); else S.gt = 0; } S.gt = 0; return n;
}
export function finish(m) {
  const q = Q(m.id); if (q.done) return; q.done = 1; S.hold = null; apply(m, q); S.shake = 0.5; sfx('boom'); sfx('done'); S.fire = Math.max(S.fire, 6); pop(m.end, S.x, 3.6, S.k); const big = gift(m.big); S.later = [{ t: 1.6, f: () => pop(big, S.x, 3, S.k) }]; /* 东西当场就给，只有字晚一点出来：马上退出也不会丢 */ perk(m, 1); S.aim = ''; S.off = S.off2 = true; if (m.up) { const p = wp(m, m.up), y = under(p.x, p.y + 6, p.k, 30); toss(p.x, y === null ? p.y : y, p.k, 9, 1.5); }
  if (m.id === 'city') S.later.push({ t: 3.4, f: () => pop(has(m) ? '欲穷千里目，更上一层楼' : '半空中按住跳，就能滑翔', S.x, 3, S.k) }); else if (m.tip2) S.later.push({ t: 3.4, f: () => pop(m.tip2[has(m) ? 1 : 0], S.x, 3, S.k) }); else if (S.map) S.later.push({ t: 3.2, f: () => pop('地图上能直接飞回来啦', S.x, 3, S.k) });
}
function perk(m, first) { // 做完以后一直有的
  if (m.perk) { const v = S[m.perk]; v.on = true; const p = wp(m, m.spot); if (first || !v.x) { [v.x, v.k] = freeSpot(p.x, p.k); v.y = 0; v.a = 0; } if (first) S.later.push({ t: 5, f: () => pop({ turtle: '海龟在等你，走近就能骑', mam: '走近小猛犸，就能骑上去', rover: '走近月球车，就能开' }[m.perk], S.x, 3, S.k) }); }
  if (m.id === 'dino') { S.dino.on = true; if (first) { const p = wp(m, [-15, 0, 4]); [S.dino.x, S.dino.k] = freeSpot(p.x, p.k); S.dino.a = 0; } } if (m.id === 'dragon') S.drago = 1; if (m.id === 'city') S.glide = 1; if (m.id === 'crystal') S.glow = 1; if (m.id === 'light') S.beam = 1;
}
// ---- 坐着地标走 ----
export function seatOf(ride, s) { // 坐的位置，和那座地标转了多少
  const r = RIDES[ride], q = rideAt(r, s); if (r.wheel) return { x: q.x, y: q.y + 0.5, k: q.k, rot: 0, q }; const m = byId[r.grp[0]]; if (r.spin) return { x: q.x, k: q.k, y: q.y + 3.4 + Math.sin(s * 0.3) * 0.5, rot: -s / r.len * 6.2832 * r.spin, bx: m.c[0] + 0.5, by: Math.sin(s * 0.3) * 0.5, bk: m.c[2] + 0.5 }; const e = clamp(Math.min(s, r.len - s) / 14, 0, 1), h0 = ride === 'ship' ? Math.PI / 2 : Math.PI; let a = q.a - h0; while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; const rot = a * e * e * (3 - 2 * e), c = Math.cos(rot), n = Math.sin(rot), X = r.seat[0], K = -r.seat[2]; const y = q.y + (r.step ? Math.abs(Math.sin(s * 0.55)) * 0.9 * e : r.flap ? Math.sin(s * 0.35) * 0.7 * e : 0);
  return { x: q.x + 0.5 + X * c + K * n, k: q.k + 0.5 + K * c - X * n, y: m.c[1] + y + r.seat[1], rot, bx: q.x + 0.5, by: y, bk: q.k + 0.5 };
}
const wait2 = (dt) => { S.w2 = (S.w2 || 0) + dt; S.safe = Math.max(S.safe || 0, 0.2); }; // 站在上车点、传送点等着：这会儿怪撞不动，不然会被撞出圈坐不上
export function endRide(R) { const r = RIDES[R.id]; if (!r.fly && R.id !== 'deepcart') return false; if (R.id === 'slide' || !R.from) return false; const f = R.from; if (r.clock) pop(`滑了 ${Math.round(S.t - R.t0)} 秒`, S.x, 3.2, S.k); if (R.id === 'wheel' && has(byId.wheel) && !R.again) { S.cars.wheel.s = 0; S.ride = { ...R, again: 1 }; pop('坐满啦，再转一圈！', S.x, 3, S.k); return true; } landAt(f.x, f.k, f.y); S.off2 = true; return true; }
// ---- 上天入地、传送：人往上（下）走，画面亮一下，换一层，再走出来 ----
export function warp(to, dir, name) {
  const w = { t: 0, to, dir, name, x: S.x, k: S.k, y: S.y, L: layerOf(to.k), wait: true }; if (S.drive) S.drive = ''; S.hold = null; S.tar = S.rock = null; S.mv = 0; sfx('fly');
  w.go = (dt) => { if (w.t >= 1 && w.wait) return; w.t += dt / 0.9; if (w.t < 1) { S.y = w.y + dir * w.t * w.t * 9; S.a += dt * 3; } else if (!w.set) { w.set = true; w.wait = true; w.t = 1; [S.x, S.k] = [to.x, to.k]; S.y = to.y; S.a = to.a || 0; S.goal = null; S.vx = S.vk = 0; S.slip = 0; for (const p of S.pals) { p.x = S.x + p.dx * 0.6; p.k = S.k + p.dk * 0.6; p.y = S.y; p.roll = null; } S.cut = 1; } else { S.y = to.y + (dir ? dir * -Math.pow(2 - w.t, 2) * 5 : 0); if (w.t >= 2) { S.warp = null; S.y = to.y; S.vy = 0; S.air = false; S.gy = S.y; S.sx = S.x; S.sy = S.y; S.sk = S.k; S.off = S.off2 = true; if (name) pop(name, S.x, 3.2, S.k); } } }; S.warp = w;
}
// 地图上点一个：去得了的都直接飞过去。只有天上还没做完的要自己跳过去：先飞到天上，再转过头、让箭头带路。点哪个都要看得出反应
export function tapMap(id) {
  const m = byId[id]; if (!m || S.ride || S.jump || S.warp) return ''; const q = Q(id), L = layerOf(S.k); if (!q.done && !reachable(m)) return ''; if (markAt(S.x, S.k) === m) { S.aim = ''; S.gt = 0; pop(`你就在${m.n}`, S.x, 3.2, S.k); return 'here'; }
  if (!q.done) S.aim = id; S.gt = 0; if (q.done || m.L !== 1) { warp(landing(m), DIR[m.L], m.n); return 'fly'; }
  if (L !== 1) { const t = warpTo(1).to; warp({ x: t[0] + 0.5, y: t[1], k: t[2] + 0.5 }, 1, `去${m.n}，跟着箭头走`); return 'fly'; }
  S.goal = questGoal(); const g = S.goal; if (g) S.swing = { a: Math.atan2(g.x - S.x, g.k - S.k), t: 1 }; pop('跟着箭头走', S.x, 3.2, S.k); sfx('go'); return 'go';
}
const LAND = { tree: [14, 0, 19], dino: [-17, 0, 3], volcano: [6, 0, 22], ship: [-6, 0, 15], giant: [10, 0, 22], light: [0, 0, 24], city: [0, 1, 14], dragon: [2, 16, 7], wheel: [-6, 0, 7], mole: [0, 0, 8], crystal: [0, 0, 18], temple: [0, 0, 19] }; const landing = (m) => wp(m, m.land || LAND[m.id]); const DIR = [1, 1, -1, -1, 1, 1], WAIT = ['先挖穿大墙', '先让世界树开花', '先做完大火山', '先做完海盗沉船', '先挖穿铜矿墙', '先做完天空之城'];
export const reachable = (m) => (m.L === 0 ? GATES.every((g) => g.k > gateOf(m).k || isOpen(g)) : warpOn(warpTo(m.L)) || (m.L > 2 && MARKS.some((q) => q.L === m.L && Q(q.id).in)));
// 地图页：左边一列五片，从高到低就是这个世界的样子；点一片，右边铺满那一片（地上有大地、冰雪国两条）。一条是 [第几层, 名字, 底图]
export const WORLDS = [{ n: '星际月球', b: [[5, '', 'moon']] }, { n: '天上', b: [[1, '', 'sky']] }, { n: '地上', b: [[0, '大地', 'land'], [4, '冰雪国', 'snow']] }, { n: '海洋', b: [[3, '', 'sea']] }, { n: '地下', b: [[2, '', 'deep']] }];
export const worldNow = () => { const L = layerOf(S.k); return WORLDS.findIndex((w) => w.b.some((b) => b[0] === L)); };
// 整张地图要画的：每片的名字、底图、做完几座、你在不在这儿，每条里的地标
export function atlas() { const D = mapData(), at = worldNow(); return WORLDS.map((w, i) => { const bs = w.b.map(([L, t, b]) => ({ t, b, l: D.filter((m) => m.L === L) })), all = bs.flatMap((b) => b.l); return { n: w.n, b: w.b[0][2], here: i === at, got: all.filter((m) => Q(m.id).done).length, all: all.length, bs }; }); }
export function mapData() { return MARKS.map((m) => { const q = Q(m.id), here = markAt(S.x, S.k) === m, ok = q.done || reachable(m), led = m.L === 1 && layerOf(S.k) === 1; return { id: m.id, n: m.n, L: m.L, s: here ? 'now' : q.done ? 'done' : !ok ? 'far' : led && S.aim === m.id ? 'now' : 'can', t: here ? '你在这儿' : q.done || (ok && m.L !== 1) ? '飞过去' : ok ? (!led ? '飞到天上' : S.aim === m.id ? '箭头在带路' : '跟着箭头走') : WAIT[m.L] }; }); }
// ---- 顶上那块牌子（t 做什么、s 怎么做、i 图、q 做了几个）和地上的箭头 ----
const HOW = { take: '走过去捡起来', tap: '走过去碰一下', turn: '碰一下转一下', push: '在后面推，推到亮地砖上', carry: '走过去抱起来', bone: '挖开沙堆，走过去捡', map: '顺着桅杆的梯子爬上去', helm: '把泥土挖开，走进去' };
const dist3 = (p) => Math.hypot(p.x - S.x, p.k - S.k) + Math.abs(p.y - S.y) * 1.5;
function markGoal(m) {
  const q = Q(m.id), n = m.it.length - m.it.filter((v) => v.opt).length; if (q.done) return null; const pic = 'm_' + m.id; if (S.hold && S.hold.m === m.id) { const it = m.it[S.hold.i], L2 = it.any ? m.it.filter((v, j) => !q.s[j]).map((v) => wp(m, v.to)) : [wp(m, it.to)], p = L2.reduce((a, b) => (dist3(b) < dist3(a) ? b : a)); return { t: `把${it.n}抱过去`, s: it.s || '走到「放这儿」的牌子', i: pic, q: [n - left(m), n], x: p.x, k: p.k, y: p.y }; }
  if (allDone(m)) { const f = m.fin; if (!f.p) return null; const p = wp(m, f.p); return { t: f.say, s: '走过去就行', i: pic, x: p.x, k: p.k, y: p.y }; } let b = null, bd = 1e9, bi = 0; m.it.forEach((it, i) => { if (it.opt || !ready(m, i)) return; const p = it.k === 'push' ? { ...stoneAt(m, i), y: 0 } : wp(m, it.p), d = Math.hypot(p.x - S.x, p.k - S.k) + Math.abs(p.y - S.y) * 1.5; if (d < bd) { bd = d; b = p; bi = i; } }); if (!b) return null; const it = m.it[bi]; if (it.sg && it.k === 'tap') { const g = wp(m, m.grid), ok = q.look > 16; /* 先自己找：箭头只带到地砖边上，找了一会儿还没找到才指过去 */ return { t: `找第 ${it.cr[0]} 列、第 ${it.cr[1]} 行`, s: ok ? '跟着箭头走' : '列从左往右数，行从近往远数', i: pic, q: [n - left(m), n], x: ok ? b.x : g.x, k: ok ? b.k : g.k, y: 0 }; } return { t: `${m.say[0]} ${n - left(m)}/${n}`, s: it.s || HOW[it.m] || HOW[it.k], i: pic, q: [n - left(m), n], x: b.x, k: b.k, y: b.y };
}
const SA = '跟着地上的箭头走'; export function questGoal() {
  const L = layerOf(S.k), here = markAt(S.x, S.k), a = S.aim && byId[S.aim]; if (a && Q(a.id).done) S.aim = '';
  if (a && !Q(a.id).done && a !== here) { if (a.L === L) { if (L || areaAt(Math.floor(S.x), Math.floor(S.k)) < 0) { const g = gateOf(a); if (!L && Math.abs(S.k - g.k) > 3) return { t: `去${a.n}`, s: SA, i: 'm_' + a.id, x: g.near, k: g.k }; return { t: `去${a.n}`, s: SA, i: 'm_' + a.id, x: L ? a.c[0] + 0.5 : g.x, k: g.k }; } } else { const h = hop(L, a.L), w = h.w; return h.back ? { t: w.L0 ? '先回天上' : '先回地面', s: `再去${a.n}`, i: 'm_' + a.id, x: w.b[0], k: w.b[2], y: w.b[1] } : L || !w.m || Math.hypot(w.x - S.x, w.k - S.k) < 60 ? { t: `站到${w.n}上`, s: `从这儿去${a.n}`, i: 'm_' + a.id, x: w.x, k: w.k, y: w.y } : { t: `先去${byId[w.m].n}`, s: `从那儿去${a.n}`, i: 'm_' + w.m, x: gateOf(byId[w.m]).near, k: gateOf(byId[w.m]).k }; } }
  if (S.hold && byId[S.hold.m].L === L) { const g = markGoal(byId[S.hold.m]); if (g) return g; } // 抱着东西走进别的地标：还是先说这件东西放哪儿
  if (here) { const g = markGoal(here); if (g && (L || Math.abs(S.x - here.c[0]) < 40)) return g; }
  if (L) { const m = MARKS.filter((q) => q.L === L && !Q(q.id).done).sort((p, q) => (L === 1 ? (p.id === 'city' ? -1 : q.id === 'city' ? 1 : 0) : L > 2 ? MARKS.indexOf(p) - MARKS.indexOf(q) : p.c[2] - q.c[2]))[0]; if (m) return L > 2 && !Q(m.id).in ? { t: `去${m.n}`, s: SA, i: 'm_' + m.id, x: landing(m).x, k: landing(m).k, y: 0 } : markGoal(m); const nx = WARPS.find((v) => v.L0 === L && warpOn(v) && MARKS.some((q) => q.L === v.L && !Q(q.id).done)); if (nx) return { t: `坐${nx.n}`, s: nx.s, i: 'm_' + nx.m, x: nx.x, k: nx.k, y: nx.y }; const w = warpTo(L); return { t: w.L0 ? '都做完啦，回天上' : '都做完啦，回地面', s: '站到发光的圈里', i: 'map', x: w.b[0], k: w.b[2], y: w.b[1] }; }
  if (here && Q(here.id).done) { const g = gateOf(here), w = WARPS.find((v) => v.m === here.id); return { t: w ? { tree: '爬通天藤，上天去', volcano: '坐矿井，到地下去', ship: '坐小潜水艇，到海底去' }[here.id] : `${here.n}做完啦`, s: w ? '站到发光的圈里' : '跟着箭头往外走', i: 'm_' + here.id, x: w ? w.x : g.near, k: w ? w.k : g.k }; }
  { const w = warpTo(4); if (S.k > 153 && S.k < 176 && S.x > 0 && S.x < 64 && warpOn(w) && !MARKS.some((m) => m.L === 4 && Q(m.id).in)) return { t: '坐雪山缆车', s: '去冰雪国看看', i: 'm_icefort', x: w.x, k: w.k }; }
  if (S.tool >= 1 && !Q('tree').in && S.k < 36) { const g = gateOf(byId.tree); return { t: '去看看世界树', s: '在左边，跟着箭头走', i: 'm_tree', x: g.near, k: g.k }; } return null;
}
// ---- 每一步 ----
export function questStep(dt) {
  for (const p of plats) { const o = p.h; p.h = p.f(S.t, S.easy); if (open(p) && !S.air && !S.ride && !S.jump && Math.abs(p.x - S.x) < p.w + 0.2 && Math.abs(p.k - S.k) < p.w + 0.2 && Math.abs(S.y - o) < 0.12) { S.y = p.h; S.gy = p.h; } }
  if (S.later) { for (const l of S.later) { l.t -= dt; if (l.t <= 0) l.f(); } S.later = S.later.filter((l) => l.t > 0); } if (S.ride || S.jump || S.warp) return;
  const m = markAt(S.x, S.k), L = layerOf(S.k); if (m) { const q = Q(m.id); if (!q.in && Math.hypot(S.x - m.c[0], S.k - m.c[2]) < (L === 1 ? 74 : 36)) { q.in = 1; if (S.aim === m.id) S.aim = ''; S.gt = 0; if (L) { pop(m.n, S.x, 3.6, S.k); sfx('find'); } S.later = [...(S.later || []), { t: 1.8, f: () => pop(m.say[1], S.x, 3.4, S.k) }]; } } for (const o of MARKS) if (o.L === L && !Q(o.id).done && Math.hypot(S.x - o.c[0], S.k - o.c[2]) < 72) work(o, Q(o.id), dt); if (S.hold && (byId[S.hold.m].L !== L || S.drive)) S.hold = null;
  let near = false; // 坐车、上天入地：走开一步再回来才会再触发
  for (const [id, mk, p, t] of BOARD) { if (!Q(mk).done || layerOf(S.k) !== byId[mk].L) continue; const w = wp(byId[mk], p); if (!reach(w, 1.3)) continue; near = true; if (S.off2 || S.drive || S.hold || S.air) continue; wait2(dt); if (S.w2 > 0.45) { S.w2 = 0; S.cars[id].s = 0; const f = { x: S.x, y: S.y, k: S.k }; getOn(id); S.ride.from = f; S.ride.t0 = S.t; pop(t, S.x, 3, S.k); } }
  for (const w of WARPS) { if (L !== w.L && (L !== w.L0 || !warpOn(w))) continue; const up = L === w.L0 && reach(w, 1.5), dn = L === w.L && reach({ x: w.b[0], y: w.b[1], k: w.b[2] }, 1.5); if (!up && !dn) continue; near = true; if (S.off2 || S.drive || S.air) continue; wait2(dt); if (S.w2 > 0.4) { S.w2 = 0; const to = up ? { x: w.to[0], y: w.to[1], k: w.to[2] } : (() => { const [x, k] = [w.back[0], w.back[2]]; return { x, y: w.back[1], k }; })(); warp(to, (up ? 1 : -1) * DIR[w.L], up ? w.hi : '回来啦'); } }
  if (trainOn()) { const s = STOPS[L]; if (reach({ x: s[1], y: s[2], k: s[3] }, 1.6)) { near = true; if (!S.off2 && !S.drive && !S.air) { wait2(dt); if (S.w2 > 0.7) { S.w2 = 0; const n = STOPS[(L + 1) % 6]; warp({ x: n[1], y: n[2], k: n[3] - 3 }, DIR[n[0]], LAYERS[n[0]].n + '站到了'); } } } }
  if (!near) { S.off2 = false; S.w2 = 0; }
  if (L === 2 && Q('mole').done && !S.air) shop(dt); S.dx = lerp(S.dx, S.x - 1.4 * Math.sin(S.a) + 1, Math.min(1, dt * 3)); S.dk = lerp(S.dk, S.k - 1.4 * Math.cos(S.a), Math.min(1, dt * 3)); if (Math.hypot(S.dx - S.x, S.dk - S.k) > 20) { S.dx = S.x; S.dk = S.k; }
}
function work(m, q, dt) {
  if (m.grid && Math.hypot(S.x - m.c[0], S.k - wp(m, m.grid).k) < 14) q.look = (q.look || 0) + dt;
  m.it.forEach((it, i) => {
    q.cd[i] = Math.max(0, q.cd[i] - dt); if (q.s[i]) return; const p = wp(m, it.p);
    if (it.k === 'push') { const o = stoneAt(m, i), dx = S.x - o.x, dk = S.k - o.k, on = Math.abs(dx) < 1.35 && Math.abs(dk) < 1.75 && S.y < 1.5 && S.mv && !S.drive; q.on = on ? i + 1 : q.on === i + 1 ? 0 : q.on; if (!on) return; const w = S.yaw || 0, iy = S.in.y * Math.cos(w) - S.in.x * Math.sin(w), ix = S.in.x * Math.cos(w) + S.in.y * Math.sin(w); if (Math.abs(iy) < Math.abs(ix) * 0.7) return; const len = Math.abs(it.p[2] - it.to[2]), dir = Math.sign(iy); if (dir * dk > -0.9) return; const mv = [i]; if (has(m) && i !== 1) mv.push(2 - i); for (const j of mv) if (!q.s[j]) { q.z[j] = clamp(q.z[j] + dir * dt * 2.6 / len, 0, 1); if (q.z[j] >= 1) got(m, j); } sfx('roll'); S.k = o.k + (stoneAt(m, i).k - o.k) + dk; return; }
    if (!ready(m, i)) { if (it.m === 'chest' && reach(p) && !q.cd[i]) { q.cd[i] = 5; pop('锁着呢，先找到藏宝图', p.x, 2.6 + p.y - S.y, p.k); } return; }
    if (it.k === 'take') { const c = at(Math.floor(p.x), Math.floor(p.k)); if (!(c && m.L !== 1 && p.y < 1) && reach(p, 1.5, 2.2)) got(m, i); }
    else if (it.k === 'tap') { if (reach(p, it.r || 1.7, 2.2)) got(m, i); }
    else if (it.k === 'turn') { if (reach(p, 1.8) && !q.cd[i] && (i === 0 || q.s[i - 1])) { q.cd[i] = 0.75; q.z[i]++; sfx('turn'); burst(p.x, 1.4, p.k, [0.7, 0.95, 1.3], 6, 0.7); if (q.z[i] >= it.turns) got(m, i); else if (has(m)) pop(`还差 ${(it.turns - q.z[i]) * 45}°`, p.x, 3, p.k); } else if (reach(p, 1.8) && !q.cd[i]) { q.cd[i] = 4; pop('光还没照到这儿，先转前一面', p.x, 3, p.k); } }
    else if (it.k === 'carry') { if (S.hold && S.hold.m === m.id && S.hold.i === i) { for (let j = 0; j < m.it.length && S.hold; j++) if (j === i || (it.any && m.it[j].any && !q.s[j])) if (reach(wp(m, m.it[j].to), 1.9, 2.4)) { S.hold = null; got(m, j); } } else if (!S.hold && !S.drive && reach(p, 1.4)) { S.hold = { m: m.id, i, k: it.m, c: it.c }; sfx('get'); pop(has(m) && m.id === 'giant' ? `${it.w}！抱过去` : `抱起${it.n}`, S.x, 3, S.k); S.gt = 0; } }
  });
  if (!q.done && m.fin.p && allDone(m)) { const p = wp(m, m.fin.p); if (reach(p, 1.7, 2.2)) { S.sw += 0.5; finish(m); } }
}
export const shopAt = (i) => wp(byId.mole, [SHOP[i][0], 0, SHOP[i][1]]);
function shop(dt) { S.shop = -1; SHOP.forEach(([, , a, n, b, g], i) => { const p = shopAt(i); if (!reach(p, 1.2)) return; S.shop = i; const need = has(byId.mole) ? n - 5 : n; S.sc = (S.sc || 0) - dt; if (S.sc > 0 || S[a] < need) return; S.sc = 1.1; S[a] -= need; S[b] += g; pop(`${NM[b]} +${g}`, p.x, 2.8, p.k); burst(p.x, 1.2, p.k, [1.1, 0.9, 0.4], 10); sfx('done'); }); }
export const shopText = (i) => { const [, , a, n, b, g] = SHOP[i]; return [`${NM[b]} ${g} 个`, `用 ${has(byId.mole) ? n - 5 : n} 个${NM[a]}换`]; }; export const knows = has;
// ---- 存档 ----
export function packQ() { const o = { q: {} }; for (const m of MARKS) { const q = Q(m.id); if (q.in || q.done || q.s.some(Boolean)) o.q[m.id] = [q.in, q.done, q.s.map((v) => (v ? 1 : 0)).join('')]; } { const v = {}; for (const n of ['turtle', 'mam', 'rover']) if (S[n].on) v[n] = [S[n].x, S[n].k, S[n].y].map((e) => Math.round(e * 10) / 10); o.v = v; } if (S.dino.on) o.dino = [Math.round(S.dino.x * 10) / 10, Math.round(S.dino.k * 10) / 10]; if (S.aim) o.aim = S.aim; return o; }
export function unpackQ(o) { if (!o || !o.q) return; for (const m of MARKS) { const v = o.q[m.id]; if (!v) continue; const q = Q(m.id); q.in = v[0]; q.done = v[1]; for (let i = 0; i < q.s.length; i++) { q.s[i] = +v[2][i] || 0; if (q.s[i]) q.z[i] = m.it[i].turns || 1; } apply(m, q); if (q.done) perk(m, 0); } for (const n in o.v || {}) if (S[n]) [S[n].x, S[n].k, S[n].y] = o.v[n]; if (o.dino) { [S.dino.x, S.dino.k] = o.dino; } S.aim = o.aim || ''; }
