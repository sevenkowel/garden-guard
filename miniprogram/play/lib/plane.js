// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园飞行队（12-25 做，12-26 按用户说的重做）：手指拖着飞机走，自己会开火。关卡在 plane-lv.js，装备在 plane-fit.js（规则 gear.js，机库页 hangar.js）
//   一关：几队飞机 → 两段机关 → 补给 → Boss。Boss 有好几层血、会开护盾、会蓄大招；打亮圈伤害翻倍，还能打断大招；护盾打破了会晕一阵，也是双倍
import { W, FX } from './kit.js';
import { PLANES, GUNS, ALL, BOT_LV, cellOf } from './plane-fit.js';
import { outfit, giftAt } from './gear.js';
import { build, picsOf, LV } from './plane-lv.js'; import { GD, gdPic, gdSrc, tank as drawTank, popOf, slide } from './gd.js'; import { drawBoss as bossAct } from './boss-act.js';
const { min, max, abs, floor, hypot, sin, cos, atan2, PI, round, random } = Math;
const PLN = ['pl_wood', 'pl_kite', 'pl_kettle', 'pl_balloon', 'pl_teapot']; const KING = (i) => `${PLN[i]}_king`; const AW = (n) => `/sprites/awaken/${n}.webp`; const SKY = (k) => `/sprites/play/sky_${k}.webp`; const CELLS = 12;
// 0～4 五种飞机，5 小飞怪，6 铁墙，7 石头，8 水雷，9 运输机，10 地面炮车
const FOE = [{ hp: 2, v: 92, s: 56, p: 10, gun: 3600 }, { hp: 1.5, v: 190, s: 50, p: 20 }, { hp: 5, v: 62, s: 60, p: 30, gun: 1800 }, { hp: 8, v: 46, s: 64, p: 40, gun: 1900 }, { hp: 11, v: 50, s: 68, p: 60, gun: 1700 }, { hp: 1.5, v: 96, s: 46, p: 10 }, { hp: 46, v: 92, s: 50, p: 5, hard: 1 }, { hp: 3, v: 170, s: 52, p: 10 }, { hp: 2, v: 80, s: 44, p: 10 }, { hp: 20, v: 0, s: 92, p: 200 }, { hp: 7, v: 62, s: 56, p: 40, gun: 1700, ground: 1 }];
const BAR = ['#e2553a', '#f29a2e', '#e8c22e', '#5fae3a', '#2f9fd0', '#8a5fd0', '#d0509a'];
const ICON = { flame: 'fx_fire', tank: 'fx_shield_bubble', freeze: 'fx_frost', bolt: 'fx_mf_bolt', stars: 'fx_star_bolt' };
// 这一关用得到的新图：这里的几种小飞机、这关的机王、飞盘、运输机、炮车、箱子
const gdOf = (lv) => { const X = build(lv); const b = X.boss; const has = (k) => X.list.some((o) => o.k === k); return ['pl_item', ...X.g.foes.map((k) => PLN[k]), ...(b.ship ? ['pl_picnic'] : b.cell != null ? [KING(b.cell)] : []), ...(b.ride ? [KING(4)] : []), ...(has(9) ? [KING(2)] : []), ...(has(10) ? ['u', 'd', 'l'].map((v) => `tk_crate_${v}`) : [])].map(gdSrc); };
export const need = (lv, opt) => { const p = ALL[outfit('plane', lv, opt).fit.p]; return [...picsOf(lv), ...gdOf(lv), ...['focus_ring_v2', 'bn_boss', 'bn_boss_rage', 'bn_shield_break', 'fx_boulder', 'skill_cannon_ball', 'cskin_laser_shot', 'fx_sun_beam', 'fx_mf_gear_v2', 'fx_sky_bolt', 'fx_warn_ring', 'fx_explosion', 'fx_shield_bubble', 'fx_el_light_hit', 'fx_shockwave', 'fx_el_ice_hit', 'emo_dizzy', ...(ICON[p.skill] ? [ICON[p.skill]] : [])].map(FX), ...(p.bot ? [AW(`${p.bot.img}_a`), AW(`${p.bot.img}_b`)] : [])]; };

export function make(K, lv, opt = {}) {
  const { easy = false, best = 0 } = opt; const F = outfit('plane', lv, opt); const X = build(lv); const { L, list, boss: BD } = X; const has = (id) => F.own.has(id);
  const P = ALL[F.fit.p] || PLANES[0]; const G = ALL[F.fit.g] || GUNS[0]; const WG = ALL[F.fit.w] || null; const pl = F.lv(P.id);
  const mul = P.dmg * (1 + 0.06 * (pl - 1)) * (1 + 0.1 * (F.lv(G.id) - 1)); const wmul = WG ? 1 + 0.2 * (F.lv(WG.id) - 1) : 1; const canBot = pl >= BOT_LV;
  const top = P.hp + (easy ? 1 : 0) + (has('m0') ? 1 : 0) + (pl >= 4) + (pl >= 8); const HARD = (1 + L * 0.05) * (easy ? 0.8 : 1); const BV = (easy ? 0.84 : 1) * (lv < 3 ? 0.84 : 1) * (126 + L * 2.7); const den = min(1.3, 0.55 + L * 0.026); const some = (n) => max(2, round(n * den)); const tame = L < 13; // 前两个大 Boss：少打几轮，空隙留大一点 // den：前面的关 Boss 子弹稀一点
  const me = { x: W / 2, y: K.H - 170, lv: P.lv0 || 1, god: 1500, sh: has('m3') ? 15000 : 0, tilt: 0, bot: 0, tf: 0, tank: 0, dbl: 0 };
  let hp = top; let bombs = has('m2') ? 3 : 2; let en = 0; let shots = []; let bul = []; let foes = []; let items = []; let haz = []; let jobs = []; let score = 0; let parts = 0; let t = 0; let clock = 0; let fire = 0; let tick = 0; let drag = null; let B = null; let warn = 0; let endT = 0; let win = false; let kills = 0; let seen = 0; let frz = 0; let wind = null; let sky = 0; let off = 0; let flame = null; let charge = 0; let beamT = 0; let banner = null; let quiet = 0; const why = {};
  const wg = WG ? [-1, 1].map((s) => ({ s, x: me.x + s * 50, y: me.y + 20, cd: 0, rest: 0 })) : [];
  const later = (ms, f) => jobs.push({ ms, f }); const say = (i, w = 280, ms = 1500) => { banner = { i, w, t: 0, ms }; }; const beep = (n, gap = 90) => { if (t < quiet) return; quiet = t + gap; K.sfx[n]?.(); };
  const hazLive = (h) => h.t > h.warn; const safe = () => me.god > 0 || me.bot > 0 || me.tf > 0 || me.tank > 0 || endT > 0;

  // ---------- 挨打、打中、掉东西 ----------
  const hurt = (by) => {
    if (safe()) return; if (me.sh > 0) { me.sh = 0; me.god = 900; K.sfx.freeze(); K.fx({ i: FX('fx_shield_hit'), x: me.x, y: me.y, s: 90 }); return; }
    hp--; why[by] = (why[by] || 0) + 1; me.god = 1800; K.boom(me.x, me.y, 80); if (me.lv > 1) { me.lv--; items.push({ k: 2, x: me.x > W / 2 ? me.x - 90 : me.x + 90, y: me.y - 210 }); } if (hp <= 0) { endT = 800; win = false; }
  };
  const drop = (k, x, y) => items.push({ k, x: max(24, min(W - 24, x)), y });
  const kill = (f) => {
    if (f.dead) return; f.dead = 1; if (f.k === 6) { K.fx({ i: FX('fx_poof'), x: f.x, y: f.y, s: 60 }); return; } kills++; score += f.p; en = min(100, en + 2.2); K.fx({ i: FX('fx_explosion'), x: f.x, y: f.y, s: f.s * 1.3, T: 300 }); K.sfx.zombieDown();
    if (f.k === 8 && lv > 8) for (let a = 0; a < 6; a++) shoot(f.x, f.y, (a / 6) * 2 * PI, BV * 0.7);
    if (f.k === 9) { for (let i = 0; i < 6; i++) drop(7, f.x - 60 + i * 24, f.y + (i % 2) * 26); drop(hp < top ? 5 : 6, f.x, f.y + 40); return; }
    if (f.k >= 2 && f.k < 5 ? kills % 2 : kills % 6 === 0) drop(7, f.x, f.y);
    if (kills === 4 || kills === 13 || kills % 26 === 0) drop(2, f.x, f.y); else if (kills % 32 === 20) drop(3, f.x, f.y); else if (kills % 40 === 30) drop(6, f.x, f.y); else if (kills % 45 === 38) drop(hp < top ? 5 : 4, f.x, f.y);
  };
  const hitF = (f, d, slow) => { if (f.y < K.y0 - 30) return; f.hp -= d * (me.dbl > 0 ? 2 : 1); f.hurt = 70; f.acc = (f.acc || 0) + d * (me.dbl > 0 ? 2 : 1); if (f.hp > 0 && t - (f.np || -999) > 240) { K.num(String(round(f.acc * 100)), f.x + (random() - 0.5) * 24, f.y - f.s * 0.3, '#fff', 14); f.np = t; f.acc = 0; } if (slow) f.slow = slow; if (f.hp <= 0) kill(f); };
  const weakX = () => B.x + B.wk.at * B.w; const weakOn = () => B.ch || B.wk.on > 0;
  // Boss 挨打：x 是打在哪一竖条，half 这一下多宽。亮圈和晕着的时候翻倍
  const hitB = (d, x, half = 0) => {
    if (!B || B.dying || B.y < K.y0) return; d *= me.dbl > 0 ? 2 : 1; B.hurt = 60; if (B.sh > 0) { B.sh -= d; beep('clang', 260); if (B.sh <= 0) breakShield(); return; }
    let m = 1; const spot = weakOn() && abs(x - weakX()) < 27 + half; if (B.stun > 0) m = 2; if (spot) { m = max(m, 2 + (P.weak || 0) + (has('m4') ? 0.6 : 0)); if (B.ch) { B.ch.cut -= d; if (B.ch.cut <= 0) stopUlt(); } } d *= m; B.hp -= d; en = min(100, en + d * 0.05); B.acc += d; if (m > 1) B.big = 1;
  };
  const shoot = (x, y, a, v = BV, o) => { if (bul.length < 150) bul.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, ...o }); }; const aim = (x, y) => atan2(me.y - y, me.x - x);
  const clear = () => { for (const b of bul) if (!b.dead) { b.dead = 1; score++; } }; const blast = (x, y, r, d, but) => { for (const f of foes) if (f !== but && !f.dead && hypot(f.x - x, f.y - y) < r + f.s * 0.3) hitF(f, d); };

  // ---------- 主炮 ----------
  const fly = (g, n, x, y, d, wide = 1) => { // 一次开火：n 颗并排，张不张开看 fan
    for (let i = 0; i < n; i++) { const u = i - (n - 1) / 2; const a = -PI / 2 + ((g.fan || (n > 2 ? 2.2 : 0)) * u * PI) / 180; shots.push({ g, x: x + u * (g.gap || 8) * wide, y: y - 30 - (n > 2 ? (n - 1) / 2 - abs(u) : 0) * 6, vx: cos(a) * g.v, vy: sin(a) * g.v, d, r: g.r || 0, w: g.w * (wide > 1 ? 1.35 : 1), left: g.pierce || 1, hit: null, t: 0, a }); } };
  // 有弹弓的飞机：子弹看起来从弹弓口出来，飞 0.12 秒回到原来那条线（只是画的位置，打不打得中还照原来的）
  const ship = (o, i, x, y, w, more) => K.cell(o.art, i, 3, 1, x, y - w * (o.up || 0), w * (o.z || 1), more);
  let turn = 0; const fromGun = (from) => { const M = P.gun?.[min(2, me.lv - 1)]; if (!M) return; const l = shots.slice(from); const n = l.length; turn++; l.forEach((s, i) => { const m = M[n === 1 ? (M.length > 1 ? turn % M.length : 0) : n === 3 && i === 1 && M.length === 4 ? 1 + (turn % 2) : round((i * (M.length - 1)) / (n - 1))]; s.ox = me.x + m[0] - s.x; s.oy = me.y + m[1] - s.y; }); };
  const sx = (s) => s.x + (s.ox ? s.ox * max(0, 1 - s.t / 120) : 0); const sy = (s) => s.y + (s.oy ? s.oy * max(0, 1 - s.t / 120) : 0);
  const beam = (x, half, d, y = me.y) => { for (const f of foes) if (!f.dead && f.y < y && abs(f.x - x) < half + f.s * 0.34) hitF(f, d); if (B && B.y < y && abs(B.x - x) < half + B.w * 0.4) hitB(d, x, half); };
  const attack = (dt) => {
    if (endT || me.tf > 0) return; const p = me.lv - 1; const rate = P.rate;
    if (me.bot > 0) { const g = ALL[P.bot.g]; if ((fire -= dt) <= 0) { fire = g.cd * 0.72; fly(g, g.n4[3], me.x, me.y - 26, (g.d4 ? g.d4[3] : g.d) * mul * 1.5, 1.35); } if ((beamT -= dt) <= 0) { beamT = 260; for (const s of [-1, 1]) fly(ALL.g10, 1, me.x + s * 40, me.y, 2.7 * mul); } return; }
    if (G.pulse) { charge += dt; if (charge > G.pulse * rate) { charge = 0; me.ray = 260; beam(me.x, G.w4[p], G.d4[p] * mul); K.sfx.fire(); } if (me.ray > 0) me.ray -= dt; } else if ((fire -= dt) <= 0) { fire = G.cd * rate; const k = shots.length; fly(G, G.n4[p], me.x, me.y, (G.d4 ? G.d4[p] : G.d) * mul); fromGun(k); }
  };
  // ---------- 僚机 ----------
  const wings = (dt) => {
    const id = WG?.id; for (const w of wg) {
      if (id === 'w2') { const a = t / 420 + (w.s > 0 ? PI : 0); w.x = me.x + cos(a) * 58; w.y = me.y + sin(a) * 50; w.rest -= dt; if (w.rest <= 0) for (const b of bul) if (!b.dead && hypot(b.x - w.x, b.y - w.y) < 27) { b.dead = 1; w.rest = 1300 / wmul; beep('clang', 200); K.fx({ i: FX('fx_shield_hit'), x: w.x, y: w.y, s: 46, T: 200 }); break; } for (const f of foes) if (!f.dead && !f.ground && hypot(f.x - w.x, f.y - w.y) < f.s * 0.4 + 18) hitF(f, (dt / 1000) * 14 * wmul); continue; }
      const k = min(1, dt / 110); w.x += (me.x + w.s * 52 - w.x) * k; w.y += (me.y + 20 - w.y) * k; if (endT) continue; w.cd -= dt; if (w.cd > 0) continue;
      const g = (n, o) => ({ ...ALL[n], w: 24, fan: 0, gap: 0, ...o });
      if (id === 'w0') { w.cd = 300; fly(g('g0'), 1, w.x, w.y + 14, 1 * wmul); } else if (id === 'w1') { w.cd = 460; fly(g('g2', { pierce: 1 }), 1, w.x, w.y + 14, 1.5 * wmul); } else if (id === 'w3') { w.cd = 760; fly(g('g5'), 1, w.x, w.y + 14, 2.7 * wmul); } else if (id === 'w4') { w.cd = 340; fly(g('g10', { w: 32, len: 96, r: 4 }), 1, w.x, w.y + 14, 1.45 * wmul); } else if (id === 'w5') { w.cd = 520; fly(g('g4'), 1, w.x, w.y + 14, 1.3 * wmul); }
    }
    if (id === 'w5' && !endT) { me.love = (me.love || 0) + dt * wmul; if (me.love > 26000) { me.love = 0; if (hp < top) drop(5, me.x, me.y - 230); } }
  };
  // ---------- 绝招（每架飞机不一样）和变形 ----------
  const zap = (n) => { for (let i = 0; i < n; i++) later(i * 230, () => { const f = foes.filter((o) => !o.dead && o.y > K.y0)[floor(random() * 6)] || foes.find((o) => !o.dead && o.y > K.y0); const x = B && (!f || i % 2 === 0) ? weakX() : f ? f.x : 60 + random() * 280; const y = B && (!f || i % 2 === 0) ? B.y : f ? f.y : K.H * 0.4; K.fx({ i: FX('fx_sky_bolt'), x, y: y - 50, s: 170, T: 330, s0: 0.9, s1: 1.05 }); K.sfx.thunder(); K.shake(4); if (B && abs(B.x - x) < 90) hitB(11 * mul, x); blast(x, y, 80, 9 * mul); }); };
  const bang = () => {
    if (bombs <= 0 || endT || me.tf > 0) return; bombs--; const s = P.skill; K.shake(8); clear();
    if (s === 'bang') { K.boom(W / 2, K.H * 0.4, 360); foes.forEach((f) => hitF(f, 14 * mul)); if (B) hitB(60 * mul, weakX()); } else if (s === 'flame') { flame = { y: me.y, hit: false }; K.sfx.fire(); } else if (s === 'tank') { me.tank = 6000; K.sfx.levelup(); } else if (s === 'freeze') { frz = 4000; K.sfx.freeze(); K.fx({ i: FX('fx_frost'), x: W / 2, y: K.H * 0.4, s: 420, T: 700 }); foes.forEach((f) => hitF(f, 5 * mul)); if (B) hitB(34 * mul, weakX()); } else if (s === 'bolt') zap(6); else if (s === 'stars') for (let i = 0; i < 46; i++) later(i * 62, () => shots.push({ g: ALL.g4, x: 14 + random() * 372, y: K.H + 20, vx: 0, vy: -760, d: 2.6 * mul, r: 6, w: 38, left: 3, hit: null, t: 0, a: -PI / 2 }));
  };
  const morph = () => { if (!canBot || en < 100 || me.bot > 0 || me.tf > 0 || endT) return; en = 0; me.tf = 1000; clear(); K.sfx.levelup(); K.shake(10); K.stop(60); K.num('变形！', me.x, me.y - 90, '#ffe27a', 34); };

  // ---------- Boss ----------
  const PAT = {
    aim: [1500, 500, (i) => { const n = tame ? 2 + B.ph : 3 + B.ph * 2; for (let j = 0; j < n; j++) shoot(B.x, B.y + 40, aim(B.x, B.y + 40) + (j - (n - 1) / 2) * 0.2); void i; }],
    fan: [1600, 800, (i) => { const n = some(8); for (let j = 0; j < n; j++) shoot(B.x, B.y + 40, PI / 2 + (j - (n - 1) / 2 + (i % 2) * 0.5) * (2 / n)); }],
    rain: [2000, tame ? 660 : 500, (i) => { const n = tame ? 4 : some(6); for (let j = 0; j < n; j++) shoot(28 + (j * 345) / (n - 1) + (floor(i / 2) % 2) * (172 / (n - 1)), B.y + 10, PI / 2, BV * 0.95); }],
    ring: [1800, 900, (i) => { const n = some(16 + B.ph * 2); for (let j = 0; j < n; j++) shoot(B.x, B.y + 20, ((j + (i % 2) * 0.5) / n) * 2 * PI, BV * 0.85); }],
    spiral: [2500, 125 / den, (i) => { for (const s of [0, PI]) shoot(B.x, B.y + 20, i * 0.36 + s, BV * 0.85); }],
    snipe: [1700, 425, () => shoot(B.x, B.y + 50, aim(B.x, B.y + 50), BV * 1.75, { k: 1 })],
    drop: [2000, tame ? 560 : 400, () => bul.push({ x: 30 + random() * 340, y: B.y, vx: 0, vy: BV * 0.8, big: 1 })],
    flower: [2200, 440, (i) => { const n = some(9); for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI + i * 0.22; shoot(B.x, B.y + 20, a, BV * (j % 2 ? 0.95 : 0.7)); } }],
    adds: [900, 950, () => { for (let j = 0; j < 5; j++) later(j * 230, () => spawn({ k: 5, x: 200, mv: 'snake', p: B?.x > 200 ? 1 : -1 })); }],
  };
  const col = (x, w, warnMs, live, o) => haz.push({ x, w, warn: warnMs, live, t: 0, ...o }); const rock = (x, y, r = 48) => haz.push({ x, y, r, warn: 1050, live: 260, t: 0 });
  const ULT = {
    beam: ['毁灭光柱', 5000, () => { for (let i = 0; i < 3; i++) later(i * 1650, () => { const a = floor(random() * 5); const b = (a + 1 + floor(random() * 4)) % 5; for (let c = 0; c < 5; c++) if (c !== a && (B?.ph > 1 || c !== b)) col(40 + c * 80, 76, 1050, 560); }); }],
    rocks: ['天降巨石', 5200, () => { for (let i = 0; i < 16; i++) later(i * 270, () => (i % 3 ? rock(30 + random() * 340, K.y0 + 260 + random() * (K.H - K.y0 - 330)) : rock(me.x, me.y))); }],
    bolt: ['雷电横扫', 5400, () => { for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) later(r * 2500 + c * 330, () => col(33 + (r ? 5 - c : c) * 67, 66, 720, 240, { bolt: 1 })); }],
    wave: ['子弹大浪', 5600, () => { let g = 60 + random() * 280; for (let i = 0; i < 5; i++) later(i * 1080, () => { if (!B) return; g = max(60, min(340, g + (random() < 0.5 ? -1 : 1) * (50 + random() * 60))); for (let x = 12; x < W; x += 29) if (abs(x - g) > 72 - L * 0.5) bul.push({ x, y: K.y0 + 60, vx: 0, vy: BV * 0.95 }); }); }],
    dash: ['疯狂冲撞', 5400, () => { for (let i = 0; i < 3; i++) later(i * 1750, () => { if (B) { B.dash = { x: me.x, t: 0 }; col(me.x, B.w * 0.72, 900, 10, { soft: 1 }); } }); }],
    spin: ['旋转弹幕', 4400, () => { const n = L > 12 ? 3 : 2; for (let i = 0; i < 40; i++) later(i * 98, () => { if (B) for (let s = 0; s < n; s++) shoot(B.x, B.y + 20, i * 0.21 * (i > 20 ? -1 : 1) + (s * 2 * PI) / n, BV * 0.8); }); }],
    storm: ['狂风暴雨', 5400, () => { wind = { v: random() < 0.5 ? 1 : -1, ms: 5200 }; for (let i = 0; i < some(30); i++) later((i * 165) / den, () => bul.push({ x: 10 + random() * 380, y: K.y0 + 20, vx: (wind?.v || 0) * 40, vy: BV * 1.35, k: 1 })); }],
    adds2: ['全军出击', 4200, () => { for (let i = 0; i < 9; i++) later(i * 330, () => spawn({ k: [0, 1, 2][i % 3], x: 50 + ((i * 137) % 300) })); }],
  };
  const enter = () => { const f = BD.final; const h = round((f ? 1250 + 118 * L + 4 * L * L : 1350 + 72 * L + 4.3 * L * L) * (1 + max(0, L - 34) * 0.025) * (easy ? 0.7 : 1)); B = { d: BD, x: W / 2, y: K.y0 - 130, w: (f ? 226 : BD.imgs.length ? 170 : 190) * max(0.8, min(1, (K.H - K.y0) / 640)), hp: h, max: h, show: h, n: f ? 12 : 8, t: 0, ph: 0, hurt: 0, acc: 0, big: 0, pop: 0, rest: 700, pat: null, i: 0, q: 0, sh: 0, shMax: 1, stun: 0, wk: { at: 0, on: 0, off: 3500 }, ch: null, ult: 0, un: 0, next: 9000, dash: null }; K.say(f ? `${X.g.n}的头目：${BD.n}` : `精英：${BD.n}`, 1900); K.sfx.roar(); if (f && X.g.sky[1] !== X.g.sky[0]) sky = 0.001; };
  const stun = (ms) => { B.stun = ms; B.ch = null; B.pat = null; B.ult = 0; B.dash = null; jobs = []; haz = haz.filter(hazLive); clear(); };
  const stopUlt = () => { stun(3600); K.sfx.crit(); K.shake(10); K.num('打断了！双倍伤害', B.x, B.y + 90, '#ffe27a', 24); B.next = 13000; score += 200; };
  const breakShield = () => { B.sh = 0; stun(4200); say('bn_shield_break', 300); K.sfx.thunder(); K.shake(12); K.fx({ i: FX('fx_shockwave'), x: B.x, y: B.y, s: 260, T: 420 }); };
  const phases = () => (BD.final ? [0.66, 0.33] : [0.5]);
  const boss = (dt) => {
    B.t += dt; B.hurt -= dt; B.show += (max(0, B.hp) - B.show) * min(1, dt / 420); if (B.dying) { B.dying -= dt; if (floor(B.dying / 170) !== floor((B.dying + dt) / 170)) K.boom(B.x - 80 + random() * 160, B.y - 60 + random() * 120, 100); if (B.dying <= 0) { const n = (BD.final ? 10 : 5) + floor(lv / 10); for (let i = 0; i < n; i++) drop(7, B.x - 90 + random() * 180, B.y - 30 + random() * 60); score += 500; B = null; win = true; endT = 2300; } return; }
    if ((B.pop -= dt) <= 0 && B.acc >= 0.5) { K.num(String(round(B.acc * 100)), B.x + (random() - 0.5) * 90, B.y + 30 + random() * 40, B.big ? '#ffd23a' : '#fff', B.big ? 26 : 17); if (B.big) beep('crit', 420); B.pop = 260; B.acc = 0; B.big = 0; }
    if (B.hp <= 0) { B.dying = 1500; bul = []; haz = []; jobs = []; wind = null; foes.forEach(kill); K.stop(120); K.sfx.boom(); K.shake(14); return; }
    const home = K.y0 + 66 + B.w * 0.42; if (B.t < 1800) { B.y += (home - B.y) * min(1, dt / 380); return; }
    const ps = phases(); if (B.ph < ps.length && B.hp < B.max * ps[B.ph]) { B.ph++; const last = B.ph === ps.length; clear(); if (hp < top) drop(5, 60 + random() * 280, K.y0 + 220); K.sfx.roar(); B.stun = 0; B.pat = null; B.next = 1200; if (BD.final || lv > 15) { B.sh = B.shMax = B.max * (BD.final ? 0.085 : 0.06); K.say('开护盾了，快打破它', 1700); } if (last) say('bn_boss_rage', 280); }
    const w = B.wk; if (w.on > 0) { w.on -= dt; if (w.on <= 0) w.off = 4200; } else if (!B.ch && (w.off -= dt) <= 0) { w.on = 5200; w.at = [-0.27, 0, 0.27][floor(random() * 3)]; }
    if (B.dash) { const D = B.dash; D.t += dt; if (D.t < 900) { B.x += (D.x - B.x) * min(1, dt / 160); B.y += (home - 34 - B.y) * min(1, dt / 200); } else if (D.t < 1330) B.y += (K.H - 60 - B.y) * min(1, dt / 130); else { B.y += (home - B.y) * min(1, dt / 170); if (D.t > 1720) B.dash = null; } } else { B.y += (home + sin(B.t / 900) * 8 - B.y) * min(1, dt / 300); const amp = W / 2 - B.w * 0.45 - 4; if (B.stun <= 0 && !B.ch) B.x += (W / 2 + sin(B.t / (B.ph ? 1350 : 1700)) * amp - B.x) * min(1, dt / 500); }
    if (B.stun > 0) { B.stun -= dt; return; }
    if (B.ch) { B.ch.t -= dt; if (B.ch.t <= 0) { const u = ULT[B.ch.k]; B.ch = null; B.ult = u[1]; u[2](); K.sfx.roar(); K.shake(8); } return; }
    if (B.ult > 0) { B.ult -= dt; return; }
    if ((B.next -= dt) <= 0 && !B.pat) { const k = B.d.ult[B.un++ % B.d.ult.length]; B.ch = { k, t: 2300, all: 2300, cut: B.max * 0.02 }; B.next = max(8000, (BD.final ? 15500 : 15000) - L * 170 - B.ph * 1500); w.at = [-0.27, 0, 0.27][floor(random() * 3)]; K.say(`${ULT[k][0]}！打亮圈能打断`, 2200); K.sfx.alarm(); return; }
    if (!B.pat) { if ((B.rest -= dt) <= 0) { { const k = B.d.pat[B.i++ % B.d.pat.length]; B.pat = [...PAT[k], k]; } B.q = 0; B.pt = 0; B.k = 0; } return; }
    B.pt += dt; if ((B.q -= dt) <= 0) { B.q = B.pat[1] * (B.ph ? 0.85 : 1); B.pat[2](B.k++); if (L > 17 && B.k % 2) for (const a of [-0.14, 0.14]) shoot(B.x, B.y + 40, aim(B.x, B.y + 40) + a, BV * 1.15); B.act = 260; } if (B.pt > B.pat[0]) { B.pat = null; B.rest = max(300, 1550 - L * 42 - B.ph * 180) * (easy ? 1.35 : 1); }
  };

  // ---------- 一架一架怎么飞 ----------
  const spawn = (s) => { const k = s.k; const f = FOE[k]; seen++; foes.push({ ...f, k, x: s.x, x0: s.x, y: s.y ? K.y0 + s.y : K.y0 - 44, mv: s.mv, p: f.p, dir: s.p || 1, hp: (k === 6 && s.p ? 3 : f.hp) * (k === 6 ? 1 : HARD), weak: k === 6 && s.p, t: 0, d: 0, g: (f.gun || 0) * (0.35 + random() * 0.4), hurt: 0, slow: 0, rot: 0, v: k === 7 ? 130 + random() * 90 : f.v, s: k === 7 ? 42 + random() * 24 : f.s }); };
  const move = (f, dt) => {
    if (f.slow > 0) { f.slow -= dt; dt *= 0.5; } const q = dt / 1000; f.t += dt; const v = f.v; const mid = K.y0 + (K.H - K.y0) * 0.36;
    if (f.mv === 'cross') { f.x += f.dir * (f.k === 9 ? 62 : 125) * q; f.y += (f.k === 9 ? 8 : 24) * q; if ((f.dir > 0 && f.x > W + 60) || (f.dir < 0 && f.x < -60)) f.dead = 2; } else if (f.mv === 'snake') { f.y += max(90, v * 1.1) * q; f.x = 200 + sin(f.t / 640) * 140 * f.dir; } else if (f.mv === 'uturn') { f.d += 175 * q; const D = mid - K.y0 + 60; const r = 62; if (f.d < D) f.y = K.y0 - 44 + f.d; else if (f.d < D + PI * r) { const a = (f.d - D) / r; f.x = f.x0 + f.dir * r * (1 - cos(a)); f.y = K.y0 - 44 + D + sin(a) * r; } else { f.x = f.x0 + f.dir * r * 2; f.y = K.y0 - 44 + D - (f.d - D - PI * r); if (f.y < K.y0 - 50) f.dead = 2; } }
    else if (f.mv === 'loop') { f.d += 175 * q; const D = 190; const r = 66; if (f.d < D) f.y = K.y0 - 44 + f.d; else if (f.d < D + 2 * PI * r) { const a = (f.d - D) / r; f.x = f.x0 + f.dir * r * (1 - cos(a)); f.y = K.y0 - 44 + D + sin(a) * r; } else f.y = K.y0 - 44 + D + (f.d - D - 2 * PI * r); } else if (f.mv === 'hover') { const y = K.y0 + 96 + (f.dir ? 0 : 74); if (f.t < 6500) { f.y += (y - f.y) * min(1, dt / 420); f.x = f.x0 + sin(f.t / 900) * 34; } else f.y += 170 * q; }
    else { f.y += v * q * (f.k === 1 ? 1 + f.t / 1400 : 1); if (f.k === 1 && f.t > 300) f.x += max(-90, min(90, me.x - f.x)) * q; else if (f.k === 3) f.x = f.x0 + sin(f.t / 700) * 50; else if (f.k === 4) { f.x = W / 2 + sin(f.t / 1000 + f.x0) * 140; if (f.y > K.y0 + 190 && f.t < 9000) f.y -= v * q * 0.85; } else if (f.k === 7) f.rot += q * (f.dir > 0 ? 1.4 : -1.4); }
    if (f.gun && f.y > K.y0 + 10 && f.y < me.y - 130 && (f.g -= dt) <= 0) { f.g = f.gun * (easy ? 1.5 : 1) * (1 - min(0.3, L * 0.008)); if (f.k === 0) { if (lv > 4) shoot(f.x, f.y + 20, aim(f.x, f.y), BV * 0.9); } else if (f.k === 3) bul.push({ x: f.x, y: f.y + 24, vx: 0, vy: BV * 0.85, big: 1 }); else if (f.k === 4) for (const a of [-0.3, 0, 0.3]) shoot(f.x, f.y + 20, aim(f.x, f.y) + a, BV); else { f.gt = K.T; shoot(f.x, f.y + (f.ground ? 0 : 20), aim(f.x, f.y), BV); } }
    if (f.y > K.H + 44) f.dead = 2;
  };
  const begin = () => { warn = 2100; K.sfx.alarm(); say('bn_boss', 290, 2000); };
  const moveMe = (dx, dy) => { const wide = me.bot > 0 ? 44 : 24; me.x = min(W - wide, max(wide, me.x + dx)); me.y = min(K.y1 - 40, max(K.y0 + 100, me.y + dy)); };

  if (X.end && X.g.sky[1]) K.img(SKY(X.g.sky[1])); if (lv < LV) picsOf(lv + 1).forEach((s) => K.img(s)); // 下一关的图先下着
  return {
    now: () => score, dbg: { me, X, get foes() { return foes; }, get bul() { return bul; }, get haz() { return haz; }, get B() { return B; }, get hp() { return hp; }, set hp(v) { hp = v; }, get en() { return en; }, set en(v) { en = v; }, get items() { return items; }, why, get parts() { return parts; }, get shots() { return shots; }, get list() { return list; }, get clock() { return clock; }, get warn() { return warn; }, get bombs() { return bombs; }, set bombs(v) { bombs = v; }, top, bang, morph, weakX, weakOn, hitB, spawn, PAT, ULT, skip() { list.length = 0; foes = []; bul = []; } },
    step(dt) {
      dt = min(dt, 50); t += dt; const q = dt / 1000; for (const k of ['god', 'sh', 'bot', 'tank', 'dbl']) if (me[k] > 0) { me[k] -= dt; if (k === 'bot' && me.bot <= 0) { me.god = 1600; K.fx({ i: FX('fx_poof'), x: me.x, y: me.y, s: 150 }); } }
      if (me.tf > 0 && (me.tf -= dt) <= 0) { me.bot = 9000 + (pl - BOT_LV) * 700; K.fx({ i: FX('fx_shockwave'), x: me.x, y: me.y, s: 240, T: 400 }); K.sfx.slam(); K.say(P.bot.n, 1300); } if (canBot && !me.bot) en = min(100, en + q * 1.1);
      const [jx, jy] = K.joy; if (jx || jy) moveMe(jx * 300 * q, jy * 300 * q); if (wind) { if (!safe()) moveMe(wind.v * 62 * q, 0); if ((wind.ms -= dt) <= 0) wind = null; } me.tilt *= 0.86; off += dt * (B ? 0.11 : 0.065); if (sky && sky < 1) sky = min(1, sky + dt / 1600);
      attack(dt); wings(dt); const fd = frz > 0 ? 0 : dt; if (frz > 0) frz -= dt;
      if (fd) { const run = jobs; jobs = []; for (const j of run) { j.ms -= fd; if (j.ms <= 0) j.f(); else jobs.push(j); } }
      // 出场
      if (!B && !warn && !endT) { clock += fd; while (list.length && list[0].t < clock) { const s = list.shift(); if (s.say) K.say(s.say, 1700); else if (s.gift) { drop(2, 130, K.y0); drop(hp < top ? 5 : 3, 200, K.y0 - 30); drop(6, 270, K.y0); K.say('补给来了，准备打 Boss', 1800); } else if (s.wind) wind = { v: s.wind, ms: s.ms }; else if (s.bolt != null) col(40 + s.bolt * 80, 74, 1000, 300, { bolt: 1 }); else spawn(s); } if (!list.length && clock > X.bossAt && (!foes.some((f) => f.k !== 10) || clock > X.bossAt + 5000)) begin(); }
      if (warn && (warn -= dt) <= 0) { warn = 0; enter(); }
      // 敌机
      for (const f of foes) { f.hurt -= dt; if (fd) move(f, fd); if (f.dead || f.ground) continue; const r = f.k === 6 ? 24 : f.s * 0.34; if (hypot(f.x - me.x, f.y - me.y) < r + (me.bot > 0 ? 46 : 13 * P.body)) { if (me.bot > 0 || me.tank > 0) hitF(f, 40); else { hurt(`怪${f.k}`); if (f.k !== 6) hitF(f, 6); } } }
      // 我的子弹
      for (const s of shots) {
        const g = s.g; s.t += dt; if (g.home) { let to = null; let bd = 420; for (const f of foes) { if (f.dead || f.y < K.y0 || f.k === 6) continue; const d = hypot(f.x - s.x, f.y - s.y); if (d < bd) { bd = d; to = f; } } if (B && B.y > K.y0) { const d = hypot(B.x - s.x, B.y - s.y); if (d < bd + 60) to = { x: weakOn() ? weakX() : B.x, y: B.y }; } if (to) { const want = atan2(to.y - s.y, to.x - s.x); const df = atan2(sin(want - s.a), cos(want - s.a)); s.a += max(-3.6 * q, min(3.6 * q, df)); s.vx = cos(s.a) * g.v; s.vy = sin(s.a) * g.v; } }
        if (g.back && s.t > 640 && !s.ret) { s.ret = 1; s.hit = null; s.bs = 0; } if (s.ret) { const a = atan2(me.y - s.y, me.x - s.x); s.vx = cos(a) * g.v; s.vy = sin(a) * g.v; if (hypot(me.x - s.x, me.y - s.y) < 30) s.dead = 1; } if (g.grow) { s.r = min(40, s.r + 36 * q); s.w = min(104, s.w + 90 * q); }
        s.x += s.vx * q; s.y += s.vy * q; if (s.y < K.y0 - 20 && !g.back) s.dead = 1; else if (s.y < K.y0 - 260 || s.x < -40 || s.x > W + 40 || s.y > K.H + 60) s.dead = 1; if (s.dead) continue;
        for (const f of foes) { if (f.dead || s.hit?.includes(f)) continue; const r = f.s * 0.42 + s.r; if (abs(s.x - f.x) > r || abs(s.y - f.y) > r + (g.len || 0) / 2) continue; hitF(f, s.d, g.slow); if (g.len) beep('hit', 200); if (g.hit) K.fx({ i: FX(g.hit), x: s.x, y: s.y - 6, s: g.splash ? 62 : 36, T: 180 }); if (g.splash) blast(s.x, s.y, g.splash, s.d * 0.6, f); if (g.chain) { const n = foes.find((o) => o !== f && !o.dead && hypot(o.x - f.x, o.y - f.y) < g.chain); if (n) { hitF(n, s.d * 0.8); K.fx({ i: FX('fx_el_electric_hit'), x: n.x, y: n.y, s: 44, T: 200 }); } } if (g.split && !s.kid) for (const a of [-0.5, 0, 0.5]) jobs.push({ ms: 0, f: () => shots.push({ g, kid: 1, x: s.x, y: s.y - 20, vx: sin(a) * 420, vy: -cos(a) * 420, d: s.d * 0.45, r: 0, w: 22, left: 1, hit: [f], t: 0, a: a - PI / 2 }) }); if (f.k === 6 && !f.weak) { s.dead = 1; break; } if (--s.left <= 0) { s.dead = 1; break; } (s.hit ||= []).push(f); }
        if (B && !s.dead && !s.bs && abs(s.x - B.x) < B.w * 0.4 + s.r && abs(s.y - B.y) < B.w * 0.34 + 8) { hitB(s.d, s.x, min(8, s.r)); if (g.len) beep('hit', 200); if (random() < 0.4) K.fx({ i: FX(g.hit || 'fx_hit'), x: s.x, y: s.y - 6, s: g.splash ? 50 : 30, T: 150 }); if (g.back) s.bs = 1; else s.dead = 1; }
      }
      if (flame) { flame.y -= 560 * q; for (const f of foes) if (!f.dead && !f.fl && abs(f.y - flame.y) < 60) { f.fl = 1; hitF(f, 22 * mul); } if (B && !flame.hit && flame.y < B.y + 40) { flame.hit = true; hitB(72 * mul, weakX()); K.shake(8); } for (const b of bul) if (abs(b.y - flame.y) < 50) b.dead = 1; if (flame.y < K.y0 - 60) flame = null; }
      // 敌人的子弹、机关、箱子
      const body = 11 * P.body; for (const b of bul) { b.x += (b.vx * fd) / 1000; b.y += (b.vy * fd) / 1000; if (b.y > K.H + 20 || b.y < K.y0 - 60 || b.x < -20 || b.x > W + 20) b.dead = 1; else if (!b.dead) { const d = hypot(b.x - me.x, b.y - me.y); if (me.bot > 0 ? d < 76 : me.tank > 0 && d < 46) b.dead = 1; else if (d < body + (b.big ? 9 : b.k ? 2 : 4)) { b.dead = 1; hurt(b.by || '子弹'); } } }
      for (const h of haz) { const was = hazLive(h); h.t += fd; if (h.soft) continue; if (!was && hazLive(h)) { if (h.r) { K.boom(h.x, h.y, h.r * 2.2); } else { if (h.bolt) K.sfx.thunder(); else beep('fire', 200); K.shake(4); } } if (hazLive(h) && (h.r ? hypot(h.x - me.x, h.y - me.y) < h.r + 4 : abs(h.x - me.x) < h.w / 2 + 2)) hurt('机关'); } haz = haz.filter((h) => h.t < h.warn + h.live);
      const pull = has('m1') ? 230 : win ? 900 : 62; for (const i of items) { const d = hypot(i.x - me.x, i.y - me.y); if (d < pull || win) { i.x += ((me.x - i.x) / max(1, d)) * 420 * q; i.y += ((me.y - i.y) / max(1, d)) * 420 * q; } else { i.y += 88 * q; i.x += (i.x < 40 ? 1 : i.x > W - 40 ? -1 : 0) * 40 * q; } if (d < 40) take(i); else if (i.y > K.H + 30) i.dead = 1; }
      if (B) { if (fd || B.dying) boss(B.dying ? dt : fd); if (B && !B.dying && hypot(B.x - me.x, (B.y - me.y) * 1.05) < B.w * 0.36 + 10) hurt('撞Boss'); }
      const live = (l) => (l.some((o) => o.dead) ? l.filter((o) => !o.dead) : l); if (B) { const by = B.ult > 0 ? '大招' : B.pat?.[3] || 'Boss'; for (const b of bul) b.by ||= by; } foes = live(foes); shots = live(shots); bul = live(bul); items = live(items); if (banner && (banner.t += dt) > banner.ms) banner = null;
      if (endT && (endT -= dt) <= 0) { const g = win ? giftAt('plane', lv, best, opt.fit) : null; K.end({ win, score, parts, title: g ? `新主炮：${g.n}` : '', art: g ? (x, y) => K.cell('plane_shot', cellOf(g), CELLS, 1, x, y, 96) : null, text: win ? (g ? `${g.say}，已经换上了` : `打下 ${kills} 架，捡到 ${parts} 个零件`) : parts ? `捡到的 ${parts} 个零件还在，去机库升级再来` : '看准空隙慢慢挪，按钮能放绝招' }); }
    },
    draw() {
      K.noteY = B ? K.y1 - K.y0 - 58 : 44; const { ctx } = K; const bg = (k, a) => { const i = K.img(SKY(k)); if (!K.ok(SKY(k))) return; const h = (W * i.height) / i.width; ctx.globalAlpha = a; for (let y = (off % h) - h; y < K.H; y += h) ctx.drawImage(i, 0, y, W, h + 0.7); ctx.globalAlpha = 1; }; ctx.fillStyle = '#7f9a58'; ctx.fillRect(0, 0, W, K.H); if (sky < 1) bg(X.g.sky[0], 1); if (sky) bg(X.g.sky[1], sky);
      for (const h of haz) { const on = hazLive(h); const u = min(1, h.t / h.warn); if (h.r) { if (!on) { K.pic(FX('fx_warn_ring'), h.x, h.y, h.r * 2.1, { sy: 1.9, a: 0.5 + 0.5 * u }); K.pic(FX('fx_boulder'), h.x + (1 - u) * 60, h.y - (1 - u) * 520, h.r * (1.2 + u * 0.5), { rot: u * 5 }); } continue; } if (!on) { ctx.fillStyle = `rgba(255,60,40,${0.14 + 0.16 * (floor(h.t / 120) % 2)})`; ctx.fillRect(h.x - h.w / 2, K.y0, h.w, K.H); ctx.fillStyle = 'rgba(255,240,220,.85)'; ctx.fillRect(h.x - h.w / 2, K.y0, 2, K.H); ctx.fillRect(h.x + h.w / 2 - 2, K.y0, 2, K.H); } else if (h.bolt) K.pic(FX('fx_sky_bolt'), h.x, K.y0 + (K.H - K.y0) / 2, h.w * 1.9, { h: K.H - K.y0 + 40, flip: floor(h.t / 70) % 2 }); else if (!h.soft) K.pic(FX('fx_sun_beam'), h.x, K.y0 + (K.H - K.y0) / 2, h.w * 1.25, { h: (K.H - K.y0) * 1.16 }); }
      const foe = (f) => { const a = f.hurt > 0 ? 1.08 : 1; const w = f.s * 1.15 * a; if (f.ground && f.x0 < 200) { const e = atan2(me.y - f.y, me.x - f.x); const d = [1, 2, 3, 0][((round(e / (PI / 2)) % 4) + 4) % 4]; if (f.dd !== d) { f.dd = d; f.dt = K.T; } if (drawTank(K, 'tk_crate', f.x, f.y, f.s / 172, { d, w: f.t * 0.03, turned: K.T - f.dt, ago: f.gt != null ? K.T - f.gt : 9999, t: K.T })) return; } if (f.ground) K.pic(K.src(f.x0 < 200 ? 'e1' : 'e3'), f.x, f.y, f.s, { rot: atan2(me.y - f.y, me.x - f.x) + PI / 2 }); else { if (f.k !== 6) K.shadow(f.x + 14, f.y + f.s * 0.72, f.s * 0.3, 0.16); const v = f.k < 5 ? slide(f, f.x, K.T) : 0; if (f.k < 5) { const n = PLN[f.k]; const i = v > 46 ? 1 : v < -46 ? 2 : 0; const [sx, sy] = popOf(f, i, K.T, 0.04); if (gdPic(K, n, i, f.x, f.y, w / GD[n][1], { sx, sy, r: max(-7, min(7, v * 0.03)) })) return f.slow > 0 && K.pic(FX('fx_frost'), f.x, f.y, f.s * 0.6, { a: 0.8 }); } if (f.k < 5) K.cell('plane_foe', f.k, 3, 2, f.x, f.y, w); else if (f.k === 5) K.pic(X.g.fly[0], f.x, f.y, w, { rot: sin(f.t / 160) * 0.08 }); else if (f.k === 6) K.cell('bomb_block', f.weak ? 1 : 0, 2, 1, f.x, f.y, 51); else if (f.k === 7) K.pic(FX('fx_boulder'), f.x, f.y, w * 1.15, { rot: f.rot }); else if (f.k === 8) K.pic(FX('skill_cannon_ball'), f.x, f.y + sin(f.t / 260) * 3, w); else gdPic(K, KING(2), f.hp < FOE[9].hp * HARD * 0.3 ? 1 : 0, f.x, f.y, (104 * a) / GD[KING(2)][1]) || K.cell('plane_elite', 2, 5, 1, f.x, f.y, 104 * a); } if (f.slow > 0) K.pic(FX('fx_frost'), f.x, f.y, f.s * 0.6, { a: 0.8 }); if (f.k === 9) { K.rr(f.x - 30, f.y - 62, 60, 7, 3.5); ctx.fillStyle = '#4a2c10'; ctx.fill(); K.rr(f.x - 29, f.y - 61, max(4, 58 * (f.hp / (FOE[9].hp * HARD))), 5, 2.5); ctx.fillStyle = '#6cbf3a'; ctx.fill(); } };
      foes.forEach((f) => f.ground && foe(f)); foes.forEach((f) => !f.ground && foe(f)); if (B) drawBoss(); const p = me.lv - 1;
      if (hp > 0 && !endT && me.tf <= 0) { if (me.bot > 0) void 0; else if (G.pulse) { if (me.ray > 0) K.pic(FX('fx_sun_beam'), me.x, (me.y + K.y0) / 2 - 30, G.w4[p] * 3.1, { h: (me.y - K.y0) * 1.06, a: min(1, me.ray / 120) }); else K.pic(FX('fx_el_light_hit'), me.x, me.y - 44, 16 + 44 * (charge / G.pulse), { rot: t / 200 }); } }
      for (const s of shots) if (s.g.len) K.pic(FX('cskin_laser_shot'), sx(s), sy(s), s.g.len, { rot: s.a, h: s.w }); else K.cell('plane_shot', cellOf(s.g), CELLS, 1, sx(s), sy(s), s.w * 1.25, { a: 0.86, rot: s.g.back ? s.t / 60 : s.a + PI / 2 }); if (flame) K.pic(AW('ult_dragon'), W / 2, flame.y, 470);
      for (const o of items) { const y = o.y + sin(K.T / 200) * 3; if (o.k < 6 && gdPic(K, 'pl_item', o.k, o.x, y, 0.31)) void 0; else if (o.k < 5) K.cell('plane_item', o.k, 5, 1, o.x, y, 50); else if (o.k === 5) K.cell('brick_item', 3, 4, 1, o.x, y, 42); else if (o.k === 6) { K.pic(K.src('p_fire'), o.x, y, 44); K.tx('×2', o.x + 15, y + 15, 17, '#fff', 'center', { line: '#b23a10', lw: 5 }); } else K.pic(FX('fx_mf_gear_v2'), o.x, y, 36, { rot: K.T / 900 }); }
      drawMe(); for (const b of bul) K.cell('plane_ball', b.k ? 1 : 0, 2, 1, b.x, b.y, b.big ? 44 : b.k ? 30 : 27, b.k ? { rot: atan2(b.vy, b.vx) - PI / 2 } : { sx: 1 + 0.07 * sin(K.T / 90) });
      if (wind) for (let i = 0; i < 9; i++) { const x = (((K.T * 0.42 * wind.v + i * 97) % 520) + 520) % 520 - 60; ctx.fillStyle = 'rgba(255,255,255,.5)'; K.rr(x, K.y0 + 70 + i * 74, 54 + (i % 3) * 20, 3, 1.5); ctx.fill(); }
      if (frz > 0) for (const [x, y] of [[40, 0.24], [350, 0.38], [70, 0.62], [330, 0.76]]) K.pic(FX('fx_frost'), x, K.H * y, 60, { a: 0.55, rot: K.T / 2400 });
      hud(); if (banner) { const u = min(1, banner.t / 160); K.pic(FX(banner.i), W / 2, K.H * 0.4, banner.w * (1.5 - 0.5 * u), { a: min(1, (banner.ms - banner.t) / 250) }); } if (t < 2800) { K.pill(W / 2 - 130, me.y + 52, 260, 34, 'rgba(255,250,236,.95)'); K.tx(lv < 3 ? '按住拖着飞，会自己开火' : `${X.name}　Boss：${BD.n}`, W / 2, me.y + 69, 16, '#7a4416'); }
    },
    down(x, y, id) { drag = { id, x, y }; }, move(x, y, id) { if (!drag || drag.id !== id) return; const dx = x - drag.x; moveMe(dx * 1.15, (y - drag.y) * 1.15); me.tilt = max(-10, min(10, me.tilt + dx)); drag.x = x; drag.y = y; }, up(id) { if (drag?.id === id) drag = null; }, press(id) { if (id === 'c') morph(); else if (id === 'b' || id === 'a') bang(); }, key(c) { if (c === 'l') morph(); },
  };

  function take(i) {
    i.dead = 1; const num = (s, c) => K.num(s, i.x, i.y, c, 20); if (i.k === 7) { parts++; beep('coin', 60); return; } K.sfx.coin();
    if (i.k === 2) { if (me.lv < 4) { me.lv++; num('火力加一', '#ffe27a'); } else { score += 100; en = min(100, en + 12); num('100', '#ffe27a'); } } else if (i.k === 3) { me.sh = 15000; num('护盾', '#b8ffb0'); } else if (i.k === 4) { bombs = min(4, bombs + 1); num('绝招加一', '#ffc0b0'); } else if (i.k === 5) { hp = min(top, hp + 1); K.sfx.heal(); num('加一颗心', '#ffc0d0'); } else { me.dbl = has('m5') ? 13000 : 8000; num('伤害翻倍', '#ffe27a'); }
  }
  function drawMe() {
    if (hp <= 0) return; if (WG && !me.bot) for (const w of wg) { const o = WG.id === 'w2' && w.rest > 0 ? 0.45 : 1; K.shadow(w.x + 10, w.y + 26, 10, 0.16 * o); { if (K.has('plane_wing')) K.cell('plane_wing', +WG.id[1], 6, 1, w.x, w.y, 48, { a: o }); else ship(PLANES[WG.art], 0, w.x, w.y, 44, { a: o }); } }
    if (me.tf > 0) { const u = 1 - me.tf / 1000; const z = (a, b) => max(0, min(1, (u - a) / (b - a))); K.pic(FX('fx_el_light_hit'), me.x, me.y, 80 + 200 * u, { rot: u * 3, a: 0.75 * (1 - z(0.8, 1)) }); if (u < 0.34) ship(P, 2, me.x, me.y - 26 * sin(z(0, 0.34) * PI * 0.5), 84 * (1 + z(0, 0.34) * 0.45), { rot: z(0, 0.34) * PI * 2 }); else if (u < 0.7) bot(0, me.x + sin(K.T / 18) * 2, me.y - 16, 118 + 22 * z(0.34, 0.7)); else bot(1, me.x, me.y - 4 - 12 * (1 - z(0.7, 0.85)), 138 * (1 + 0.16 * (1 - z(0.7, 0.9)))); return; } // 转一圈 → 变到一半 → 落地站好，一共 1 秒
    if (me.bot > 0) { if (me.bot < 1600 && floor(K.T / 110) % 2) ctxA(0.55); K.shadow(me.x + 14, me.y + 74, 34, 0.2); bot(1 + (floor(t / 260) % 2), me.x, me.y - 4 + sin(t / 180) * 3, 138, { rot: me.tilt * 0.012 }); K.ctx.globalAlpha = 1; return; }
    if (!(me.god > 0 && !endT && floor(K.T / 90) % 2)) { K.shadow(me.x + 16, me.y + 44, 20, 0.18); ship(P, min(2, me.lv - 1), me.x, me.y - (win && endT < 900 ? (900 - endT) * 1.1 : 0), 78 * (me.tank > 0 ? 1.22 : 1), { rot: me.tilt * 0.02 }); } if (me.sh > 0 || me.tank > 0) K.pic(FX('fx_shield_bubble'), me.x, me.y, me.tank > 0 ? 124 : 98, { a: max(me.sh, me.tank) < 2500 && floor(K.T / 150) % 2 ? 0.35 : 0.85 }); if (me.dbl > 0) K.tx('×2', me.x + 38, me.y - 30, 19, '#ffe27a', 'center', { line: '#b23a10', lw: 5 });
  }
  function ctxA(a) { K.ctx.globalAlpha = a; }
  function bot(i, x, y, w, o) { const n = `plane_bot${P.id[1]}`; if (K.has(n)) K.cell(n, i, 3, 1, x, y, w * 1.24, o); else K.pic(AW(`${P.bot.img}_${i === 2 ? 'b' : 'a'}`), x, y, w, o); } // 三格：变到一半、站好、开火
  // 请来的大王、这里的大王：蓄大招时缩着，放的时候大喊；一下一下打的有蓄有收，连着打的一直张着嘴
  function lookB() { const t = K.T; if (B.ph !== B.ph0) { if (B.ph0 != null) B.up = t; B.ph0 = B.ph; } if (B.dying) return B.dying > 1180 ? 'hurt' : 'down'; if (B.stun > 0) return 'hurt'; if (B.ch) return 'wind'; if (B.dash) return B.dash.t < 900 ? 'wind' : B.dash.t < 1330 ? 'slam' : 'rec'; if (t - (B.up ?? -1e9) < 900 || B.ult > 0) return 'roar'; if (B.pat) return B.pat[1] < 520 ? 'roar' : B.act > 90 ? 'slam' : B.act > 0 ? 'rec' : B.q < 300 ? 'wind' : B.ph ? 'rage' : 'idle'; return B.ph ? 'rage' : 'idle'; }
  function drawBoss() {
    const d = B.d; const x = B.x + (B.hurt > 0 ? (floor(K.T / 30) % 2) * 3 - 1 : 0) + (B.ch ? sin(K.T / 22) * 2.5 : 0); const y = B.y; const rot = B.stun > 0 ? sin(K.T / 150) * 0.07 : B.dying ? (1500 - B.dying) / 5200 : 0; const a = B.dying ? min(1, B.dying / 500) : 1; if (B.act > 0) B.act -= 16;
    K.shadow(x + 26, y + B.w * 0.52, B.w * 0.3, 0.17); const kg = d.ship ? 'pl_picnic' : d.cell != null ? KING(d.cell) : ''; const hot = B.ch || B.ult > 0 || B.act > 0 || B.dash; if (d.ride) gdPic(K, KING(4), hot ? 1 : 0, x, y + B.w * 0.36, (B.w * 1.02) / GD[KING(4)][1], { sy: 0.7, a }) || K.cell('plane_elite', 4, 5, 1, x, y + B.w * 0.36, B.w * 1.02, { sy: 0.62, a }); const ki = B.dying || B.stun > 0 ? (d.ship ? 3 : 2) : d.ship && B.hp < B.max * 0.4 ? 2 : hot ? 1 : 0; const pq = kg ? popOf(B, ki, K.T, 0.06) : null; const lean = kg ? max(-6, min(6, slide(B, B.x, K.T) * 0.02)) : 0; if (kg && gdPic(K, kg, ki, x, y, (B.w * (d.ship ? 1.06 : 1)) / GD[kg][1], { r: (rot * 180) / PI + lean, a, sx: pq[0], sy: pq[1] * (1 + 0.01 * sin(K.T / 210)) })) void 0; else if (d.ship) K.pic(K.src('plane_boss'), x, y, B.w, { rot, a }); else if (d.img && bossAct(K, B, d, lookB(), x, y - (d.ride ? B.w * 0.08 : 0), B.w, { mid: true, fly: d.img[0] === 'batking', a, r: B.stun > 0 ? rot : 0 })) void 0; else if (d.imgs.length) K.pic(d.imgs[(B.ch || B.ult > 0 || B.act > 0 || B.dash) && d.imgs[1] ? 1 : 0], x, y - (d.ride ? B.w * 0.08 : 0), B.w, { rot, a }); else K.cell('plane_elite', d.cell, 5, 1, x, y, B.w, { rot, a });
    if (B.sh > 0) K.pic(FX('fx_shield_bubble'), x, y, B.w * 1.18, { a: 0.9, rot: K.T / 1500 }); if (B.stun > 0) K.pic(FX('emo_dizzy'), x, y - B.w * 0.44, 58, { rot: sin(K.T / 200) * 0.2 });
    if (!B.dying && weakOn() && B.t > 1800) { const wx = weakX(); const wy = y + B.w * 0.16; const z = 74 + 7 * sin(K.T / 110); K.pic(FX('focus_ring_v2'), wx, wy, z, { sy: 1.62, rot: K.T / 700 }); if (B.ch) { K.ctx.lineWidth = 6; K.ctx.lineCap = 'round'; K.ctx.strokeStyle = '#ff4a2a'; K.ctx.beginPath(); K.ctx.arc(wx, wy, 45, -PI / 2, -PI / 2 + 2 * PI * (B.ch.t / B.ch.all)); K.ctx.stroke(); } }
  }
  function hud() {
    const { ctx } = K; for (let a = 0; a < top; a++) K.cell('brick_item', 3, 4, 1, 20 + a * 23, K.y0 + 20, 23, { a: a < hp ? 1 : 0.3 }); K.pill(W - 88, K.y0 + 6, 78, 28, 'rgba(255,250,236,.95)'); K.pic(FX('fx_mf_gear_v2'), W - 72, K.y0 + 20, 25); K.tx(String(parts), W - 38, K.y0 + 20, 17, '#5a3414');
    if (B && B.t > 500) { // 一层一层的血：颜色一层一换，右边写还剩几层
      const y = K.y0 + 46; const x = 14; const w = W - 28; const one = B.max / B.n; const hpv = max(0, B.hp); const n = Math.ceil(hpv / one - 1e-6); const part = hpv > 0 ? hpv / one - (n - 1) : 0; const ghost = max(part, min(1, B.show / one - (n - 1))); const c = (k) => BAR[((k - 1) % BAR.length + BAR.length) % BAR.length]; K.rr(x - 3, y - 3, w + 6, 22, 11); ctx.fillStyle = '#4a2c10'; ctx.fill(); K.rr(x, y, w, 16, 8); ctx.fillStyle = n > 1 ? c(n - 1) : '#7a5a3a'; ctx.fill();
      if (ghost > 0.02) { K.rr(x, y, max(12, w * ghost), 16, 8); ctx.fillStyle = '#fff3c4'; ctx.fill(); } if (part > 0) { K.rr(x, y, max(12, w * part), 16, 8); ctx.fillStyle = c(n); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 6, y + 3, max(0, w * part - 12), 3); } ctx.fillStyle = 'rgba(60,30,8,.45)'; for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10 - 1, y, 2, 16);
      const line = { line: '#4a2c10', lw: 4 }; K.tx(B.d.n, x + 8, y + 27, 14, '#fff', 'left', line); K.tx(`${round(hpv * 100)}`, W / 2, y + 27, 14, '#ffe9a8', 'center', line); K.tx(`×${n}`, x + w - 6, y + 27, 17, '#fff', 'right', line); if (B.sh > 0) { K.rr(x, y - 9, max(8, w * (B.sh / B.shMax)), 6, 3); ctx.fillStyle = '#7fe0ff'; ctx.fill(); }
    }
    const icon = ICON[P.skill]; const l = hp > 0 ? [{ id: 'b', r: 32, x: W - 46, y: K.y1 - 40, ...(icon ? { img: FX(icon), z: 1.5 } : { cell: ['plane_item', 4, 5] }), n: bombs, c: bombs ? '#f29a2e' : '#b9a78a' }] : [];
    if (canBot && hp > 0) { const full = en >= 100; l.push({ id: 'c', r: 32, x: 46, y: K.y1 - 40, ...(K.has(`plane_bot${P.id[1]}`) ? { cell: [`plane_bot${P.id[1]}`, 1, 3] } : { img: AW(`${P.bot.img}_a`), z: 1.75 }), c: full || me.bot > 0 ? '#5fae3c' : '#b9a78a' }); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = full ? '#fff27a' : '#8ad04a'; ctx.beginPath(); ctx.arc(46, K.y1 - 40, 39 + (full ? 2 * sin(K.T / 120) : 0), -PI / 2, -PI / 2 + 2 * PI * (me.bot > 0 ? me.bot / (9000 + (pl - BOT_LV) * 700) : en / 100)); ctx.stroke(); if (full) { const u = 'rgba(255,250,236,.95)'; K.pill(18, K.y1 - 102, 56, 24, u); K.tx('变形', 46, K.y1 - 90, 15, '#7a4416'); } }
    K.pads(l);
  }
}
