// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, performance } from '../../dom/globals.js';
// 对战：豌豆、双生、第 3 版招式、雷电（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { sfx } from '../../web/sound.js';
import { ELEMENTS } from '../../web/traits.js';
import { fxAt, fxLive, sprite } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';
import { initGame } from './arena-game.js';

export function initMoves(BF) {
  const {
    GIANT_FX, GIANT_BOOM, LASER_COL, slots, modOf, glOf, ctx, slotXY, posAt, lenOf, booms, zombies, shots, rings, beams, puffs, glows, starPops, mfx,
    zones, lasers, arcs, orbs, whirls, charges, vortexes, orbStars, skyBolts, scorches, SKY_PRE, alarms, spears, tornados, meteors, missiles, sprouts,
    feathers, gears, dangers, fx, statOf, hiddenFoe, zPos, laserHit, seen, hurt, stun, faHit,
  } = BF;

  // ---- 12-16 豌豆打法 ----
  // 每株豌豆地上只留一块（火 / 冰 / 毒云）：新的出现，旧的就收掉，不叠一地
  function styleZone(s, kind, x, y, r, dur, extra) {
    const old = zones.find((zn) => zn.p === s.p && zn.kind === kind);
    if (old && Math.hypot(old.x - x, old.y - y) < r * 0.9) { old.t = Math.min(old.t, 200); old.dur = dur; Object.assign(old, extra); return; }
    if (old) old.dur = Math.min(old.dur, old.t + 300);
    zones.push({ kind, x, y, r, t: 0, dur, p: s.p, tick: 0, ...extra });
  }
  function styleHit(s, tx, ty) {
    const z = s.target; const st = s.st; const hy = ty - BF.unit * 0.05; const sk = !!BF.skinShotOf(s.p); const nw = sk || FX4.has(BF.hitImg(s)); // nw：打中有 12-31 重画的专属图、皮肤自己的图，不再叠一朵公用的
    if (st === 'fire') {
      if (!sk) booms.push({ kind: 'fx_el_fire_hit', x: tx, y: hy, r: BF.unit * 0.05, t: 0, dur: 240 });
      if (!z.fly) styleZone(s, 'fire', tx, ty + BF.unit * 0.02, BF.unit * 0.075, 2600, { dps: s.dmg * 0.2 });
    } else if (st === 'ice') {
      if (!sk) booms.push(BF.snowShot(s) ? { kind: 'fx_icebean_hit', x: tx, y: hy, r: BF.unit * 0.06, t: 0, dur: 280 } : { kind: 'fx_el_ice_hit', x: tx, y: hy, r: BF.unit * 0.05, t: 0, dur: 240 });
      if (!z.fly) styleZone(s, 'ice', tx, ty + BF.unit * 0.02, BF.unit * 0.08, 2400, { slow: 0.35 });
    } else if (st === 'poison') {
      // 12-19 用户：毒云应该下毒雨。三株毒豆各打各的：毒雾豆头顶飘毒云一直下毒雨；孢子豆孢子寄生在头上、倒下炸孢子；颜料豆泼一片紫颜料（挨打更疼、变慢）
      const pk = s.p?.key;
      if (pk === 'spore_pea') {
        if (!z.dead) { z.spore = { until: BF.clock + 3200, p: s.p, dps: s.dmg * 0.32 }; z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, s.dmg * 0.32), until: BF.clock + 3200, p: s.p, poison: true }; }
        puffs.push({ x: tx, y: hy, r: BF.unit * 0.04, t: 0, dur: 420, col: '#b388ff' });
      } else if (pk === 'paint_pea') {
        for (const o of [z, ...nearFoes(tx, ty, BF.unit * 0.1, z)]) {
          if (o.dead) continue; o.vulnK = Math.max(BF.clock < (o.vulnUntil || 0) ? o.vulnK : 0, 0.18); o.vulnUntil = BF.clock + 2600; chill(o, 0.25, 2600, BF.clock); o.paintUntil = BF.clock + 2600;
          if (o !== z) hurt(o, s.dmg * 0.35, s.p, false, { area: true });
        }
        mfx.push({ kind: 'splash', x: tx, y: ty + BF.unit * 0.01, t: 0, dur: 2600, r: BF.unit * 0.1, seed: Math.random() * 100 });
      } else styleZone(s, 'prain', tx, ty, BF.unit * 0.1, 3200, { dps: s.dmg * 0.3, seed: Math.random() * 100 });
    } else if (st === 'heavy') {
      booms.push({ kind: 'fx_shockwave', x: tx, y: ty - BF.unit * 0.01, r: BF.unit * 0.07, t: 0, dur: 360 });
      if (!z.dead && !z.boss) z.dist = Math.max(0, z.dist - 0.025 * lenOf(z));
      fx.shake(2, 120);
    } else if (st === 'cherry') {
      if (!nw) booms.push({ kind: 'fx_explosion', x: tx, y: hy, r: BF.unit * 0.075, t: 0, dur: 320 });
      for (const o of zombies) if (o !== z && !o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - tx, zPos(o)[1] - ty) <= BF.unit * 0.1) hurt(o, s.dmg * 0.5, s.p, false, { area: true });
    } else if (st === 'candy') {
      if (!nw) booms.push({ kind: 'fx_el_light_hit', x: tx, y: hy, r: BF.unit * 0.045, t: 0, dur: 220 });
      if (!z.dead) { chill(z, 0.5, 900, BF.clock); if (!z.fly) z.gooUntil = BF.clock + 900; }
    } else if (st === 'hug') {
      if (!nw) booms.push({ kind: 'fx_el_light_hit', x: tx, y: hy, r: BF.unit * 0.045, t: 0, dur: 220 });
      if (!z.dead && !z.boss && (s.p.hugN = (s.p.hugN || 0) + 1) % 4 === 0) {
        z.dist = Math.max(0, z.dist - 0.05 * lenOf(z)); stun(z, 500);
        glows.push({ x: tx, y: hy, r: BF.unit * 0.1, t: 0, dur: 360, col: '255,140,180' });
      }
    }
  }
  // 激光：一道光柱从植物射过去，一直到射程尽头；这条线上的怪物都挨打（飞的也算）
  function laserShot(s) {
    // 12-19 第 2 轮盘点：5 株激光豆以前只差颜色。阳光豆照旧；太阳炮先蓄力再轰粗光柱；银河豆打出星河漩涡；星星豆一串星星连珠；彩虹豆打中第一只后棱镜分三道彩光
    const lk = s.p?.key;
    if (lk === 'solar_pea' && !s.charged) { s.charged = true; charges.push({ s, t: 0, dur: 450 }); return; }
    if (lk === 'galaxy_pea') { vortexShot(s); return; }
    const prism = lk === 'rainbow_pea'; const beads = lk === 'star_pea'; const solar = lk === 'solar_pea';
    const [tx, ty0] = zPos(s.target); const ty = ty0 - BF.unit * 0.04;
    const dx = tx - s.x; const dy = ty - s.y; const d = Math.hypot(dx, dy) || 1;
    const L = prism ? d + BF.unit * 0.02 : Math.max(d + BF.unit * 0.05, s.rng); const ux = dx / d; const uy = dy / d;
    const md = s.p ? modOf(s.p.key) : {}; const th = md.thick || 0; const burn = md.lburn || 0;
    const x2 = s.x + ux * L; const y2 = s.y + uy * L; const w = BF.unit * 0.032 * (s.big ? Math.max(1.8, (s.gs || 1) * 0.75) : 1) * (1 + 0.4 * th) * (solar ? 1.8 : 1); // 12-18：巨激光按巨大化等级越练越粗
    // 聚焦：一直照同一只，一下比一下疼
    let dmg = s.dmg * (1 + 0.1 * th);
    if (md.focus && s.p) {
      s.p.focN = s.p.focZ === s.target ? Math.min(5, (s.p.focN || 0) + 1) : 0; s.p.focZ = s.target;
      dmg *= 1 + 0.15 * s.p.focN * Math.min(1.6, 0.7 + 0.3 * md.focus);
    }
    let first = true; let firstZ = null;
    for (const z of zombies) {
      if (z.dead || z.dist <= 0 || !seen(z) || hiddenFoe(z)) continue;
      const [zx, zy0] = zPos(z); const zy = zy0 - BF.unit * 0.04;
      const k = (zx - s.x) * ux + (zy - s.y) * uy;
      if (k < 0 || k > L || Math.abs((zx - s.x) * uy - (zy - s.y) * ux) > w + BF.unit * 0.03) continue;
      hurt(z, dmg, s.p, false, { freeze: s.frz && first }); first = false; z.jolt = BF.clock; firstZ = firstZ || z;
      if (solar && !z.dead && !z.boss) z.dist = Math.max(0, z.dist - 0.012 * lenOf(z)); // 太阳炮：一发很重，轰得往后一顿
      if (burn && !z.dead) ignite(z, s.dmg * 0.35 * burn, s.p);
      laserHit(zx, zy, w, burn, s.big); // 12-19 每只被照到的身上都炸一下光
    }
    const foc = md.focus && s.p?.focN ? s.p.focN : 0;
    const lc = LASER_COL[s.p?.key] || '255,214,64';
    const mm = BF.mouthXY(s.p); // 有六格图的：光从剑尖、炮口出来，不从头顶冒、不盖住脸（打谁、打多远还是照原来算）
    lasers.push({ x1: mm ? mm[0] : s.x, y1: mm ? mm[1] : s.y, x2, y2, w, t: 0, dur: beads ? 560 : s.big || solar ? 480 : burn ? 520 : 320, rainbow: s.p?.key === 'rainbow_pea', burn, foc, col: lc, th, big: s.big || solar, beads });
    if (solar) { booms.push({ kind: 'fx_shockwave', x: s.x, y: s.y + BF.unit * 0.02, r: w * 1.6, t: 0, dur: 380 }); fx.shake(2, 120); }
    if (prism && s.target) { // 棱镜：光打中第一只，从它身上分出红、绿、蓝三道光打旁边 3 只
      booms.push({ kind: 'fx_sun_hit', x: tx, y: ty, r: BF.unit * 0.08, t: 0, dur: 360 });
      const near = nearFoes(tx, ty0, BF.unit * 0.4, s.target).slice(0, 3);
      near.forEach((o, k) => {
        const [fx2, fy0] = zPos(o); const fy = fy0 - BF.unit * 0.04; const c = ['255,82,82', '105,240,174', '64,196,255'][k];
        hurt(o, dmg * 0.65, s.p, false, { area: true }); o.jolt = BF.clock;
        lasers.push({ x1: tx, y1: ty, x2: fx2, y2: fy, w: Math.max(w * 0.7, BF.unit * 0.022), t: 0, dur: 360, col: c, fork: true });
        laserHit(fx2, fy, w * 0.7, 0, false);
      });
    }
    if (s.big) { // 巨激光：植物脚下一圈冲击波、屏幕一震，光柱两边一路冒光点
      booms.push({ kind: 'fx_shockwave', x: s.x, y: s.y + BF.unit * 0.03, r: w * 2.2, t: 0, dur: 420 }); fx.shake(3, 160);
      for (let k = 1; k <= 5; k++) fx.burst(s.x + ux * L * k / 5.5, s.y + uy * L * k / 5.5, '#fff59d', 3, 0.25);
    }
    // 分叉：从打中的地方分出几道细激光，打旁边的（分叉的地方亮一团光）
    if (burn) faHit('lburn'); if (md.focus && s.p?.focN >= 5) faHit('focus5');
    if (md.fork && s.target && !s.forked) {
      const [ox, oy0] = zPos(s.target); const oy = oy0 - BF.unit * 0.04;
      const near = zombies.filter((o) => !o.dead && o !== s.target && o.dist > 0 && seen(o) && !hiddenFoe(o) && Math.hypot(zPos(o)[0] - ox, zPos(o)[1] - oy0) <= BF.unit * 0.3)
        .sort((a, b) => Math.hypot(zPos(a)[0] - ox, zPos(a)[1] - oy0) - Math.hypot(zPos(b)[0] - ox, zPos(b)[1] - oy0)).slice(0, 1 + md.fork);
      if (near.length) { booms.push({ kind: 'fx_sun_hit', x: ox, y: oy, r: BF.unit * 0.07, t: 0, dur: 320 }); fx.burst(ox, oy, '#fff59d', 5, 0.25); }
      for (const o of near) {
        const [fx2, fy0] = zPos(o); const fy = fy0 - BF.unit * 0.04;
        hurt(o, dmg * 0.6, s.p, false, { area: true }); o.jolt = BF.clock; faHit('fork');
        if (burn && !o.dead) ignite(o, s.dmg * 0.2 * burn, s.p);
        lasers.push({ x1: ox, y1: oy, x2: fx2, y2: fy, w: Math.max(w * 0.6, BF.unit * 0.022), t: 0, dur: 340, rainbow: s.p?.key === 'rainbow_pea', burn, col: LASER_COL[s.p?.key] || '255,214,64', fork: true });
        laserHit(fx2, fy, w * 0.7, burn, false);
      }
    }
  }
  // 银河豆：一道细紫光点到目标身上，那里转起一个星河漩涡，把同一条路上附近的怪物吸过去，转完炸开（炸到的都挨）
  function vortexShot(s) {
    const [tx, ty0] = zPos(s.target); const ty = ty0 - BF.unit * 0.04; const gk = s.big ? 1.5 : 1;
    const mm = BF.mouthXY(s.p); lasers.push({ x1: mm ? mm[0] : s.x, y1: mm ? mm[1] : s.y, x2: tx, y2: ty, w: BF.unit * 0.016, t: 0, dur: 220, col: LASER_COL.galaxy_pea, fork: true });
    vortexes.push({ z: s.target, x: tx, y: ty0, t: 0, dur: 700, r: BF.unit * 0.13 * gk, dmg: s.dmg * 1.1, p: s.p, frz: s.frz, gk });
  }
  // 连锁电：打中一只，电弧再跳到旁边 2 只（练了弹射跳得更多），跳过去的打六成
  function chainShot(s) {
    let z = s.target; let [x0, y0] = BF.mouthXY(s.p) || [s.x, s.y]; let dmg = s.dmg; const hit = new Set();
    const hops = 3 + (s.bounce || 0);
    const cm = s.p ? modOf(s.p.key) : {}; const fall = Math.min(1, 0.6 + 0.15 * (cm.cfall || 0)); // 导电：跳过去的电不那么弱
    // 落雷：每几发从天上劈一道雷，砸在这一发的目标身上，旁边的也挨（练 1 / 2 / 3 级：每 4 / 3 / 2 发）
    if (cm.thunder && s.target && !s.target.dead && (s.p.thN = (s.p.thN || 0) + 1) % Math.max(2, 5 - cm.thunder) === 0) {
      const [tx, ty0] = zPos(s.target); const ty = ty0 - BF.unit * 0.05; faHit('thunder');
      arcs.push({ x1: tx + BF.unit * 0.03, y1: ty - BF.unit * 0.55, x2: tx, y2: ty, t: 0, dur: 420, seed: Math.random() * 100, wide: true });
      booms.push({ kind: 'fx_el_electric_hit', x: tx, y: ty, r: BF.unit * 0.12, t: 0, dur: 420 }); fx.shake(2, 120);
      for (const o of zombies) if (!o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - tx, zPos(o)[1] - ty0) <= BF.unit * 0.1) hurt(o, s.dmg * 1.6, s.p, false, { area: true });
      if (s.target.dead) return;
    }
    for (let k = 0; k < hops && z; k++) {
      const [zx, zy0] = zPos(z); const zy = zy0 - BF.unit * 0.05;
      hurt(z, dmg, s.p, false, { freeze: s.frz && k === 0, area: k > 0 }); hit.add(z); z.jolt = BF.clock;
      arcs.push({ x1: x0, y1: y0, x2: zx, y2: zy, t: -k * 70, dur: 340, seed: Math.random() * 100, gl: glOf(s.p) });
      booms.push({ kind: 'fx_el_electric_hit', x: zx, y: zy, r: BF.unit * 0.05 * GIANT_FX[glOf(s.p)], t: 0, dur: 260 }); // 12-19 每跳到一只，身上炸一朵电花
      x0 = zx; y0 = zy; dmg = s.dmg * fall;
      z = zombies.filter((o) => !o.dead && !hit.has(o) && o.dist > 0 && seen(o) && Math.hypot(zPos(o)[0] - zx, zPos(o)[1] - zy0) <= BF.unit * 0.28)
        .sort((a, b) => Math.hypot(zPos(a)[0] - zx, zPos(a)[1] - zy0) - Math.hypot(zPos(b)[0] - zx, zPos(b)[1] - zy0))[0];
    }
  }
  // ---- 12-19 双生植物的副招：都用现成的效果拼（雷云、毒雨云、地裂、冰面、击退、点金……）----
  // ---- 12-20 第 3 版招式（docs/design/2026-12-20-技能弹道与觉醒方案v3.md）：同一属性里每株一种弹道、一种命中 ----
  // 弹道 9 种：fly 直线 / 追踪 / 穿透、arc 抛物线、path 顺着路推进、ring 环形冲击、sky 天降（先亮预警圈）、beam 光束横扫、bite 近身咬、rod 插地召雷、stick 粘上延迟爆
  const mvs = [];
  const EL_HIT = { fire: 'fx_el_fire_hit', ice: 'fx_el_ice_hit', poison: 'fx_el_poison_hit', thunder: 'fx_el_electric_hit', light: 'fx_sun_hit', earth: 'fx_el_earth_hit' };
  const EL_RGB = { fire: '255,120,40', ice: '120,210,255', poison: '186,104,200', thunder: '255,235,90', light: '255,220,110', earth: '190,150,110' };
  const spr2 = (...ns) => { for (const n of ns) { const im = n && sprite(n); if (im) return im; } return null; };

  const foesNear = (x, y, r, skip) => zombies.filter((o) => !o.dead && o.dist > 0 && seen(o) && !hiddenFoe(o) && o !== skip && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= r);
  function mvHitFx(m, x, y, k = 1) { const n = BF.skinShotOf(m.p)?.hit || m.hitImg || EL_HIT[m.el]; if (n && sprite(n)) booms.push({ kind: n, x, y: y - BF.unit * 0.05, r: BF.unit * (m.hitR || 0.05) * k, t: 0, dur: 280 }); }
  // 打一只：o.area 是范围伤害（不连电）；第一下带冻结（练出来的冻结特技）
  function mvHit(m, z, dmg, o = {}) {
    if (!z || z.dead) return;
    const fz = m.frz && !m.frzUsed; if (fz) m.frzUsed = true;
    hurt(z, dmg, m.p, false, { ...o, freeze: fz });
    const [zx, zy] = zPos(z); if (!o.noFx) mvHitFx(m, zx, zy);
    m.onHit?.(m, z);
  }
  function mvSplash(m, x, y, r, dmg, o = {}) { for (const z of foesNear(x, y, r)) mvHit(m, z, dmg, { area: true, noFx: true, ...o }); mvHitFx(m, x, y + BF.unit * 0.05, (r / BF.unit) / 0.05 * 0.6); }
  const mv = (o) => { const m = { t: 0, hit: new Set(), ...o }; mvs.push(m); return m; };
  // 直线 / 追踪：v 每毫秒走多少（按 unit），turn 每毫秒能拐多少弧度（0 = 直线），pierce 穿透
  function mvFly(p, el, x, y, z, o = {}) {
    const [tx, ty] = zPos(z); const an = o.an ?? Math.atan2(ty - BF.unit * 0.05 - y, tx - x);
    return mv({ sz: 0.07, ...o, type: 'fly', p, el, x, y, x0: x, y0: y, z, an, v: BF.unit * (o.v || 0.0011), turn: o.turn || 0, life: o.life || 1400 });
  }
  function mvArc(p, el, sx, sy, tx, ty, o = {}) { return mv({ sz: 0.08, ...o, type: 'arc', p, el, sx, sy, tx, ty, x: sx, y: sy, dur: o.dur || 600, hgt: BF.unit * (o.hgt || 0.22), done: false }); }
  // 顺着路推进：从目标往家那边 back 处起，朝出兵口走 len 那么长
  function mvPath(p, el, z, o = {}) {
    const back = BF.unit * (o.back ?? 0.12); const len = BF.unit * (o.len || 0.4);
    const d0 = Math.min(lenOf(z), z.dist + back); const [x, y] = posAt(d0, z.pi || 0);
    return mv({ sz: 0.1, ...o, type: 'path', p, el, pi: z.pi || 0, d: d0, d1: Math.max(0, d0 - len), x, y, v: BF.unit * (o.v || 0.0006), trail: [], step: 0 });
  }
  function mvRing(p, el, x, y, R, o = {}) { return mv({ ...o, type: 'ring', p, el, x, y, R, dur: o.dur || 420 }); }
  function mvSky(p, el, x, y, o = {}) { return mv({ sz: 0.1, ...o, type: 'sky', p, el, x, y, dur: o.dur || 420, r: BF.unit * (o.r || 0.06), fall: o.fall ?? 220, after: o.after || 0, dx: BF.unit * (o.dx ?? 0.25) }); }
  // 打中的一圈：伤害 + 属性小效果
  const EL_ON = {
    fire: (m, z) => ignite(z, m.dmg * 0.35, m.p),
    ice: (m, z) => chill(z, 0.35, 1400, BF.clock),
    poison: (m, z) => { z.dot = { dps: Math.max(z.dot?.poison && BF.clock < z.dot.until ? z.dot.dps : 0, m.dmg * 0.25), until: BF.clock + 2600, p: m.p, poison: true }; },
    thunder: (m, z) => stun(z, 250),
    light: (m, z) => { z.markUntil = BF.clock + 2500; z.markK = Math.max(BF.clock < (z.markUntil || 0) ? z.markK || 0 : 0, 0.15); },
    earth: (m, z) => { if (!z.boss && !z.fly && BF.clock - (z.kbT ?? -1e9) > 300) { z.kbT = BF.clock; z.dist = Math.max(1, z.dist - BF.unit * 0.015); } },
  };
  // 每株的招式：(p, st, 射程里的怪, 目标, 植物位置, 冻结) → 往 mvs 里放东西
  const MV = {
    // ---- 火 ----
    comet: (p, st, R, z, px, py, frz) => { // 彗星射手 火雨：目标脚下亮红圈，3 颗小火流星斜着砸下来
      const [tx, ty] = zPos(z);
      for (let k = 0; k < 3; k++) mvSky(p, 'fire', tx + (k - 1) * BF.unit * 0.05, ty + (k % 2 ? 1 : -1) * BF.unit * 0.015, { dur: 300 + k * 110, fall: 200, img: 'fx_ult_meteor', alt: 'fx_el_fire_shot', sz: 0.075, dmg: st.dmg * 0.42, frz: frz && !k, warn: '255,90,40', onLand: (m) => { mvSplash(m, m.x, m.y, BF.unit * 0.06, m.dmg, { area: false }); scorches.push({ x: m.x, y: m.y + BF.unit * 0.01, r: BF.unit * 0.045, t: 0, dur: 1600 }); }, onHit: EL_ON.fire });
    },
    cherry: (p, st, R, z, px, py, frz) => bounce(p, 'fire', st, R, z, px, py, frz, { img: 'fx_cherry_shot', alt: 'fx_el_fire_shot', hops: 3, k: 0.55, r: 0.07, hitImg: 'fx_cherry_hit', onLand: (m) => fx.burst(m.x, m.y - BF.unit * 0.03, '#ff7043', 6, 0.3) }),
    duo_roast_yam: (p, st, R, z, px, py, frz) => { // 烤红薯 熔岩块：高抛，落地一滩岩浆 3 秒
      const [tx, ty] = zPos(z);
      mvArc(p, 'fire', px, py - BF.unit * 0.06, tx, ty, { dur: 760, hgt: 0.36, img: 'fx_duo_yam', alt: 'fx_el_fire_shot', sz: 0.085, spin: 0.01, dmg: st.dmg, frz, onLand: (m) => {
        mvSplash(m, m.tx, m.ty, BF.unit * 0.07, m.dmg); if (!z.fly) zones.push({ kind: 'fire', x: m.tx, y: m.ty + BF.unit * 0.02, r: BF.unit * 0.08, t: 0, dur: 3000, p, tick: 0, dps: m.dmg * 0.3 });
        booms.push({ kind: 'fx_lava_puddle', x: m.tx, y: m.ty + BF.unit * 0.02, r: BF.unit * 0.07, t: 0, dur: 500 }); fx.burst(m.tx, m.ty, '#ff6d00', 8, 0.3);
      }, onHit: EL_ON.fire });
    },
    rocket: (p, st, R, z, px, py, frz) => { // 火箭椰 火焰龙卷：一股火龙卷顺着路往出兵口走，卷到的转一圈、着火
      mvPath(p, 'fire', z, { style: 'tornado', img: 'fx_fire_tornado', alt: 'fx_fire', len: 0.5, v: 0.00045, sz: 0.22, dmg: st.dmg * 1.1, frz, onHit: (m, o) => { ignite(o, m.dmg * 0.4, p); stun(o, 350); o.hopAt = BF.clock; } });
    },
    duo_lychee: (p, st, R, z, px, py, frz) => { // 冰火荔枝：一发火一发冰（自己就能触发「融化」）
      const ic = (p.lyN = (p.lyN || 0) + 1) % 2 === 0;
      mvFly(p, ic ? 'ice' : 'fire', px, py - BF.unit * 0.05, z, { turn: 0.004, img: ic ? 'fx_el_ice_shot' : 'fx_el_fire_shot', sz: 0.07, rot: true, dmg: st.dmg, frz, onHit: ic ? EL_ON.ice : EL_ON.fire });
    },
    // ---- 冰 ----
    archmage: (p, st, R, z, px, py, frz) => { // 大法师菇 冰雨：射程里最多 4 只，脚下亮蓝圈，冰棱一根根落下
      R.slice(0, 4).forEach((o, k) => { const [tx, ty] = zPos(o); mvSky(p, 'ice', tx, ty, { dur: 260 + k * 120, fall: 160, dx: 0.02, img: 'fx_icicle', alt: 'fx_crystal_spike', sz: 0.11, down: true, dmg: st.dmg, frz: frz && !k, warn: '120,200,255', onLand: (m) => { mvSplash(m, m.x, m.y, BF.unit * 0.05, m.dmg); const sh = BF.skinShotOf(p); if (sh) booms.push({ kind: sh.hit, x: m.x, y: m.y - BF.unit * 0.03, r: BF.unit * 0.07, t: 0, dur: 360 }); else booms.push({ kind: 'fx_crystal_spike', x: m.x, y: m.y + BF.unit * 0.02, r: BF.unit * 0.05, t: 0, dur: 420, foot: true }); }, onHit: EL_ON.ice }); });
    },
    crystal_shroom: (p, st, R, z, px, py, frz) => { // 水晶菇 冰刺：冰刺沿着路一路冒过去
      mvPath(p, 'ice', z, { style: 'spikes', img: 'fx_crystal_spike', len: 0.45, v: 0.0009, sz: 0.09, dmg: st.dmg, frz, onHit: (m, o) => { chill(o, 0.4, 1500, BF.clock); o.hopAt = BF.clock; } });
    },
    wizard: (p, st, R, z, px, py, frz) => { // 羊肚菌巫师 寒冰穿刺：长冰矛射穿一条线，第一只冻住
      mvFly(p, 'ice', px, py - BF.unit * 0.06, z, { v: 0.0019, pierce: true, life: 900, img: 'fx_ice_lance', alt: 'fx_el_ice_shot', sz: 0.2, rot: true, trail: true, dmg: st.dmg, frz: true, onHit: EL_ON.ice });
    },
    magic_shroom: (p, st, R, z, px, py, frz) => { // 灵芝小仙 冰霜新星：以自己为中心冻一圈，地上结冰
      mvRing(p, 'ice', px, py, st.range, { dur: 460, col: '179,229,252', img: 'fx_frost', dmg: st.dmg, frz, onHit: (m, o) => { chill(o, 0.45, 1600, BF.clock); if (!o.fly && Math.random() < 0.5) styleZone({ p }, 'ice', ...zPos(o), BF.unit * 0.06, 2000, { slow: 0.3 }); } });
    },
    duo_mint: (p, st, R, z, px, py, frz) => { // 冰电薄荷：扇形甩出 5 片冰碎
      const [tx, ty] = zPos(z); const a0 = Math.atan2(ty - BF.unit * 0.05 - py, tx - px);
      for (let k = 0; k < 5; k++) mvFly(p, 'ice', px, py - BF.unit * 0.05, z, { an: a0 + (k - 2) * 0.16, v: 0.0016, life: 520, img: 'fx_duo_mint_leaf', alt: 'fx_el_ice_shot', sz: 0.06, rot: true, dmg: st.dmg * 0.45, frz: frz && k === 2, onHit: EL_ON.ice });
    },
    // ---- 毒 ----
    paint_pea: (p, st, R, z, px, py, frz) => { // 颜料豆 毒药瓶：抛过去摔碎，地上一滩毒 3 秒
      const [tx, ty] = zPos(z);
      mvArc(p, 'poison', px, py - BF.unit * 0.05, tx, ty, { dur: 620, hgt: 0.24, img: 'fx_poison_bottle', alt: 'fx_psn_drop', sz: 0.07, spin: 0.012, dmg: st.dmg, frz, onLand: (m) => {
        mvSplash(m, m.tx, m.ty, BF.unit * 0.06, m.dmg); if (!z.fly) zones.push({ kind: 'cloud', p, x: m.tx, y: m.ty, r: BF.unit * 0.08, t: 0, dur: 3000, tick: 0, dps: m.dmg * 0.3 });
        booms.push({ kind: 'fx_psn_puddle', x: m.tx, y: m.ty + BF.unit * 0.02, r: BF.unit * 0.07, t: 0, dur: 600 }); fx.burst(m.tx, m.ty - BF.unit * 0.03, '#ce93d8', 8, 0.3);
      }, onHit: EL_ON.poison });
    },
    spore_pea: (p, st, R, z, px, py, frz) => { // 孢子几维鸟：一团孢子云慢慢飘过去，停在那儿变成毒雾
      mvFly(p, 'poison', px, py - BF.unit * 0.06, z, { v: 0.00055, turn: 0.003, life: 2200, img: 'fx_spore_cloud', sz: 0.1, wob: 0.012, dmg: st.dmg, frz, onHit: (m, o) => { EL_ON.poison(m, o); const [ox, oy] = zPos(o); zones.push({ kind: 'cloud', p, x: ox, y: oy - BF.unit * 0.02, r: BF.unit * 0.09, t: 0, dur: 2400, tick: 0, dps: m.dmg * 0.25 }); } });
    },
    duo_haw_stick: (p, st, R, z, px, py, frz) => { // 酸酸糖葫芦：糖葫芦签当毒针，哒哒哒连射 3 根
      for (let k = 0; k < 3; k++) mvFly(p, 'poison', px, py - BF.unit * 0.05, R[k % R.length], { delay: k * 90, v: 0.0021, img: 'fx_haw_needle', alt: 'fx_el_poison_shot', sz: 0.12, rot: true, dmg: st.dmg * 0.4, frz: frz && !k, onHit: EL_ON.poison });
    },
    duo_snow_apple: (p, st, R, z, px, py, frz) => bounce(p, 'poison', st, R, z, px, py, frz, { img: 'fx_poison_apple', alt: 'fx_el_poison_shot', hops: 3, k: 0.6, r: 0.06, onLand: (m, o) => { for (const q of foesNear(m.x, m.y, BF.unit * 0.06)) if (Math.random() < 0.4) { stun(q, 800); const [qx, qy] = zPos(q); fx.text(qx, qy - BF.unit * 0.16, 'zzz', '#e1bee7', 0.5); } }, onHit: EL_ON.poison }),
    pitcher_plant: (p, st, R, z, px, py, frz) => { // 猪笼草：伸长嘴一口咬住，叼着嚼
      mv({ type: 'bite', p, el: 'poison', x: px, y: py - BF.unit * 0.06, z, dur: 900, dmg: st.dmg * 2.2, frz, tick: 0, onHit: EL_ON.poison });
    },
    duo_passion: (p, st, R, z, px, py, frz) => { // 雷毒百香果：种子粘在身上，1 秒后毒爆
      mvFly(p, 'poison', px, py - BF.unit * 0.05, z, { turn: 0.006, img: 'fx_el_poison_shot', sz: 0.06, dmg: st.dmg * 0.4, frz, onHit: (m, o) => mv({ type: 'stick', p, el: 'poison', z: o, dur: 1000, dmg: st.dmg * 1.1 }) });
    },
    // ---- 电 ----
    kindbell: (p, st, R, z, px, py, frz) => { mvRing(p, 'thunder', px, py, st.range, { dur: 380, col: '255,241,118', zig: true, dmg: st.dmg, frz, onHit: EL_ON.thunder }); }, // 善良铃：铃一敲，一圈电环
    harmony_bell: (p, st, R, z, px, py, frz) => { mvPath(p, 'thunder', z, { style: 'elec', len: 0.55, v: 0.0013, back: 0.08, dmg: st.dmg, frz, onHit: EL_ON.thunder }); }, // 和睦铃：电顺着路面爬过去
    melody_shroom: (p, st, R, z, px, py, frz) => bounce(p, 'thunder', st, R, z, px, py, frz, { img: 'fx_mf_note', hitImg: 'fx_sound_hit', sz: 0.07, hops: 4, k: 0.7, r: 0.04, hgt: 0.12, dur: 320, onLand: (m) => fx.burst(m.x, m.y - BF.unit * 0.05, '#fff59d', 5, 0.25), onHit: EL_ON.thunder }), // 旋律菇：音符在怪头上一蹦一蹦
    jelly_shroom: (p, st, R, z, px, py, frz) => { // 水母菇：放出 2 只小电水母飘过去
      R.slice(0, 2).forEach((o, k) => mvFly(p, 'thunder', px + (k ? 1 : -1) * BF.unit * 0.04, py - BF.unit * 0.1, o, { an: -Math.PI / 2 + (k ? 0.6 : -0.6), v: 0.0006, turn: 0.004, life: 2600, wob: 0.01, img: 'fx_jellyfish', alt: BF.sprOf('jelly_shroom'), sz: 0.085, dmg: st.dmg * 1.3, frz: frz && !k, onHit: (m, q) => { stun(q, 300); const [qx, qy] = zPos(q); for (const n of foesNear(qx, qy, BF.unit * 0.14, q).slice(0, 2)) { const [nx, ny] = zPos(n); beams.push({ x1: qx, y1: qy - BF.unit * 0.05, x2: nx, y2: ny - BF.unit * 0.05, t: 0, zig: true, col: '200,230,255' }); hurt(n, m.dmg * 0.4, p, true); } } }));
    },
    cannon_shroom: (p, st, R, z, px, py, frz) => { // 加农菇：蓄力后一道电光束左右扫
      const [tx, ty] = zPos(z); const a = Math.atan2(ty - BF.unit * 0.05 - py, tx - px);
      mv({ type: 'beam', p, el: 'thunder', x: px, y: py - BF.unit * 0.07, an0: a - 0.35, an1: a + 0.35, L: st.range * 1.05, charge: 260, dur: 760, dmg: st.dmg * 1.2, frz, onHit: EL_ON.thunder });
    },
    duo_pepper: (p, st, R, z, px, py, frz) => { // 麻辣花椒：扇形甩出 3 道电弧
      R.slice(0, 3).forEach((o, k) => { const [ox, oy] = zPos(o); beams.push({ x1: px, y1: py - BF.unit * 0.06, x2: ox, y2: oy - BF.unit * 0.05, t: 0, zig: true, col: k % 2 ? '255,138,101' : '255,235,90' }); const m = { p, el: 'thunder', frz: frz && !k }; mvHit(m, o, st.dmg * 0.7); stun(o, 300); });
      fx.burst(px, py - BF.unit * 0.06, '#ffab91', 5, 0.25);
    },
    // ---- 光 ----
    star: (p, st, R, z, px, py, frz) => { // 星光果 圣光审判：光柱砸下，留审判印记
      const [tx, ty] = zPos(z); mvSky(p, 'light', tx, ty, { dur: 240, fall: 120, after: 320, style: 'pillar', warn: '255,224,130', dmg: st.dmg * 1.1, frz, onLand: (m) => mvSplash(m, m.x, m.y, BF.unit * 0.05, m.dmg, { area: false }), onHit: EL_ON.light });
    },
    wish_star: (p, st, R, z, px, py, frz) => { // 许愿蓝莓：许愿星先往上飞，再拐着弯追过去，炸成一圈小星星
      mvFly(p, 'light', px, py - BF.unit * 0.08, z, { an: -Math.PI / 2 + (Math.random() - 0.5), v: 0.0012, turn: 0.007, life: 1800, img: 'fx_star_bolt', alt: 'fx_el_light_shot', sz: 0.07, spin: 0.012, trail: true, dmg: st.dmg, frz, onHit: (m, o) => { EL_ON.light(m, o); const [ox, oy] = zPos(o); fx.burst(ox, oy - BF.unit * 0.05, '#fff59d', 8, 0.35); fx.burst(ox, oy - BF.unit * 0.05, '#90caf9', 5, 0.3); } });
    },
    glow_shroom: (p, st, R, z, px, py, frz) => { // 荧光菇：3 只萤火虫弯弯绕绕飞过去
      for (let k = 0; k < 3; k++) mvFly(p, 'light', px, py - BF.unit * 0.08, R[k % R.length], { delay: k * 120, an: -Math.PI / 2 + (k - 1) * 0.9, v: 0.0009, turn: 0.006, life: 2000, wob: 0.018, img: 'fx_firefly', alt: 'fx_mf_lamp', sz: 0.05, glow: '220,255,120', dmg: st.dmg * 0.75, frz: frz && !k, onHit: EL_ON.light });
    },
    lantern: (p, st, R, z, px, py, frz) => { mvPath(p, 'light', z, { style: 'wave', img: 'fx_mf_wave', len: 0.5, v: 0.0011, back: 0.06, sz: 0.13, dmg: st.dmg, frz, onHit: (m, o) => { EL_ON.light(m, o); o.litUntil = Math.max(o.litUntil || 0, BF.clock + 2500); } }); }, // 灯笼菇：一圈光波顺着路推出去
    duo_kumquat: (p, st, R, z, px, py, frz) => { // 金桔爆竹 烟花：爆竹冲上天，在怪群头上炸开，火花落一片
      const [tx, ty] = zPos(z);
      mvArc(p, 'light', px, py - BF.unit * 0.06, tx, ty - BF.unit * 0.35, { dur: 520, hgt: 0.15, img: 'fx_duo_firecracker', alt: 'fx_el_fire_shot', sz: 0.07, rot: true, dmg: st.dmg, frz, onLand: (m) => {
        booms.push({ kind: sprite('fx_firework') ? 'fx_firework' : 'fx_gl_nova', x: m.tx, y: m.ty, r: BF.unit * 0.16, t: 0, dur: 650, add: true }); sfx.boom?.();
        for (let k = 0; k < 5; k++) { const an = k * 1.26 + Math.random() * 0.4; const rr = BF.unit * (0.03 + Math.random() * 0.08); mvSky(p, 'light', tx + Math.cos(an) * rr, ty + Math.sin(an) * rr * 0.5, { dur: 140 + k * 50, fall: 140, dx: 0, warn: null, img: 'fx_el_light_shot', alt: null, dmg: m.dmg * 0.45, onLand: (n) => mvSplash(n, n.x, n.y, BF.unit * 0.05, n.dmg), onHit: EL_ON.fire }); }
      } });
    },
    // ---- 土 ----
    bamboo_pea: (p, st, R, z, px, py, frz) => { mvPath(p, 'earth', z, { style: 'spikes', img: 'fx_earth_spike', alt: 'fx_crystal_spike', len: 0.4, v: 0.001, sz: 0.1, dmg: st.dmg, frz, onHit: (m, o) => { stun(o, 250); o.hopAt = BF.clock; } }); }, // 竹节豆 岩脊
    iron_pea: (p, st, R, z, px, py, frz) => { mvRing(p, 'earth', px, py, st.range, { dur: 420, col: '188,170,164', img: 'fx_shockwave', quake: true, dmg: st.dmg * 0.75, frz, onHit: (m, o) => { stun(o, 300); o.hopAt = BF.clock; } }); fx.shake(2, 120); }, // 铁甲豆：跺地，一圈地震波
    tank_pea: (p, st, R, z, px, py, frz) => { mvPath(p, 'earth', z, { style: 'roll', img: 'fx_boulder', alt: 'skill_cannon_ball', len: 0.55, v: 0.0009, back: 0.1, sz: 0.12, dmg: st.dmg * 1.1, frz, onHit: (m, o) => { if (!o.boss && !o.fly) o.dist = Math.max(1, o.dist - lenOf(o) * 0.025); stun(o, 260); o.hopAt = BF.clock; m.bumpAt = m.t; fx.shake(1.5, 90); const [zx, zy] = zPos(o); fx.burst(zx, zy - BF.unit * 0.02, '#bcaaa4', 5, 0.25); } }); }, // 菠萝蜜坦克：推一块大石头顺着路滚
    sprout: (p, st, R, z, px, py, frz) => { const [tx, ty] = zPos(z); mvSky(p, 'earth', tx, ty, { dur: 200, fall: 0, after: 380, style: 'spike', warn: '160,120,80', img: 'fx_earth_spike', alt: 'fx_crystal_spike', sz: 0.13, dmg: st.dmg, frz, onLand: (m) => mvSplash(m, m.x, m.y, BF.unit * 0.05, m.dmg, { area: false }), onHit: (m, o) => { stun(o, 300); o.hopAt = BF.clock; } }); }, // 技能芽：脚下顶出岩刺
    duo_wheat: (p, st, R, z, px, py, frz) => { // 金麦穗：扇形甩出 5 根麦芒
      const [tx, ty] = zPos(z); const a0 = Math.atan2(ty - BF.unit * 0.05 - py, tx - px);
      for (let k = 0; k < 5; k++) mvFly(p, 'earth', px, py - BF.unit * 0.05, z, { an: a0 + (k - 2) * 0.14, v: 0.0018, life: 560, img: 'fx_wheat_dart', alt: 'fx_el_earth_shot', sz: 0.11, rot: true, dmg: st.dmg * 0.42, frz: frz && k === 2, onHit: EL_ON.earth });
    },
    picnic_shroom: (p, st, R, z, px, py, frz) => { // 野餐菇：泥巴弹糊脸，走慢、走歪
      const [tx, ty] = zPos(z);
      mvArc(p, 'earth', px, py - BF.unit * 0.05, tx, ty - BF.unit * 0.04, { dur: 560, hgt: 0.2, img: 'fx_dirt_mound', alt: 'fx_el_earth_shot', sz: 0.07, spin: 0.01, dmg: st.dmg, frz, onLand: (m) => { mvSplash(m, m.tx, m.ty + BF.unit * 0.04, BF.unit * 0.07, m.dmg); booms.push({ kind: 'fx_dust', x: m.tx, y: m.ty, r: BF.unit * 0.07, t: 0, dur: 500 }); for (const o of foesNear(m.tx, m.ty + BF.unit * 0.04, BF.unit * 0.07)) { chill(o, 0.5, 2000, BF.clock); o.mudUntil = BF.clock + 2000; } } });
    },
  };
  // 招式伤害校准：12-20 每株各测 8 秒（3 只扎堆、3 只分散两种），和以前的打法比，差太多的拉回来（范围大的打得少、单体的打得多）
  const MV_K = { kindbell: 0.25, bamboo_pea: 0.27, iron_pea: 0.3, tank_pea: 0.27, duo_wheat: 0.37, harmony_bell: 0.45, star: 2.6, duo_haw_stick: 2, sprout: 2, duo_passion: 0.6, pitcher_plant: 0.6,
    picnic_shroom: 1.6, duo_snow_apple: 1.5, comet: 0.75, wizard: 0.65, jelly_shroom: 0.65, duo_lychee: 1.3, paint_pea: 1.3, wish_star: 1.4, glow_shroom: 1.15, melody_shroom: 1.8, magic_shroom: 0.75,
    spore_pea: 1.5, rocket: 0.75, crystal_shroom: 1.15, archmage: 0.75, lantern: 0.65, duo_kumquat: 1.3, duo_roast_yam: 1.1 };
  // ---- 12-22 觉醒后自己的普攻（一株一种，先做 6 株样板；没写的用原来的打法）----
  const MV_AW = {
    ice_pea: (p, st, R, z, px, py, frz) => { // 冰龙弹：穿过 2 只，飞过的地方留一条冰道
      const h = BF.mouthXY(p); // 雪球从手里出来，再并到原来的路线上（只管画）
      mvFly(p, 'ice', px, py - BF.unit * 0.08, z, { mo: h && [h[0] - px, h[1] - py + BF.unit * 0.08], hitImg: 'fx_icebean_hit', v: 0.0012, turn: 0.004, pierce: true, maxHit: 2, life: 1300, img: 'fx_icebean_shot', alt: 'fx_el_ice_shot', sz: 0.12, rot: true, up: true, dmg: st.dmg * 0.72, frz, onHit: EL_ON.ice, step: 0.06,
        drop: (m) => { const n = zones.filter((q) => q.kind === 'ice' && q.p === p); if (n.length < 6) zones.push({ kind: 'ice', x: m.x, y: m.y + BF.unit * 0.06, r: BF.unit * 0.045, t: 0, dur: 1300, p, tick: 0, slow: 0.25 }); } });
    },
    corn: (p, st, R, z, px, py, frz) => { // 先一把玉米粒，再补一发黄油弹（粘住 0.6 秒）
      const [tx, ty] = zPos(z);
      for (let k = 0; k < 5; k++) { const o = R[k % R.length]; const [ox, oy] = zPos(o); mvArc(p, 'light', px, py - BF.unit * 0.08, ox + (k % 2 ? 1 : -1) * BF.unit * 0.012, oy, { delay: k * 55, dur: 430, hgt: 0.16, img: 'fx_popcorn', sz: 0.045, spin: 0.02, dmg: st.dmg * 0.16, hitR: 0.03, onLand: (m) => mvSplash(m, m.tx, m.ty, BF.unit * 0.05, m.dmg) }); }
      mvArc(p, 'earth', px, py - BF.unit * 0.08, tx, ty, { delay: 330, dur: 620, hgt: 0.3, img: 'fx_honey_puddle', sz: 0.09, spin: 0.008, dmg: st.dmg * 0.55, frz, onLand: (m) => { mvSplash(m, m.tx, m.ty, BF.unit * 0.09, m.dmg); for (const o of foesNear(m.tx, m.ty, BF.unit * 0.09)) stun(o, 600); booms.push({ kind: 'fx_honey_puddle', x: m.tx, y: m.ty + BF.unit * 0.01, r: BF.unit * 0.08, t: 0, dur: 700 }); fx.burst(m.tx, m.ty - BF.unit * 0.03, '#ffe082', 8, 0.35); } });
    },
    archmage: (p, st, R, z) => { // 三个小法阵一个接一个炸，后面的踩着前面的节奏
      for (let k = 0; k < 3; k++) {
        const o = R[k] || z; const [tx, ty] = zPos(o); const jx = R[k] ? 0 : (k - 1) * BF.unit * 0.06;
        mvSky(p, 'ice', tx + jx, ty, { dur: 320 + k * 170, fall: 150, dx: 0.02, img: 'fx_icicle', alt: 'fx_crystal_spike', sz: 0.12, down: true, dmg: st.dmg * 1.35, r: 0.075, warn: '120,170,255', onLand: (m) => { mvSplash(m, m.x, m.y, BF.unit * 0.075, m.dmg); booms.push({ kind: 'fx_mf_rune', x: m.x, y: m.y, r: BF.unit * 0.1, t: 0, dur: 460, add: true }); booms.push({ kind: 'fx_el_ice_hit', x: m.x, y: m.y - BF.unit * 0.04, r: BF.unit * 0.075, t: 0, dur: 340 }); fx.shake(1.2, 70); }, onHit: EL_ON.ice });
      }
    },
  };
  // 火龙觉醒：嘴里的火烧到以后，再从烧到的地方顺着路拐弯烧过去（arena.js 的 singes 等火飞到才调）
  function awFlame(p, st, z) { mvPath(p, 'fire', z, { style: 'flame', back: 0, len: 0.42, v: 0.0008, sz: 0.1, dmg: st.dmg * 0.45, onHit: EL_ON.fire }); }
  // 太阳神花觉醒：阳光柱落下后跟着那只怪物走 2.4 秒，它倒下了就去找旁边的
  function sunFollow(p, z, dmg) { const [x, y] = zPos(z); mv({ type: 'follow', p, el: 'light', z, x, y, dur: 2400, dmg, tick: 0 }); }
  // 派兵的双生植物（雷电莲藕、臭臭魔芋）自己不打，换它们的副招
  const MV_ALT = {
    duo_lotus_root: (p, st, R, z) => { // 雷电莲藕：在怪附近的路边插一根避雷针，5 秒里天雷一直劈旁边的
      const [tx, ty] = zPos(z); mv({ type: 'rod', p, el: 'thunder', x: tx + BF.unit * 0.05, y: ty + BF.unit * 0.03, dur: 5000, next: 300, dmg: st.dmg * 0.65 });
    },
    duo_konjac: (p, st, R, z) => { // 臭臭魔芋：一圈臭气，熏得怪掉头往回走一段
      const [tx, ty] = zPos(z); mvRing(p, 'poison', tx, ty, BF.unit * 0.14, { dur: 520, col: '174,213,129', img: 'fx_stink_cloud', alt: 'fx_duo_stink', stink: true, dmg: st.dmg * 0.42, onHit: (m, o) => { EL_ON.poison(m, o); if (!o.boss) { o.fearUntil = BF.clock + 900; o.dist = Math.max(1, o.dist - BF.unit * 0.06); } } });
    },
  };
  // 弹跳：落到第一只身上，再蹦到旁边的，一共 hops 下
  function bounce(p, el, st, R, z, px, py, frz, o) {
    const [tx, ty] = zPos(z); const left = { n: o.hops - 1, seen: new Set([z]) };
    const land = (m) => {
      mvSplash(m, m.tx, m.ty, BF.unit * o.r, m.dmg); o.onLand?.(m);
      if (left.n-- <= 0) return;
      const nx = foesNear(m.tx, m.ty, BF.unit * 0.3).filter((q) => !left.seen.has(q)).sort((a, b) => Math.hypot(zPos(a)[0] - m.tx, zPos(a)[1] - m.ty) - Math.hypot(zPos(b)[0] - m.tx, zPos(b)[1] - m.ty))[0];
      let qx; let qy; if (nx) { left.seen.add(nx); [qx, qy] = zPos(nx); } else { const zz = m.lz && !m.lz.dead ? m.lz : z; const d = Math.max(0, zz.dist - BF.unit * 0.12); [qx, qy] = posAt(d, zz.pi || 0); }
      mvArc(p, el, m.tx, m.ty, qx, qy, { img: m.img, alt: m.alt, sz: m.sz, spin: m.spin, hitImg: m.hitImg, onLand: m.onLand, onHit: m.onHit, aw: m.aw, dur: Math.round((o.dur || 480) * 0.75), dmg: m.dmg * 0.85, hgt: o.hgt ? o.hgt * 0.7 : 0.1, lz: nx || m.lz });
    };
    mvArc(p, el, px, py - BF.unit * 0.05, tx, ty, { dur: o.dur || 480, hgt: o.hgt || 0.16, img: o.img, alt: o.alt, sz: o.sz || 0.075, spin: 0.014, dmg: st.dmg * o.k, frz, lz: z, hitImg: o.hitImg, onLand: land, onHit: o.onHit });
  }
  function mvsAct(ms) {
    GP.tick(ms);
    for (const m of mvs) {
      if (m.delay > 0) { m.delay -= ms; continue; }
      m.t += ms;
      if (m.type === 'gp') m.act(m, ms); // 小游戏限定植物自己走路、自己画的（arena-game.js）
      else if (m.type === 'fly') {
        if (m.turn && m.z && !m.z.dead) { const [tx, ty] = zPos(m.z); const want = Math.atan2(ty - BF.unit * 0.05 - m.y, tx - m.x); let d = want - m.an; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; m.an += Math.max(-m.turn * ms, Math.min(m.turn * ms, d)); }
        else if (m.turn && (!m.z || m.z.dead)) { const nz = foesNear(m.x, m.y, BF.unit * 0.4)[0]; if (nz) m.z = nz; }
        m.x += Math.cos(m.an) * m.v * ms; m.y += Math.sin(m.an) * m.v * ms;
        for (const z of foesNear(m.x, m.y + BF.unit * 0.05, BF.unit * (0.045 + m.sz * 0.15))) {
          if (m.hit.has(z)) continue; m.hit.add(z); mvHit(m, z, m.dmg);
          if (!m.pierce || (m.maxHit && m.hit.size >= m.maxHit)) { m.done = true; mvEnd(m, m.x, m.y); break; }
        }
        if (m.drop && (m.dropD = (m.dropD || 0) + m.v * ms) >= BF.unit * m.step) { m.dropD = 0; m.drop(m); }
        if (m.t > m.life || m.x < -BF.unit || m.x > BF.w + BF.unit || m.y < -BF.unit || m.y > BF.h + BF.unit) m.done = true;
      } else if (m.type === 'arc') {
        // 12-20 夜：新招式的抛物线也跟着落点那只怪走（以前出手时落点定死，白雪毒苹果这些飞半秒怪就走开了，第一下经常砸空）；
        // 那只半路死了，就落到旁边另一只身上；附近都没怪就落在原地
        if (!m.lk) {
          m.lk = true; const z0 = m.lz && !m.lz.dead && m.lz.dist > 0 ? m.lz : null; m.lz = null; let bd = BF.unit * 0.12;
          for (const z of z0 ? [z0] : zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); const d = Math.hypot(zx - m.tx, zy - m.ty); if (z === z0 || d < bd) { bd = d; m.lz = z; m.ldx = m.tx - zx; m.ldy = m.ty - zy; } }
        } else if (m.lz && (m.lz.dead || m.lz.dist <= 0)) {
          const ox = m.tx; const oy = m.ty; m.lz = null; let bd = BF.unit * 0.16;
          for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); const d = Math.hypot(zx - ox, zy - oy); if (d < bd) { bd = d; m.lz = z; m.ldx = 0; m.ldy = 0; } }
        }
        if (m.lz) { const [zx, zy] = zPos(m.lz); m.tx = zx + m.ldx; m.ty = zy + m.ldy; }
        const u = Math.min(1, m.t / m.dur); m.x = m.sx + (m.tx - m.sx) * u; m.y = m.sy + (m.ty - m.sy) * u - Math.sin(u * Math.PI) * m.hgt;
        if (u >= 1) { m.done = true; m.x = m.tx; m.y = m.ty; if (m.img !== 'fx_mf_note') mvEnd(m, m.x, m.y - BF.unit * m.sz * 0.2); m.onLand?.(m); }
      } else if (m.type === 'path') {
        // 12-20 夜滚石：撞上怪那下顿一顿（0.14 秒只走四分之一），然后接着滚；按走过的路程转（真的在滚，不是摆）
        const sp = m.style === 'roll' && m.bumpAt != null && m.t - m.bumpAt < 140 ? 0.25 : 1;
        m.d -= m.v * ms * sp; const [x, y] = posAt(Math.max(0, m.d), m.pi);
        if (m.style === 'roll') { const dx = x - m.x; if (Math.abs(dx) > 0.01) m.dir = Math.sign(dx); m.rot = (m.rot || 0) + (m.dir || 1) * (m.v * ms * sp) / (BF.unit * m.sz * 0.425); }
        m.x = x; m.y = y;
        m.step += m.v * ms; if (m.step >= BF.unit * 0.045) { m.step = 0; m.trail.push({ x, y, t: m.t }); }
        for (const z of zombies) { if (z.dead || z.dist <= 0 || (z.pi || 0) !== m.pi || m.hit.has(z) || !seen(z)) continue; if (Math.abs(z.dist - m.d) < BF.unit * 0.04) { m.hit.add(z); mvHit(m, z, m.dmg, { area: true }); } }
        if (m.d <= m.d1 || m.d <= 0) m.done = true;
      } else if (m.type === 'ring') {
        const rr = m.R * Math.min(1, m.t / m.dur);
        for (const z of foesNear(m.x, m.y, rr)) { if (m.hit.has(z)) continue; m.hit.add(z); mvHit(m, z, m.dmg, { area: true }); }
        if (m.t > m.dur + 200) m.done = true;
      } else if (m.type === 'sky') {
        if (!m.landed && m.t >= m.dur) { m.landed = true; if (m.style !== 'spike' && m.style !== 'pillar') mvEnd(m, m.x, m.y - BF.unit * m.sz * 0.2); m.onLand?.(m); }
        if (m.t >= m.dur + m.after) m.done = true;
      } else if (m.type === 'beam') {
        if (m.t > m.charge) {
          const u = Math.min(1, (m.t - m.charge) / (m.dur - m.charge)); const an = m.an0 + (m.an1 - m.an0) * u; const ux = Math.cos(an); const uy = Math.sin(an);
          for (const z of zombies) { if (z.dead || z.dist <= 0 || !seen(z) || m.hit.has(z)) continue; const [zx, zy0] = zPos(z); const zy = zy0 - BF.unit * 0.05; const k = (zx - m.x) * ux + (zy - m.y) * uy; if (k < 0 || k > m.L || Math.abs((zx - m.x) * uy - (zy - m.y) * ux) > BF.unit * 0.05) continue; m.hit.add(z); mvHit(m, z, m.dmg, { area: true }); }
        }
        if (m.t > m.dur + 150) m.done = true;
      } else if (m.type === 'follow') {
        if (m.z.dead || m.z.dist <= 0) { const nz = foesNear(m.x, m.y, BF.unit * 0.3)[0]; if (nz) m.z = nz; else if (m.t < m.dur - 200) m.t = m.dur - 200; }
        if (!m.z.dead) { const [zx, zy] = zPos(m.z); const k = Math.min(1, ms / 110); m.x += (zx - m.x) * k; m.y += (zy - m.y) * k; }
        if (m.t - m.tick >= 300) { m.tick = m.t; for (const z of foesNear(m.x, m.y, BF.unit * 0.075)) mvHit(m, z, m.dmg / 8, { area: true, noFx: true }); fx.burst(m.x, m.y - BF.unit * 0.03, '#ffe082', 3, 0.25); }
        if (m.t > m.dur) m.done = true;
      } else if (m.type === 'bite') {
        if (m.z.dead && m.t < 200) m.done = true;
        if (m.t > 160 && m.t < m.dur - 160 && m.t - (m.tick || 0) >= 180) { m.tick = m.t; mvHit(m, m.z, m.dmg / 4, { area: m.t > 200, noFx: m.t > 200 }); if (!m.z.dead) stun(m.z, 220); const [zx, zy] = zPos(m.z); fx.burst(zx, zy - BF.unit * 0.05, '#aed581', 3, 0.2); }
        if (m.t > m.dur) m.done = true;
      } else if (m.type === 'rod') {
        if (m.t >= m.next) {
          const z = foesNear(m.x, m.y, BF.unit * 0.22)[0];
          if (z) { m.next = m.t + 750; const [zx, zy] = zPos(z); m.bolt = { x: zx, y: zy, t: m.t }; mvHit(m, z, m.dmg, { air: true }); stun(z, 250); scorches.push({ x: zx, y: zy + BF.unit * 0.01, r: BF.unit * 0.045, t: 0, dur: 1500 }); fx.shake(1.5, 80); }
          else m.next = m.t + 200;
        }
        if (m.t > m.dur) m.done = true;
      } else if (m.type === 'stick') {
        if (m.t >= m.dur || m.z.dead) { const [zx, zy] = zPos(m.z); m.done = true; mvSplash(m, zx, zy, BF.unit * 0.09, m.dmg); booms.push({ kind: 'fx_psn_cloud', x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.09, t: 0, dur: 520 }); fx.burst(zx, zy - BF.unit * 0.05, '#ba68c8', 8, 0.35); fx.burst(zx, zy - BF.unit * 0.05, '#fff176', 5, 0.3); }
      }
    }
    for (let i = mvs.length - 1; i >= 0; i--) if (mvs[i].done) mvs.splice(i, 1);
  }
  const st4 = (m) => m.img === 'fx_star_bolt' && FX4.has(m.img); // 新的星星带尾巴：头朝着飞，不打转
  const live = (n, t, dur) => (FX4.has(n) ? fxLive(n, t, dur) : null); // 12-31 重画的四格
  function mvImg(m) { return (m.im && m.im()) || live(m.img, m.t) || spr2(m.img, m.alt); }
  // 12-31 飞出去的东西打中、落地：接着播它自己的炸开、散掉两格（穿着皮肤的照旧用皮肤的）
  function mvEnd(m, x, y) { if (FX4.has(m.img) && !BF.skinShotOf(m.p) && !(m.im && m.im())) booms.push({ kind: m.img, x, y, r: BF.unit * m.sz * 0.62, t: 0, dur: 260, u0: 0.47 }); }
  // 滚石图上自带风线和尘土，转起来会跟着转 → 只抠出石头那块圆（图 256×206，石头中心约 (150,100)、半径 88），缓存一张
  let boulderC; function boulderBall(im) {
    if (FX4.has('fx_boulder')) return null; if (boulderC !== undefined) return boulderC; if (!im || !/boulder/.test(im.src || '')) return null; // 新图就是一颗干净的圆石头，不用抠
    try { const S = 160; const c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'); const k = im.width / 256;
      g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip(); g.drawImage(im, (150 - 88) * k, (100 - 88) * k, 176 * k, 176 * k, 0, 0, S, S); boulderC = c; } catch { boulderC = null; }
    return boulderC;
  }
  function drawMvImg(im, x, y, s, an = 0, a = 1, up = false) { if (!im) return; const hh = s * (im.height / im.width); ctx.save(); ctx.translate(x, y); if (an) ctx.rotate(an); if (up && Math.cos(an) < -0.3) ctx.scale(1, -1); /* up：往左飞也别倒着（皮肤的子弹） */ ctx.globalAlpha = a; ctx.drawImage(im, -s / 2, -hh / 2, s, hh); ctx.restore(); }
  function drawWarn(x, y, r, rgb, k) { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5); ctx.globalAlpha = 0.18 + 0.3 * k; ctx.fillStyle = `rgb(${rgb})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.8; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * (1.15 - 0.15 * k), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // 12-26 新皮肤的特殊打法（顺路滚、脚下顶出来、钻地、雷球、回旋镖）也换成皮肤自己的子弹；别的皮肤照旧
  const v3Shot = (p, age) => (p && BF.plantSkin(p.key).vfx && BF.skinShotOf(p, age)) || null;
  // back：先画的那一遍，在植物后面：光柱挨着自己身子的那一段、写了 under 的（十字火）；脸一直看得见（2027-01-01）
  function drawMvs(now, back = false) {
    const gc = ctx.globalCompositeOperation;
    for (const m0 of mvs) {
      if (m0.delay > 0) continue;
      if (m0.type !== 'beam' && (m0.type === 'ring' || !!m0.under?.(m0)) !== back) continue; // 往外扩的圈贴着地，画在植物后面，不从脸上划过
      if (m0.type === 'gp') { m0.paint?.(m0, now); continue; }
      const mq = (m0.type === 'fly' || m0.type === 'arc') && m0.p && BF.fromMouth(m0, m0.p, m0.x, m0.y, m0.t, m0.type === 'arc' ? m0.dur : 0); const m = mq ? Object.create(m0) : m0; if (mq) { m.x += mq[0]; m.y += mq[1]; }
      const rgb = EL_RGB[m.el] || '255,255,255'; const sks = (m.type === 'fly' || m.type === 'arc') && BF.skinShotOf(m.p, m.t); const im = sks ? sks.im : mvImg(m); // 12-22 飞出去的都换成皮肤的子弹（朝飞的方向转）
      if (m.aw && !m.up) BF.softGlow(m.x, m.y, BF.unit * 0.07, '255,210,90', 0.6);
      if (m.type === 'fly') {
        const wob = m.wob ? Math.sin(m.t / 110) * BF.unit * m.wob : 0; const mk = m.mo ? Math.max(0, 1 - m.t / 200) ** 2 : 0; const x = m.x - Math.sin(m.an) * wob + (mk && m.mo[0] * mk); const tl = sks ? (Math.cos(m.an) < -0.3 ? -sks.tilt : sks.tilt) : 0; /* 离手那格画的时候是抬着头的 */ const y = m.y + Math.cos(m.an) * wob + (mk && m.mo[1] * mk);
        if (!sks && !m.up) BF.softGlow(x, y, BF.unit * m.sz * 0.75, m.glow || rgb, 0.55); // 皮肤的子弹自己带光
        if (m.trail) for (let k = 1; k <= 3; k++) drawMvImg(im, x - Math.cos(m.an) * BF.unit * 0.03 * k, y - Math.sin(m.an) * BF.unit * 0.03 * k, BF.unit * m.sz * (1 - k * 0.15), m.rot || sks ? m.an : 0, 0.35 - k * 0.09, !!sks || !!m.up);
        drawMvImg(im, x, y, BF.unit * (sks ? Math.max(0.1, m.sz) : m.sz), sks ? m.an + tl : m.rot || st4(m) ? m.an : m.spin ? m.t * m.spin : 0, 1, !!sks || !!m.up);
      } else if (m.type === 'arc') {
        const u = Math.min(1, m.t / m.dur); const gx = m.sx + (m.tx - m.sx) * u; const gy = m.sy + (m.ty - m.sy) * u;
        ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(gx, gy + BF.unit * 0.02, BF.unit * 0.025, BF.unit * 0.01, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        if (!sks) BF.softGlow(m.x, m.y, BF.unit * m.sz * 0.7, rgb, 0.5);
        const an = m.rot || sks ? Math.atan2((m.ty - m.sy) - Math.cos(u * Math.PI) * m.hgt * Math.PI, m.tx - m.sx) : m.spin ? m.t * m.spin : 0;
        drawMvImg(im, m.x, m.y, BF.unit * (sks ? Math.max(0.1, m.sz) : m.sz), an, 1, !!sks);
      } else if (m.type === 'path') {
        const vp = v3Shot(m.p, m.t);
        if (vp && m.style !== 'roll' && m.style !== 'spikes') { const [ax, ay] = posAt(Math.max(0, m.d + BF.unit * 0.02), m.pi); const py = m.y - BF.unit * 0.04; const an = Math.atan2(m.y - ay, m.x - ax); drawMvImg(vp.im, m.x, py, BF.unit * 0.14, an + (Math.cos(an) < -0.3 ? -vp.tilt : vp.tilt), 1, true); continue; } // 往左滚也别倒着
        if (vp && m.style === 'spikes') drawMvImg(vp.im, m.x, m.y - BF.unit * 0.05, BF.unit * 0.12, m.t / 200);
        if (m.style === 'spikes') for (const s of m.trail) { const tt = m.t - s.t; const g = tt < 90 ? tt / 90 : tt < 420 ? 1 : Math.max(0, 1 - (tt - 420) / 250); if (g <= 0 || !im) continue; const sh = BF.unit * m.sz * g; const sw = sh * (im.width / im.height); ctx.globalAlpha = 1; ctx.drawImage(live(m.img, tt, 670) || im, s.x - sw / 2, s.y + BF.unit * 0.02 - sh, sw, sh); }
        else if (m.style === 'elec') {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#fff59d'; ctx.shadowColor = '#ffeb3b'; ctx.shadowBlur = 10; ctx.lineWidth = 2.5;
          const pts = m.trail.slice(-8).concat([{ x: m.x, y: m.y }]);
          ctx.beginPath(); pts.forEach((s, k) => { const jx = s.x + (Math.random() - 0.5) * BF.unit * 0.025; const jy = s.y + (Math.random() - 0.5) * BF.unit * 0.02; k ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); }); ctx.stroke(); ctx.restore();
          BF.softGlow(m.x, m.y, BF.unit * 0.05, '255,240,120', 0.9);
        } else if (m.style === 'roll') { // 12-20 夜：石头从图里抠出圆的那块，按路程转；地上一块影子；撞到怪蹦一下、压扁一点
          const ball = vp ? null : boulderBall(im); const D = BF.unit * m.sz * 0.85; const r = D / 2;
          const bu = m.bumpAt != null ? (m.t - m.bumpAt) / 220 : 1; const hop = bu < 1 ? Math.sin(bu * Math.PI) * BF.unit * 0.022 : 0; const sq = bu < 0.35 ? 1 - 0.1 * Math.sin((bu / 0.35) * Math.PI) : 1;
          ctx.save(); ctx.globalAlpha = 0.28 * (1 - hop / (BF.unit * 0.05)); ctx.fillStyle = '#3e2723'; ctx.beginPath(); ctx.ellipse(m.x, m.y + BF.unit * 0.004, r * 0.9, r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          ctx.save(); ctx.translate(m.x, m.y - r * sq - hop); ctx.scale(2 - sq, sq);
          if (ball) { ctx.save(); ctx.rotate(m.rot || 0); ctx.drawImage(ball, -r, -r, D, D); ctx.restore();
            const sh = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(0.65, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(40,25,15,.35)');
            ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          } else drawMvImg(vp ? vp.im : im, 0, 0, vp ? D * 1.25 : im ? D * 1.04 * (im.width / im.height) : D, m.rot || 0);
          ctx.restore();
          if (Math.random() < 0.22) puffs.push({ x: m.x - (m.dir || 1) * r * 0.8, y: m.y - BF.unit * 0.005, r: BF.unit * 0.022, t: 0, dur: 360, col: '#d7ccc8' });
        }
        else if (m.style === 'flame') { const bf = sprite('fx_fire'); for (const s of m.trail.concat([{ x: m.x, y: m.y, t: m.t }])) { const tt = m.t - s.t; const g = Math.max(0, 1 - tt / 520); if (g <= 0) continue; const S = BF.unit * m.sz * (0.7 + 0.5 * g); BF.softGlow(s.x, s.y - S * 0.3, S * 0.8, '255,140,40', 0.5 * g); drawMvImg(bf, s.x, s.y - S * 0.35, S, Math.sin((m.t + s.t) / 90) * 0.15, g); } }
        else if (m.style === 'tornado') { const s = BF.unit * m.sz * (1 + 0.06 * Math.sin(m.t / 60)); BF.softGlow(m.x, m.y - s * 0.5, s * 0.6, rgb, 0.6); if (im) { const hh = s * (im.height / im.width); ctx.globalAlpha = 0.95; ctx.drawImage(im, m.x - s / 2 + Math.sin(m.t / 80) * BF.unit * 0.008, m.y + BF.unit * 0.02 - hh, s, hh); } }
        else if (m.style === 'wave') { const [ax, ay] = posAt(Math.max(0, m.d + BF.unit * 0.02), m.pi); const an = Math.atan2(m.y - ay, m.x - ax); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(m.x, m.y - BF.unit * 0.03, BF.unit * 0.08, rgb, 0.8); drawMvImg(im, m.x, m.y - BF.unit * 0.03, BF.unit * m.sz, an, 0.9); ctx.globalCompositeOperation = gc; }
      } else if (m.type === 'ring') {
        const u = Math.min(1, m.t / m.dur); const rr = m.R * u; const a = m.t > m.dur ? Math.max(0, 1 - (m.t - m.dur) / 200) : 1;
        ctx.save(); ctx.translate(m.x, m.y + BF.unit * 0.02); ctx.scale(1, 0.5);
        ctx.globalAlpha = 0.22 * a; ctx.fillStyle = `rgb(${m.col})`; ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = `rgb(${m.col})`; ctx.lineWidth = BF.unit * 0.014;
        if (m.zig) { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const an = (k / 40) * Math.PI * 2; const r2 = rr + (k % 2 ? 1 : -1) * BF.unit * 0.012; k ? ctx.lineTo(Math.cos(an) * r2, Math.sin(an) * r2) : ctx.moveTo(Math.cos(an) * r2, Math.sin(an) * r2); } ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
        if (im && (m.stink || m.img === 'fx_frost')) for (let k = 0; k < 6; k++) { const an = k * 1.05 + 0.3; const ix = Math.cos(an) * rr * 0.75; const iy = Math.sin(an) * rr * 0.375 - BF.unit * 0.01; if (!m.stink && Math.abs(ix) < BF.unit * 0.1 && iy > -BF.unit * 0.13 && iy < BF.unit * 0.08) continue; /* 冰花还贴着自己身子时不画，出了身子才露，不糊在脸上 */ drawMvImg(im, m.x + ix, m.y + iy, BF.unit * 0.08, 0, 0.8 * a); }
        if (m.quake) for (let k = 0; k < 8; k++) { const an = k * 0.785; if (Math.random() < 0.4) fx.burst(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr * 0.5, '#a1887f', 1, 0.15); }
      } else if (m.type === 'sky') {
        const k = Math.min(1, m.t / m.dur);
        if (m.warn && !m.landed) drawWarn(m.x, m.y + BF.unit * 0.015, m.r, m.warn, k);
        if (m.style === 'pillar') {
          const tt = m.t - (m.dur - m.fall); const bm = fxLive('fx_sun_beam', tt, m.fall + m.after); if (bm && tt > 0) { const drop = Math.min(1, tt / m.fall); const a = m.landed ? Math.max(0, 1 - (m.t - m.dur) / m.after) : 1; const bw = BF.unit * 0.11; const top = m.y - BF.unit * 0.85; if (!FX4.has('fx_sun_beam')) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(bm, m.x - bw / 2, top, bw, (m.y + BF.unit * 0.02 - top) * drop); ctx.globalCompositeOperation = gc; BF.softGlow(m.x, m.y, BF.unit * 0.07, '255,230,140', 0.8 * a); }
        } else if (m.style === 'spike' && v3Shot(m.p)) { // 皮肤的子弹从头顶掉下来，落地蹦一下
          const u2 = m.landed ? Math.min(1, (m.t - m.dur) / m.after) : 0; const y = m.landed ? Math.abs(Math.sin(u2 * Math.PI * 2)) * BF.unit * 0.05 * (1 - u2) : BF.unit * 0.5 * (1 - k * k);
          drawMvImg(v3Shot(m.p).im, m.x, m.y - BF.unit * 0.03 - y, BF.unit * 0.12, m.t / 160, 1 - Math.max(0, u2 - 0.6) / 0.4);
        } else if (m.style === 'spike') {
          if (m.landed && im) { const tt = m.t - m.dur; const g = tt < 90 ? tt / 90 : Math.max(0, 1 - (tt - 200) / 180); const sh = BF.unit * m.sz * Math.min(1, g); const sw = sh * (im.width / im.height); ctx.globalAlpha = 1; ctx.drawImage(live(m.img, tt, 380) || im, m.x - sw / 2, m.y + BF.unit * 0.02 - sh, sw, sh); }
        } else if (!m.landed && m.t > m.dur - m.fall) {
          const u = (m.t - (m.dur - m.fall)) / m.fall; const fx2 = m.x + m.dx * (1 - u); const fy = m.y - BF.unit * 0.7 * (1 - u);
          BF.softGlow(fx2, fy, BF.unit * m.sz * 0.6, rgb, 0.7);
          const vs = m.down && BF.plantSkin(m.p.key).vfx && BF.skinShotOf(m.p); // 12-26 星月魔女：掉下来的冰棱换成小月牙（图朝右画的，转成头朝下）
          if (vs) drawMvImg(vs.im, fx2, fy, BF.unit * m.sz, Math.PI / 2); else drawMvImg(im, fx2, fy, BF.unit * m.sz, m.down ? 0 : Math.atan2(BF.unit * 0.7, -m.dx) - Math.PI / 4);
        }
      } else if (m.type === 'follow') {
        const bm = fxLive('fx_sun_beam', m.t, m.dur); const a = Math.min(1, m.t / 160, (m.dur - m.t) / 220); const bw = BF.unit * 0.13; const H = BF.unit * 0.85;
        BF.softGlow(m.x, m.y, BF.unit * 0.11, '255,215,90', 0.8 * a); if (bm && a > 0) { if (!FX4.has('fx_sun_beam')) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.8 + 0.2 * Math.sin(m.t / 70)); ctx.drawImage(bm, m.x - bw / 2, m.y + BF.unit * 0.02 - H, bw, H); ctx.globalCompositeOperation = gc; }
      } else if (m.type === 'beam') {
        if (m.t < m.charge) { if (!back) continue; const k = m.t / m.charge; BF.softGlow(m.x, m.y, BF.unit * (0.03 + 0.06 * k), '255,240,140', 0.9); continue; }
        const u = Math.min(1, (m.t - m.charge) / (m.dur - m.charge)); const an = m.an0 + (m.an1 - m.an0) * u; const a = m.t > m.dur ? Math.max(0, 1 - (m.t - m.dur) / 150) : 1;
        const near = BF.unit * 0.11; ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(an); ctx.beginPath(); ctx.rect(back ? 0 : near, -BF.unit * 0.05, back ? near : m.L, BF.unit * 0.1); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(0, -BF.unit * 0.04, 0, BF.unit * 0.04); g.addColorStop(0, 'rgba(255,235,90,0)'); g.addColorStop(0.5, 'rgba(255,245,180,.95)'); g.addColorStop(1, 'rgba(255,235,90,0)');
        ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, -BF.unit * 0.04, m.L, BF.unit * 0.08); ctx.fillStyle = '#fff'; ctx.fillRect(0, -BF.unit * 0.008, m.L, BF.unit * 0.016);
        ctx.restore(); if (back) BF.softGlow(m.x, m.y, BF.unit * 0.07, '255,240,140', a);
      } else if (m.type === 'bite') {
        if (m.z.dead && m.t > 200) continue;
        const [zx, zy] = zPos(m.z); const out = m.t < 160 ? m.t / 160 : m.t > m.dur - 160 ? (m.dur - m.t) / 160 : 1; BF.hold(m.p); const [ox, oy] = BF.mouthXY(m.p) || [m.x, m.y]; const hx = ox + (zx - ox) * out; const hy = oy + (zy - BF.unit * 0.06 - oy) * out; // 从嘴里伸出来，越伸越大，不盖住自己的脸
        ctx.save(); ctx.strokeStyle = '#558b2f'; ctx.lineWidth = BF.unit * 0.018; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo((ox + hx) / 2, Math.min(oy, hy) - BF.unit * 0.05 * out, hx, hy); ctx.stroke(); ctx.restore();
        const bi = spr2('fx_pitcher_bite', BF.sprOf('pitcher_plant')); const chomp = m.t > 160 ? 1 + 0.12 * Math.sin(m.t / 45) : 1;
        ctx.save(); ctx.translate(hx, hy); if (hx < m.x) ctx.scale(-1, 1); drawMvImg(bi, 0, 0, BF.unit * 0.12 * chomp * (0.2 + 0.8 * out), 0, 1); ctx.restore();
      } else if (m.type === 'rod') {
        const ri = fxLive('fx_lightning_rod', m.t, m.dur); const a = Math.min(1, m.t / 150, (m.dur - m.t) / 300); const rh = BF.unit * 0.2;
        if (ri) { const rw = rh * (ri.width / ri.height); ctx.globalAlpha = a; ctx.drawImage(ri, m.x - rw / 2, m.y - rh, rw, rh); } else { ctx.globalAlpha = a; ctx.fillStyle = '#90a4ae'; ctx.fillRect(m.x - 2, m.y - rh, 4, rh); }
        BF.softGlow(m.x, m.y - rh, BF.unit * 0.04, '180,220,255', (0.5 + 0.4 * Math.sin(now / 70)) * a);
        if (m.bolt && m.t - m.bolt.t < 220) { const bt = (m.t - m.bolt.t) / 220; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - bt; ctx.strokeStyle = '#fffde7'; ctx.shadowColor = '#4fc3f7'; ctx.shadowBlur = 12; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(m.x, m.y - rh); for (let j = 1; j <= 5; j++) ctx.lineTo(m.x + (m.bolt.x - m.x) * j / 5 + (j < 5 ? (Math.random() - 0.5) * BF.unit * 0.04 : 0), m.y - rh + (m.bolt.y - BF.unit * 0.05 - (m.y - rh)) * j / 5); ctx.stroke(); ctx.restore(); }
        ctx.globalAlpha = 1;
      } else if (m.type === 'stick') {
        const [zx, zy] = zPos(m.z); const k = m.t / m.dur; const bl = Math.sin(m.t / (90 - 70 * k)) > 0;
        BF.softGlow(zx, zy - BF.unit * 0.07, BF.unit * (0.03 + 0.03 * k), bl ? '255,240,120' : '186,104,200', 0.9);
        drawMvImg(spr2('fx_el_poison_shot'), zx, zy - BF.unit * 0.07, BF.unit * 0.045 * (1 + 0.3 * k));
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = gc;
    }
  }

  const DUO_ALT = new Set(['duo_lychee', 'duo_lotus_root', 'duo_haw_stick', 'duo_roast_yam', 'duo_mint', 'duo_pepper', 'duo_snow_apple', 'duo_kumquat', 'duo_konjac', 'duo_snow_pear', 'duo_passion', 'duo_wheat']);
  const DUO_MS = { duo_snow_pear: 8000, duo_wheat: 3600, duo_haw_stick: 4000 };
  function duoSky(z, rgb) { // 目标头顶一朵小雷云，劈一道下来
    const [zx, zy] = zPos(z); const cy = zy - BF.unit * 0.4; const cw = BF.unit * 0.24;
    mfx.push({ kind: 'tcloud', x: zx, y: cy, w: cw, t: 0, dur: 900, rgb, seed: Math.random() * 100 });
    mfx.push({ kind: 'bolt', x: zx, y: zy - BF.unit * 0.05, sx: zx, sy: cy + cw * 0.12, t: -120, dur: 420, col: `rgb(${rgb})`, rgb, seed: Math.random() * 100 });
    glows.push({ x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.1, t: 0, dur: 260, col: rgb });
  }
  function duoAlt(p, st2, inRange, px, py) {
    const dmg = st2.dmg; const z = [...inRange].sort((a, b) => b.dist - a.dist)[0]; const [zx, zy] = zPos(z); const sp = { p };
    const dfx = (n, x, y, r, dur = 460) => { if (sprite(n)) booms.push({ kind: n, x, y, r, t: 0, dur }); }; // 12-19 双生特效图（没到时只用现成效果）
    const psn = (o, ms) => { o.dot = { dps: Math.max(o.dot && BF.clock < o.dot.until ? o.dot.dps : 0, dmg * 0.3), until: BF.clock + ms, p, poison: true }; };
    switch (p.key) {
      case 'duo_lychee': // 冰火蒸汽：又烧又冻，冒一大团白汽
        hurt(z, dmg * 1.2, p, false, { area: true }); if (!z.dead) { ignite(z, dmg * 0.5, p); chill(z, 0.35, 1500, BF.clock); }
        for (let k = 0; k < 3; k++) puffs.push({ x: zx + (k - 1) * BF.unit * 0.03, y: zy - BF.unit * (0.05 + k * 0.02), r: BF.unit * 0.06, t: 0, dur: 700, col: '#f5f5f5' });
        booms.push({ kind: 'fx_frost', x: zx, y: zy - BF.unit * 0.06, r: BF.unit * 0.06, t: 0, dur: 380 }); dfx('fx_duo_lychee', zx, zy - BF.unit * 0.07, BF.unit * 0.045, 380); break;
      case 'duo_lotus_root': duoSky(z, '255,235,90'); hurt(z, dmg * 1.3, p, false, { air: true }); if (!z.dead) stun(z, 500); break;
      case 'duo_pepper': // 麻雷：劈一道，分叉 2 只，都着火
        duoSky(z, '255,180,60'); dfx('fx_duo_pepper', zx, zy - BF.unit * 0.06, BF.unit * 0.045); hurt(z, dmg * 1.2, p, false, { air: true }); if (!z.dead) ignite(z, dmg * 0.4, p);
        for (const o of nearFoes(zx, zy, BF.unit * 0.22, z).slice(0, 2)) { const [ox, oy] = zPos(o); beams.push({ x1: zx, y1: zy - BF.unit * 0.05, x2: ox, y2: oy - BF.unit * 0.05, t: 0, zig: true, col: '255,170,60' }); hurt(o, dmg * 0.6, p, true); if (!o.dead) ignite(o, dmg * 0.3, p); }
        break;
      case 'duo_haw_stick': dfx('fx_duo_haw', zx, zy - BF.unit * 0.05, BF.unit * 0.04); styleZone(sp, 'prain', zx, zy, BF.unit * 0.1, 2600, { dps: dmg * 0.35, seed: Math.random() * 100 }); break;
      case 'duo_roast_yam': // 天降烫红薯：砸一片，烧地又裂地
        booms.push({ kind: sprite('fx_duo_yam') ? 'fx_duo_yam' : 'fx_el_fire_hit', x: zx, y: zy - BF.unit * 0.04, r: BF.unit * (sprite('fx_duo_yam') ? 0.06 : 0.1), t: 0, dur: 420 }); booms.push({ kind: 'fx_shockwave', x: zx, y: zy, r: BF.unit * 0.12, t: 0, dur: 420 });
        for (const o of [z, ...nearFoes(zx, zy, BF.unit * 0.1, z)]) hurt(o, dmg * 1.1, p, false, { area: true });
        styleZone(sp, 'fire', zx, zy + BF.unit * 0.02, BF.unit * 0.075, 2200, { dps: dmg * 0.2 });
        zones.push({ kind: 'quake', x: zx, y: zy + BF.unit * 0.01, r: BF.unit * 0.075, t: 0, dur: 2000, p, tick: 0, slow: 0.25, seed: Math.random() * 6 }); break;
      case 'duo_mint': // 冰电流：连一道冰蓝的电，又电又冻
        beams.push({ x1: px, y1: py - BF.unit * 0.08, x2: zx, y2: zy - BF.unit * 0.05, t: 0, zig: true, col: '150,230,255' });
        hurt(z, dmg * 1.1, p, false, { area: true }); if (!z.dead) chill(z, 0.4, 1600, BF.clock);
        booms.push({ kind: 'fx_frost', x: zx, y: zy - BF.unit * 0.06, r: BF.unit * 0.05, t: 0, dur: 360 }); dfx('fx_duo_mint_leaf', zx, zy - BF.unit * 0.08, BF.unit * 0.04); break;
      case 'duo_snow_apple': // 冰苹果：把最前面那只撞回去，脚下一块冰面
        if (!z.boss && !z.fly) z.dist = Math.max(0, z.dist - lenOf(z) * 0.06);
        hurt(z, dmg * 0.8, p, false, { area: true }); if (!z.fly) styleZone(sp, 'ice', zx, zy + BF.unit * 0.02, BF.unit * 0.08, 2400, { slow: 0.35 });
        puffs.push({ x: zx, y: zy, r: BF.unit * 0.05, t: 0, dur: 500, col: '#e3f2fd' }); break;
      case 'duo_kumquat': // 金桔灯笼：照亮一片，挨打更疼
        for (const o of [z, ...nearFoes(zx, zy, BF.unit * 0.16, z)]) { o.vulnK = Math.max(BF.clock < (o.vulnUntil || 0) ? o.vulnK : 0, 0.2); o.vulnUntil = BF.clock + 3000; o.litUntil = BF.clock + 3000; o.litCol = '255,200,80'; }
        mfx.push({ kind: 'light', x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.16, t: 0, dur: 520, col: '#ffd54f', rgb: '255,213,79' }); dfx('fx_duo_kumquat', zx, zy - BF.unit * 0.12, BF.unit * 0.045, 600); dfx('fx_duo_firecracker', zx, zy - BF.unit * 0.04, BF.unit * 0.06, 420); fx.burst(zx, zy - BF.unit * 0.08, '#ffca28', 8, 0.3); break;
      case 'duo_konjac': z.spore = { until: BF.clock + 3200, p, dps: dmg * 0.3 }; psn(z, 3200); puffs.push({ x: zx, y: zy - BF.unit * 0.1, r: BF.unit * 0.05, t: 0, dur: 520, col: '#9ccc65' }); dfx('fx_duo_stinkflower', zx, zy - BF.unit * 0.12, BF.unit * 0.045, 700); dfx('fx_duo_stink', zx, zy - BF.unit * 0.06, BF.unit * 0.07, 700); break;
      case 'duo_snow_pear': // 糖霜午睡：一只裹着糖霜睡 2 秒
        stun(z, 2000); chill(z, 0.5, 2600, BF.clock); dfx('fx_duo_sugar', zx, zy - BF.unit * 0.05, BF.unit * 0.06, 900); booms.push({ kind: 'fx_frost', x: zx, y: zy - BF.unit * 0.06, r: BF.unit * 0.07, t: 0, dur: 500 }); fx.text(zx, zy - BF.unit * 0.16, 'Zzz', '#bbdefb', 0.5); break;
      case 'duo_passion': { // 毒电籽：连电 3 只，都中毒
        let [lx, ly] = [px, py - BF.unit * 0.08];
        for (const o of [z, ...nearFoes(zx, zy, BF.unit * 0.25, z).slice(0, 2)]) { const [ox, oy] = zPos(o); beams.push({ x1: lx, y1: ly, x2: ox, y2: oy - BF.unit * 0.05, t: 0, zig: true, col: '200,120,255' }); dfx('fx_duo_seed', ox, oy - BF.unit * 0.05, BF.unit * 0.03, 360); hurt(o, dmg * 0.7, p, true); if (!o.dead) psn(o, 2500); [lx, ly] = [ox, oy - BF.unit * 0.05]; }
        break;
      }
      case 'duo_wheat': // 点金：残血的一只直接变金像碎掉；不然就是一阵金色麦浪推回去
        if (!z.boss && z.hp < z.maxHp * 0.3) { z.goldAt = BF.clock; z.goldUp = 1; booms.push({ kind: sprite('fx_gl_nova') ? 'fx_gl_nova' : 'fx_sun_hit', x: zx, y: zy - BF.unit * 0.06, r: BF.unit * 0.09, t: 0, dur: 420, add: true }); hurt(z, z.hp * 3 + 50, p, false, { area: true }); }
        else { hurt(z, dmg * 1.4, p, false, { area: true }); if (!z.boss && !z.fly) z.dist = Math.max(0, z.dist - lenOf(z) * 0.03); dfx('fx_duo_wheat_wave', zx, zy - BF.unit * 0.03, BF.unit * 0.08); }
        fx.burst(zx, zy - BF.unit * 0.06, '#ffd54f', 8, 0.3); break;
    }
  }
  function ignite(z, dps, p) { z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, dps), until: BF.clock + 1500, p, fire: true }; }
  // 爆米花龙：被它烧死的怪物砰地炸开，溅到旁边（连着炸最多 2 层）
  let popDepth = 0;
  function popBurst(z, p) {
    if (popDepth > 1) return;
    const [x, y] = zPos(z); popDepth++;
    booms.push({ kind: 'fx_popcorn_burst', x, y: y - BF.unit * 0.04, r: BF.unit * 0.08, t: 0, dur: 360 });
    for (const o of zombies) if (o !== z && !o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= BF.unit * 0.1) hurt(o, statOf(p).dmg * 2, p, false, { area: true });
    popDepth--;
  }
  // 流星雨：挑怪物最挤的 3 个地方（不够就重复），一颗颗从右上斜着落下来
  function meteorRain(p, st2, inRange, frz) {
    const pts = [];
    const ranked = inRange.map((z) => { const [x, y] = zPos(z); return { z, x, y, n: inRange.filter((o) => Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= BF.unit * 0.1).length }; }).sort((a, b) => b.n - a.n);
    for (const c of ranked) { if (pts.length >= 3) break; if (pts.every((q) => Math.hypot(q.x - c.x, q.y - c.y) > BF.unit * 0.08)) pts.push(c); }
    for (let k = 0; pts.length && k < 3; k++) { const c = pts[k % pts.length]; meteors.push({ gl: glOf(p), z: c.z, dx: k >= pts.length ? (k - 1) * BF.unit * 0.03 : 0, tx: c.x, ty: c.y, t: -k * 140, dur: 380, p, dmg: st2.dmg, r: BF.unit * 0.075, frz: frz && k === 0 }); }
  }
  // 子母弹：半路裂成 3 颗小弹，落到目标附近的 3 只身上
  function splitLob(s) {
    const near = zombies.filter((z) => !z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - s.tx, zPos(z)[1] - s.ty) <= BF.unit * 0.25).slice(0, 3);
    for (let j = 0; j < 3; j++) {
      const z = near[j % Math.max(1, near.length)]; const [tx, ty] = z ? zPos(z) : [s.tx + (j - 1) * BF.unit * 0.06, s.ty];
      shots.push({ kind: 'lob', gs: s.gs, gl: s.gl, x: s.x, y: s.y, sx: s.x, sy: s.y, tx: tx + (z && j >= near.length ? (j - 1) * BF.unit * 0.03 : 0), ty, t: 0, dur: 330, arc: 0.06, p: s.p, dmg: s.dmg, splash: s.splash * 0.75, color: '#ff8a65', small: true, frz: s.frz && j === 0, img: 'fx_mini_rocket', imgW: 0.05 });
    }
    puffs.push({ x: s.x, y: s.y, r: BF.unit * 0.03, t: 0, dur: 300, col: '#ffccbc' });
  }
  function rocketFxAct(ms) {
    // 凤凰火羽：从植物头顶弯着飞向那只怪物（怪物在走，终点每帧跟着它），到了才结算
    for (let i = feathers.length - 1; i >= 0; i--) {
      const f = feathers[i]; f.t += ms; if (f.t < 0) continue;
      if (f.z && !f.z.dead && f.z.dist > 0) { const [zx, zy] = zPos(f.z); f.tx = zx; f.ty = zy - BF.unit * 0.04; }
      if (f.tx == null) { feathers.splice(i, 1); continue; }
      const u = Math.min(1, f.t / f.dur); const e = u * u * (3 - 2 * u); const dx = f.tx - f.x0; const dy = f.ty - f.y0; const L = Math.hypot(dx, dy) || 1;
      const off = Math.sin(u * Math.PI) * L * 0.35 * f.bend; const nx = f.x0 + dx * e - (dy / L) * off; const ny = f.y0 + dy * e + (dx / L) * off;
      f.an = Math.atan2(ny - f.y, nx - f.x); f.x = nx; f.y = ny;
      if (u < 1) continue;
      if (f.z && !f.z.dead && f.z.dist > 0) { hurt(f.z, f.dmg, f.p, false, { area: true, freeze: f.frz }); if (!f.z.dead) ignite(f.z, f.dmg * 0.5, f.p); }
      if (!skinPop(f.p, null, f.tx, f.ty, GIANT_FX[f.gl || 0])) booms.push({ kind: 'fx_el_fire_hit', x: f.tx, y: f.ty, r: BF.unit * 0.045 * GIANT_FX[f.gl || 0], t: 0, dur: 240 });
      feathers.splice(i, 1);
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.t += ms; if (m.z && !m.z.dead && m.z.dist > 0) { const [zx, zy] = zPos(m.z); m.tx = zx + m.dx; m.ty = zy; } // 跟着落点那只走，落下时不扑空
      if (m.t < m.dur) continue;
      for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - m.tx, zPos(z)[1] - m.ty) <= m.r) { hurt(z, m.dmg, m.p, false, { area: true, freeze: m.frz }); if (!z.dead) ignite(z, m.dmg * 0.3, m.p); }
      if (!skinPop(m.p, null, m.tx, m.ty - BF.unit * 0.03, GIANT_FX[m.gl || 0])) booms.push({ kind: 'fx_el_fire_hit', x: m.tx, y: m.ty - BF.unit * 0.03, r: BF.unit * 0.06 * GIANT_FX[m.gl || 0], t: 0, dur: 260 });
      meteors.splice(i, 1);
    }
    // 追踪弹：先往上蹿，再一点点拐向目标（目标没了换一只，先挑 Boss、飞的）；碰到或 3 秒到了就炸
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i]; m.t += ms; if (m.t < 0) continue;
      if (!m.target || m.target.dead || m.target.dist <= 0) {
        const alive = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z));
        m.target = alive.find((z) => z.boss) || alive.find((z) => z.fly) || alive.sort((a, b) => Math.hypot(zPos(a)[0] - m.x, zPos(a)[1] - m.y) - Math.hypot(zPos(b)[0] - m.x, zPos(b)[1] - m.y))[0];
      }
      let boom = m.t > 3000;
      if (m.target) {
        const [tx, ty0] = zPos(m.target); const ty = ty0 - BF.unit * 0.04;
        const want = Math.atan2(ty - m.y, tx - m.x); let da = want - m.an; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const turn = 0.004 * ms * (m.t > 250 ? 1.6 : 0.6); m.an += Math.max(-turn, Math.min(turn, da));
        if (Math.hypot(tx - m.x, ty - m.y) < BF.unit * 0.04) boom = true;
      }
      m.v = Math.min(BF.unit * 0.0016, m.v + BF.unit * 0.0000025 * ms);
      m.x += Math.cos(m.an) * m.v * ms; m.y += Math.sin(m.an) * m.v * ms;
      if (boom) { shots.push({ kind: 'lob', gl: m.gl, x: m.x, y: m.y, sx: m.x, sy: m.y, tx: m.x, ty: m.y + BF.unit * 0.04, t: 0, dur: 1, p: m.p, dmg: m.dmg, splash: m.splash, color: '#ff7043', frz: m.frz, ghost: true }); missiles.splice(i, 1); }
    }
    // 钻地：先裂开 0.3 秒，竹笋钻出来顶一下（打一小片、目标麻 0.4 秒），再缩回去
    for (let i = sprouts.length - 1; i >= 0; i--) {
      const o = sprouts[i]; const t0 = o.t; o.t += ms;
      if (t0 < 0 && o.t >= 0) {
        if (o.z && !o.z.dead) [o.x, o.y] = zPos(o.z);
        for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - o.x, zPos(z)[1] - o.y) <= o.splash) { hurt(z, o.dmg, o.p, false, { area: true, freeze: o.frz }); z.jolt = BF.clock; if (!z.dead && z === o.z) stun(z, 400); }
        fx.burst(o.x, o.y, '#8d6e63', 8 + 4 * Math.min(4, o.gl || 0), 0.3 * GIANT_FX[o.gl || 0]); if (o.gl >= 3) fx.shake(2, 100);
      }
      if (o.t > 650) sprouts.splice(i, 1);
    }
  }
  // 火环：凤凰果出手时身边亮一圈火环（地上，压扁），一会儿没出手就淡掉
  function drawFireRings(now) {
    const im = fxLive('fx_sk_charge', now % 1e5 + 200); if (!im) return;
    for (const s of slots) {
      const p = s.plant; if (!p || p.pst !== 'ring' || !p.ringOld) continue; // 12-19 凤凰果改成甩火羽（feathers），这圈不画了
      const a = Math.max(0, 1 - (BF.clock - (p.ringAt || -1e9)) / 500); if (!a) continue;
      const [x, y] = slotXY(s); const R = statOf(p).range * (0.92 + 0.04 * Math.sin(now / 260));
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55); ctx.rotate(now / 1500); ctx.globalAlpha = 0.55 * a; ctx.drawImage(im, -R, -R, R * 2, R * 2); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // 流星、追踪弹、竹笋（画在上层）
  function drawRocketFx() {
    // 菠萝炸弹：粘在怪物身上的那颗（画在怪物上面），越到最后跳得越快、越红
    for (const d of dangers) {
      const bi = d.img && !d.done && fxLive(d.img, d.t); if (!bi) continue;
      const k = Math.min(1, d.t / d.dur); const bw = BF.unit * 0.085; const bh = bw * (bi.height / bi.width); const jb = Math.abs(Math.sin(performance.now() / (170 - 120 * k))) * BF.unit * 0.012;
      ctx.globalAlpha = 1; ctx.drawImage(bi, d.x - bw / 2, d.y - BF.unit * 0.17 - bh / 2 - jb, bw, bh);
    }
    const fi = sprite('fx_el_fire_shot');
    for (const f of feathers) {
      if (f.t < 0 || f.an == null) continue; if (BF.drawSkinShot(f.p, f.x, f.y, BF.unit * 0.1 * GIANT_FX[f.gl || 0], f.an, f.t)) continue; if (!fi) continue; const S = BF.unit * 0.07 * GIANT_FX[f.gl || 0];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(f.x, f.y, S * 0.7, '255,170,70', 0.5); ctx.restore();
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.an); ctx.globalAlpha = 1; const Sh = S * fi.height / fi.width; ctx.drawImage(fi, -S * 0.62, -Sh / 2, S, Sh); ctx.restore();
    }
    for (const m of meteors) {
      if (m.t < 0) continue; const u = m.t / m.dur; const sx = m.tx + BF.unit * 0.22 * (1 - u); const sy = m.ty - BF.unit * 0.55 * (1 - u) - BF.unit * 0.03;
      if (BF.drawSkinShot(m.p, sx, sy, BF.unit * 0.12 * GIANT_FX[m.gl || 0], Math.atan2(BF.unit * 0.55, -BF.unit * 0.22), m.t, Math.min(1, m.t / 80)) || !fi) continue;
      const S = BF.unit * 0.085 * GIANT_FX[m.gl || 0]; ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(BF.unit * 0.55, -BF.unit * 0.22)); ctx.globalAlpha = Math.min(1, m.t / 80); const Sh = S * fi.height / fi.width; ctx.drawImage(fi, -S * 0.62, -Sh / 2, S, Sh); ctx.restore();
    }
    for (const m of missiles) {
      if (m.t < 0 || BF.drawSkinShot(m.p, m.x, m.y, BF.unit * 0.12 * GIANT_FX[m.gl || 0], m.an, m.t)) continue; const ri = fxLive('fx_mini_rocket', m.t) || fi; if (!ri) continue; const S = BF.unit * 0.11 * GIANT_FX[m.gl || 0];
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.an); ctx.globalAlpha = 1; ctx.drawImage(ri, -S * 0.6, -S / 4, S, S / 2); ctx.restore();
    }
    const cr = sprite('fx_mf_crack');
    for (const o of sprouts) {
      if (o.t < -300) continue;
      const gk = GIANT_FX[o.gl || 0]; const vo = v3Shot(o.p);
      if (vo) { // 皮肤的子弹从头顶扎下来，落地炸一下
        const w = BF.unit * 0.13 * gk; if (o.t < 0) drawMvImg(vo.im, o.x, o.y - BF.unit * 0.03 - BF.unit * 0.6 * (-o.t / 300), w, Math.PI / 2, Math.min(1, (o.t + 300) / 60));
        else if (o.t < 260) drawMvImg(fxAt(vo.hit, o.t / 260), o.x, o.y - BF.unit * 0.04, w * 1.2, 0, 1 - Math.max(0, o.t - 160) / 100);
        continue;
      }
      if (cr) { const w = BF.unit * 0.11 * gk; ctx.globalAlpha = Math.min(1, (o.t + 300) / 120) * (o.t > 450 ? Math.max(0, 1 - (o.t - 450) / 200) : 1); ctx.drawImage(cr, o.x - w / 2, o.y - w / 2, w, w); }
      if (o.t < 0) continue;
      const up = o.t < 150 ? o.t / 150 : o.t < 400 ? 1 : Math.max(0, 1 - (o.t - 400) / 250); const sz = BF.unit * 0.12 * gk;
      ctx.save(); ctx.beginPath(); ctx.rect(o.x - sz, o.y - sz * 2, sz * 2, sz * 2 + BF.unit * 0.01); ctx.clip();
      ctx.globalAlpha = 1; ctx.translate(o.x, o.y + sz * 0.975 * (1 - up)); BF.drawMini(o.p, o.t, sz); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // 回旋镖：星星镖朝目标飞出去（飞到射程），再飞回来，去回各打一次（和发明菇的齿轮一样走）
  // 穿着皮肤：打中放皮肤自己的炸开、散掉（回旋镖、雷球、火羽、流星这些不走普通子弹的打法）；没穿返回 false
  function skinPop(p, z, x, y, k = 1) {
    const n = BF.skinShotOf(p)?.hit; if (!n) return false; if (z) { [x, y] = zPos(z); y -= BF.unit * 0.05; }
    booms.push({ kind: n, x, y, r: BF.unit * 0.06 * k, t: 0, dur: 300 }); return true;
  }
  function boomerShot(s) {
    const [tx, ty] = zPos(s.target); faHit('boomThrow');
    if (s.p?.key === 'twin_sun') { // 12-19 双子香蕉：两根香蕉一左一右飞出去再飞回来
      const a0 = Math.atan2(ty - BF.unit * 0.04 - s.y, tx - s.x); const im = sprite('fx_banana') ? 'fx_banana' : 'fx_star_bolt';
      for (const da of [-0.22, 0.22]) gears.push({ p: s.p, img: im, gk: GIANT_FX[glOf(s.p)], sx: s.x, sy: s.y, ang: a0 + da, R: s.rng * 1.05, t: 0, dur: 1000, w: BF.unit * 0.06 * GIANT_FX[glOf(s.p)], out: new Set(), back: new Set(), tgt: s.target, go: (z) => { hurt(z, s.dmg * 0.6, s.p, false); z.jolt = BF.clock; skinPop(s.p, z); } });
      return;
    }
    gears.push({ p: s.p, img: 'fx_star_bolt', gk: GIANT_FX[glOf(s.p)], sx: s.x, sy: s.y, ang: Math.atan2(ty - BF.unit * 0.04 - s.y, tx - s.x), R: s.rng * 1.05, t: 0, dur: 1000, w: BF.unit * 0.055 * GIANT_FX[glOf(s.p)], out: new Set(), back: new Set(), tgt: s.target, go: (z) => { hurt(z, s.dmg, s.p, false); z.jolt = BF.clock; skinPop(s.p, z); } });
  }
  // 雷球：一颗雷球直直穿过去，碰到的怪物（飞的也算）各打一次、麻 0.25 秒
  function orbShot(s) {
    const [tx, ty] = zPos(s.target); const an = Math.atan2(ty - BF.unit * 0.04 - s.y, tx - s.x);
    orbs.push({ gk: GIANT_FX[glOf(s.p)], x: s.x, y: s.y, an, left: s.rng * 1.15, hit: new Set(), dmg: s.dmg, p: s.p, frz: s.frz });
  }
  // 花瓣风暴：在目标附近怪物最多的地方卷一阵旋风，1.2 秒里打 3 下；一株只有一阵（新的来了旧的收掉）
  function petalShot(s) {
    if (s.p?.key === 'sakura_samurai') { // 12-19 樱花武士：一刀斩下去，刀光一闪带起花瓣，砍中目标和它旁边的（以前和樱花精灵一样卷花瓣旋风）
      const z = s.target; const [tx, ty0] = zPos(z); const ty = ty0 - BF.unit * 0.05; const gk = GIANT_FX[glOf(s.p)];
      hurt(z, s.dmg * 2.2, s.p, false, { freeze: s.frz }); z.jolt = BF.clock;
      for (const o of nearFoes(tx, ty0, BF.unit * 0.1 * gk, z)) { hurt(o, s.dmg * 1.1, s.p, false, { area: true }); o.jolt = BF.clock; }
      booms.push({ kind: 'fx_slash', x: tx, y: ty, r: BF.unit * 0.1 * gk, t: 0, dur: 300 });
      fx.burst(tx, ty, '#ffc1d9', 9, 0.35); fx.burst(tx, ty, '#ffffff', 4, 0.2); fx.shake(1.5, 80);
      if (s.p) { s.p.kick = BF.clock; s.p.kickDir = tx >= s.x ? 1 : -1; }
      return;
    }
    let [bx, by] = zPos(s.target); let bn = 0;
    for (const z of zombies) {
      if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z);
      if (Math.hypot(zx - s.x, zy - s.y) > s.rng) continue;
      const n = zombies.filter((o) => !o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - zx, zPos(o)[1] - zy) <= BF.unit * 0.1).length;
      if (n > bn) { bn = n; bx = zx; by = zy; }
    }
    const old = whirls.find((w) => w.p === s.p && w.t < w.dur - 500);
    if (old && Math.hypot(old.x - bx, old.y - by) < BF.unit * 0.12) { old.dmg += s.dmg; return; } // 同一下发了好几发：并进这一阵，不另起
    for (const w of whirls) if (w.p === s.p) w.dur = Math.min(w.dur, w.t + 250);
    whirls.push({ x: bx, y: by - BF.unit * 0.03, r: BF.unit * 0.1 * GIANT_BOOM[glOf(s.p)], t: 0, dur: 1200, tick: 0, p: s.p, dmg: s.dmg, frz: s.frz });
  }
  // 12-19 第 2 轮盘点：4 株弹射星星以前一模一样。星光果照旧弹射；天使星是光之箭，飞得快、直着射穿；
  // 智慧之星打中后一圈小星星绕着那只转一圈再一起扎进去（只打一只，打得重）；超新星越飞越大，打中炸成一朵星光，旁边的也挨
  function starStyle(sh, key) {
    const b = sh.bounce || 0;
    if (key === 'angel_star') { sh.arrow = true; sh.pierce = 1 + b; sh.bounce = 0; }
    else if (key === 'wisdom_star') { sh.dmg *= 1 + 0.25 * b; sh.orbDmg = sh.dmg * 0.6; sh.dmg *= 0.5; sh.orbit = true; sh.bounce = 0; }
    else if (key === 'super_star') { sh.dmg *= 1 + 0.2 * b; sh.nova = true; sh.g0 = sh.gs || 1; sh.bounce = 0; }
  }
  const STAR_FN = { laser: laserShot, chain: chainShot, boomer: boomerShot, orb: orbShot, petal: petalShot };
  // ---- 12-19 雷电系各打各的（以前都是跳跳电 / 星星回旋镖 / 雷球，长得一样）----
  const nearFoes = (x, y, r, skip) => zombies.filter((o) => !o.dead && o !== skip && o.dist > 0 && seen(o) && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= r).sort((a, b) => Math.hypot(zPos(a)[0] - x, zPos(a)[1] - y) - Math.hypot(zPos(b)[0] - x, zPos(b)[1] - y));
  const thunderProc = (s) => { const cm = modOf(s.p.key); return cm.thunder && (s.p.thN = (s.p.thN || 0) + 1) % Math.max(2, 5 - cm.thunder) === 0; };
  // 学霸豆 · 天降雷：一道雷从天上劈到目标，再分叉劈到旁边 2 只（练了弹射分得更多）
  function skyStrike(s) {
    const z = s.target; const cm = modOf(s.p.key); const gl = glOf(s.p); const big = thunderProc(s); if (big) faHit('thunder');
    const fall = Math.min(1, 0.6 + 0.15 * (cm.cfall || 0)); const [tx, ty0] = zPos(z);
    // 12-19 晚：先在头顶聚一朵小雷云（SKY_PRE 毫秒，跟着怪物走），劈下来那一刻才算伤害（以前雷还没长出来数字就先跳了）
    skyBolts.push({ x: tx, y: ty0, z, t: -SKY_PRE, dur: 420, w: BF.unit * 0.1 * GIANT_FX[gl] * (big ? 1.5 : 1), big, fn: (b) => {
      if (!z.dead && z.dist > 0) { hurt(z, s.dmg * (big ? 1.6 : 1), s.p, false, { freeze: s.frz }); z.jolt = BF.clock; }
      fx.shake(big ? 3 : 1.5, 110);
      nearFoes(b.x, b.y, BF.unit * 0.28, z).slice(0, 2 + (s.bounce || 0)).forEach((o, k) => {
        const [ox, oy0] = zPos(o); arcs.push({ x1: b.x, y1: b.y - BF.unit * 0.03, x2: ox, y2: oy0 - BF.unit * 0.05, t: -60 - k * 40, dur: 320, seed: Math.random() * 100, gl });
        hurt(o, s.dmg * fall, s.p, false, { area: true }); o.jolt = BF.clock;
      });
    } });
  }
  // 计时豆 · 定时雷：怪物头上先挂一个滴答响的闹钟圈，0.9 秒后一道粗雷劈下来，旁边的也挨
  function alarmShot(s) {
    const big = thunderProc(s); if (big) faHit('thunder'); const cm = modOf(s.p.key);
    alarms.push({ z: s.target, p: s.p, t: 0, dur: 900, dmg: s.dmg * 2.2 * (big ? 1.4 : 1), side: s.dmg * Math.min(1, 0.6 + 0.15 * (cm.cfall || 0)), r: BF.unit * (0.1 + 0.02 * (s.bounce || 0)) * (big ? 1.4 : 1), gl: glOf(s.p), frz: s.frz });
  }
  // 灵感星 · 电磁回旋盘：转着的电盘飞出去再飞回来，路上电到的麻一下
  function discShot(s) {
    const [tx, ty] = zPos(s.target); faHit('boomThrow'); const gl = glOf(s.p);
    gears.push({ p: s.p, img: 'fx_el_electric_shot', zap: true, gk: GIANT_FX[gl] * 1.15, sx: s.x, sy: s.y, ang: Math.atan2(ty - BF.unit * 0.04 - s.y, tx - s.x), R: s.rng * 1.05, t: 0, dur: 1000, w: BF.unit * 0.06 * GIANT_FX[gl], out: new Set(), back: new Set(), tgt: s.target,
      go: (z) => { hurt(z, s.dmg, s.p, false); z.jolt = BF.clock; if (!z.dead && !z.boss) stun(z, 150); if (skinPop(s.p, z)) return; const [zx, zy] = zPos(z); booms.push({ kind: 'fx_el_electric_hit', x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.04, t: 0, dur: 200 }); } });
  }
  // 天才星 · 特斯拉电流：植物和目标之间一直连着一道噼啪的电，连着的时候一直掉血
  function teslaShot(s) {
    const z = s.target; hurt(z, s.dmg * 0.8, s.p, false, { freeze: s.frz }); z.jolt = BF.clock;
    const old = s.p.tesla; const keep = old && old.z === z && BF.clock < old.until;
    const ms = Math.max(900, (statOf(s.p).rate || 900) + 150); s.p.tesla = { z, until: BF.clock + ms, dmg: s.dmg * 1.3 / (ms / 100), tick: keep ? old.tick : 0, gl: glOf(s.p), x: s.x, y: s.y };
  }
  // 专注星 · 蓄力雷枪：先聚 0.3 秒电，再射出一道直直的粗雷，一条线上的全打穿
  function spearShot(s) { spears.push({ p: s.p, x: s.x, y: s.y, z: s.target, t: -300, dur: 380, dmg: s.dmg * 1.15, L: s.rng * 1.15, gl: glOf(s.p), frz: s.frz, big: thunderProc(s), seed: Math.random() * 100 }); }
  // 雷光凤凰 · 雷鸟俯冲：凤凰自己化成一只带电的小鸟直直冲过去，碰到的都挨打、麻一下，身后拖一道电
  function birdDash(s) {
    const [tx, ty] = zPos(s.target); const an = Math.atan2(ty - BF.unit * 0.04 - s.y, tx - s.x);
    orbs.push({ bird: BF.sprOf(s.p.key), gk: GIANT_FX[glOf(s.p)], x: s.x, y: s.y, sx: s.x, sy: s.y, an, left: s.rng * 1.2, hit: new Set(), dmg: s.dmg * (s.p.awake ? 0.7 : 1), p: s.p, frz: s.frz, fast: 1.5, back: !!s.p.awake, len: s.rng * 1.3 });
  }
  // 雷劈到地上：算伤害（学霸豆的 fn）、落点爆一团光（画在 skyBolts 里）、四溅电火花、地上留焦痕
  function boltLand(b) {
    b.fn?.(b); b.fn = null; if (!sprite('fx_ltn_impact')) booms.push({ kind: 'fx_el_electric_hit', x: b.x, y: b.y - BF.unit * 0.03, r: b.w * 0.7, t: 0, dur: 320 });
    b.sp = Array.from({ length: b.big ? 12 : 8 }, () => { const an = -Math.PI * Math.random(); const v = BF.unit * (0.0006 + Math.random() * 0.0009); return { x: b.x, y: b.y - BF.unit * 0.01, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.8 }; });
    scorches.push({ x: b.x, y: b.y, r: b.w * (b.fat ? 1.7 : 1.3), t: 0, dur: 1600 });
  }
  const THUNDER_FN = { scholar_pea: skyStrike, timer_pea: alarmShot, muse_star: discShot, genius_star: teslaShot, focus_star: spearShot, thunder_phoenix: birdDash };
  function thunderAct(ms) {
    for (let i = alarms.length - 1; i >= 0; i--) {
      const a = alarms[i]; a.t += ms; if (!a.z.dead && a.z.dist > 0) { const [x, y] = zPos(a.z); a.x = x; a.y = y; }
      if (a.x == null) { alarms.splice(i, 1); continue; }
      if (a.t < a.dur) continue;
      alarms.splice(i, 1); const gk = GIANT_FX[a.gl || 0];
      skyBolts.push({ x: a.x, y: a.y, t: 0, dur: 460, w: BF.unit * 0.16 * gk, fat: true, big: true }); boltLand(skyBolts[skyBolts.length - 1]);
      booms.push({ kind: 'fx_shockwave', x: a.x, y: a.y, r: a.r * 1.1 * gk, t: 0, dur: 420 }); booms.push({ kind: 'fx_el_electric_hit', x: a.x, y: a.y - BF.unit * 0.04, r: BF.unit * 0.09 * gk, t: 0, dur: 380 }); fx.shake(3, 150);
      if (!a.z.dead && a.z.dist > 0) { hurt(a.z, a.dmg, a.p, false, { freeze: a.frz }); a.z.jolt = BF.clock; }
      for (const o of nearFoes(a.x, a.y, a.r * gk, a.z)) { hurt(o, a.side, a.p, false, { area: true }); o.jolt = BF.clock; }
    }
    for (const b of skyBolts) {
      if (b.t < 0 && b.z && !b.z.dead && b.z.dist > 0) [b.x, b.y] = zPos(b.z);
      const t0 = b.t; b.t += ms; if (t0 < 0 && b.t >= 0) boltLand(b);
      if (b.sp) for (const q of b.sp) { q.x += q.vx * ms; q.y += q.vy * ms; q.vy += BF.unit * 0.0000035 * ms; }
    }
    for (let i = scorches.length - 1; i >= 0; i--) if ((scorches[i].t += ms) > scorches[i].dur) scorches.splice(i, 1);
    for (let i = charges.length - 1; i >= 0; i--) { // 太阳炮蓄满：目标倒了就换最近的一只，没有就散掉
      const c = charges[i]; if ((c.t += ms) < c.dur) continue; charges.splice(i, 1); const sh = c.s;
      if (!sh.target || sh.target.dead || sh.target.dist <= 0) sh.target = nearFoes(sh.x, sh.y, sh.rng * 1.1)[0];
      if (sh.target) laserShot(sh);
    }
    for (let i = orbStars.length - 1; i >= 0; i--) { // 智慧之星：小星星转完一圈扎进去
      const o = orbStars[i]; o.t += ms; if (o.z && !o.z.dead && o.z.dist > 0) { const [x, y] = zPos(o.z); o.x = x; o.y = y; }
      if (o.t < o.dur) continue; orbStars.splice(i, 1);
      if (o.z && !o.z.dead && o.z.dist > 0) { hurt(o.z, o.dmg, o.p, false, {}); o.z.jolt = BF.clock; booms.push({ kind: 'fx_sun_hit', x: o.x, y: o.y - BF.unit * 0.05, r: BF.unit * 0.06, t: 0, dur: 300 }); fx.burst(o.x, o.y - BF.unit * 0.05, '#fff59d', 8, 0.22); }
    }
    for (let i = vortexes.length - 1; i >= 0; i--) {
      const v = vortexes[i]; v.t += ms; if (v.z && !v.z.dead && v.z.dist > 0) { const [x, y] = zPos(v.z); v.x = x; v.y = y; }
      for (const o of nearFoes(v.x, v.y, v.r * 1.8)) { // 往漩涡中心吸（同一条路上，沿路挪过去；Boss 吸不动）
        if (o === v.z || o.boss || !v.z || (o.pi || 0) !== (v.z.pi || 0)) continue;
        const dd = v.z.dist - o.dist; const k = Math.min(Math.abs(dd), 0.00005 * ms * lenOf(o)); o.dist += Math.sign(dd) * k;
      }
      if (v.t < v.dur) continue;
      vortexes.splice(i, 1);
      booms.push({ kind: sprite('fx_gl_nova') ? 'fx_gl_nova' : 'fx_sun_hit', x: v.x, y: v.y - BF.unit * 0.04, r: v.r * 1.1, t: 0, dur: 380, add: true }); fx.burst(v.x, v.y - BF.unit * 0.04, '#b39dff', 8, 0.25);
      if (v.z && !v.z.dead && v.z.dist > 0) { hurt(v.z, v.dmg, v.p, false, { freeze: v.frz }); v.z.jolt = BF.clock; }
      for (const o of nearFoes(v.x, v.y, v.r * 1.3, v.z)) { hurt(o, v.dmg * 0.7, v.p, false, { area: true }); o.jolt = BF.clock; }
    }
    for (let i = tornados.length - 1; i >= 0; i--) if ((tornados[i].t += ms) > tornados[i].dur) tornados.splice(i, 1);
    for (let i = skyBolts.length - 1; i >= 0; i--) if (skyBolts[i].t > skyBolts[i].dur) skyBolts.splice(i, 1);
    for (let i = spears.length - 1; i >= 0; i--) {
      const sp = spears[i]; const t0 = sp.t; sp.t += ms;
      if (t0 < 0 && sp.t >= 0) { // 出枪：朝目标现在的位置射一条线
        const [tx, ty0] = sp.z && !sp.z.dead ? zPos(sp.z) : [sp.x + 1, sp.y]; const an = Math.atan2(ty0 - BF.unit * 0.04 - sp.y, tx - sp.x);
        sp.x2 = sp.x + Math.cos(an) * sp.L; sp.y2 = sp.y + Math.sin(an) * sp.L; const ux = Math.cos(an); const uy = Math.sin(an); const w = BF.unit * 0.05 * GIANT_FX[sp.gl] * (sp.big ? 1.5 : 1);
        let first = true;
        for (const z of zombies) {
          if (z.dead || z.dist <= 0 || !seen(z) || hiddenFoe(z)) continue; const [zx, zy0] = zPos(z); const zy = zy0 - BF.unit * 0.04;
          const k = (zx - sp.x) * ux + (zy - sp.y) * uy; if (k < 0 || k > sp.L || Math.abs((zx - sp.x) * uy - (zy - sp.y) * ux) > w + BF.unit * 0.03) continue;
          hurt(z, sp.dmg * (sp.big ? 1.6 : 1), sp.p, false, { freeze: sp.frz && first }); first = false; z.jolt = BF.clock; if (!z.dead && !z.boss) stun(z, 200);
          booms.push({ kind: 'fx_el_electric_hit', x: zx, y: zy, r: BF.unit * 0.05, t: 0, dur: 260 });
        }
        sp.w = w; fx.shake(sp.big ? 3 : 1.5, 110); if (sp.big) faHit('thunder');
      }
      if (sp.t > sp.dur) spears.splice(i, 1);
    }
    for (const sl of slots) { // 特斯拉：连着的时候每 0.1 秒电一下
      const p = sl.plant; const te = p?.tesla; if (!te) continue;
      if (BF.clock > te.until) { p.tesla = null; continue; }
      // 12-20：连着的那只倒了（或走远、进家了），电马上跳到射程里最近的另一只，一直连着（以前跟着断，要等下一下出手 1.8 秒才再连上，看着像不会连电）
      if (te.z.dead || te.z.dist <= 0 || !seen(te.z)) {
        const [px, py] = slotXY(sl); const rg = statOf(p).range;
        const nz = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z) && Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) <= rg).sort((a, b) => Math.hypot(zPos(a)[0] - px, zPos(a)[1] - py) - Math.hypot(zPos(b)[0] - px, zPos(b)[1] - py))[0];
        if (!nz) { p.tesla = null; continue; }
        te.z = nz; te.until = Math.max(te.until, BF.clock + 600); nz.jolt = BF.clock;
      }
      te.tick += ms; while (te.tick >= 100) { te.tick -= 100; hurt(te.z, te.dmg, p, true); } // 按跳伤算：不每下蹦一个数字
    }
  }
  function starFxAct(ms) {
    thunderAct(ms);
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i]; const step = BF.unit * 0.0011 * ms * (o.fast || 1);
      o.x += Math.cos(o.an) * step; o.y += Math.sin(o.an) * step; o.left -= step;
      for (const z of zombies) {
        if (z.dead || z.dist <= 0 || o.hit.has(z) || !seen(z)) continue;
        const [zx, zy] = zPos(z); if (Math.hypot(zx - o.x, zy - BF.unit * 0.04 - o.y) > BF.unit * 0.06) continue;
        o.hit.add(z); hurt(z, o.dmg, o.p, false, { freeze: o.frz }); o.frz = false; z.jolt = BF.clock; if (!z.dead) stun(z, 250);
        if (!skinPop(o.p, z)) booms.push({ kind: 'fx_el_electric_hit', x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.045, t: 0, dur: 220 });
      }
      if (o.left <= 0 && o.back) { o.back = false; o.left = o.len; o.an += Math.PI - 0.3; o.hit.clear(); o.sx = o.x; o.sy = o.y; } // 觉醒的雷鸟：冲到头掉头再冲回来
      else if (o.left <= 0) orbs.splice(i, 1);
    }
    for (let i = whirls.length - 1; i >= 0; i--) {
      const w = whirls[i]; w.t += ms; w.tick -= ms;
      if (w.tick <= 0 && w.t < w.dur - 100) {
        w.tick += 400;
        for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - w.x, zPos(z)[1] - BF.unit * 0.03 - w.y) <= w.r) { hurt(z, w.dmg, w.p, false, { area: true, freeze: w.frz }); z.jolt = BF.clock; }
        w.frz = false;
      }
      if (w.t > w.dur) whirls.splice(i, 1);
    }
  }
  function shotHit(s, tx, ty) {
    const hy = ty - BF.unit * 0.05;
    if (s.awk) BF.awPop(tx, hy, s.p);
    s.target.jolt = BF.clock;
    if (BF.skinShotOf(s.p)) return; // 穿着皮肤：炸开、散掉都是皮肤自己的，不再溅植物原来的颜色
    if (s.kind === 'star') {
      glows.push({ x: tx, y: hy, r: BF.unit * 0.14, t: 0, dur: 260, col: '255,215,80' });
      rings.push({ x: tx, y: hy, r: BF.unit * 0.09, t: 0, color: '#ffe066', thin: true });
      booms.push({ kind: 'fx_star_hit', x: tx, y: hy, r: BF.unit * 0.065, t: 0, dur: 320 });
      fx.burst(tx, hy, '#ffd23f', 8, 0.4); fx.burst(tx, hy, '#ffffff', 4, 0.3);
      return;
    }
    if (BF.shotImg(s) === 'fx_pea_shot' || BF.snowShot(s)) return; // 豆子、带叶雪球炸开的图里汁水、碎雪都画好了，再溅会盖住
    const elc = !s.ice && s.el && s.el !== 'none' ? ELEMENTS[s.el] : null;
    const col = s.ice ? '#9fe3ff' : elc ? elc.color : '#8bd448';
    if (BF.own4(s) || (FX4.has(BF.hitImg(s)))) { fx.burst(tx, hy, col, 4, 0.34); return; } // 12-31 重画的自己会炸开、散掉，只再溅几滴
    glows.push({ x: tx, y: hy, r: BF.unit * 0.1, t: 0, dur: 220, col: s.ice ? '150,215,255' : elc ? elc.glow : '160,255,110' });
    rings.push({ x: tx, y: hy, r: BF.unit * 0.075, t: 0, color: col, thin: true });
    for (let k = 0; k < 3; k++) puffs.push({ x: tx + (Math.random() - 0.5) * BF.unit * 0.05, y: hy + (Math.random() - 0.5) * BF.unit * 0.04, r: BF.unit * 0.022, t: k * -20, dur: 320, col });
    fx.burst(tx, hy, col, 7, 0.34);
  }

  // 让怪物变慢：k 是减掉的速度比例；还在减速中就取更强的那个
  function chill(z, k, ms, now) {
    if (z.cold) return; // 抗冰
    z.slowK = now < z.slowUntil ? Math.max(z.slowK || 0, k) : k;
    z.slowUntil = Math.max(z.slowUntil, now + ms);
  }

  const GP = initGame(BF, { mv, mvs, mvFly, mvArc, mvRing, mvSky, mvSplash, mvHit, foesNear, EL_ON, chill }); Object.assign(MV, GP.MV); Object.assign(MV_K, GP.MV_K); BF.gp = GP; // 小游戏限定植物
  return {
    styleZone, styleHit, mvs, MV, MV_AW, awFlame, sunFollow, MV_K, MV_ALT, mvsAct, drawMvs, DUO_ALT, DUO_MS, duoAlt, ignite, popBurst, meteorRain, splitLob, rocketFxAct,
    drawFireRings, drawRocketFx, starStyle, STAR_FN, nearFoes, THUNDER_FN, starFxAct, shotHit, skinPop, chill,
  };
}
