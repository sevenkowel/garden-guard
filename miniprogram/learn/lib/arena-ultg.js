// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：小游戏限定植物的觉醒大招（12-26，10 个）。写法和 arena-ultk2.js 一样，小工具从那边传进来
// 图是 /sprites/awaken/ult_gp_<游戏>.webp，没出之前先用现成的特效图（下面 art 的第二个参数）
import { AWAKEN2 } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { sprite } from '../../web/battle.js';

const TAU = Math.PI * 2;
export function initUltG(BF, T) {
  const { U, art: art1, lenP, hitArea, freeze, boom, few, img, veil, inOut, softGlow, uh, live, stop, flash, cl, outE, rnd, homeOf, pop, push, burn, toxic, all, say, scorch, once, every, front, sweep, runner, road, fall, drawFall, blast, ring, big, init, setOf } = T;
  const { posAt, zPos, fx, stun, chill, slots } = BF;
  const art0 = (k) => AWAKEN2.has(k) && art1(k);
  const art = (k, alt) => art0(k) || sprite(alt); // 大招图还没画好的（art.js 的 GP_AWK 里没有）先用现成特效
  const ballRow = (u, step, w) => { const l = []; for (const pi of u.pis) for (let d = lenP(pi) * 0.06; d < lenP(pi) * 0.96; d += U() * step) { const [x, y] = posAt(d, pi); if (x > 0 && x < BF.w && y > 0) l.push({ pi, d, x, y, w }); } return l; };

  return {
    gp_tank2: { // 重炮洗地：两排重炮弹从路头砸到家门口，每一炮都把怪往后顶
      dur: 3000, sum: 2550,
      start(u, f) { init(u, f); u.l = ballRow(u, 0.17, 0.26).map((d) => ({ ...d, t0: (d.d / lenP(d.pi)) * 1700, x: d.x + rnd(U() * 0.08) })); sfx.boom?.(); },
      tick(u) { fall(u, u.l, 400, (d) => { fx.shake(4, 140); sfx.boom?.(); blast(d.x, d.y, 0.17); ring(d.x, d.y, 0.2, 400); scorch(d.x, d.y, 0.06); hitArea(u, d.x, d.y, U() * 0.17, u.dmg * 2.1, (z) => { push(z, 0.05); burn(u, z, 0.3, 1800); }); }); once(u, 'end', 2250, () => { flash('255,190,120', 0.4); fx.shake(9, 420); all(u, 1.1, (z) => stun(z, 500)); }); },
      draw(u) { veil('150,70,40', 0.4 * inOut(u, this.dur)); drawFall(u, u.l, art('gp_tank2', 'skill_cannon_ball'), 400, { h: 1.1, dx: 0.25, glow: '255,150,60' }); },
    },
    gp_run2: { // 满天星：大八角在怪群里越转越快，八条火线扫一圈，最后炸开
      dur: 3000, sum: 2550,
      start(u) { u.cd = new Map(); sfx.fire?.(); },
      ang: (u) => (u.t / 1000) ** 1.6 * 1.5,
      tick(u) {
        if (u.t > 250 && u.t < 2300) for (const z of live()) { const [x, y] = zPos(z); const a = Math.atan2((y - u.y) * 1.3, x - u.x) - this.ang(u); const off = Math.abs((((a % (TAU / 8)) + TAU / 8 + TAU / 16) % (TAU / 8)) - TAU / 16); if (off < 0.12 && BF.clock - (u.cd.get(z) ?? -1e9) > 260) { u.cd.set(z, BF.clock); uh(u, z, u.dmg * 0.65); burn(u, z, 0.5); pop(z, 'fx_el_fire_hit', 0.07, 260); } }
        once(u, 'bang', 2350, () => { big(u.x, u.y, 0.6, 12); flash('255,190,90', 0.5); blast(u.x, u.y, 0.34); hitArea(u, u.x, u.y, U() * 0.4, u.dmg * 3, (z) => push(z, 0.08)); all(u, 1.2); fx.burst(u.x, u.y, '#ffb300', few(24), 0.7); });
      },
      draw(u) { const a = inOut(u, this.dur, 200, 500); veil('255,110,30', 0.4 * a); if (u.t > 2420) return; const an = this.ang(u); const sh = sprite('fx_star_shot'); const g = outE(cl(u.t / 500, 0, 1)); for (let i = 0; i < 8; i++) for (let k = 1; k <= 5; k++) { const q = an + (i * TAU) / 8; const r = U() * 0.17 * k * g; img(sh, u.x + Math.cos(q) * r, u.y - U() * 0.05 + (Math.sin(q) * r) / 1.3, U() * (0.12 - 0.008 * k), { rot: q, a: a * (1 - k * 0.12) }); } softGlow(u.x, u.y - U() * 0.05, U() * 0.3, '255,170,60', 0.9 * a); img(art('gp_run2', 'fx_sk_seed'), u.x, u.y - U() * 0.05, U() * 0.34 * g, { rot: an * 1.5, a }); },
    },
    gp_snow2: { // 雪崩来了：整面雪墙从上往下盖过去，怪全埋进雪里冻住，最后一起震碎
      dur: 3400, sum: 2750,
      start(u, f) { init(u, f); u.h = new Set(); sfx.freeze?.(); fx.shake(6, 1200); },
      y: (u) => BF.h * (cl(u.t / 1300, 0, 1) * 1.35 - 0.2),
      tick(u) { const y = this.y(u); for (const z of live()) { if (u.h.has(z) || zPos(z)[1] > y) continue; u.h.add(z); uh(u, z, u.dmg * 2.4); if (!z.dead) freeze(z, Math.max(500, 2500 - u.t)); pop(z, 'fx_el_ice_hit', 0.09); } once(u, 'brk', 2350, () => { big(BF.w / 2, BF.h * 0.5, 0.8, 11); sfx.freeze?.(); for (const z of u.h) if (!z.dead) { uh(u, z, u.dmg * 2.2); push(z, 0.12); const [x, y2] = zPos(z); fx.burst(x, y2 - U() * 0.05, '#ffffff', few(9), 0.45); } }); },
      ground(u) { const a = inOut(u, this.dur, 200, 900); for (const pi of u.pis) road(pi, lenP(pi), 0, [[0.16, '#bfe3f5', 0.35], [0.09, '#ffffff', 0.5]], a * cl(u.t / 900, 0, 1)); },
      draw(u, now) { const a = inOut(u, this.dur, 250, 700); veil('215,238,255', 0.6 * a); if (u.t > 1650) return; const im = art('gp_snow2', 'fx_wash'); const y = this.y(u); const W = U() * 0.62; const n = Math.ceil(BF.w / (W * 0.62)) + 1; const f = cl((1650 - u.t) / 350, 0, 1); for (let r = 1; r >= 0; r--) for (let i = 0; i < n; i++) img(im, i * W * 0.62 + (r ? W * 0.3 : 0), y - r * U() * 0.16 + Math.sin(now / 90 + i * 1.7) * U() * 0.02, W, { a: f * (r ? 0.75 : 1), fx: i % 2 ? 1 : -1 }); },
    },
    gp_bomb2: { // 地雷大连环：整条路埋满地雷，从家门口一路炸到路头
      dur: 3200, sum: 2800,
      start(u, f) { init(u, f); u.l = ballRow(u, 0.11, 0.1).map((d) => ({ ...d, on: 700 * (1 - d.d / lenP(d.pi)), at: 1150 + 1300 * (1 - d.d / lenP(d.pi)) })); sfx.tap?.(); },
      tick(u) { for (const d of u.l) if (!d.b && u.t >= d.at) { d.b = true; boom('fx_sk_seed_boom', d.x, d.y - U() * 0.04, U() * 0.14, 420); scorch(d.x, d.y, 0.05); fx.shake(3.5, 110); sfx.pop?.(); hitArea(u, d.x, d.y, U() * 0.13, u.dmg * 1.9, (z) => { push(z, 0.035); stun(z, 200); }); } once(u, 'end', 2500, () => { flash('255,190,110', 0.4); fx.shake(9, 400); sfx.boom?.(); all(u, 1.3); }); },
      ground(u) { const mo = sprite('fx_dirt_mound'); const im = art('gp_bomb2', 'fx_sk_seed'); for (const d of u.l) { if (d.b || u.t < d.on) continue; const g = Math.min(1, (u.t - d.on) / 160); const hot = d.at - u.t < 300 ? 1.25 : 1; img(mo, d.x, d.y + U() * 0.02, U() * 0.12 * g, { foot: true }); img(im, d.x, d.y - U() * 0.015, U() * 0.085 * g * hot); if (hot > 1) softGlow(d.x, d.y, U() * 0.07, '255,80,40', 0.8); } },
      draw(u) { veil('190,90,40', 0.35 * inOut(u, this.dur)); },
    },
    gp_pac2: { // 一口吞天：大嘴张开把全场的怪吸过来，嚼三下，再吐回路头
      dur: 3400, sum: 2900,
      start(u, f) { init(u, f); const l = f.reduce((a, z) => a + z.dist, 0) / Math.max(1, f.length); u.pi = u.pis[0]; u.d = cl(l, lenP(u.pi) * 0.25, lenP(u.pi) * 0.7); [u.mx, u.my] = posAt(u.d, u.pi); sfx.chomp?.(); fx.shake(5, 900); },
      tick(u, ms) {
        if (u.t > 250 && u.t < 2300) for (const z of live()) { if (z.boss) continue; const to = u.d * (lenP(z.pi || 0) / lenP(u.pi)); const s = U() * 0.0007 * ms; z.dist = Math.max(1, z.dist < to ? Math.min(to, z.dist + s) : Math.max(to, z.dist - s)); stun(z, 120); }
        every(u, 'bite', 1250, 380, 3, (i) => { sfx.chomp?.(); fx.shake(6, 200); stop(50); hitArea(u, u.mx, u.my, U() * 0.45, u.dmg * 2, (z) => toxic(u, z, 0.5)); boom('fx_el_poison_hit', u.mx + rnd(U() * 0.1), u.my - U() * 0.08, U() * 0.16, 360); if (i === 2) all(u, 0.8); });
        once(u, 'spit', 2400, () => { big(u.mx, u.my, 0.5, 9); for (const z of live()) { push(z, 0.3); toxic(u, z, 0.7, 4000); uh(u, z, u.dmg * 1); } fx.burst(u.mx, u.my, '#aed581', few(22), 0.6); });
      },
      draw(u) { const a = inOut(u, this.dur, 250, 600); veil('90,140,40', 0.45 * a); const g = outE(cl(u.t / 400, 0, 1)) * (u.t > 2550 ? cl(1 - (u.t - 2550) / 500, 0, 1) : 1); const c = u.t > 1200 && u.t < 2350 ? 1 - 0.16 * Math.abs(Math.sin(((u.t - 1250) / 380) * Math.PI)) : 1 + 0.03 * Math.sin(u.t / 60); if (u.t < 2300) for (let i = 0; i < 10; i++) { const q = 1 - ((u.t / 700 + i / 10) % 1); const an = i * 2.4 + q * 2; softGlow(u.mx + Math.cos(an) * U() * 0.5 * q, u.my + Math.sin(an) * U() * 0.35 * q, U() * 0.05, '190,240,110', 0.7 * a * q); } img(art('gp_pac2', 'fx_pitcher_bite'), u.mx, u.my + U() * 0.1, U() * 0.62 * g, { foot: true, sy: c, a }); },
    },
    gp_mush2: { // 泰山压顶：巨大的牛肝菌连跳三下，每一下全场都震翻
      dur: 3300, sum: 2800,
      start(u, f) { init(u, f); const pi = u.pis[0]; u.hop = [0.75, 0.5, 0.25].map((k) => posAt(lenP(pi) * k, pi)); [u.hx, u.hy] = homeOf(u); },
      tick(u) { every(u, 'n', 700, 750, 3, (i) => { const [x, y] = u.hop[i]; big(x, y, 0.55, 11 + i * 2); fx.burst(x, y, '#a1887f', few(16), 0.6); BF.mfx.push({ kind: 'crack', x, y: y + U() * 0.01, t: 0, dur: 1800, r: U() * 0.2, seed: i * 2.3 }); hitArea(u, x, y, U() * 0.32, u.dmg * 2.4); all(u, 1.1, (z) => { if (z.fly) return; stun(z, 650); push(z, 0.05); z.hopAt = BF.clock; }); }); },
      draw(u) { veil('170,110,60', 0.35 * inOut(u, this.dur)); const i = cl(Math.floor((u.t + 50) / 750), 0, 3); const k = cl((u.t + 50 - i * 750) / 750, 0, 1); const P = [[u.hx, u.hy], ...u.hop]; if (i > 2) { const q = cl((u.t - 2350) / 700, 0, 1); img(art('gp_mush2', '/sprites/plants/broom.webp'), P[3][0], P[3][1] + U() * 0.05, U() * 0.55, { foot: true, a: 1 - q }); return; } const [x0, y0] = P[i]; const [x1, y1] = P[i + 1]; const h = Math.sin(k * Math.PI) * U() * 0.55; const x = x0 + (x1 - x0) * k; const y = y0 + (y1 - y0) * k; softGlow(x1, y1, U() * 0.2 * k, '60,30,10', 0.5 * k); img(art('gp_mush2', '/sprites/plants/broom.webp'), x, y + U() * 0.05 - h, U() * 0.55, { foot: true, sy: k < 0.08 && i ? 0.8 : 1 }); },
    },
    gp_plane2: { // 地毯轰炸：三架木瓜飞机排队飞过全场，籽弹像下雨
      dur: 3200, sum: 2750,
      start(u) { u.l = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const y = BF.h * (0.26 + 0.24 * j); u.l.push({ t0: 250 + j * 280 + i * 150, x: BF.w * (0.04 + 0.115 * i), y: y + rnd(U() * 0.08), w: 0.1 }); } sfx.shoot?.(); fx.shake(4, 900); },
      tick(u) { fall(u, u.l, 380, (d) => { blast(d.x, d.y, 0.15); fx.shake(3, 100); sfx.pop?.(); scorch(d.x, d.y, 0.045); hitArea(u, d.x, d.y, U() * 0.19, u.dmg * 1.9, (z) => burn(u, z, 0.4)); }); every(u, 'n', 700, 500, 4, () => all(u, 0.5)); once(u, 'end', 2450, () => { flash('255,180,80', 0.35); all(u, 1.2, (z) => stun(z, 300)); }); },
      draw(u, now) { veil('255,140,40', 0.35 * inOut(u, this.dur)); drawFall(u, u.l, sprite('fx_duo_seed'), 380, { h: 0.34, spin: 0.01, glow: '255,190,70' }); const im = art('gp_plane2', 'fx_mini_rocket'); for (let j = 0; j < 3; j++) { const k = (u.t - j * 280) / 1650; if (k < -0.1 || k > 1.3) continue; const x = BF.w * (k * 1.25 - 0.1); const y = BF.h * (0.26 + 0.24 * j) - U() * 0.36 + Math.sin(now / 120 + j) * U() * 0.015; softGlow(x - U() * 0.15, y, U() * 0.12, '255,170,60', 0.6); img(im, x, y, U() * 0.42, { fx: art0('gp_plane2') ? -1 : 1 }); } },
    },
    gp_bubble2: { // 泡泡大合唱：每只怪都被大泡泡裹住往路头飘，然后一个接一个破
      dur: 3400, sum: 2900,
      start(u) { u.m = live().slice(0, 20).map((z, i) => ({ z, i })); u.gap = Math.min(90, 900 / Math.max(1, u.m.length)); sfx.pop?.(); },
      tick(u, ms) {
        for (const m of u.m) { const z = m.z; if (z.dead || m.b) continue; if (u.t < 1700 + m.i * u.gap) { stun(z, 150); if (!z.boss) z.dist = Math.max(1, z.dist - U() * 0.00016 * ms); } else { m.b = true; const [x, y] = zPos(z); uh(u, z, u.dmg * 3.4); hitArea(u, x, y, U() * 0.13, u.dmg * 0.55, (o) => chill(o, 0.5, 1800, BF.clock)); boom('fx_wash', x, y - U() * 0.05, U() * 0.12, 420); fx.burst(x, y - U() * 0.06, '#b3e5fc', few(10), 0.45); fx.shake(3, 90); sfx.pop?.(); } }
        every(u, 'n', 500, 400, 3, () => all(u, 0.5));
      },
      draw(u, now) { const a = inOut(u, this.dur, 250, 500); veil('150,40,110', 0.35 * a); const im = art('gp_bubble2', 'fx_hero_bubble'); for (const m of u.m) { if (m.b || m.z.dead) continue; const [x, y] = zPos(m.z); const g = outE(cl((u.t - m.i * 25) / 350, 0, 1)); img(im, x, y - U() * 0.06 + Math.sin(now / 200 + m.i) * U() * 0.01, U() * 0.24 * g * (m.z.boss ? 1.6 : 1), { a: 0.9 }); } for (let i = 0; i < 12; i++) { const q = (u.t / 2600 + i / 12) % 1; img(im, BF.w * ((i * 0.37) % 1) + Math.sin(u.t / 400 + i) * U() * 0.04, BF.h * (1.05 - 1.15 * q), U() * (0.07 + 0.05 * (i % 3)), { a: 0.55 * a }); } },
    },
    gp_match2: { // 三色大消除：红黄绿三道浪一道接一道扫过去，三色叠满一起消掉
      dur: 3200, sum: 2750,
      start(u, f) { init(u, f); },
      C: [['255,90,60', '#ff5a3c', 'fire'], ['255,205,60', '#ffcd3c', 'light'], ['130,215,80', '#82d750', 'poison']],
      tick(u) { for (let i = 0; i < 3; i++) for (const pi of u.pis) { if (u.t < i * 550) continue; sweep(u, setOf(u, `w${i}`), pi, front(u, pi, i * 550, 900), false, (z) => { uh(u, z, u.dmg * 1.15); pop(z, `fx_el_${this.C[i][2]}_hit`, 0.09, 340); if (!i) burn(u, z, 0.5); if (i === 1) stun(z, 250); if (i === 2) toxic(u, z, 0.5); }, 0.08); } once(u, 'bang', 2250, () => { stop(100); fx.shake(12, 480); sfx.boom?.(); flash('255,235,170', 0.5); all(u, 1.9, (z) => { pop(z, 'fx_firework', 0.14, 560); push(z, 0.08); say(z, '消!', '#fff59d'); }); }); },
      ground(u) { const a = inOut(u, this.dur, 200, 700); for (let i = 0; i < 3; i++) if (u.t > i * 550) for (const pi of u.pis) road(pi, lenP(pi), front(u, pi, i * 550, 900), [[0.15 - 0.045 * i, this.C[i][1], 0.55]], a); },
      draw(u, now) { veil('255,200,120', 0.35 * inOut(u, this.dur)); for (let i = 0; i < 3; i++) { const t = u.t - i * 550; if (t < 0 || t > 1000) continue; for (const pi of u.pis) { const d = front(u, pi, i * 550, 900); const [x, y] = posAt(d, pi); softGlow(x, y - U() * 0.06, U() * 0.24, this.C[i][0], 0.8); runner(art('gp_match2', `fx_el_${this.C[i][2]}_shot`), pi, d, -1, art0('gp_match2') ? 0.42 : 0.26, { up: 0.07 + 0.02 * Math.sin(now / 80), max: 0.6, a: cl((1000 - t) / 200, 0, 1) }); } } },
    },
    gp_all: { // 好运全送到：四片大幸运叶转一圈，暂停、快打、护家、金叶雨一次全给
      dur: 4200, sum: 3700,
      start(u) { sfx.levelup?.(); [u.hx, u.hy] = homeOf(u); u.l = []; for (let i = 0; i < 16; i++) { const f = live(); const z = f[i % Math.max(1, f.length)]; const [x, y] = z ? zPos(z) : [BF.w * Math.random(), BF.h * 0.4]; u.l.push({ t0: 1300 + i * 110, x: x + rnd(U() * 0.08), y: y + rnd(U() * 0.05), w: 0.17, z }); } },
      tick(u) {
        once(u, 'a', 300, () => { all(u, 1.2, (z) => stun(z, z.boss ? 1200 : 2600)); fx.text(BF.w / 2, BF.h * 0.3, '全场暂停!', '#ff8a80', 1.2); });
        once(u, 'b', 600, () => { BF.rushUntil = Math.max(BF.rushUntil || 0, BF.clock + 8000); for (const s of slots) if (s.plant) { const [x, y] = BF.slotXY(s); fx.burst(x, y - U() * 0.08, '#ffd54f', few(8), 0.4); } fx.text(BF.w / 2, BF.h * 0.38, '大家快打!', '#ffd54f', 1.2); });
        once(u, 'c', 900, () => { BF.ultGuard = Math.min(2, (BF.ultGuard || 0) + 1); fx.text(BF.w / 2, BF.h * 0.46, '护家一次!', '#a5d6a7', 1.2); });
        fall(u, u.l, 400, (d) => { ring(d.x, d.y, 0.16, 380); boom('fx_sun_hit', d.x, d.y - U() * 0.05, U() * 0.12, 380); fx.shake(3, 100); sfx.coin?.(); hitArea(u, d.x, d.y, U() * 0.16, u.dmg * 1.7); });
        once(u, 'end', 3500, () => { flash('200,255,190', 0.45); fx.shake(9, 420); sfx.boom?.(); all(u, 1.8, (z) => push(z, 0.1)); });
      },
      draw(u, now) { const a = inOut(u, this.dur, 300, 600); veil('120,220,120', 0.4 * a); const im = art('gp_all', 'fx_duo_mint_leaf'); const cx = BF.w / 2; const cy = BF.h * 0.38; const g = outE(cl(u.t / 500, 0, 1)); if (u.t < 1700) { const f = cl((1700 - u.t) / 400, 0, 1); softGlow(cx, cy, U() * 0.6, '255,235,130', 0.6 * f); if (art0('gp_all')) img(im, cx, cy, U() * 0.75 * g, { rot: Math.sin(now / 500) * 0.12, a: f }); else for (let i = 0; i < 4; i++) { const an = (i * TAU) / 4 + u.t / 900; img(im, cx + Math.cos(an) * U() * 0.2 * g, cy + Math.sin(an) * U() * 0.2 * g, U() * 0.36 * g, { rot: an, a: f }); } } drawFall(u, u.l, im, 400, { h: 0.9, dx: 0.15, spin: 0.006, glow: '255,230,110' }); },
    },
  };
}
