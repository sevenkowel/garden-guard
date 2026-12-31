// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：其余 48 株植物的专属觉醒大招（2026-12-23）。写法和 arena-ultk.js 一样：{ dur, sum, start, tick, ground, draw }，时间都是毫秒
// 画面用 /sprites/awaken/ult_<植物>.webp（头朝左画的）。L 是 arena-ultk.js 传进来的小工具
import { sfx } from '../../web/sound.js';
import { sprite, fxLive } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';
import { awakenUrl } from '../../web/art.js';
import { initUltG } from './arena-ultg.js';

const TAU = Math.PI * 2;
export function initUltKey2(BF, H, L) {
  const { ctx, posAt, booms, zones, scorches, fx, zPos, stun, chill, slots, slotXY } = BF;
  const { uh, live, stop, flash, softGlow } = H;
  const { U, art, pathsOf, lenP, hitArea, freeze, boom, few, along, line, img, veil, inOut } = L;
  const poseB = (k) => sprite(awakenUrl(k, 'b')) || sprite(awakenUrl(k));
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const outE = (k) => 1 - (1 - k) ** 2;
  const rnd = (a) => (Math.random() - 0.5) * a;
  const homeOf = (u) => { const [x, y] = slotXY(slots.find((s) => s.plant === u.p) || slots[0]); return [x, y - U() * 0.05]; };
  // ---- 打中以后的各种效果 ----
  const pop = (z, kind, r = 0.08, dur = 360, o) => { const [x, y] = zPos(z); boom(kind, x, y - U() * 0.05, U() * r, dur, o); };
  const push = (z, a) => { if (!z.dead && !z.boss) z.dist = Math.max(1, z.dist - U() * a); };
  const burn = (u, z, k = 0.5, ms = 3000) => { if (!z.dead) z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, u.dmg * k), until: BF.clock + ms, p: u.p, fire: true }; };
  const toxic = (u, z, k = 0.5, ms = 3000) => { if (!z.dead) z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, u.dmg * k), until: BF.clock + ms, p: u.p, poison: true }; };
  const back = (z, ms) => { if (!z.dead && !z.boss) z.charmUntil = Math.max(z.charmUntil || 0, BF.clock + ms); }; // 掉头往回走
  const all = (u, k, on) => { for (const z of live()) { uh(u, z, u.dmg * k); on?.(z); } }; // on 里自己看 z.dead
  const say = (z, t, c) => { const [x, y] = zPos(z); fx.text(x, y - U() * 0.13, t, c, 0.55); };
  const zone = (u, kind, x, y, r, dur, k) => zones.push({ kind, x, y: y + U() * 0.02, r: U() * r, t: 0, dur, p: u.p, tick: 0, dps: u.dmg * k });
  const scorch = (x, y, r = 0.05) => scorches.push({ x, y: y + U() * 0.01, r: U() * r, t: 0, dur: 1800 });
  const top = () => live().sort((a, b) => !!b.boss - !!a.boss || b.hp - a.hp)[0];
  // ---- 时间：到点做一次 / 隔一会儿做一次 ----
  const once = (u, key, t, fn) => { if (u.t >= t && !u[key]) { u[key] = true; fn(); } };
  const every = (u, key, t0, gap, n, fn) => { u[key] ||= 0; while (u[key] < n && u.t >= t0 + u[key] * gap) fn(u[key]++); };
  // ---- 沿着路跑的东西：rev = 从路头往家跑，平时从家往路头跑。front 是跑到哪了 ----
  const front = (u, pi, t0, ms, rev = false) => { const k = cl((u.t - t0) / ms, 0, 1); return lenP(pi) * (rev ? k : 1 - k); };
  // 跑过去的地方，每只怪碰到一次（set 记着碰过谁）
  const sweep = (u, set, pi, d, rev, fn, reach = 0.05) => { for (const z of live()) { if ((z.pi || 0) !== pi || set.has(z)) continue; if (rev ? z.dist <= d + U() * reach : z.dist >= d - U() * reach) { set.add(z); fn(z); } } };
  // 在路上第 d 处往哪个方向：dir = -1 往路头
  const headAt = (pi, d, dir) => { const [x, y] = posAt(d, pi); const q = U() * 0.03; const [x1, y1] = posAt(Math.max(0, d - q), pi); const [x2, y2] = posAt(Math.min(lenP(pi), d + q), pi); return [x, y, (x2 - x1) * dir, (y2 - y1) * dir]; };
  // 图是头朝左画的：转到要去的方向（max：最多斜多少，马和狮子别头朝下）
  const face = (dx, dy, max = 1.3) => { const r = dx > 0; let a = Math.atan2(dy, dx); if (!r) a += a > 0 ? -Math.PI : Math.PI; return { fx: r ? -1 : 1, rot: cl(a, -max, max) }; };
  const runner = (im, pi, d, dir, w, o = {}) => { if (!im) return; const [x, y, dx, dy] = headAt(pi, d, dir); const n = Math.hypot(dx, dy) || 1; const s = (o.side || 0) * U(); img(im, x - (dy / n) * s, y + (dx / n) * s - U() * (o.up ?? 0.05), U() * w, { ...face(dx, dy, o.max), ...o }); };
  // 推着走：碰到的怪被顶着往回走，最多顶 far 个 unit
  const carry = (u, z, d, far) => { u.from ||= new Map(); if (z.boss || z.dead) return; if (!u.from.has(z)) u.from.set(z, z.dist); z.dist = Math.max(1, u.from.get(z) - U() * far, Math.min(z.dist, d)); };
  // 路面铺一条颜色（岩浆、彩虹、奶油……）：[[宽, 色, 透明度], …]
  const road = (pi, a, b, bands, al = 1) => { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(along(pi, Math.max(a, b), Math.min(a, b), U() * 0.05)); for (const [w, c, k] of bands) { ctx.lineWidth = U() * w; ctx.strokeStyle = c; ctx.globalAlpha = k * al; ctx.stroke(); } ctx.restore(); };
  // ---- 从天上掉的东西：list 里 { t0, x, y, w } ----
  const fall = (u, list, ms, fn) => { for (const d of list) if (!d.hit && u.t - d.t0 >= ms) { d.hit = true; fn(d); } };
  const drawFall = (u, list, im, ms, o = {}) => {
    for (const d of list) {
      const k = (u.t - d.t0) / ms; if (k < 0 || k >= 1) continue; const e = k * k; const h = (o.h ?? 0.9) * U() * (1 - e);
      ctx.save(); ctx.globalAlpha = 0.12 + 0.28 * e; ctx.fillStyle = o.shade || '#3a1c08'; ctx.beginPath(); ctx.ellipse(d.x, d.y + U() * 0.015, U() * d.w * 0.4 * (0.4 + 0.6 * e), U() * d.w * 0.16 * (0.4 + 0.6 * e), 0, 0, TAU); ctx.fill(); ctx.restore();
      const x = d.x + (o.dx || 0) * h; const y = d.y - h; if (o.glow) softGlow(x, y - U() * d.w * 0.3, U() * d.w * 0.7, o.glow, 0.7);
      img(im, x, y, U() * d.w, { foot: true, rot: (o.spin || 0) * u.t, ...(o.opt || {}) });
    }
  };
  const near = (n) => { const f = live(); return Array.from({ length: n }, (_, i) => (f.length ? f[(i * 7 + Math.floor(Math.random() * 3)) % f.length] : null)); };
  const aim = (u, z, sp = 0.05) => { const [x, y] = z && !z.dead ? zPos(z) : [u.x + rnd(U() * 0.4), u.y + rnd(U() * 0.3)]; return [x + rnd(U() * sp), y + rnd(U() * sp * 0.6)]; };
  const blast = (x, y, r, kind = 'fx_explosion') => { boom(kind, x, y - U() * 0.03, U() * r, 420); };
  const ring = (x, y, r, dur = 560) => boom('fx_shockwave', x, y + U() * 0.01, U() * r, dur);
  const big = (x, y, r, sh = 9) => { stop(90); fx.shake(sh, 420); sfx.boom?.(); ring(x, y, r); };
  const label = (t, x, y, fs, c = '#fff8e1') => { ctx.save(); ctx.font = `900 ${Math.round(fs)}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.18; ctx.strokeStyle = '#4a1c00'; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); ctx.restore(); };
  const bolt = (x1, y1, x2, y2, a, c = '255,235,120') => BF.strokeBolt(BF.boltPts(x1, y1, x2, y2, Math.floor(BF.clock / 70), U() * 0.03), 1, c, a);
  const init = (u, foes) => { u.pis = pathsOf(foes); u.sets = {}; };
  const setOf = (u, k) => (u.sets[k] ||= new Set());
  const wide = () => Math.min(BF.w, U() * 1.7); // 横着铺满画面用的宽度（平板很宽也不拉糊）

  return {
    ...initUltG(BF, { U, art, lenP, hitArea, freeze, boom, few, img, veil, inOut, softGlow, uh, live, stop, flash, cl, outE, rnd, homeOf, pop, push, burn, toxic, all, say, scorch, once, every, front, sweep, runner, road, fall, drawFall, blast, ring, big, init, setOf }), // 小游戏限定的 10 株
    // ======== 冰 ========
    ice_dragon: { // 暴风雪来袭：冰龙沿着路飞过全场，经过的变冰雕，最后一起碎掉
      dur: 3300, sum: 2500,
      start(u, f) { init(u, f); sfx.freeze?.(); fx.shake(5, 600); },
      tick(u) {
        for (const pi of u.pis) sweep(u, setOf(u, 'a'), pi, front(u, pi, 0, 1500), false, (z) => { uh(u, z, u.dmg * 2.2); if (!z.dead) freeze(z, Math.max(500, 2300 - u.t)); pop(z, 'fx_el_ice_hit'); }, 0.12);
        once(u, 'brk', 2250, () => { stop(90); fx.shake(9, 420); sfx.freeze?.(); for (const z of setOf(u, 'a')) if (!z.dead) { uh(u, z, u.dmg * 1.6); pop(z, 'fx_el_ice_hit', 0.12, 420); const [x, y] = zPos(z); fx.burst(x, y - U() * 0.05, '#e1f5fe', few(8), 0.4); } });
      },
      ground(u) { const a = inOut(u, this.dur, 200, 800); for (const pi of u.pis) road(pi, lenP(pi), front(u, pi, 0, 1500), [[0.14, '#4fb3e8', 0.35], [0.08, '#d6f3ff', 0.45]], a); },
      draw(u, now) {
        const a = inOut(u, this.dur, 300, 700); veil('185,225,255', 0.55 * a); const bl = fxLive('fx_blizzard', u.t, this.dur);
        for (let k = 0; k < 2; k++) img(bl, (((u.t / 1500 + k * 0.6) % 1.3) - 0.15) * BF.w, BF.h * (0.3 + 0.36 * k), U() * 0.9, { a: 0.4 * a });
        if (u.t < 1650) for (const pi of u.pis) { const d = front(u, pi, 0, 1500); const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.08, U() * 0.4, '150,215,255', 0.6); runner(art('ice_dragon'), pi, d, -1, 0.95, { up: 0.09 + 0.015 * Math.sin(now / 110), max: 0.8, a: cl((1650 - u.t) / 250, 0, 1) }); }
      },
    },
    // ======== 火 ========
    rocket: { // 一飞冲天：升空飞出画面，再砸回怪最多的地方
      dur: 2700, sum: 2000,
      start(u) { [u.hx, u.hy] = homeOf(u); u.l = [{ t0: 1050, x: u.x, y: u.y, w: 0.34 }]; sfx.shoot?.(); },
      tick(u) { fall(u, u.l, 380, (d) => { big(d.x, d.y, 0.42, 13); flash('255,190,90', 0.5); hitArea(u, d.x, d.y, U() * 0.3, u.dmg * 6, (z) => burn(u, z, 0.6)); all(u, 1.2, (z) => push(z, 0.06)); blast(d.x, d.y, 0.32); zone(u, 'fire', d.x, d.y, 0.18, 2500, 0.5); scorch(d.x, d.y, 0.13); fx.burst(d.x, d.y, '#ffca28', few(18), 0.6); }); },
      draw(u) {
        const im = art('rocket'); veil('255,130,40', 0.4 * inOut(u, this.dur));
        if (u.t < 650) { const k = u.t / 650; const y = u.hy - k * k * (u.hy + U() * 0.6); softGlow(u.hx, y + U() * 0.12, U() * 0.2, '255,170,60', 0.9); img(im, u.hx, y, U() * 0.24, { rot: Math.PI }); }
        if (u.t > 500 && u.t < 1430) { const k = cl((u.t - 500) / 900, 0, 1); img(sprite('fx_warn_ring'), u.x, u.y, U() * (0.72 - 0.2 * k), { sy: 0.55, a: 0.5 + 0.4 * Math.sin(u.t / 50) }); }
        drawFall(u, u.l, im, 380, { h: 1.3, glow: '255,150,50' });
      },
    },
    cherry: { // 双响炮：两颗大樱桃从左右滚进来，在中间对撞
      dur: 2100, sum: 1500,
      start(u) { u.L = Math.min(BF.w * 0.62, U() * 1.1); u.h1 = new Set(); sfx.shoot?.(); },
      x: (u, s) => u.x + s * u.L * (1 - cl(u.t / 950, 0, 1) ** 1.5),
      tick(u) {
        if (u.t < 950) for (const s of [-1, 1]) for (const z of live()) { const [zx, zy] = zPos(z); if (!u.h1.has(z) && Math.hypot(zx - this.x(u, s), zy - u.y) < U() * 0.16) { u.h1.add(z); uh(u, z, u.dmg * 1.5); pop(z, 'fx_cherry_hit'); } }
        once(u, 'hit', 950, () => { big(u.x, u.y, 0.5, 13); flash('255,150,120', 0.5); for (const s of [-1, 1]) blast(u.x + s * U() * 0.09, u.y, 0.26); hitArea(u, u.x, u.y, U() * 0.34, u.dmg * 5.2, (z) => burn(u, z)); all(u, 1.2); scorch(u.x, u.y, 0.14); fx.burst(u.x, u.y, '#ff5252', few(20), 0.6); });
      },
      draw(u) { veil('255,70,50', 0.35 * inOut(u, this.dur)); if (u.t < 950) for (const s of [-1, 1]) { const x = this.x(u, s); softGlow(x, u.y, U() * 0.2, '255,90,60', 0.6); img(art('cherry'), x, u.y - U() * 0.08 - Math.abs(Math.sin(u.t / 130)) * U() * 0.04, U() * 0.3, { rot: ((x - u.x) / (U() * 0.15)) * 0.9 }); } },
    },
    dragon: { // 龙焰护体：家门口立起火墙顶着，最后火墙沿着路烧回去
      dur: 4700, sum: 4300,
      start(u, f) { init(u, f); sfx.fire?.(); fx.shake(5, 300); },
      at: (u, pi) => (u.t < 3000 ? lenP(pi) * 0.86 : lenP(pi) * 0.86 * (1 - cl((u.t - 3000) / 1200, 0, 1))),
      tick(u) {
        for (const pi of u.pis) { const d = this.at(u, pi); if (u.t < 3000) { for (const z of live()) if ((z.pi || 0) === pi && z.dist > d - U() * 0.05) { push(z, 0.12); burn(u, z, 0.7); } } else sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 3); burn(u, z, 0.7); push(z, 0.12); pop(z, 'fx_el_fire_hit', 0.09); }, 0.08); }
        every(u, 'n', 300, 600, 5, () => { for (const pi of u.pis) { const [x, y] = posAt(lenP(pi) * 0.8, pi); hitArea(u, x, y, U() * 0.45, u.dmg * 0.6); } });
        once(u, 'go', 3000, () => { fx.shake(8, 600); sfx.fire?.(); });
      },
      draw(u, now) { const a = inOut(u, this.dur, 250, 400); veil('255,90,20', 0.35 * a); for (const pi of u.pis) { const [x, y] = posAt(this.at(u, pi), pi); const g = Math.min(1, u.t / 300); softGlow(x, y - U() * 0.05, U() * 0.32, '255,120,30', 0.7 * a); img(art('dragon'), x, y + U() * 0.04, U() * 0.52, { foot: true, sy: g * (1 + 0.05 * Math.sin(now / 80)), a }); } },
    },
    fruit_cannon: { // 西瓜大轰炸：一排西瓜从路头到路尾挨个砸
      dur: 2900, sum: 2300,
      start(u, f) { init(u, f); u.l = []; const n = Math.max(5, Math.ceil(12 / u.pis.length)); u.pis.forEach((pi, j) => { for (let i = 0; i < n; i++) { const d = lenP(pi) * (0.1 + (0.86 * i) / (n - 1)); const [x, y] = posAt(d, pi); if (x < 0 || x > BF.w || y < 0) continue; u.l.push({ t0: i * (1500 / n) + j * 70, x, y, w: 0.28, pi, d }); } }); },
      tick(u) { fall(u, u.l, 420, (d) => { fx.shake(4, 130); sfx.pop?.(); ring(d.x, d.y, 0.17, 380); fx.burst(d.x, d.y, '#ff5252', few(8), 0.4); boom('fx_watermelon', d.x, d.y - U() * 0.04, U() * 0.09, 380); hitArea(u, d.x, d.y, U() * 0.18, u.dmg * 3.2, (z) => { if (!u.sets.slip) u.sets.slip = new Set(); if (!u.sets.slip.has(z)) { u.sets.slip.add(z); stun(z, 700); say(z, '滑倒!', '#ff8a80'); } }); }); },
      draw(u) { veil('255,80,80', 0.3 * inOut(u, this.dur)); drawFall(u, u.l, art('fruit_cannon'), 420, { dx: 0.55, h: 0.9 }); },
    },
    popcorn_dragon: { // 玉米花满天飞：爆米花海啸推过去，然后一起爆
      dur: 3000, sum: 2400,
      start(u, f) { init(u, f); sfx.pop?.(); fx.shake(5, 900); u.c = []; for (const pi of u.pis) for (let d = lenP(pi) * 0.95; d > U() * 0.1; d -= U() * 0.13) { const [x, y] = posAt(d, pi); u.c.push({ pi, d, x: x + rnd(U() * 0.1), y: y + rnd(U() * 0.06), r: Math.random() * TAU }); } },
      tick(u) {
        for (const pi of u.pis) { const d = front(u, pi, 0, 1500); sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 2.4); pop(z, 'fx_popcorn_burst'); }, 0.12); for (const z of setOf(u, 'a')) if ((z.pi || 0) === pi && u.t < 1500) carry(u, z, d, 0.2); }
        once(u, 'bang', 1950, () => { stop(80); fx.shake(9, 420); sfx.boom?.(); all(u, 2, (z) => pop(z, 'fx_popcorn_burst', 0.12, 460)); u.c.forEach((c, i) => { if (i % 3 === 0) boom('fx_popcorn_burst', c.x, c.y, U() * 0.09, 420); }); });
      },
      ground(u) { if (u.t > 1950) return; const im = sprite('fx_popcorn'); for (const c of u.c) if (c.d > front(u, c.pi, 0, 1500) + U() * 0.1) img(im, c.x, c.y, U() * 0.065 * (u.t > 1650 ? 1 + 0.25 * Math.sin(u.t / 25) : 1), { rot: c.r }); },
      draw(u, now) { veil('255,190,90', 0.35 * inOut(u, this.dur)); if (u.t < 1650) for (const pi of u.pis) runner(art('popcorn_dragon'), pi, front(u, pi, 0, 1500), -1, 0.62, { up: 0.08 + 0.02 * Math.sin(now / 90), max: 0.5, a: cl((1650 - u.t) / 200, 0, 1) }); },
    },
    phoenix: { // 涅槃重生：火鸟穿过整条路，家门口留下一颗火蛋，替家挡一次
      dur: 3000, sum: 1900,
      start(u, f) { init(u, f); sfx.fire?.(); },
      tick(u) {
        for (const pi of u.pis) sweep(u, setOf(u, 'a'), pi, front(u, pi, 0, 1300), false, (z) => { uh(u, z, u.dmg * 3.6); burn(u, z, 0.6); pop(z, 'fx_el_fire_hit', 0.1); fx.shake(3, 100); }, 0.14);
        once(u, 'egg', 1550, () => { BF.ultGuard = 1; fx.shake(5, 250); flash('255,190,90', 0.4); const [x, y] = posAt(lenP(u.pis[0]) * 0.94, u.pis[0]); u.ex = x; u.ey = y; ring(x, y, 0.24); fx.text(x, y - U() * 0.28, '火蛋护家一次', '#ffe082', 0.9); });
      },
      ground(u) { const a = inOut(u, this.dur, 200, 900); for (const pi of u.pis) road(pi, lenP(pi), front(u, pi, 0, 1300), [[0.13, '#c62f00', 0.35], [0.07, '#ff9a1f', 0.45], [0.025, '#fff1a8', 0.5]], a); },
      draw(u, now) {
        veil('255,110,20', 0.4 * inOut(u, this.dur));
        if (u.t < 1450) for (const pi of u.pis) { const d = front(u, pi, 0, 1300); const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.1, U() * 0.36, '255,140,40', 0.8); runner(poseB('phoenix'), pi, d, -1, 0.62, { up: 0.12 + 0.02 * Math.sin(now / 80), max: 0.7, a: cl((1450 - u.t) / 200, 0, 1) }); }
        if (u.ex != null) { const k = cl((u.t - 1550) / 260, 0, 1); softGlow(u.ex, u.ey - U() * 0.12, U() * 0.3, '255,150,50', 0.7); img(art('phoenix'), u.ex, u.ey + U() * 0.02, U() * 0.24 * (0.4 + 0.6 * outE(k)), { foot: true, a: cl((this.dur - u.t) / 300, 0, 1) }); }
      },
    },
    cherry_pea: { // 连环炸：每只身上贴一颗樱桃，打个响指一个接一个爆
      dur: 2700, sum: 2300,
      start(u) { u.m = live().slice(0, 16).map((z, i) => ({ z, i })); u.gap = Math.min(80, 900 / Math.max(1, u.m.length)); },
      tick(u) {
        every(u, 'tk', 200, 220, 4, () => sfx.tap?.());
        for (const m of u.m) if (!m.b && u.t >= 1100 + m.i * u.gap) { m.b = true; if (m.z.dead) continue; const [x, y] = zPos(m.z); uh(u, m.z, u.dmg * 4); hitArea(u, x, y, U() * 0.1, u.dmg * 0.6); blast(x, y, 0.13); boom('fx_cherry_hit', x, y - U() * 0.05, U() * 0.09, 380); scorch(x, y); fx.shake(3.5, 110); sfx.pop?.(); }
        once(u, 'end', 1100, () => { stop(80); sfx.boom?.(); flash('255,120,90', 0.35); });
      },
      draw(u) { veil('255,60,40', 0.35 * inOut(u, this.dur)); const im = sprite('fx_cherry_shot'); for (const m of u.m) { if (m.b || m.z.dead) continue; const k = cl((u.t - m.i * 25) / 200, 0, 1); const [x, y] = zPos(m.z); const bl = 1 + 0.2 * Math.sin(u.t / (u.t > 800 ? 25 : 70)); softGlow(x, y - U() * 0.1, U() * 0.07 * bl, '255,80,50', 0.8); img(im, x, y - U() * (0.1 + 0.5 * (1 - k)), U() * 0.09 * bl); } if (u.t < 1150) img(art('cherry_pea'), BF.w / 2, BF.h * 0.2, wide() * 0.62 * outE(cl(u.t / 260, 0, 1)), { a: cl((1150 - u.t) / 200, 0, 1), rot: 0.03 * Math.sin(u.t / 60) }); },
    },
    bomb_nut: { // 放电大爆炸：巨大的坚果滚过整条路，撞一只爆一次
      dur: 2300, sum: 1800,
      start(u, f) { init(u, f); sfx.boom?.(); fx.shake(4, 1500); },
      tick(u) { for (const pi of u.pis) sweep(u, setOf(u, 'a'), pi, front(u, pi, 0, 1600), false, (z) => { uh(u, z, u.dmg * 4); if (!z.dead) stun(z, 600); push(z, 0.06); const [x, y] = zPos(z); blast(x, y, 0.14); boom('fx_el_electric_hit', x, y - U() * 0.05, U() * 0.09, 340, { add: true }); scorch(x, y); fx.shake(5, 130); }, 0.13); },
      ground(u) { for (const pi of u.pis) road(pi, lenP(pi), front(u, pi, 0, 1600), [[0.12, '#2a1a10', 0.35], [0.04, '#ff9a2e', 0.4]], inOut(u, this.dur, 100, 500)); },
      draw(u) { veil('255,150,50', 0.3 * inOut(u, this.dur)); if (u.t < 1700) for (const pi of u.pis) { const d = front(u, pi, 0, 1600); const [x, y, dx] = headAt(pi, d, -1); softGlow(x, y - U() * 0.12, U() * 0.3, '255,160,60', 0.7); img(art('bomb_nut'), x, y - U() * 0.11, U() * 0.32, { rot: (Math.sign(dx) || -1) * ((lenP(pi) - d) / (U() * 0.16)), a: cl((1700 - u.t) / 150, 0, 1) }); } },
    },
    popcorn: { // 爆米花雨：下一地爆米花，两秒后一起爆
      dur: 3000, sum: 2350,
      start(u) { u.l = Array.from({ length: few(34) }, (_, i) => { const z = i % 2 ? near(1)[0] : null; const [x, y] = z ? aim(u, z, 0.16) : [BF.w * (0.08 + 0.84 * Math.random()), BF.h * (0.12 + 0.76 * Math.random())]; return { t0: i * 36, x, y, w: 0.075, r: Math.random() * TAU }; }); },
      tick(u) { fall(u, u.l, 420, (d) => { if (Math.random() < 0.35) sfx.tap?.(); hitArea(u, d.x, d.y, U() * 0.07, u.dmg * 0.3); }); once(u, 'bang', 1950, () => { stop(100); fx.shake(11, 480); sfx.boom?.(); flash('255,235,170', 0.45); all(u, 3.6, (z) => { if (!z.dead) stun(z, 900); pop(z, 'fx_popcorn_burst', 0.13, 480); }); }); },
      ground(u) { if (u.t > 1950) return; const im = sprite('fx_popcorn'); for (const d of u.l) if (d.hit) img(im, d.x, d.y, U() * 0.07 * (u.t > 1550 ? 1 + 0.3 * Math.sin(u.t / 22 + d.r) : 1), { rot: d.r }); },
      draw(u) { veil('255,205,110', 0.3 * inOut(u, this.dur)); drawFall(u, u.l, sprite('fx_popcorn'), 420, { h: 0.9 }); if (u.t >= 1950) { const k = (u.t - 1950) / 650; if (k < 1) for (const [x, y, s] of [[0.5, 0.45, 1], [0.24, 0.26, 0.6], [0.78, 0.68, 0.65]]) img(art('popcorn'), BF.w * x, BF.h * y, U() * s * (0.55 + 0.5 * outE(k)), { a: 1 - k * k }); } },
    },
    pumpkin_knight: { // 骑士冲锋：五匹南瓜马冲出去，把怪全顶回去
      dur: 2700, sum: 2100,
      start(u, f) { init(u, f); fx.shake(4, 1700); sfx.shoot?.(); },
      n: 5,
      tick(u) { for (const pi of u.pis) { const d = front(u, pi, 0, 1500); sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 3.8); burn(u, z, 0.35); pop(z, 'fx_impact', 0.09, 260); fx.shake(4, 110); sfx.pop?.(); }, 0.08); for (const z of setOf(u, 'a')) if ((z.pi || 0) === pi && u.t < 1500) carry(u, z, d, 0.36); } },
      draw(u, now) { veil('255,140,40', 0.3 * inOut(u, this.dur)); for (const pi of u.pis) for (let i = 0; i < this.n; i++) { const t0 = Math.abs(i - 2) * 110; const d = front(u, pi, t0, 1500); if (u.t < t0 || d <= 1) continue; runner(art('pumpkin_knight'), pi, d, -1, 0.34, { side: (i - 2) * 0.05, up: 0.06 + 0.022 * Math.abs(Math.sin(now / 90 + i)), max: 0.45 }); } },
    },
    lava_coconut: { // 火山椰爆：路中间升起一座火山，朝四周喷 8 颗岩浆弹
      dur: 3200, sum: 2650,
      start(u) { u.b = []; u.hit0 = false; fx.shake(8, 700); sfx.boom?.(); },
      tick(u) {
        once(u, 'up', 380, () => { ring(u.x, u.y, 0.3); hitArea(u, u.x, u.y, U() * 0.24, u.dmg * 2.6, (z) => burn(u, z)); });
        every(u, 'n', 600, 150, 8, (i) => { const f = live(); const z = f[(i * 5) % Math.max(1, f.length)]; const [x, y] = aim(u, z, 0.03); u.b.push({ t0: u.t, x, y, z }); sfx.shoot?.(); });
        for (const b of u.b) { if (b.hit) continue; if (b.z && !b.z.dead && u.t - b.t0 < 400) { const [x, y] = zPos(b.z); b.x += (x - b.x) * 0.2; b.y += (y - b.y) * 0.2; } if (u.t - b.t0 >= 560) { b.hit = true; hitArea(u, b.x, b.y, U() * 0.13, u.dmg * 2.8, (z) => burn(u, z)); blast(b.x, b.y, 0.13); zone(u, 'fire', b.x, b.y, 0.07, 1500, 0.3); fx.shake(4, 120); sfx.pop?.(); } }
      },
      ground(u) { const g = outE(cl(u.t / 380, 0, 1)); const a = cl((this.dur - u.t) / 400, 0, 1); softGlow(u.x, u.y - U() * 0.1, U() * 0.4, '255,110,30', 0.7 * a); img(art('lava_coconut'), u.x + (u.t < 700 ? rnd(U() * 0.012) : 0), u.y + U() * 0.07, U() * 0.48, { foot: true, sy: g, a }); },
      draw(u) { veil('255,80,20', 0.4 * inOut(u, this.dur)); const im = sprite('fx_el_fire_shot') || sprite('fx_fire'); for (const b of u.b) { const k = (u.t - b.t0) / 560; if (k >= 1) continue; const x0 = u.x; const y0 = u.y - U() * 0.36; const x = x0 + (b.x - x0) * k; const y = y0 + (b.y - y0) * k - Math.sin(k * Math.PI) * U() * 0.35; softGlow(x, y, U() * 0.1, '255,140,40', 0.9); img(im, x, y, U() * 0.13, { rot: Math.atan2(b.y - y0 - Math.cos(k * Math.PI) * U() * 1.1, b.x - x0) }); } },
    },
    pineapple_bomb: { // 凤梨风暴：倒数 3、2、1，巨型菠萝落下，气浪把怪吹回去
      dur: 3000, sum: 2300,
      start(u) { u.l = [{ t0: 1250, x: u.x, y: u.y, w: 0.42 }]; },
      tick(u) { every(u, 'n', 0, 450, 3, () => sfx.tap?.()); fall(u, u.l, 330, (d) => { big(d.x, d.y, 0.8, 15); flash('255,225,120', 0.6); hitArea(u, d.x, d.y, U() * 0.34, u.dmg * 4.4); all(u, 2, (z) => { push(z, 0.36); if (!z.dead) z.hopAt = BF.clock; }); blast(d.x, d.y, 0.38); scorch(d.x, d.y, 0.16); fx.burst(d.x, d.y, '#ffeb3b', few(24), 0.8); }); },
      draw(u) {
        veil('255,190,40', 0.4 * inOut(u, this.dur)); if (u.t < 1580) img(sprite('fx_warn_ring'), u.x, u.y, U() * 0.7, { sy: 0.55, a: 0.6 + 0.3 * Math.sin(u.t / 60) });
        if (u.t < 1350) { const i = Math.floor(u.t / 450); const k = (u.t % 450) / 450; label(String(3 - i), BF.w / 2, BF.h * 0.36, U() * (0.52 - 0.2 * Math.min(1, k * 3)), ['#ffe082', '#ffb74d', '#ff7043'][i]); }
        drawFall(u, u.l, art('pineapple_bomb'), 330, { h: 1.4, glow: '255,190,60' });
        for (let r = 0; r < 2; r++) { const k = (u.t - 1580 - r * 140) / 600; if (k > 0 && k < 1) { ctx.save(); ctx.globalAlpha = 0.6 * (1 - k); ctx.strokeStyle = '#fff6cf'; ctx.lineWidth = U() * 0.035 * (1 - k * 0.6); ctx.beginPath(); ctx.ellipse(u.x, u.y, U() * 1.1 * outE(k), U() * 0.7 * outE(k), 0, 0, TAU); ctx.stroke(); ctx.restore(); } }
      },
    },
    volcano_nut: { // 熔岩滚滚：岩浆从路头一直流到家门口
      dur: 3700, sum: 3200,
      start(u, f) { init(u, f); fx.shake(5, 1400); sfx.fire?.(); },
      tick(u) { for (const pi of u.pis) sweep(u, setOf(u, 'a'), pi, front(u, pi, 0, 1500, true), true, (z) => { if (z.fly) return; uh(u, z, u.dmg * 1.5); burn(u, z, 0.5); pop(z, 'fx_el_fire_hit', 0.08); }, 0.06); every(u, 'n', 1500, 340, 5, () => { for (const z of setOf(u, 'a')) if (!z.dead) { uh(u, z, u.dmg * 0.55); if (!z.dead) chill(z, 0.45, 500, BF.clock); } }); },
      ground(u, now = BF.clock) {
        const a = inOut(u, this.dur, 200, 700); const im = art('volcano_nut');
        for (const pi of u.pis) { const f = front(u, pi, 0, 1500, true); road(pi, 0, f, [[0.19, '#3a1206', 0.7], [0.155, '#e2410a', 0.9], [0.09, '#ff9417', 0.85], [0.03, '#ffe27a', 0.6]], a); if (im) for (let d = U() * 0.15; d < f - U() * 0.1; d += U() * 0.34) { const [x, y, dx, dy] = headAt(pi, d + Math.sin(now / 500 + d) * U() * 0.02, 1); const an = Math.atan2(dy, dx); img(im, x, y, U() * 0.36, { rot: an + 0.24 + (Math.abs(an) > 1.6 ? Math.PI : 0), a: 0.9 * a }); } }
      },
      draw(u) { veil('255,70,10', 0.42 * inOut(u, this.dur)); if (u.t < 1500) for (const pi of u.pis) { const [x, y] = posAt(front(u, pi, 0, 1500, true), pi); softGlow(x, y, U() * 0.22, '255,150,40', 0.9); if (Math.random() < 0.5) fx.burst(x, y, '#ffab40', 1, 0.3); } },
    },
    // ======== 土 ========
    fortress: { // 金城汤池：路上升起三道城墙挡住去路，倒下时砸一圈
      dur: 4300, sum: 3800,
      start(u, f) { init(u, f); u.w = []; for (const pi of u.pis) { const mine = f.filter((z) => (z.pi || 0) === pi).sort((a, b) => b.dist - a.dist); const d0 = Math.min(lenP(pi) * 0.92, (mine[0]?.dist ?? lenP(pi) * 0.6) + U() * 0.08); for (let i = 0; i < 3; i++) { const d = d0 - i * U() * 0.36; if (d > U() * 0.12) u.w.push({ pi, d, i }); } } fx.shake(8, 500); sfx.boom?.(); },
      tick(u) {
        if (u.t < 3200) for (const w of u.w) for (const z of live()) if ((z.pi || 0) === w.pi && !z.boss && !z.fly && z.dist > w.d - U() * 0.05 && z.dist < w.d + U() * 0.06) z.dist = w.d - U() * 0.05;
        every(u, 'n', 300, 700, 4, () => { for (const w of u.w) { const [x, y] = posAt(w.d, w.pi); hitArea(u, x, y, U() * 0.13, u.dmg * 0.35); } });
        for (const w of u.w) if (!w.down && u.t >= 3200 + w.i * 170) { w.down = true; const [x, y] = posAt(Math.max(1, w.d - U() * 0.12), w.pi); fx.shake(9, 260); stop(60); sfx.boom?.(); ring(x, y, 0.28); boom('fx_dust', x, y, U() * 0.2, 500); for (const z of live()) if ((z.pi || 0) === w.pi && z.dist > w.d - U() * 0.38 && z.dist < w.d + U() * 0.1) { uh(u, z, u.dmg * 3.8); if (!z.dead) stun(z, 700); } }
        once(u, 'far', 3700, () => all(u, 0.8));
      },
      draw(u) { veil('190,140,80', 0.22 * inOut(u, this.dur)); const im = art('fortress'); for (const w of [...u.w].sort((a, b) => posAt(a.d, a.pi)[1] - posAt(b.d, b.pi)[1])) { const [x, y] = posAt(w.d, w.pi); const g = outE(cl((u.t - w.i * 120) / 260, 0, 1)); const dn = cl((u.t - 3050 - w.i * 170) / 180, 0, 1); const a = cl((3750 + w.i * 170 - u.t) / 250, 0, 1); if (g <= 0 || a <= 0) continue; img(im, x, y + U() * 0.05, U() * 0.36, { foot: true, sy: g * (1 - 0.65 * dn * dn), a }); } },
    },
    butter_sun: { // 滑倒一大片：黄油瀑布倒下来，全场滑倒，一路滑回去
      dur: 2900, sum: 1900,
      start() { sfx.sun?.(); },
      tick(u) { once(u, 'hit', 620, () => { stop(80); fx.shake(9, 420); sfx.boom?.(); all(u, 3.4, (z) => { if (z.dead) return; push(z, 0.34); stun(z, 1000); chill(z, 0.5, 2500, BF.clock); say(z, '滑倒!', '#ffe082'); z.tripped = true; }); }); once(u, 'two', 1300, () => all(u, 0.9)); },
      ground(u) { if (u.t < 560) return; const a = cl((this.dur - u.t) / 700, 0, 1); const im = sprite('fx_honey_puddle'); for (let i = 0; i < 9; i++) img(im, BF.w * (0.12 + 0.38 * (i % 3)), BF.h * (0.2 + 0.28 * Math.floor(i / 3)) + ((i % 2) - 0.5) * U() * 0.1, U() * 0.42 * outE(cl((u.t - 560) / 300, 0, 1)), { a: 0.75 * a }); },
      draw(u) { veil('255,205,60', 0.4 * inOut(u, this.dur)); const im = art('butter_sun'); if (!im) return; const k = cl(u.t / 620, 0, 1); const out = cl((u.t - 900) / 700, 0, 1); if (out >= 1) return; const W = U() * 0.86; const n = Math.max(2, Math.ceil(BF.w / (W * 0.8))); for (let i = 0; i < n; i++) { const x = (BF.w * (i + 0.5)) / n; const y = -BF.h * 0.3 + BF.h * (0.95 + 0.12 * (i % 2)) * k * k; img(im, x, y + U() * 0.4 * out, W, { h: BF.h * 0.72, a: 1 - out }); } },
    },
    guardian: { // 万夫莫开：金甲神将现身，一盾拍地，全场震起来；小坚果 5 秒打不倒
      dur: 2600, sum: 1900,
      start(u) { u.cx = BF.w / 2; u.cy = BF.h * 0.5; sfx.levelup?.(); },
      tick(u) { once(u, 'hit', 1000, () => { big(u.cx, u.cy, 0.95, 15); flash('255,230,150', 0.55); BF.kidGodUntil = BF.clock + 5000; for (const k of BF.kids) if (!k.gone) { const [x, y] = posAt(k.dist, k.pi); fx.text(x, y - U() * 0.13, '打不倒!', '#ffe082', 0.5); } all(u, 4, (z) => { if (z.dead) return; z.hopAt = BF.clock; stun(z, 1500); push(z, 0.1); }); }); },
      draw(u) {
        const a = inOut(u, this.dur, 250, 500); veil('255,205,90', 0.42 * a); if (u.t < 1500) img(poseB('guardian'), u.cx + U() * 0.12, u.cy - U() * 0.1, U() * 1.0, { a: 0.55 * cl(u.t / 300, 0, 1) * cl((1500 - u.t) / 300, 0, 1) });
        const k = cl((u.t - 650) / 350, 0, 1); if (u.t > 650) { const s = 1.7 - 0.9 * k * k; softGlow(u.cx, u.cy, U() * s * 0.6, '255,215,100', 0.6 * a); img(art('guardian'), u.cx, u.cy - U() * 0.5 * (1 - k * k), U() * s, { sy: 1 - 0.35 * k, a: cl((2200 - u.t) / 400, 0, 1) }); }
        for (let r = 0; r < 2; r++) { const q = (u.t - 1000 - r * 150) / 650; if (q > 0 && q < 1) { ctx.save(); ctx.globalAlpha = 0.7 * (1 - q); ctx.strokeStyle = '#ffe082'; ctx.lineWidth = U() * 0.04 * (1 - q * 0.7); ctx.beginPath(); ctx.ellipse(u.cx, u.cy, U() * 1.2 * outE(q), U() * 0.85 * outE(q), 0, 0, TAU); ctx.stroke(); ctx.restore(); } }
      },
    },
    shroom_castle: { // 万炮齐鸣：飞空城开到怪群头顶，往下连轰
      dur: 3500, sum: 2900,
      start(u) { [u.hx, u.hy] = homeOf(u); u.l = []; u.cx = u.hx; u.cy = u.hy; u.tx = cl(u.x, U() * 0.3, BF.w - U() * 0.3); u.ty = Math.max(U() * 0.3, u.y - U() * 0.42); },
      tick(u) { const k = u.t < 600 ? outE(u.t / 600) : 1; u.cx = u.hx + (u.tx - u.hx) * k; u.cy = u.hy + (u.ty - u.hy) * k; every(u, 'n', 650, 165, 12, (i) => { const f = live().sort((a, b) => Math.hypot(zPos(a)[0] - u.x, zPos(a)[1] - u.y) - Math.hypot(zPos(b)[0] - u.x, zPos(b)[1] - u.y)); const [x, y] = aim(u, f[i % Math.max(1, Math.min(8, f.length))], 0.05); u.l.push({ t0: u.t, x, y, w: 0.2 }); sfx.shoot?.(); }); fall(u, u.l, 330, (d) => { hitArea(u, d.x, d.y, U() * 0.14, u.dmg * 2.3); blast(d.x, d.y, 0.13); scorch(d.x, d.y); fx.shake(4, 120); sfx.pop?.(); }); },
      draw(u) { veil('200,130,60', 0.3 * inOut(u, this.dur)); drawFall(u, u.l, art('shroom_castle'), 330, { dx: 0.35, h: 0.5, glow: '255,150,60' }); const a = cl((this.dur - u.t) / 300, 0, 1); const y = u.cy + Math.sin(u.t / 200) * U() * 0.012; ctx.save(); ctx.globalAlpha = 0.25 * a; ctx.fillStyle = '#2b1a0c'; ctx.beginPath(); ctx.ellipse(u.cx, u.y, U() * 0.2, U() * 0.07, 0, 0, TAU); ctx.fill(); ctx.restore(); img(poseB('shroom_castle'), u.cx, y, U() * 0.62, { a }); },
    },
    mecha_pea: { // 火力全开：导弹仓打开，锁定全场，每只一发导弹
      dur: 3000, sum: 2500,
      start(u) { [u.hx, u.hy] = homeOf(u); const f = live(); const n = cl(f.length, 8, 16); u.m = Array.from({ length: n }, (_, i) => ({ z: f[i % Math.max(1, f.length)], t0: 550 + i * (900 / n), s: i % 2 ? 1 : -1, first: i < f.length })); },
      tick(u) { every(u, 'lk', 60, 130, 4, () => sfx.tap?.()); for (const m of u.m) { if (m.hit) continue; if (u.t >= m.t0 && !m.go) { m.go = true; sfx.shoot?.(); } if (!m.z || m.z.dead) { if (m.x == null) { const z = live()[0]; if (z && u.t < m.t0) m.z = z; else [m.x, m.y] = aim(u, null); } } else [m.x, m.y] = zPos(m.z); if (u.t - m.t0 >= 620) { m.hit = true; if (m.z && !m.z.dead) uh(u, m.z, u.dmg * (m.first ? 3.4 : 2)); hitArea(u, m.x, m.y, U() * 0.1, u.dmg * 0.7); blast(m.x, m.y, 0.14); scorch(m.x, m.y); fx.shake(4, 120); } } },
      draw(u) {
        veil('140,190,80', 0.28 * inOut(u, this.dur)); const im = art('mecha_pea');
        for (const m of u.m) { if (m.hit || m.x == null) continue; const g = cl(u.t / 250, 0, 1); ctx.save(); ctx.translate(m.x, m.y - U() * 0.05); ctx.rotate(u.t / 500); ctx.globalAlpha = 0.9 * g; ctx.strokeStyle = '#ff5252'; ctx.lineWidth = Math.max(1.5, U() * 0.007); const r = U() * (0.13 - 0.06 * g); for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(0, 0, r, q * TAU / 4 + 0.25, (q + 1) * TAU / 4 - 0.25); ctx.stroke(); } ctx.restore(); }
        for (const m of u.m) { const k = (u.t - m.t0) / 620; if (k < 0 || k >= 1 || m.x == null) continue; const cx = u.hx + m.s * U() * 0.45; const cy = u.hy - U() * 0.5; const P = (q) => [(1 - q) ** 2 * u.hx + 2 * q * (1 - q) * cx + q * q * m.x, (1 - q) ** 2 * u.hy + 2 * q * (1 - q) * cy + q * q * (m.y - U() * 0.05)]; const [x, y] = P(k); const [x2, y2] = P(Math.min(1, k + 0.03)); softGlow(x, y, U() * 0.07, '255,220,90', 0.7); img(im, x, y, U() * 0.2, face(x2 - x, y2 - y, 4)); }
      },
    },
    // ======== 光 ========
    peace_apple: { // 护盾张开：大金苹果罩住家，碰到的弹回去，最后炸开
      dur: 4000, sum: 3500,
      start(u, f) { init(u, f); sfx.sun?.(); },
      tick(u) { if (u.t < 3000) for (const pi of u.pis) for (const z of live()) if ((z.pi || 0) === pi && z.dist > lenP(pi) - U() * 0.34) { if (!z.boss) { z.dist = lenP(pi) - U() * 0.62; stun(z, 400); } if (BF.clock - (z.apT || -1e9) > 600) { z.apT = BF.clock; uh(u, z, u.dmg * 1.2); say(z, '弹开!', '#ffe082'); } } every(u, 'n', 400, 600, 4, () => all(u, 0.35, (z) => { z.markUntil = BF.clock + 2500; z.markK = Math.max(z.markK || 0, 0.2); })); once(u, 'bang', 3000, () => { const [x, y] = posAt(lenP(u.pis[0]), u.pis[0]); u.bx = x; u.by = Math.min(y, BF.h - U() * 0.1); big(u.bx, u.by, 0.9, 12); flash('255,235,170', 0.5); all(u, 3, (z) => { push(z, 0.14); pop(z, 'fx_gl_nova', 0.1, 460, { add: true }); }); }); },
      draw(u, now) {
        const a = inOut(u, this.dur, 250, 500); veil('255,220,120', 0.35 * a); for (const pi of u.pis.slice(0, 2)) { const [x, y0] = posAt(lenP(pi), pi); const y = Math.min(y0, BF.h - U() * 0.1); const g = outE(cl(u.t / 350, 0, 1)) * (u.t > 3000 ? 1 + 1.6 * cl((u.t - 3000) / 500, 0, 1) : 1 + 0.02 * Math.sin(now / 200)); const al = u.t > 3000 ? 1 - cl((u.t - 3000) / 500, 0, 1) : 0.92; softGlow(x, y - U() * 0.12, U() * 0.45 * g, '255,215,90', 0.5 * al); img(art('peace_apple'), x, y - U() * 0.19, U() * 0.62 * g, { a: al }); }
      },
    },
    crown: { // 王者降临：全场植物都戴上王冠，一起猛打
      dur: 4700, sum: 4300,
      start(u) { sfx.levelup?.(); BF.rushUntil = Math.max(BF.rushUntil || 0, BF.clock + 6000); u.b = []; flash('255,225,120', 0.4); fx.text(BF.w / 2, BF.h * 0.22, '全场加速 6 秒！', '#ffe082', 0.9); },
      ps: () => slots.filter((s) => s.plant).map((s) => slotXY(s)),
      tick(u) { every(u, 'n', 500, 420, 9, () => { const P = this.ps(); const f = live(); P.forEach(([x, y], i) => { const z = f[(i * 3 + u.n) % Math.max(1, f.length)]; if (!z) return; u.b.push({ t0: u.t + i * 25, x, y: y - U() * 0.08, z }); }); sfx.shoot?.(); }); const n = Math.max(1, this.ps().length); for (const b of u.b) if (!b.hit && u.t - b.t0 >= 260) { b.hit = true; if (!b.z.dead) { uh(u, b.z, (u.dmg * 4.2) / Math.max(2, n)); pop(b.z, 'fx_gl_nova', 0.06, 300, { add: true }); } } },
      draw(u) { const a = inOut(u, this.dur, 250, 500); veil('255,200,70', 0.32 * a); const im = art('crown'); for (const [x, y] of this.ps()) { const k = cl(u.t / 380, 0, 1); img(im, x, y - U() * (0.13 + 0.4 * (1 - outE(k))) + Math.sin(u.t / 180 + x) * U() * 0.006, U() * 0.12, { a }); } const st = sprite('fx_star_bolt'); for (const b of u.b) { const k = (u.t - b.t0) / 260; if (k < 0 || k >= 1) continue; const [zx, zy] = zPos(b.z); const x = b.x + (zx - b.x) * k; const y = b.y + (zy - U() * 0.05 - b.y) * k; softGlow(x, y, U() * 0.06, '255,215,90', 0.9); img(st, x, y, U() * 0.07, { rot: FX4.has('fx_star_bolt') ? Math.atan2(zy - U() * 0.05 - b.y, zx - b.x) : u.t / 60 }); } if (u.t < 900) { const k = u.t / 900; img(im, BF.w / 2, BF.h * 0.38, U() * (0.5 + 0.25 * k), { a: Math.sin(Math.PI * k) }); } },
    },
    space_rocket: { // 曲速引擎：战舰拉成一道光，来回穿过整条路 3 次
      dur: 2700, sum: 2200,
      start(u, f) { init(u, f); },
      P: [[0, false], [700, true], [1400, false]],
      tick(u) { this.P.forEach(([t0, rev], i) => { if (u.t < t0) return; once(u, 's' + i, t0, () => { sfx.shoot?.(); fx.shake(4, 350); }); for (const pi of u.pis) sweep(u, setOf(u, i), pi, front(u, pi, t0, 480, rev), rev, (z) => { uh(u, z, u.dmg * 1.6); if (!z.dead) stun(z, 250); pop(z, 'fx_el_light_hit', 0.08, 280); }, 0.1); }); once(u, 'end', 1880, () => { stop(70); flash('150,200,255', 0.4); }); },
      draw(u) { veil('60,90,220', 0.42 * inOut(u, this.dur)); const im = art('space_rocket'); this.P.forEach(([t0, rev]) => { const t = u.t - t0; if (t < 0 || t > 760) return; const fade = t < 480 ? 1 : 1 - (t - 480) / 280; for (const pi of u.pis) { const d = front(u, pi, t0, 480, rev); road(pi, rev ? 0 : lenP(pi), d, [[0.08, '#3d7bff', 0.35], [0.035, '#9fd4ff', 0.7], [0.012, '#ffffff', 0.95]], fade); if (t < 500) { const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.05, U() * 0.22, '130,190,255', 0.9); runner(im, pi, d, rev ? 1 : -1, 0.8, { up: 0, max: 4 }); } } }); },
    },
    cosmic_gatling: { // 星际扫射：从左到右扫过全场，最后一颗超新星
      dur: 3300, sum: 2700,
      start(u) { [u.hx, u.hy] = homeOf(u); u.b = []; },
      tick(u) {
        every(u, 'n', 100, 42, few(38), (i) => { const k = i / few(38); const X = BF.w * k; const f = live().filter((z) => Math.abs(zPos(z)[0] - X) < BF.w * 0.13); const z = f[Math.floor(Math.random() * f.length)]; const [x, y] = z ? zPos(z) : [X, BF.h * (0.15 + 0.7 * Math.random())]; u.b.push({ t0: u.t, x, y: y - U() * 0.05, z }); if (i % 3 === 0) sfx.shoot?.(); });
        for (const b of u.b) if (!b.hit && u.t - b.t0 >= 170) { b.hit = true; hitArea(u, b.x, b.y, U() * 0.09, u.dmg * 0.55); boom('fx_el_light_hit', b.x, b.y, U() * 0.045, 240); }
        once(u, 'nova', 2150, () => { big(u.x, u.y, 0.7, 13); flash('200,140,255', 0.5); hitArea(u, u.x, u.y, U() * 0.42, u.dmg * 2.6); all(u, 1); });
      },
      draw(u) { veil('90,40,190', 0.42 * inOut(u, this.dur)); const st = sprite('fx_star_bolt'); for (const b of u.b) { const k = (u.t - b.t0) / 170; if (k >= 1) continue; const x = u.hx + (b.x - u.hx) * k; const y = u.hy + (b.y - u.hy) * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.strokeStyle = '#c79bff'; ctx.lineWidth = U() * 0.012; ctx.beginPath(); ctx.moveTo(u.hx + (b.x - u.hx) * Math.max(0, k - 0.3), u.hy + (b.y - u.hy) * Math.max(0, k - 0.3)); ctx.lineTo(x, y); ctx.stroke(); ctx.restore(); img(st, x, y, U() * 0.065, { rot: FX4.has('fx_star_bolt') ? Math.atan2(b.y - u.hy, b.x - u.hx) : u.t / 50 }); } const k = (u.t - 1850) / 1000; if (k > 0 && k < 1) { const g = k < 0.3 ? 0.3 * (k / 0.3) : 0.3 + 0.75 * outE((k - 0.3) / 0.7); softGlow(u.x, u.y, U() * g, '190,120,255', 0.8 * (1 - k)); img(art('cosmic_gatling'), u.x, u.y - U() * 0.04, U() * 1.05 * g, { a: k > 0.65 ? (1 - k) / 0.35 : 1, rot: k * 0.4 }); } },
    },
    happy_home: { // 全家同心：每一株植物一起出招，打同一只；最后一颗大草莓心
      dur: 3200, sum: 2650,
      start(u) { u.z = top(); u.b = []; [u.tx, u.ty] = u.z ? zPos(u.z) : [u.x, u.y]; },
      tick(u) {
        if (!u.z || u.z.dead) u.z = top(); if (u.z) [u.tx, u.ty] = zPos(u.z);
        every(u, 'n', 300, 450, 3, () => { slots.filter((s) => s.plant).forEach((s, i) => { const [x, y] = slotXY(s); u.b.push({ t0: u.t + i * 30, x, y: y - U() * 0.08 }); }); sfx.shoot?.(); });
        for (const b of u.b) if (!b.hit && u.t - b.t0 >= 340) { b.hit = true; hitArea(u, u.tx, u.ty, U() * 0.09, u.dmg * 0.35); boom('fx_charm_hearts', u.tx + rnd(U() * 0.08), u.ty - U() * 0.08, U() * 0.05, 380); }
        once(u, 'big', 2050, () => { big(u.tx, u.ty, 0.5, 11); flash('255,170,190', 0.45); if (u.z && !u.z.dead) uh(u, u.z, u.dmg * 4.5); hitArea(u, u.tx, u.ty, U() * 0.22, u.dmg * 1.6); all(u, 1.6, (z) => pop(z, 'fx_charm_hearts', 0.07, 460)); });
      },
      draw(u) { veil('255,150,175', 0.35 * inOut(u, this.dur)); const hb = sprite('ui_heart'); for (const b of u.b) { const k = (u.t - b.t0) / 340; if (k < 0 || k >= 1) continue; const x = b.x + (u.tx - b.x) * k; const y = b.y + (u.ty - U() * 0.06 - b.y) * k - Math.sin(k * Math.PI) * U() * 0.12; softGlow(x, y, U() * 0.06, '255,130,160', 0.8); img(hb, x, y, U() * 0.075); } const k = (u.t - 1650) / 400; if (k > 0 && k < 1) { const s = U() * (0.2 + 0.32 * outE(k)); img(art('happy_home'), u.tx, u.ty - U() * 0.08 - U() * 0.75 * (1 - k * k), s); } else if (k >= 1 && k < 2.4) img(art('happy_home'), u.tx, u.ty - U() * 0.08, U() * (0.52 + 0.3 * (k - 1)), { a: 1 - (k - 1) / 1.4 }); },
    },
    wisdom_star: { // 智慧闪耀：星图亮起，全场停住，看穿弱点后一起打
      dur: 3400, sum: 2700,
      start(u) { sfx.levelup?.(); for (const z of live()) stun(z, 2200); u.cx = BF.w / 2; u.cy = BF.h * 0.46; },
      tick(u) { every(u, 'n', 450, 210, 7, () => { const f = live(); const z = f[(u.n * 3) % Math.max(1, f.length)]; if (z) { z.markUntil = BF.clock + 5000; z.markK = 0.35; pop(z, 'fx_gl_nova', 0.07, 380, { add: true }); } sfx.tap?.(); }); once(u, 'hit', 2100, () => { stop(100); fx.shake(9, 420); sfx.boom?.(); flash('255,235,150', 0.55); all(u, 4.4, (z) => { if (!z.dead) { z.markUntil = BF.clock + 5000; z.markK = 0.35; } pop(z, 'fx_sun_hit', 0.1, 420); }); }); },
      ground(u) { const a = inOut(u, this.dur, 350, 600); const S = U() * 1.35 * (0.6 + 0.4 * outE(cl(u.t / 400, 0, 1))) * (u.t > 2100 ? 1 + 0.3 * cl((u.t - 2100) / 700, 0, 1) : 1); ctx.save(); ctx.globalAlpha = 0.35 * a; ctx.fillStyle = '#0d1440'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); softGlow(u.cx, u.cy, S * 0.55, '255,205,90', 0.4 * a); img(art('wisdom_star'), u.cx, u.cy, S, { rot: Math.sin(u.t / 900) * 0.12, a: 0.92 * a }); },
      draw(u) { if (u.t < 2100) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffe082'; ctx.lineWidth = Math.max(1.5, U() * 0.006); const q = cl((u.t - 400) / 1500, 0, 1); const f = live().slice(0, 12).map((z) => zPos(z)); ctx.globalAlpha = 0.85; ctx.beginPath(); f.forEach(([x, y], i) => { if (i / f.length > q) return; if (i) ctx.lineTo(x, y - U() * 0.05); else ctx.moveTo(x, y - U() * 0.05); }); ctx.stroke(); ctx.restore(); } },
    },
    masterpiece: { // 泼墨挥毫：画笔刷过屏幕，刷到的变成画定住，再撕碎
      dur: 3200, sum: 2650,
      start(u) { u.h = new Set(); sfx.shoot?.(); },
      row: (u) => Math.floor(u.t / 480),
      tick(u) { const r = this.row(u); if (r < 3) { const k = (u.t % 480) / 480; const y = BF.h * (0.2 + 0.28 * r); const x = r % 2 ? BF.w * k : BF.w * (1 - k); for (const z of live()) { const [zx, zy] = zPos(z); if (u.h.has(z) || Math.abs(zy - y) > BF.h * 0.17 || (r % 2 ? zx > x : zx < x)) continue; u.h.add(z); uh(u, z, u.dmg * 1.3); if (!z.dead) stun(z, 2300 - u.t); z.paintUntil = BF.clock + 2300 - u.t; pop(z, 'fx_paint_splash', 0.09, 420); } once(u, 'r' + r, r * 480, () => sfx.pop?.()); } once(u, 'tear', 2150, () => { stop(90); fx.shake(9, 420); sfx.boom?.(); all(u, u.h.size ? 3 : 3.6, (z) => { pop(z, 'fx_paint_splash', 0.12, 460); const [x, y] = zPos(z); fx.burst(x, y - U() * 0.05, ['#ff5252', '#40c4ff', '#ffeb3b'][Math.floor(Math.random() * 3)], few(7), 0.4); }); }); },
      draw(u) { const out = u.t > 2150 ? cl(1 - (u.t - 2150) / 450, 0, 1) : 1; const im = art('masterpiece'); if (out > 0) for (let r = 0; r < 3; r++) { const k = cl((u.t - r * 480) / 480, 0, 1); if (k <= 0) continue; const y = BF.h * (0.2 + 0.28 * r); ctx.save(); ctx.beginPath(); if (r % 2) ctx.rect(0, 0, BF.w * k, BF.h); else ctx.rect(BF.w * (1 - k), 0, BF.w * k, BF.h); ctx.clip(); img(im, BF.w / 2, y + (u.t > 2150 ? (r - 1) * U() * 0.5 * (1 - out) : 0), BF.w * 1.12, { h: BF.h * 0.27, fx: r % 2 ? -1 : 1, a: 0.62 * out }); ctx.restore(); if (k < 1) { const x = r % 2 ? BF.w * k : BF.w * (1 - k); img(sprite('fx_paint_splash'), x, y, U() * 0.3, { rot: u.t / 200 }); } } },
    },
    midas: { // 黄金雨：金币从天上倒下来
      dur: 3000, sum: 2400,
      start(u) { u.l = []; sfx.sun?.(); u.c = Array.from({ length: few(6) }, (_, i) => ({ x: (i + 0.5) / few(6), o: (i * 0.37) % 1, s: 0.7 + 0.3 * ((i * 7) % 3) / 2 })); },
      tick(u) { every(u, 'n', 250, 270, 7, (i) => { stop(i % 3 ? 0 : 40); fx.shake(3, 140); sfx.pop?.(); all(u, 0.62, (z) => { const [x, y] = zPos(z); if (z.dead) { boom('fx_gold_shatter', x, y - U() * 0.06, U() * 0.11, 520); fx.text(x, y - U() * 0.14, '变成金子!', '#ffd54f', 0.55); } else { boom('fx_sun_hit', x, y - U() * 0.05, U() * 0.055, 260); if (i === 3) stun(z, 900); } }); }); },
      draw(u) { const a = inOut(u, this.dur, 250, 500); veil('255,195,40', 0.42 * a); const im = art('midas'); if (!im) return; for (const c of u.c) for (let j = 0; j < 2; j++) { const q = ((u.t / 950 + c.o + j * 0.5) % 1); img(im, BF.w * c.x, -U() * 0.4 + q * (BF.h + U() * 0.8), U() * 0.3 * c.s, { a: 0.95 * a }); } },
    },
    moon_flower: { // 月华如水：月光像潮水漫过，把离家最近的几只送回半路
      dur: 3100, sum: 2400,
      start(u, f) { init(u, f); u.near = new Set(f.filter((z) => !z.boss).sort((a, b) => b.dist / lenP(b.pi || 0) - a.dist / lenP(a.pi || 0)).slice(0, 6)); sfx.freeze?.(); },
      tick(u) { for (const pi of u.pis) { const d = front(u, pi, 0, 1600); sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 3.6); if (z.dead) return; chill(z, 0.4, 2500, BF.clock); pop(z, 'fx_el_light_hit', 0.08); if (u.near.has(z) && z.dist > lenP(pi) * 0.45) { const [x, y] = zPos(z); boom('fx_teleport', x, y - U() * 0.05, U() * 0.1, 480); z.dist = lenP(pi) * (0.3 + 0.15 * Math.random()); say(z, '送回去!', '#b3c7ff'); } else push(z, 0.1); }, 0.1); } },
      ground(u) { const a = inOut(u, this.dur, 200, 900); for (const pi of u.pis) road(pi, lenP(pi), front(u, pi, 0, 1600), [[0.18, '#2f55c8', 0.35], [0.11, '#8fb4ff', 0.45], [0.04, '#ffffff', 0.5]], a); },
      draw(u, now) { const a = inOut(u, this.dur, 300, 600); veil('60,80,190', 0.5 * a); softGlow(BF.w * 0.78, BF.h * 0.12, U() * 0.3, '220,230,255', 0.6 * a); if (u.t < 1750) for (const pi of u.pis) runner(art('moon_flower'), pi, front(u, pi, 0, 1600), -1, 0.95, { up: 0.06 + 0.02 * Math.sin(now / 120), max: 0.45, a: cl((1750 - u.t) / 200, 0, 1) }); },
    },
    rainbow_pea: { // 七彩飞虹：彩虹桥跨过全场，七种颜色依次落下，各有一种效果
      dur: 3700, sum: 3100,
      C: ['#ff5252', '#ff9f43', '#ffeb3b', '#69f0ae', '#40e0ff', '#5b8cff', '#c77dff'],
      start(u) { u.l = []; sfx.levelup?.(); },
      tick(u) {
        every(u, 'n', 550, 330, 7, (i) => { sfx.pop?.(); fx.shake(3, 160); all(u, 0.65, (z) => { const [x, y] = zPos(z); fx.burst(x, y - U() * 0.05, this.C[i], few(4), 0.3); if (z.dead) return; if (i === 0) burn(u, z, 0.4); else if (i === 1) z.hopAt = BF.clock; else if (i === 2) stun(z, 500); else if (i === 3) toxic(u, z, 0.4); else if (i === 4) freeze(z, 700); else if (i === 5) push(z, 0.16); else { z.markUntil = BF.clock + 4000; z.markK = 0.3; } }); u.l.push({ t: u.t, i }); });
      },
      draw(u) {
        const a = inOut(u, this.dur, 300, 500); const W = Math.min(BF.w * 1.02, U() * 1.6); const im = art('rainbow_pea'); const q = outE(cl(u.t / 500, 0, 1)); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, BF.w * q, BF.h); ctx.clip(); img(im, BF.w / 2, BF.h * 0.24, W, { a: 0.95 * a }); ctx.restore();
        for (const c of u.l) { const k = (u.t - c.t) / 420; if (k > 1) continue; const g = ctx.createLinearGradient(0, 0, 0, BF.h); g.addColorStop(0, `${this.C[c.i]}00`); g.addColorStop(0.7, this.C[c.i]); g.addColorStop(1, `${this.C[c.i]}00`); ctx.save(); ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = g; ctx.fillRect(0, BF.h * (k * 1.2 - 0.6), BF.w, BF.h * 0.8); ctx.restore(); }
      },
    },
    star_dragon: { // 星辰陨落：天上连线画出星座，每颗星掉下一颗流星
      dur: 3700, sum: 3000,
      S: [[0.12, 0.13], [0.24, 0.07], [0.36, 0.12], [0.47, 0.2], [0.58, 0.14], [0.7, 0.08], [0.8, 0.15], [0.9, 0.09]],
      start(u) { u.l = []; },
      tick(u) { every(u, 'st', 120, 100, 8, () => sfx.tap?.()); every(u, 'n', 1050, 170, 10, (i) => { const [x, y] = aim(u, near(i + 1)[i], 0.04); const s = this.S[i % 8]; u.l.push({ t0: u.t, x, y, w: 0.34, sx: BF.w * s[0], sy: BF.h * s[1] }); }); fall(u, u.l, 380, (d) => { hitArea(u, d.x, d.y, U() * 0.16, u.dmg * 3); blast(d.x, d.y, 0.15); boom('fx_gl_nova', d.x, d.y - U() * 0.04, U() * 0.12, 420, { add: true }); scorch(d.x, d.y); fx.shake(5, 140); sfx.pop?.(); }); },
      draw(u, now) {
        const a = inOut(u, this.dur, 300, 500); ctx.save(); ctx.globalAlpha = 0.45 * a; ctx.fillStyle = '#0b1038'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = Math.max(1.5, U() * 0.007); ctx.globalAlpha = 0.8 * a; const n = cl((u.t - 120) / 100, 0, 8); ctx.beginPath(); this.S.forEach(([x, y], i) => { if (i > n) return; if (i) ctx.lineTo(BF.w * x, BF.h * y); else ctx.moveTo(BF.w * x, BF.h * y); }); ctx.stroke(); ctx.restore();
        this.S.forEach(([x, y], i) => { if (i > n) return; softGlow(BF.w * x, BF.h * y, U() * (0.06 + 0.015 * Math.sin(now / 90 + i)), '255,230,140', a); img(sprite('fx_star_bolt'), BF.w * x, BF.h * y, U() * 0.06, { a }); });
        const im = art('star_dragon'); for (const d of u.l) { const k = (u.t - d.t0) / 380; if (k >= 1) continue; const e = k * k; const x = d.sx + (d.x - d.sx) * e; const y = d.sy + (d.y - d.sy) * e; const r = d.x > d.sx; const an = Math.atan2(d.y - d.sy, d.x - d.sx); softGlow(x, y, U() * 0.13, '255,220,120', 0.8); const S = U() * d.w; img(im, x - Math.cos(an) * S * 0.4, y - Math.sin(an) * S * 0.4, S, { fx: r ? -1 : 1, rot: r ? an - 0.55 : an - Math.PI + 0.55 }); }
      },
    },
    unicorn_grass: { // 独角兽之光：从家奔到路头再奔回来，踩出一条彩虹
      dur: 3000, sum: 2300,
      C: ['#ff5252', '#ff9f43', '#ffeb3b', '#69f0ae', '#40c4ff', '#7c8cff', '#c77dff'],
      start(u, f) { init(u, f); sfx.levelup?.(); },
      tick(u) { for (const pi of u.pis) { sweep(u, setOf(u, 1), pi, front(u, pi, 0, 900), false, (z) => { uh(u, z, u.dmg * 2.2); if (!z.dead) stun(z, 450); pop(z, 'fx_gl_nova', 0.08, 360, { add: true }); }, 0.1); if (u.t > 1000) sweep(u, setOf(u, 2), pi, front(u, pi, 1000, 900, true), true, (z) => { uh(u, z, u.dmg * 2.2); if (!z.dead) { z.markUntil = BF.clock + 4000; z.markK = 0.25; } pop(z, 'fx_gl_nova', 0.08, 360, { add: true }); }, 0.1); } },
      ground(u) { const a = inOut(u, this.dur, 100, 700); for (const pi of u.pis) { const pts = along(pi, lenP(pi), front(u, pi, 0, 900), U() * 0.06); if (pts.length < 2) continue; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; this.C.forEach((c, i) => { ctx.lineWidth = U() * (0.15 - i * 0.02); ctx.strokeStyle = c; ctx.globalAlpha = 0.75 * a; line(pts); ctx.stroke(); }); ctx.restore(); } },
      draw(u, now) { veil('255,200,240', 0.32 * inOut(u, this.dur)); const im = art('unicorn_grass'); for (const pi of u.pis) { const go = u.t < 950; if (!go && (u.t < 1000 || u.t > 1950)) continue; const d = go ? front(u, pi, 0, 900) : front(u, pi, 1000, 900, true); const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.08, U() * 0.28, '255,200,240', 0.7); runner(im, pi, d, go ? -1 : 1, 0.6, { up: 0.07 + 0.02 * Math.abs(Math.sin(now / 100)), max: 0.6 }); } },
    },
    candy_castle: { // 棒棒糖冲锋：十根大棒棒糖滚出去，粘住一串拖走
      dur: 3000, sum: 2400,
      start(u, f) { init(u, f); u.n = u.pis.length > 2 ? 4 : u.pis.length > 1 ? 5 : 8; sfx.shoot?.(); },
      tick(u) { for (const pi of u.pis) for (let i = 0; i < u.n; i++) { const t0 = i * 110; if (u.t < t0) continue; const d = front(u, pi, t0, 1500); sweep(u, setOf(u, i), pi, d, false, (z) => { uh(u, z, (u.dmg * 4.2) / u.n); if (i < 1) { pop(z, 'fx_candy_hit', 0.09); say(z, '粘住啦', '#ff9ecb'); } }, 0.08); if (i === 0) for (const z of setOf(u, 0)) if ((z.pi || 0) === pi && u.t < 1500) carry(u, z, d, 0.38); } },
      draw(u) { veil('255,150,200', 0.3 * inOut(u, this.dur)); const im = art('candy_castle'); for (const pi of u.pis) for (let i = u.n - 1; i >= 0; i--) { const t0 = i * 110; const d = front(u, pi, t0, 1500); if (u.t < t0 || d <= 1) continue; const [x, y, dx, dy] = headAt(pi, d, -1); const n = Math.hypot(dx, dy) || 1; const s = ((i % 3) - 1) * U() * 0.05; img(im, x - (dy / n) * s, y + (dx / n) * s - U() * 0.08, U() * (i ? 0.18 : 0.26), { rot: (Math.sign(dx) || -1) * ((lenP(pi) - d) / (U() * 0.1)) }); } },
    },
    moon_rabbit: { // 玉兔捣药：巨大的玉杵在路上捣三下，每下全场晕一次
      dur: 3200, sum: 2700,
      start(u) { u.l = []; },
      tick(u) { every(u, 'n', 100, 750, 3, (i) => { const f = live(); const z = i === 0 ? null : f[(i * 5) % Math.max(1, f.length)]; const [x, y] = z ? zPos(z) : [u.x, u.y]; u.l.push({ t0: u.t, x, y, w: 0.4 }); }); fall(u, u.l, 420, (d) => { big(d.x, d.y, 0.6, 11); hitArea(u, d.x, d.y, U() * 0.24, u.dmg * 1.6); all(u, 1.15, (z) => { if (!z.dead) { stun(z, 750); z.hopAt = BF.clock; } }); boom('fx_gl_nova', d.x, d.y, U() * 0.2, 460, { add: true }); boom('fx_mf_crack', d.x, d.y + U() * 0.02, U() * 0.18, 900); }); },
      draw(u) { const a = inOut(u, this.dur, 300, 500); veil('130,160,230', 0.42 * a); const im = art('moon_rabbit'); drawFall(u, u.l, im, 420, { h: 1.1, glow: '220,235,255' }); for (const d of u.l) { const k = (u.t - d.t0 - 420) / 330; if (k >= 0 && k < 1) img(im, d.x, d.y - U() * 0.25 * Math.max(0, k - 0.4), U() * d.w, { foot: true, sy: 1 - 0.12 * Math.sin(Math.min(1, k * 2) * Math.PI), a: 1 - Math.max(0, k - 0.5) * 2 }); } },
    },
    // ======== 双属性和其他 ========
    steam_pea: { // 冰火交响曲：左边结冰、右边着火，往中间合拢，撞出大旋涡
      dur: 3000, sum: 2300,
      start(u) { u.h = new Set(); sfx.freeze?.(); sfx.fire?.(); },
      tick(u) { const q = BF.w * 0.5 * cl(u.t / 1000, 0, 1); if (u.t < 1050) for (const z of live()) { if (u.h.has(z)) continue; const [x] = zPos(z); const ice = x < BF.w / 2; if (ice ? x < q : x > BF.w - q) { u.h.add(z); uh(u, z, u.dmg * 1.5); if (ice) freeze(z, 1500); else burn(u, z, 0.7); pop(z, ice ? 'fx_el_ice_hit' : 'fx_el_fire_hit'); } } once(u, 'hit', 1350, () => { big(BF.w / 2, BF.h * 0.46, 0.95, 13); flash('255,240,255', 0.5); all(u, 3, (z) => { push(z, 0.1); pop(z, 'fx_smoke', 0.12, 600); }); }); },
      ground(u) { const a = inOut(u, this.dur, 150, 900); const q = BF.w * 0.5 * outE(cl(u.t / 1000, 0, 1)); ctx.save(); let g = ctx.createLinearGradient(0, 0, q || 1, 0); g.addColorStop(0, 'rgba(120,210,255,.65)'); g.addColorStop(1, 'rgba(210,245,255,.4)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, q, BF.h); g = ctx.createLinearGradient(BF.w - q, 0, BF.w, 0); g.addColorStop(0, 'rgba(255,190,70,.4)'); g.addColorStop(1, 'rgba(255,80,20,.6)'); ctx.fillStyle = g; ctx.fillRect(BF.w - q, 0, q, BF.h); ctx.restore(); const b = a * cl((1100 - u.t) / 250, 0, 1); if (b > 0) for (let i = 0; i < 5; i++) { const y = BF.h * (0.14 + 0.18 * i); img(sprite('fx_frost'), q, y, U() * 0.2, { a: b, rot: u.t / 400 }); img(sprite('fx_fire'), BF.w - q, y + U() * 0.08, U() * 0.18, { a: b, foot: true }); } },
      draw(u) { const k = cl((u.t - 850) / 500, 0, 1); if (k <= 0) return; const a = cl((this.dur - u.t) / 700, 0, 1); const S = U() * (0.3 + 0.75 * outE(k)) * (u.t > 1350 ? 1 + 0.25 * cl((u.t - 1350) / 900, 0, 1) : 1); img(art('steam_pea'), BF.w / 2, BF.h * 0.46, S, { rot: -u.t / 260, a: 0.95 * a }); },
    },
    duo_lychee: { // 冰火蒸汽：冰球火球相撞，爆出蒸汽，怪看不清路往回走
      dur: 3500, sum: 1700,
      start(u) { u.L = Math.min(BF.w * 0.55, U() * 0.95); sfx.shoot?.(); },
      tick(u) { once(u, 'hit', 700, () => { big(u.x, u.y, 0.6, 11); flash('255,255,255', 0.5); hitArea(u, u.x, u.y, U() * 0.3, u.dmg * 2.4); all(u, 2.4, (z) => { back(z, 2600); if (!z.dead && !z.boss) say(z, '看不见!', '#eceff1'); }); }); every(u, 'n', 1100, 400, 4, () => all(u, 0.35)); },
      draw(u) {
        if (u.t < 700) { const k = (u.t / 700) ** 1.6; for (const s of [-1, 1]) { const x = u.x + s * u.L * (1 - k); const y = u.y - U() * 0.08 - Math.sin(k * Math.PI) * U() * 0.2; softGlow(x, y, U() * 0.2, s < 0 ? '130,215,255' : '255,140,50', 1); img(sprite(s < 0 ? 'fx_snowball_shot' : 'fx_fire'), x, y, U() * 0.18, { rot: s * u.t / 120 }); } return; }
        const t = u.t - 700; const a = cl(t / 250, 0, 1) * cl((this.dur - u.t) / 700, 0, 1); const im = art('duo_lychee'); veil('235,240,250', 0.6 * a); for (let i = 0; i < 5; i++) img(im, u.x + (((i * 0.43) % 1) - 0.45) * BF.w * 1.1 * Math.min(1, t / 700) + Math.sin(u.t / 600 + i) * U() * 0.04, BF.h * (0.14 + 0.18 * i) * Math.min(1, t / 500) + u.y * (1 - Math.min(1, t / 500)), U() * (0.7 + 0.1 * (i % 2)), { a: 0.6 * a, fx: i % 2 ? -1 : 1 });
      },
    },
    sakura: { // 花雨纷纷：花瓣旋风绕着全场转两圈
      dur: 3500, sum: 3000,
      pos: (u) => { const an = -Math.PI / 2 + (u.t / 2900) * TAU * 2; return [BF.w / 2 + Math.cos(an) * BF.w * 0.27, BF.h * 0.47 + Math.sin(an) * BF.h * 0.27]; },
      start(u) { u.f = Array.from({ length: few(36) }, () => [Math.random(), Math.random(), Math.random()]); sfx.shoot?.(); },
      tick(u) { every(u, 'n', 200, 270, 10, (i) => { const [x, y] = this.pos(u); all(u, 0.3); hitArea(u, x, y, U() * 0.36, u.dmg * 0.75, (z) => { push(z, 0.035); chill(z, 0.35, 700, BF.clock); pop(z, 'fx_petal_whirl', 0.06, 300); }); if (i % 2) sfx.pop?.(); fx.shake(2, 120); }); },
      draw(u) { const a = inOut(u, this.dur, 300, 500); veil('255,150,195', 0.4 * a); const [x, y] = this.pos(u); softGlow(x, y, U() * 0.45, '255,170,205', 0.5 * a); img(art('sakura'), x, y, U() * 0.82, { rot: -u.t / 170, a: 0.95 * a }); ctx.save(); for (const [p, q, r] of u.f) { const px = ((p + u.t / (2200 + r * 1200)) % 1.1) * BF.w; const py = ((q + u.t / (3400 + r * 900)) % 1.1) * BF.h; ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.translate(px, py); ctx.rotate(u.t / 300 + r * 9); ctx.fillStyle = r > 0.5 ? '#ffc1da' : '#ff8fbb'; ctx.beginPath(); ctx.ellipse(0, 0, U() * 0.016, U() * 0.008, 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.restore(); },
    },
    grape_gatling: { // 紫色暴雨：葡萄弹从天上倒下来，落地变成毒潭
      dur: 3000, sum: 2400,
      start(u) { u.l = []; },
      tick(u) { every(u, 'n', 0, 95, 18, (i) => { const [x, y] = aim(u, near(i + 1)[i], 0.07); u.l.push({ t0: u.t, x, y, w: 0.19, t1: 0 }); if (i % 3 === 0) sfx.shoot?.(); }); fall(u, u.l, 340, (d) => { d.t1 = u.t; hitArea(u, d.x, d.y, U() * 0.12, u.dmg * 1.7, (z) => toxic(u, z, 0.4)); boom('fx_grape_hit', d.x, d.y - U() * 0.03, U() * 0.09, 380); fx.shake(2.5, 90); sfx.pop?.(); if (!(u.k2 = ((u.k2 || 0) + 1) % 3)) zone(u, 'cloud', d.x, d.y, 0.09, 1900, 0.3); }); },
      ground(u) { const im = sprite('fx_psn_puddle'); for (const d of u.l) if (d.hit) img(im, d.x, d.y + U() * 0.01, U() * 0.17, { a: cl((this.dur - u.t) / 600, 0, 1) * 0.85 }); },
      draw(u) { veil('140,50,200', 0.4 * inOut(u, this.dur)); const im = art('grape_gatling'); drawFall(u, u.l, sprite('fx_grape_shot') || im, 340, { h: 0.95, glow: '190,90,255', opt: { rot: -Math.PI / 2 } }); for (const d of u.l) if (d.hit) { const k = (u.t - d.t1) / 300; if (k < 1) img(im, d.x, d.y + U() * 0.03, U() * 0.26, { foot: true, a: 1 - k }); } },
    },
    duo_lotus_root: { // 藕孔雷云：路边开出一排莲花，花和花之间拉起电网
      dur: 3500, sum: 3000,
      start(u, f) { init(u, f); u.fl = []; for (const pi of u.pis) { const n = u.pis.length > 1 ? 5 : 7; let k = 0; for (let i = 0; i < n; i++) { const d = lenP(pi) * (0.12 + (0.8 * i) / (n - 1)); const [x, y, dx, dy] = headAt(pi, d, 1); const l = Math.hypot(dx, dy) || 1; const s = (k++ % 2 ? 1 : -1) * U() * 0.09; u.fl.push({ pi, i, x: x - (dy / l) * s, y: y + (dx / l) * s }); } } },
      tick(u) { every(u, 'n', 700, 330, 7, (i) => { sfx.thunder?.(); if (i % 2 === 0) fx.shake(3, 140); all(u, 0.62, (z) => { if (z.dead) return; stun(z, 220); z.jolt = BF.clock; pop(z, 'fx_el_electric_hit', 0.07, 300, { add: true }); }); }); },
      draw(u) { const a = inOut(u, this.dur, 250, 450); veil('80,60,140', 0.42 * a); const im = art('duo_lotus_root'); const cl2 = sprite('fx_ltn_cloud'); for (let k = 0; k < 4; k++) img(cl2, BF.w * ((k + 0.5) / 4), U() * (0.05 + 0.04 * (k % 2)) - (1 - a) * U() * 0.2, U() * 0.45, { a: 0.9 * a }); if (u.t > 550) for (let i = 1; i < u.fl.length; i++) { const p = u.fl[i - 1]; const q = u.fl[i]; if (p.pi === q.pi) bolt(p.x, p.y - U() * 0.1, q.x, q.y - U() * 0.1, 0.9 * a); } for (const f of [...u.fl].sort((p, q) => p.y - q.y)) { const g = outE(cl((u.t - f.i * 60) / 260, 0, 1)); if (g > 0) { softGlow(f.x, f.y - U() * 0.06, U() * 0.12, '255,170,210', 0.5 * a); img(im, f.x, f.y + U() * 0.04, U() * 0.2 * g, { foot: true, a }); } } },
    },
    duo_haw_stick: { // 连串打：一根巨签穿过整条路，把怪串成一串甩回去
      dur: 2500, sum: 1900,
      start(u, f) { init(u, f); sfx.shoot?.(); },
      tick(u) { for (const pi of u.pis) { const d = front(u, pi, 100, 1200); sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 3); toxic(u, z, 0.3); pop(z, 'fx_impact', 0.09, 260); fx.shake(3, 90); sfx.pop?.(); }, 0.12); for (const z of setOf(u, 'a')) if ((z.pi || 0) === pi && u.t < 1300) carry(u, z, d, 0.55); } once(u, 'end', 1300, () => { stop(80); fx.shake(9, 360); sfx.boom?.(); for (const z of setOf(u, 'a')) if (!z.dead) { uh(u, z, u.dmg * 1.5); stun(z, 800); z.hopAt = BF.clock; say(z, '串起来啦', '#ff8a80'); } }); },
      draw(u) { veil('255,70,60', 0.3 * inOut(u, this.dur)); if (u.t < 1450) for (const pi of u.pis) { const d = front(u, pi, 100, 1200); const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.05, U() * 0.22, '255,120,80', 0.8); runner(art('duo_haw_stick'), pi, d, -1, 0.8, { up: 0.05, max: 4, a: cl((1450 - u.t) / 150, 0, 1) }); } },
    },
    duo_roast_yam: { // 烫地又裂地：巨型红薯砸下来，地上裂开一条火沟
      dur: 3500, sum: 3000,
      start(u, f) { init(u, f); u.l = [{ t0: 0, x: u.x, y: u.y, w: 0.4 }]; const b = f.map((z) => [Math.hypot(zPos(z)[0] - u.x, zPos(z)[1] - u.y), z]).sort((p, q) => p[0] - q[0])[0]?.[1]; u.pi = b?.pi || 0; u.d = b?.dist ?? lenP(u.pi) / 2; },
      rg: (u) => { const k = outE(cl((u.t - 480) / 800, 0, 1)); return [Math.max(0, u.d - U() * 1.1 * k), Math.min(lenP(u.pi), u.d + U() * 0.5 * k)]; },
      tick(u) { fall(u, u.l, 480, (d) => { big(d.x, d.y, 0.5, 14); hitArea(u, d.x, d.y, U() * 0.26, u.dmg * 3.6, (z) => stun(z, 700)); all(u, 1); blast(d.x, d.y, 0.26); boom('fx_duo_yam', d.x, d.y - U() * 0.05, U() * 0.16, 500); }); every(u, 'n', 800, 300, 7, () => { const [a, b] = this.rg(u); for (const z of live()) { const on = (z.pi || 0) === u.pi && z.dist >= a && z.dist <= b && !z.fly; uh(u, z, u.dmg * (on ? 0.75 : 0.2)); if (on) { burn(u, z, 0.5); chill(z, 0.35, 500, BF.clock); } } }); },
      ground(u) { if (u.t < 480) return; const [a, b] = this.rg(u); const al = cl((this.dur - u.t) / 500, 0, 1); road(u.pi, a, b, [[0.11, '#2a0f05', 0.8], [0.065, '#e8480c', 0.95], [0.028, '#ffc04a', 0.95]], al); const im = art('duo_roast_yam'); for (let d = a + U() * 0.14; d < b; d += U() * 0.3) { const [x, y, dx, dy] = headAt(u.pi, d, 1); const an = Math.atan2(dy, dx); img(im, x, y, U() * 0.36, { rot: an + 0.32 + (Math.abs(an) > 1.6 ? Math.PI : 0), a: al }); } },
      draw(u) { veil('255,90,30', 0.38 * inOut(u, this.dur)); drawFall(u, u.l, sprite('fx_duo_yam'), 480, { h: 1.2, spin: 0.004, glow: '255,140,60' }); },
    },
    duo_mint: { // 又冻又麻：地面结冰通电，冻住的怪之间互相跳电
      dur: 3300, sum: 2800,
      start(u) { sfx.freeze?.(); u.b = []; u.x = cl(u.x, BF.w * 0.35, BF.w * 0.65); },
      tick(u) { once(u, 'ice', 350, () => { fx.shake(6, 300); all(u, 1.4, (z) => { if (!z.dead) freeze(z, 1900); pop(z, 'fx_el_ice_hit'); }); }); every(u, 'n', 800, 300, 6, () => { const f = live().slice(0, 14); sfx.zap?.() ?? sfx.pop?.(); u.b = f.slice(1).map((z, i) => [f[i], z]); u.bt = u.t; for (const z of f) { uh(u, z, u.dmg * 0.62); z.jolt = BF.clock; pop(z, 'fx_el_electric_hit', 0.06, 260, { add: true }); } }); },
      ground(u) { const a = inOut(u, this.dur, 200, 700); const im = art('duo_mint'); const g = outE(cl(u.t / 450, 0, 1)); ctx.save(); ctx.globalAlpha = 0.25 * a; ctx.fillStyle = '#9fe8ff'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); for (const [x, y, s] of [[0.5, 0.2, 0.8], [0.28, 0.44, 0.85], [0.74, 0.58, 0.85], [0.42, 0.8, 0.8]]) img(im, BF.w * x, BF.h * y, U() * s * g, { a: 0.8 * a }); },
      draw(u) { veil('120,220,240', 0.35 * inOut(u, this.dur)); const k = 1 - (u.t - (u.bt ?? -1e9)) / 240; if (k > 0) for (const [p, q] of u.b) { const [x1, y1] = zPos(p); const [x2, y2] = zPos(q); bolt(x1, y1 - U() * 0.06, x2, y2 - U() * 0.06, k, '150,235,255'); } },
    },
    duo_pepper: { // 麻辣风暴：一锅红油泼满全场，辣得怪乱跑互撞
      dur: 3300, sum: 2800,
      start() { sfx.fire?.(); },
      tick(u) { once(u, 'hit', 520, () => { stop(70); fx.shake(9, 420); sfx.boom?.(); all(u, 2, (z) => { burn(u, z, 0.6, 3500); if (!z.dead) say(z, '好辣!', '#ff7043'); }); }); every(u, 'n', 900, 380, 5, (i) => { all(u, 0.45, (z) => { if (z.dead) return; if (Math.random() < 0.5) { push(z, 0.05 + 0.05 * Math.random()); z.hopAt = BF.clock; } else z.jolt = BF.clock; if (Math.random() < 0.4) pop(z, 'fx_hit', 0.06, 260); }); if (i % 2) sfx.pop?.(); }); },
      ground(u) { const a = cl((this.dur - u.t) / 700, 0, 1) * cl((u.t - 300) / 300, 0, 1); ctx.save(); ctx.globalAlpha = 0.3 * a; ctx.fillStyle = '#c4200a'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); const im = sprite('fx_duo_pepper'); for (let i = 0; i < 10; i++) img(im, BF.w * ((i * 0.31 + 0.1) % 1), BF.h * (0.1 + 0.085 * i), U() * 0.07, { rot: i, a }); },
      draw(u) { veil('255,50,10', 0.42 * inOut(u, this.dur)); const im = art('duo_pepper'); for (let i = 0; i < 3; i++) { const k = (u.t - i * 90) / 900; if (k < 0 || k > 1) continue; img(im, BF.w * (1.5 - 2 * k), BF.h * (0.2 + 0.28 * i), Math.max(BF.w * 0.95, U() * 0.9), { h: BF.h * 0.3, a: 0.95 }); } },
    },
    duo_snow_apple: { // 魔镜魔镜：照住最强的那只，它挨的伤害，别的也挨一半
      dur: 4700, sum: 4300,
      start(u) { u.z = top(); u.hp = u.z?.hp || 0; u.acc = 0; if (u.z) say(u.z, '就是你!', '#ce93d8'); },
      tick(u) {
        if (!u.z || u.z.dead) { if (u.z && u.hp > 0) { u.acc += u.hp; } u.z = top(); u.hp = u.z?.hp || 0; }
        else { const lost = Math.max(0, u.hp - u.z.hp); u.acc += lost; u.hp = u.z.hp; }
        every(u, 'n', 500, 380, 10, () => { if (u.z && !u.z.dead) { const h0 = u.z.hp; uh(u, u.z, u.dmg * 0.8); u.acc += Math.max(0, h0 - Math.max(0, u.z.hp)); u.hp = u.z.hp; pop(u.z, 'fx_hex_mark', 0.07, 320); } const share = Math.min(u.dmg * 2, u.acc * 0.5) + u.dmg * 0.15; u.acc = 0; for (const z of live()) if (z !== u.z) { uh(u, z, share); pop(z, 'fx_el_poison_hit', 0.055, 260); } u.lt = u.t; sfx.pop?.(); });
        if (u.z && !u.z.dead && !u.z.boss) chill(u.z, 0.8, 300, BF.clock);
      },
      draw(u) { const a = inOut(u, this.dur, 300, 500); veil('90,30,140', 0.45 * a); if (!u.z) return; const [x, y] = zPos(u.z); const k = 1 - (u.t - (u.lt ?? -1e9)) / 260; if (k > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c77dff'; ctx.lineWidth = U() * 0.012; ctx.globalAlpha = 0.8 * k; for (const z of live().slice(0, 14)) if (z !== u.z) { const [x2, y2] = zPos(z); ctx.beginPath(); ctx.moveTo(x, y - U() * 0.1); ctx.quadraticCurveTo((x + x2) / 2, Math.min(y, y2) - U() * 0.2, x2, y2 - U() * 0.05); ctx.stroke(); } ctx.restore(); } const g = outE(cl(u.t / 350, 0, 1)); softGlow(x, y - U() * 0.1, U() * 0.28, '170,80,255', 0.6 * a); img(art('duo_snow_apple'), x, y + U() * 0.05, U() * 0.27 * g, { foot: true, a: 0.72 * a }); },
    },
    duo_kumquat: { // 鞭炮连响：舞狮拖着鞭炮跑完整条路，一路炸，最后放烟花
      dur: 3500, sum: 2900,
      start(u, f) { init(u, f); u.fw = []; sfx.pop?.(); },
      tick(u) {
        for (const pi of u.pis) { const d = front(u, pi, 0, 1700); sweep(u, setOf(u, 'a'), pi, d, false, (z) => { uh(u, z, u.dmg * 3.2); burn(u, z, 0.3); push(z, 0.06); const [x, y] = zPos(z); blast(x, y, 0.1); }, 0.08); }
        every(u, 'n', 100, 90, 18, (i) => { const pi = u.pis[i % u.pis.length]; const [x, y] = posAt(Math.min(lenP(pi), front(u, pi, 0, 1700) + U() * (0.25 + 0.2 * Math.random())), pi); boom('fx_duo_firecracker', x + rnd(U() * 0.1), y - U() * 0.04, U() * 0.05, 240); boom('fx_explosion', x + rnd(U() * 0.12), y - U() * 0.03, U() * 0.055, 240); if (i % 2) sfx.pop?.(); fx.shake(2, 60); });
        every(u, 'w', 1850, 170, 6, (i) => { const x = BF.w * (0.16 + 0.136 * i); const y = BF.h * (0.14 + 0.16 * ((i * 2) % 3)); boom('fx_firework', x, y, U() * 0.22, 700); fx.burst(x, y, ['#ff5252', '#ffd54f', '#69f0ae'][i % 3], few(12), 0.6); sfx.boom?.(); all(u, 0.32); });
      },
      draw(u, now) { veil('255,120,40', 0.35 * inOut(u, this.dur)); if (u.t < 1850) for (const pi of u.pis) { const d = front(u, pi, 0, 1700); const a = cl((1850 - u.t) / 150, 0, 1); runner(art('duo_kumquat'), pi, Math.min(lenP(pi), d + U() * 0.32), -1, 0.5, { up: 0.05, max: 0.9, a }); runner(poseB('duo_kumquat'), pi, d, -1, 0.42, { up: 0.12 + 0.03 * Math.abs(Math.sin(now / 110)), max: 0.4, a }); } },
    },
    duo_konjac: { // 臭气熏天：大花盛开，全场捂着鼻子掉头走
      dur: 4300, sum: 3700,
      start(u) { [u.hx, u.hy] = homeOf(u); u.x = u.hx; u.y = u.hy; sfx.boom?.(); fx.shake(5, 400); },
      tick(u) { once(u, 'hit', 500, () => all(u, 1.4, (z) => { if (z.dead) return; back(z, 3600); toxic(u, z, 0.4, 3600); say(z, '好臭!', '#c5e1a5'); })); every(u, 'n', 900, 400, 7, () => all(u, 0.42, (z) => { if (!z.dead && !z.boss) back(z, 600); })); },
      ground(u) { const a = inOut(u, this.dur, 200, 700); ctx.save(); ctx.globalAlpha = 0.22 * a; ctx.fillStyle = '#9ab82a'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); },
      draw(u) { const a = inOut(u, this.dur, 250, 600); veil('150,175,30', 0.45 * a); const im = art('duo_konjac'); const q = outE(cl(u.t / 900, 0, 1)); for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + u.t / 3800; const r = q * (i % 2 ? 0.44 : 0.3); const x = BF.w / 2 + (u.hx - BF.w / 2) * (1 - q) + Math.cos(an) * BF.w * r; const y = BF.h * 0.46 + (u.hy - BF.h * 0.46) * (1 - q) + Math.sin(an) * BF.h * r; img(im, x, y, U() * (0.34 + 0.22 * q), { a: 0.62 * a, fx: Math.cos(an) < 0 ? 1 : -1 }); } img(poseB('duo_konjac'), u.hx, u.hy + U() * 0.16, U() * 0.62 * outE(cl(u.t / 350, 0, 1)), { foot: true, a: cl((1500 - u.t) / 300, 0, 1) }); },
    },
    duo_snow_pear: { // 甜甜地睡一觉：糖霜像雪一样落下，全场睡 3 秒，睡着时挨打翻倍
      dur: 4000, sum: 3500,
      start() { sfx.freeze?.(); },
      tick(u) { once(u, 'hit', 500, () => { all(u, 1.5, (z) => { if (z.dead) return; stun(z, 3000); z.vulnK = Math.max(BF.clock < (z.vulnUntil || 0) ? z.vulnK : 0, z.boss ? 0.5 : 1); z.vulnUntil = BF.clock + 3000; }); }); every(u, 'z', 700, 800, 4, () => { for (const z of live().slice(0, 10)) say(z, 'Zzz', '#e1bee7'); }); every(u, 'n', 1100, 600, 4, () => all(u, 0.45)); once(u, 'end', 3300, () => { fx.shake(5, 250); sfx.pop?.(); all(u, 1.2, (z) => pop(z, 'fx_duo_sugar', 0.08, 380)); }); },
      draw(u) { const a = inOut(u, this.dur, 350, 600); veil('205,225,255', 0.55 * a); const im = art('duo_snow_pear'); if (!im) return; const W = Math.max(U() * 0.95, BF.w * 0.55); const H2 = W * (im.height / im.width); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const q = (u.t / 3600 + j * 0.5 + i * 0.27) % 1; img(im, BF.w * (0.25 + 0.5 * i) + Math.sin(u.t / 700 + i) * U() * 0.03, -H2 / 2 + q * (BF.h + H2), W * 0.85, { a: 0.62 * a }); } },
    },
    duo_passion: { // 电盘飞出去：3 个电盘在场里弹来弹去
      dur: 4300, sum: 3900,
      start(u) { const [x, y] = homeOf(u); u.k3 = [0.7, 2.5, -1.2].map((a) => ({ x, y, vx: Math.cos(a) * U() * 0.00115, vy: Math.sin(a) * U() * 0.00115 })); u.cd = new Map(); sfx.shoot?.(); },
      tick(u, ms) {
        for (const k of u.k3) {
          k.x += k.vx * ms; k.y += k.vy * ms; const m = U() * 0.1; if (k.x < m || k.x > BF.w - m) { k.vx = Math.abs(k.vx) * (k.x < m ? 1 : -1); k.x = cl(k.x, m, BF.w - m); k.b = true; } if (k.y < m || k.y > BF.h - m) { k.vy = Math.abs(k.vy) * (k.y < m ? 1 : -1); k.y = cl(k.y, m, BF.h - m); k.b = true; }
          if (k.b) { k.b = false; sfx.tap?.(); const z = live().sort((p, q) => Math.hypot(zPos(p)[0] - k.x, zPos(p)[1] - k.y) - Math.hypot(zPos(q)[0] - k.x, zPos(q)[1] - k.y))[Math.floor(Math.random() * 3)]; if (z) { const [x, y] = zPos(z); const a = Math.atan2(y - k.y, x - k.x); const v = Math.hypot(k.vx, k.vy); k.vx = Math.cos(a) * v; k.vy = Math.sin(a) * v; } } // 碰到边就朝最近的几只弹过去
          for (const z of live()) { const [x, y] = zPos(z); if (Math.hypot(x - k.x, y - U() * 0.05 - k.y) < U() * 0.15 && BF.clock - (u.cd.get(z) ?? -1e9) > 420) { u.cd.set(z, BF.clock); uh(u, z, u.dmg * 1.35); if (!z.dead) { stun(z, 260); toxic(u, z, 0.35); z.jolt = BF.clock; } pop(z, 'fx_el_electric_hit', 0.08, 300, { add: true }); fx.shake(3, 80); sfx.pop?.(); } }
        }
        every(u, 'n', 700, 700, 5, () => all(u, 0.25));
      },
      draw(u) { const a = inOut(u, this.dur, 150, 400); veil('150,70,210', 0.35 * a); const im = art('duo_passion'); for (let i = 0; i < 3; i++) { const p = u.k3[i]; const q = u.k3[(i + 1) % 3]; if (Math.hypot(p.x - q.x, p.y - q.y) < U() * 0.7) bolt(p.x, p.y, q.x, q.y, 0.7 * a, '220,150,255'); } for (const k of u.k3) { softGlow(k.x, k.y, U() * 0.2, '190,110,255', 0.7 * a); img(im, k.x - k.vx * 45, k.y - k.vy * 45, U() * 0.26, { rot: u.t / 70, a: 0.35 * a }); img(im, k.x, k.y, U() * 0.28, { rot: u.t / 70, a }); } },
    },
    duo_wheat: { // 金色麦浪：金镰刀横扫全场，血少的小怪直接收走，别的推回去
      dur: 2600, sum: 2000,
      start(u) { u.h = [new Set(), new Set()]; },
      tick(u) { for (let r = 0; r < 2; r++) { const k = (u.t - 150 - r * 650) / 480; if (k < 0) continue; once(u, 's' + r, 150 + r * 650, () => { sfx.shoot?.(); fx.shake(6, 300); }); if (k > 1.3) continue; const x = r ? BF.w * k : BF.w * (1 - k); for (const z of live()) { const [zx] = zPos(z); if (u.h[r].has(z) || (r ? zx > x : zx < x)) continue; u.h[r].add(z); if (!z.boss && z.hp < z.maxHp * 0.2) { say(z, '收走!', '#ffe082'); uh(u, z, z.hp * 4 + 1); } else uh(u, z, u.dmg * 2.2); push(z, 0.13); pop(z, 'fx_slash', 0.1, 260); const [bx, by] = zPos(z); fx.burst(bx, by - U() * 0.05, '#ffd54f', few(5), 0.35); } } },
      draw(u) { veil('255,205,80', 0.4 * inOut(u, this.dur)); const im = art('duo_wheat'); const ww = sprite('fx_duo_wheat_wave'); for (let r = 0; r < 2; r++) { const k = (u.t - 150 - r * 650) / 480; if (k < -0.05 || k > 1.25) continue; const x = r ? BF.w * k : BF.w * (1 - k); const a = k > 1 ? 1 - (k - 1) / 0.25 : 1; softGlow(x, BF.h * 0.45, U() * 0.5, '255,215,90', 0.6 * a); for (let i = 0; i < 4; i++) img(ww, x + (r ? -1 : 1) * U() * 0.14, BF.h * (0.16 + 0.22 * i), U() * 0.24, { a: 0.7 * a, fx: r ? -1 : 1 }); img(im, x + (r ? -1 : 1) * U() * 0.1, BF.h * 0.45, U() * 1.0, { h: BF.h * 0.82, fx: r ? -1 : 1, a: 0.95 * a }); } },
    },
  };
}
