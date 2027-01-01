// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document, performance } from '../../dom/globals.js';
// 对战：觉醒大招、立绘切入、右边头像（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { sfx } from '../../web/sound.js';
import { ELEMENTS } from '../../web/traits.js';
import { sprite, fxLive } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';
import { calmFx } from '../../web/sound.js';
import { AWAKEN2 } from '../../web/art.js';
import { ultName, AW_ART } from './ult-info.js';
import { initUltKey } from './arena-ultk.js';

// 新觉醒图的脸在哪（占图宽高的比例：左右、上下、取多大），右边圆头像用
const AW2_FACE = { gp_all: [0.54, 0.34, 0.46], gp_bomb2: [0.46, 0.42, 0.44], gp_bubble2: [0.51, 0.52, 0.42], gp_match2: [0.49, 0.24, 0.4], gp_mush2: [0.46, 0.37, 0.48], gp_pac2: [0.5, 0.26, 0.56], gp_plane2: [0.44, 0.4, 0.46], gp_run2: [0.47, 0.43, 0.46], gp_snow2: [0.43, 0.36, 0.46], gp_tank2: [0.47, 0.45, 0.42], ice_pea: [0.44, 0.36, 0.46], dragon_fire: [0.42, 0.27, 0.46], corn: [0.4, 0.5, 0.5], archmage: [0.5, 0.36, 0.56], sun_god: [0.5, 0.36, 0.56], thunder_phoenix: [0.46, 0.38, 0.38],
  rocket: [0.5, 0.22, 0.34], cherry: [0.47, 0.45, 0.66], dragon: [0.46, 0.34, 0.42], fruit_cannon: [0.28, 0.57, 0.44], popcorn_dragon: [0.3, 0.27, 0.44], phoenix: [0.37, 0.27, 0.42], cherry_pea: [0.44, 0.38, 0.46], bomb_nut: [0.5, 0.42, 0.56], popcorn: [0.44, 0.58, 0.46], pumpkin_knight: [0.52, 0.28, 0.38], lava_coconut: [0.42, 0.33, 0.46], pineapple_bomb: [0.5, 0.36, 0.48], volcano_nut: [0.48, 0.42, 0.46], ice_dragon: [0.36, 0.24, 0.42], fortress: [0.44, 0.46, 0.48], butter_sun: [0.45, 0.36, 0.46], guardian: [0.44, 0.32, 0.42], shroom_castle: [0.49, 0.4, 0.5], mecha_pea: [0.5, 0.28, 0.4], peace_apple: [0.47, 0.37, 0.56], crown: [0.5, 0.33, 0.44], space_rocket: [0.29, 0.42, 0.48], cosmic_gatling: [0.42, 0.36, 0.44], happy_home: [0.53, 0.39, 0.46], wisdom_star: [0.46, 0.3, 0.46], masterpiece: [0.49, 0.38, 0.4], midas: [0.47, 0.3, 0.46], moon_flower: [0.49, 0.37, 0.42], rainbow_pea: [0.44, 0.45, 0.44], star_dragon: [0.37, 0.33, 0.46], unicorn_grass: [0.3, 0.3, 0.44], candy_castle: [0.46, 0.48, 0.4], moon_rabbit: [0.45, 0.27, 0.44], steam_pea: [0.36, 0.26, 0.48], duo_lychee: [0.5, 0.37, 0.5], sakura: [0.42, 0.29, 0.42], grape_gatling: [0.42, 0.42, 0.56], duo_lotus_root: [0.48, 0.32, 0.44], duo_haw_stick: [0.48, 0.34, 0.42], duo_roast_yam: [0.42, 0.28, 0.46], duo_mint: [0.42, 0.38, 0.5], duo_pepper: [0.48, 0.42, 0.5], duo_snow_apple: [0.42, 0.44, 0.46], duo_kumquat: [0.3, 0.3, 0.52], duo_konjac: [0.48, 0.38, 0.46], duo_snow_pear: [0.45, 0.3, 0.48], duo_passion: [0.49, 0.31, 0.58], duo_wheat: [0.45, 0.38, 0.44] };

export function initUlt(BF) {
  const {
    KID_GROW, AUTO, slots, modOf, kids, rolls, runMax, ctx, posAt, booms, zombies, puffs, plantSay, mfx, zones, scorches, fx, statOf, zPos, seen, hurt,
    stun, faHit, chill, areaHit, stacks, KID_DIG, KID_WARN, nx, FALL_MS, kidShield,
  } = BF;

  // ---- 12-20 觉醒大招：觉醒的植物脚下攒能量（有怪在场时 15 秒满，第一次只要一半），满了自动放：画面一暗、觉醒立绘从左边滑进来喊招式名，然后放大招 ----
  const ULT_MS = 15000;
  const ULT_DUR = { fire: 1700, ice: 3200, poison: 2000, thunder: 2700, light: 2000, earth: 1600 };
  const ULT_LEAD = 1050; // 立绘切入多久后大招落下（12-20 晚：切入慢进快出，650 → 1050）
  const LEAD2 = 400; const CUT2 = 560; // 12-22 同一局里同一株第二次放：立绘只闪 0.4 秒，不拖节奏
  const CUT_T = 1650; // 立绘切入一共多久：0.65 秒慢慢滑进来，停到 1.47 秒，0.18 秒快速退回右边
  const ults = []; let ultCut = null;
  function awEl(p) { return p.els?.find((e) => e !== 'none') || 'light'; }
  function awakeAct(ms) {
    const aws = slots.filter((sl) => sl.plant?.awake);
    // 12-20 晚：两株觉醒植物之间的连携光链去掉了（不好看、用处不大）
    if (ultCut && Date.now() - ultCut.at > ultCut.T + 100) ultCut = null; // 不画画面的时候（自动对战）也要放开
    const foes = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z));
    if (foes.length) for (const sl of aws) {
      const p = sl.plant; if (BF.clock < (p.sleepUntil || 0)) continue;
      p.ult = Math.min(ULT_MS, (p.ult ?? ULT_MS * 0.5) + ms);
      // 12-20 晚：攒满了不自动放，等孩子点右边的头像（p.ultQ）；数值模拟时照旧自动放。别的大招正在切入 / 还没落下时先排着
      if (p.ult >= ULT_MS && (p.ultQ || AUTO) && !ultCut && !ults.some((u) => u.t < 0)) { p.ult = 0; p.ultQ = false; castUlt(p, sl, foes); }
    }
    for (const u of ults) {
      // 还没落下时按真实时间走（切入的立绘也是），这时全场放慢，怪不会趁机往前冲；自动对战照旧按游戏时间
      if (u.t < 0 && !AUTO) u.t = Math.min(0, Date.now() - u.at - u.lead); else u.t += ms;
      if (u.t < 0) continue;
      if (!u.on) { u.on = true; u.k?.start(u, liveFoes()); }
      if (u.k) u.k.tick(u, ms); else ultTick(u);
      if (u.t >= u.sum && !u.sumAt) u.sumAt = Date.now();
    }
    for (let i = ults.length - 1; i >= 0; i--) if (ults[i].t > ults[i].dur) ults.splice(i, 1);
  }
  function castUlt(p, sl, foes) {
    const el = awEl(p);
    let best = foes[0]; let bn = -1; // 往怪最多的地方放
    for (const z of foes) { const [zx, zy] = zPos(z); const n = foes.filter((o) => Math.hypot(zPos(o)[0] - zx, zPos(o)[1] - zy) <= BF.unit * 0.2).length; if (n > bn) { bn = n; best = z; } }
    const [x, y] = zPos(best);
    p.ultN = (p.ultN || 0) + 1; const short = p.ultN > 1; const lead = short ? LEAD2 : ULT_LEAD; const k = KEYED[p.key] || null;
    ultCut = { p, el, at: Date.now(), short, T: short ? CUT2 : CUT_T }; faHit('ult'); faHit('ult_' + (k ? p.key : el));
    if (!AUTO) BF.slowRealUntil = performance.now() + lead;
    sfx.levelup?.(); plantSay(p, 'ult');
    const dur = k ? k.dur : ULT_DUR[el];
    ults.push({ el, k, key: p.key, p, x, y, t: -lead, lead, at: Date.now(), dur, sum: k ? k.sum : dur - 300, total: 0, dmg: statOf(p).dmg, hit: 0, seed: Math.random() * 6 });
  }
  // 大招打一下：记进「大招伤害」，自己的小数字不冒（最后跳一个大的）
  function uh(u, z, dmg) { if (z.dead) return; const h0 = z.hp; hurt(z, dmg, u.p, true, { area: true, quiet: true }); u.total += Math.max(0, Math.min(h0, h0 - z.hp)); }
  const stop = (ms) => { if (!AUTO) BF.hitStopUntil = Math.max(BF.hitStopUntil || 0, performance.now() + ms); }; // 打中那一下全场顿一下
  let flashA = null; let flashAt = -1e9; // 全屏闪一下：最多 0.4 秒一次；设置里开了「少一点闪光」就不闪
  const flash = (rgb, a) => { const n = Date.now(); if (calmFx() || n - flashAt < 400) return; flashAt = n; flashA = { rgb, a }; };
  const KEYED = initUltKey(BF, { uh, live: () => liveFoes(), stop, flash, softGlow: (...a) => softGlow(...a) });
  const liveFoes = () => zombies.filter((z) => !z.dead && z.dist > 0 && seen(z));
  function ultTick(u) {
    if (u.t < 0) return;
    const p = u.p; const D = u.dmg; const hurt = (z, d) => uh(u, z, d);
    const areaHit = (x, y, r, d, _p, skip = null) => { for (const o of liveFoes()) { if (o === skip) continue; const [ox, oy] = zPos(o); if (Math.hypot(ox - x, oy - y) <= r) uh(u, o, d); } };
    if (u.el === 'fire') {
      if (u.t >= 650 && !u.hit) { // 陨石落地
        u.hit = 1; areaHit(u.x, u.y, BF.unit * 0.24, D * 7, p);
        for (const z of liveFoes()) { const [zx, zy] = zPos(z); if (Math.hypot(zx - u.x, zy - u.y) <= BF.unit * 0.24) { z.burnN = 3; z.burnNT = BF.clock; z.dot = { dps: D * 1.2, until: BF.clock + 3000, p, fire: true }; } }
        zones.push({ kind: 'fire', x: u.x, y: u.y + BF.unit * 0.02, r: BF.unit * 0.2, t: 0, dur: 3000, p, tick: 0, dps: D * 1.0 });
        booms.push({ kind: 'fx_explosion', x: u.x, y: u.y - BF.unit * 0.06, r: BF.unit * 0.26, t: 0, dur: 700 });
        booms.push({ kind: 'fx_shockwave', x: u.x, y: u.y + BF.unit * 0.02, r: BF.unit * 0.34, t: 0, dur: 600 });
        mfx.push({ kind: 'crack', x: u.x, y: u.y + BF.unit * 0.01, t: 0, dur: 2600, r: BF.unit * 0.2, seed: u.seed });
        fx.shake(12, 600); sfx.boom?.(); for (const c of ['#ff7043', '#ffca28', '#ff3d00']) fx.burst(u.x, u.y - BF.unit * 0.05, c, 12, 0.6);
      }
    } else if (u.el === 'ice') {
      if (u.t >= u.hit * 250) { u.hit++; for (const z of liveFoes()) { chill(z, 0.65, 700, BF.clock); hurt(z, D * 0.3, p, true, { area: true }); } }
      if (u.t >= u.dur - 120 && !u.fz) { // 风雪停：全体冻住 1.5 秒
        u.fz = 1; for (const z of liveFoes()) { if (z.cold) continue; stun(z, 1500); z.frozeUntil = z.stunUntil; const [zx, zy] = zPos(z); booms.push({ kind: 'fx_slow', x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.09, t: 0, dur: 520 }); }
        fx.shake(5, 300);
      }
    } else if (u.el === 'poison') {
      if (!u.hit) {
        u.hit = 1; u.vz = [];
        for (const z of liveFoes()) { stacks(z, 'psnN', 3, 5, 3200); z.psnP = p; z.psnAw = true; z.dot = { dps: Math.max(z.dot?.poison && BF.clock < z.dot.until ? z.dot.dps : 0, D * 0.8), until: BF.clock + 4000, p, poison: true }; stun(z, 1100); u.vz.push(z); hurt(z, D * 1.5, p, true, { area: true }); }
      }
    } else if (u.el === 'thunder') {
      if (!u.hit) { u.hit = 1; u.cage = liveFoes().filter((z) => { const [zx, zy] = zPos(z); return Math.hypot(zx - u.x, (zy - u.y) * 1.6) <= BF.unit * 0.24; }); for (const z of u.cage) stun(z, u.dur); u.bolts = []; u.n = 0; }
      if (u.t >= 250 + u.n * 380 && u.n < 6) {
        u.n++; const live = u.cage.filter((z) => !z.dead); const pool = live.length ? live : liveFoes().filter((z) => Math.hypot(zPos(z)[0] - u.x, zPos(z)[1] - u.y) <= BF.unit * 0.3);
        const z = pool[Math.floor(Math.random() * pool.length)];
        const [bx, by] = z ? zPos(z) : [u.x + (Math.random() - 0.5) * BF.unit * 0.2, u.y];
        if (z) { hurt(z, D * 2.2, p, true, { area: true }); areaHit(bx, by, BF.unit * 0.08, D * 0.8, p, z); stun(z, 400); }
        u.bolts.push({ x: bx, y: by, t: u.t }); booms.push({ kind: 'fx_el_electric_hit', x: bx, y: by - BF.unit * 0.05, r: BF.unit * 0.09, t: 0, dur: 360, add: true });
        scorches.push({ x: bx, y: by + BF.unit * 0.01, r: BF.unit * 0.06, t: 0, dur: 2200 }); fx.shake(4, 140); sfx.zap?.() ?? sfx.pop?.();
      }
    } else if (u.el === 'light') {
      if (u.t >= 450 && !u.hit) { u.hit = 1; for (const z of liveFoes()) { z.markUntil = BF.clock + 5000; z.markK = 0.3; hurt(z, D * 2.5, p, true, { area: true }); const [zx, zy] = zPos(z); booms.push({ kind: 'fx_gl_nova', x: zx, y: zy - BF.unit * 0.06, r: BF.unit * 0.1, t: 0, dur: 500, add: true }); } fx.shake(5, 300); }
    } else if (u.el === 'earth') {
      if (!u.hit) {
        u.hit = 1; u.sp = [];
        for (const z of liveFoes()) {
          const [zx, zy] = zPos(z); u.sp.push([zx, zy, Math.random() * 120]);
          if (!z.fly) { if (!z.boss) z.dist = Math.max(1, z.dist - BF.unit * 0.09); stun(z, 1100); hurt(z, D * 2.5, p, true, { area: true }); z.hopAt = BF.clock; }
          mfx.push({ kind: 'crack', x: zx, y: zy + BF.unit * 0.01, t: 0, dur: 1800, r: BF.unit * 0.08, seed: Math.random() * 6 });
        }
        fx.shake(14, 800); sfx.boom?.();
      }
    }
  }
  function drawUltBar(p, x, y, ps) { // 12-20 晚：能量看右边头像；这里只在攒满时给场上这株脚下亮一圈金光，知道是哪一株能放了
    if ((p.ult ?? ULT_MS * 0.5) < ULT_MS) return;
    const t = Date.now(); const k = 0.5 + 0.5 * Math.sin(t / 160); const gc = ctx.globalCompositeOperation;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffe082'; ctx.lineWidth = Math.max(2, ps * 0.05);
    ctx.globalAlpha = 0.5 + 0.4 * k; ctx.beginPath(); ctx.ellipse(x, y - ps * 0.12, ps * (0.5 + 0.06 * k), ps * (0.17 + 0.02 * k), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalCompositeOperation = gc; ctx.restore();
  }
  // ---- 12-20 晚 右边一列觉醒头像：外圈走能量，满了发光、跳、旁边「点我！」，点一下放大招 ----
  function ultBtns() {
    const aws = slots.filter((sl) => sl.plant?.awake); const n = aws.length; if (!n) return [];
    const r0 = Math.max(19, Math.round(BF.unit * 0.06)); const r = n > 5 ? Math.max(13, Math.round(r0 * 5 / n)) : r0;
    const x = BF.w - r * 1.2 - 5; const y0 = BF.h * 0.14 + r;
    return aws.map((sl, i) => ({ sl, p: sl.plant, x, y: y0 + i * r * 2.7, r }));
  }
  function tapUlt(b) {
    const p = b.p;
    if ((p.ult ?? ULT_MS * 0.5) < ULT_MS) { sfx.tap?.(); p.ultNo = Date.now(); return; } // 还没攒满：头像抖一下
    sfx.tap?.(); p.ultQ = true; p.ultTap = Date.now();
  }
  // 植物图；还没有图的（名字是空的）用矢量图
  const faceOf = (k) => { const n = BF.sprOf(k); if (n) return sprite(n); const v = BF.plantImg(k); return v && v.complete && v.width > 0 ? v : null; };
  function drawUltBtns(now) {
    if (!BF.started || BF.finished) return;
    const TAU = Math.PI * 2; const tn = Date.now();
    for (const b of ultBtns()) {
      const p = b.p; const k = Math.min(1, (p.ult ?? ULT_MS * 0.5) / ULT_MS); const full = k >= 1;
      const col = ELEMENTS[awEl(p)]?.glow || '255,215,100';
      const shake = p.ultNo && tn - p.ultNo < 300 ? Math.sin((tn - p.ultNo) / 25) * b.r * 0.12 : 0;
      const tap = p.ultTap && tn - p.ultTap < 260 ? 1 + 0.25 * Math.sin(Math.PI * (tn - p.ultTap) / 260) : 1;
      const r = b.r * (full ? 1 + 0.06 * Math.sin(now / 150) : 1) * tap; const x = b.x + shake; const y = b.y + (full ? Math.sin(now / 180) * b.r * 0.06 : 0);
      ctx.save();
      if (full) softGlow(x, y, r * 2.0, col, 0.45 + 0.2 * Math.sin(now / 150));
      // 12-20 晚：底色不用纯黑 —— 深紫底上一层属性色的径向光，中间亮、边上暗
      ctx.globalAlpha = 1; ctx.fillStyle = '#2e2342'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      const bg = ctx.createRadialGradient(x, y - r * 0.25, r * 0.1, x, y, r); bg.addColorStop(0, `rgba(${col},.85)`); bg.addColorStop(0.7, `rgba(${col},.35)`); bg.addColorStop(1, `rgba(${col},.15)`);
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      const aw = BF.awImg(p, 'a'); const im = aw || faceOf(p.key);
      const ir = r * 0.74;
      if (im) {
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, ir, 0, TAU); ctx.clip();
        // 觉醒立绘取上半截的脸；没有立绘就用植物图整张
        const fc = aw && AW2_FACE[p.key];
        const S = fc ? im.width * fc[2] : aw ? Math.min(im.width, im.height * 0.6) : Math.min(im.width, im.height); const sx = fc ? im.width * fc[0] - S / 2 : (im.width - S) / 2; const sy = fc ? im.height * fc[1] - S / 2 : aw ? im.height * 0.04 : (im.height - S) / 2;
        ctx.drawImage(im, sx, sy, S, S, x - ir, y - ir, ir * 2, ir * 2);
        if (!full) { ctx.globalAlpha = 0.28; ctx.fillStyle = '#1e1530'; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
        ctx.restore();
      }
      // 能量圈（金边里面一圈）：从 12 点顺时针走
      const er = r * 0.85; ctx.globalAlpha = 1; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2.5, r * 0.13);
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x, y, er, 0, TAU); ctx.stroke();
      ctx.strokeStyle = full ? '#ffe082' : `rgb(${col})`; ctx.beginPath(); ctx.arc(x, y, er, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
      // 外框：细金边（上亮下暗），外面再描一圈深色细线
      const fg = ctx.createLinearGradient(x, y - r, x, y + r); fg.addColorStop(0, full ? '#fff3c0' : '#f3d48a'); fg.addColorStop(0.5, full ? '#ffd54f' : '#c9973f'); fg.addColorStop(1, full ? '#e6a817' : '#8a5a22');
      ctx.lineCap = 'butt'; ctx.lineWidth = Math.max(2, r * 0.1); ctx.strokeStyle = fg; ctx.beginPath(); ctx.arc(x, y, r * 0.98, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(40,20,10,.6)'; ctx.beginPath(); ctx.arc(x, y, r * 1.04, 0, TAU); ctx.stroke();
      if (full) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + 0.45 * Math.sin(now / 120); ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.beginPath(); ctx.arc(x, y, r * 1.13, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
        // 头像底下一个小标签（不往左边写，免得压住场上的植物）
        const fs = Math.max(10, Math.round(b.r * 0.44)); const txt = p.ultQ ? '准备' : '觉醒'; ctx.globalAlpha = 1; ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`;
        const tw = ctx.measureText(txt).width + fs * 0.9; const ty = b.y + b.r * 0.98; const th = fs * 1.3;
        ctx.fillStyle = '#c62828'; ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - tw / 2, ty - th / 2, tw, th, th / 2) : ctx.rect(x - tw / 2, ty - th / 2, tw, th); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, ty + 0.5);
      }
      ctx.restore();
    }
  }
  function drawUltGround() {
    if (BF.ultGuard > 0 && !ults.some((u) => u.key === 'phoenix')) { const im = sprite('/sprites/awaken/ult_phoenix.webp'); const L = BF.paths[0]; if (im && L) { const [ex, ey] = posAt(L.len * 0.94, 0); const w = BF.unit * 0.13; softGlow(ex, ey - w * 0.5, w, '255,150,50', 0.6); ctx.drawImage(im, ex - w / 2, ey - w * (im.height / im.width), w, w * (im.height / im.width)); } } // 凤凰果留下的火蛋
    for (const u of ults) if (u.t >= 0 && u.on && u.k?.ground) { ctx.save(); u.k.ground(u); ctx.restore(); } }
  function drawUltSum() { // 12-22 大招打完：跳一个大数字「大招伤害」，一共打了多少
    for (const u of ults) {
      if (!u.sumAt || u.total < 1) continue; const e = Date.now() - u.sumAt; if (e > 1300) continue;
      const pop = e < 140 ? 0.5 + 0.8 * (e / 140) : e < 260 ? 1.3 - 0.3 * ((e - 140) / 120) : 1; const n = Math.round(u.total * Math.min(1, e / 380)); const fs = Math.max(30, BF.unit * 0.15) * pop; const x = BF.w / 2; const y = BF.h * 0.3 - Math.max(0, e - 900) * 0.04;
      ctx.save(); ctx.globalAlpha = e > 950 ? Math.max(0, 1 - (e - 950) / 350) : 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a1c00';
      ctx.font = `900 ${Math.round(fs * 0.36)}px "GG Kuaile", sans-serif`; ctx.lineWidth = fs * 0.1; ctx.strokeText('大招伤害', x, y - fs * 0.75); ctx.fillStyle = '#fff3d0'; ctx.fillText('大招伤害', x, y - fs * 0.75);
      ctx.font = `900 ${Math.round(fs)}px "GG Kuaile", sans-serif`; ctx.lineWidth = fs * 0.18; ctx.strokeText(String(n), x, y); const g = ctx.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); g.addColorStop(0, '#fff6c2'); g.addColorStop(0.55, '#ffd23f'); g.addColorStop(1, '#ff8f1f'); ctx.fillStyle = g; ctx.fillText(String(n), x, y); ctx.restore();
    }
  }
  function drawUlts(now) {
    const gc = ctx.globalCompositeOperation;
    if (flashA) { const e = Date.now() - flashAt; if (e > 260) flashA = null; else { ctx.globalAlpha = flashA.a * (1 - e / 260); ctx.fillStyle = `rgb(${flashA.rgb})`; ctx.fillRect(0, 0, BF.w, BF.h); ctx.globalAlpha = 1; } }
    for (const u of ults) {
      if (u.t < 0) continue;
      if (u.k) { if (u.on) { ctx.save(); u.k.draw(u, now); ctx.restore(); } continue; }
      const v = u.t / u.dur; const fade = Math.min(1, (u.dur - u.t) / 350);
      if (u.el === 'fire') {
        if (u.t < 650) { // 地上红色预警圈越来越亮 + 陨石从右上角斜着砸下来
          const w = u.t / 650; ctx.save(); ctx.translate(u.x, u.y + BF.unit * 0.02); ctx.scale(1, 0.5);
          ctx.globalAlpha = 0.25 + 0.35 * w; ctx.fillStyle = '#ff3d00'; ctx.beginPath(); ctx.arc(0, 0, BF.unit * 0.24, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffab40'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, BF.unit * 0.24 * (1 - 0.15 * Math.sin(u.t / 60)), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          const im = fxLive('fx_ult_meteor', u.t) || sprite('fx_fire'); const e = w * w;
          const ms = BF.unit * 0.42; const y0 = -ms * 0.2; const mx = u.x + BF.unit * 0.7 * (1 - e); const my = y0 + (u.y - BF.unit * 0.05 - y0) * e; // 从画面顶上砸下来（怪在上面时也看得到整段）
          softGlow(mx, my, ms * 0.5, '255,120,40', 0.8);
          if (im) { const mh = ms * (im.height / im.width); ctx.globalAlpha = 1; ctx.drawImage(im, mx - ms * 0.3, my - mh * 0.75, ms, mh); }
        }
      } else if (u.el === 'ice') { // 全屏淡蓝 + 风雪团横着刮过 + 雪花
        const a = Math.min(1, u.t / 300) * fade; ctx.globalAlpha = 0.18 * a; ctx.fillStyle = '#b3e5fc'; ctx.fillRect(0, 0, BF.w, BF.h);
        const bl = fxLive('fx_blizzard', u.t, u.dur);
        if (bl) for (let k = 0; k < 3; k++) { const bw = BF.unit * 0.9; const bh = bw * (bl.height / bl.width); const xx = ((u.t / u.dur) * 1.4 + k * 0.45) % 1.4 * (BF.w + bw) - bw; ctx.globalAlpha = 0.6 * a; ctx.drawImage(bl, xx, BF.h * (0.2 + 0.28 * k) - bh / 2, bw, bh); }
        ctx.fillStyle = '#fff';
        for (let k = 0; k < 60; k++) { const sx = ((k * 97.3 + u.t * (0.25 + (k % 5) * 0.05)) % (BF.w + 40)) - 20; const sy = ((k * 53.1 + u.t * (0.18 + (k % 3) * 0.06)) % (BF.h + 40)) - 20; ctx.globalAlpha = 0.8 * a; ctx.beginPath(); ctx.arc(sx, sy, 1.5 + (k % 3), 0, Math.PI * 2); ctx.fill(); }
        // 屏幕四边结霜
        const fg = ctx.createRadialGradient(BF.w / 2, BF.h / 2, Math.min(BF.w, BF.h) * 0.35, BF.w / 2, BF.h / 2, Math.max(BF.w, BF.h) * 0.65); fg.addColorStop(0, 'rgba(225,245,254,0)'); fg.addColorStop(1, 'rgba(225,245,254,.85)');
        ctx.globalAlpha = a; ctx.fillStyle = fg; ctx.fillRect(0, 0, BF.w, BF.h);
      } else if (u.el === 'poison') { // 紫雾 + 每只怪脚下钻出毒藤
        const a = Math.min(1, u.t / 250) * fade; ctx.globalAlpha = 0.14 * a; ctx.fillStyle = '#7b1fa2'; ctx.fillRect(0, 0, BF.w, BF.h);
        const vi = fxLive('fx_ult_vines', u.t, u.dur) || sprite('wall_vine_full');
        for (const z of u.vz || []) {
          const [zx, zy] = zPos(z); const g = Math.min(1, u.t / 300); const vh = BF.unit * 0.15 * g; const vw = vi ? vh * (vi.width / vi.height) : 0;
          softGlow(zx, zy - BF.unit * 0.03, BF.unit * 0.09, '156,39,176', 0.6 * a);
          if (vi) for (const sd of [-1, 1]) { ctx.save(); ctx.translate(zx + sd * BF.unit * 0.035, zy + BF.unit * 0.03); ctx.scale(-sd, 1); ctx.rotate(-0.25 + (FX4.has('fx_ult_vines') ? Math.sin(u.t / 150 + zx + sd) * 0.07 : 0)); ctx.globalAlpha = 0.95 * a; ctx.drawImage(vi, -vw / 2, -vh, vw, vh); ctx.restore(); } // 两边各钻出一根，缠住怪（不盖住它）
        }
      } else if (u.el === 'thunder') { // 电柱围成牢笼，柱子之间电弧乱跳，天雷一下下劈
        const a = Math.min(1, u.t / 200) * fade; const pi = fxLive('fx_elec_pillar', u.t, u.dur); const R = BF.unit * 0.24;
        const pts = []; for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2 + u.seed; pts.push([u.x + Math.cos(an) * R, u.y + BF.unit * 0.02 + Math.sin(an) * R * 0.5]); }
        ctx.save(); ctx.translate(u.x, u.y + BF.unit * 0.02); ctx.scale(1, 0.5); ctx.globalAlpha = 0.3 * a; ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#e1f5fe'; ctx.lineWidth = 2; ctx.globalAlpha = 0.85 * a;
        for (let k = 0; k < 6; k++) { const [x1, y1] = pts[k]; const [x2, y2] = pts[(k + 1) % 6]; ctx.beginPath(); ctx.moveTo(x1, y1 - BF.unit * 0.12); for (let j = 1; j < 5; j++) ctx.lineTo(x1 + (x2 - x1) * j / 5 + (Math.random() - 0.5) * BF.unit * 0.03, y1 + (y2 - y1) * j / 5 - BF.unit * 0.12 + (Math.random() - 0.5) * BF.unit * 0.03); ctx.lineTo(x2, y2 - BF.unit * 0.12); ctx.stroke(); }
        ctx.restore();
        for (const [px2, py2] of [...pts].sort((m, n) => m[1] - n[1])) { const ph = BF.unit * 0.3 * Math.min(1, u.t / 180); const pw = pi ? ph * (pi.width / pi.height) : BF.unit * 0.02; if (pi) { ctx.globalAlpha = a; ctx.drawImage(pi, px2 - pw / 2, py2 - ph, pw, ph); } else { ctx.globalAlpha = a; ctx.fillStyle = '#e1f5fe'; ctx.fillRect(px2 - pw / 2, py2 - ph, pw, ph); } }
        for (const b of u.bolts || []) { // 天雷：从屏幕顶劈下来，0.25 秒
          const bt = (u.t - b.t) / 250; if (bt > 1) continue;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - bt; ctx.strokeStyle = '#fffde7'; ctx.shadowColor = '#4fc3f7'; ctx.shadowBlur = 14; ctx.lineWidth = BF.unit * 0.014;
          ctx.beginPath(); ctx.moveTo(b.x + (Math.random() - 0.5) * BF.unit * 0.1, 0); for (let j = 1; j <= 7; j++) ctx.lineTo(b.x + (j < 7 ? (Math.random() - 0.5) * BF.unit * 0.07 : 0), (b.y - BF.unit * 0.05) * j / 7); ctx.stroke(); ctx.restore();
        }
      } else if (u.el === 'light') { // 天上降下巨大金色光阵（地图中间），每只怪身上一道光柱
        const a = Math.min(1, u.t / 300) * fade; ctx.globalAlpha = 0.16 * a; ctx.fillStyle = '#fff8e1'; ctx.fillRect(0, 0, BF.w, BF.h);
        const se = fxLive('fx_ult_holy_seal', u.t, u.dur) || sprite('fx_aw_rune') || sprite('fx_elite_aura');
        if (se) { const sw = Math.min(BF.w, BF.unit * 1.3) * (0.85 + 0.15 * Math.min(1, u.t / 400)); const sh = sw * (se.height / se.width); ctx.globalAlpha = 0.75 * a; ctx.drawImage(se, u.x - sw / 2, u.y + BF.unit * 0.02 - sh / 2, sw, sh); if (!FX4.has('fx_ult_holy_seal')) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 * a * (0.7 + 0.3 * Math.sin(u.t / 90)); ctx.drawImage(se, u.x - sw / 2, u.y + BF.unit * 0.02 - sh / 2, sw, sh); ctx.globalCompositeOperation = gc; }
        const bm = fxLive('fx_sun_beam', u.t - 250, 1050);
        if (bm && u.t > 250 && u.t < 1300) for (const z of liveFoes()) { const [zx, zy] = zPos(z); const bw = BF.unit * 0.1; const bt = Math.min(1, (u.t - 250) / 200) * Math.min(1, (1300 - u.t) / 300); if (!FX4.has('fx_sun_beam')) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * bt; ctx.drawImage(bm, zx - bw / 2, zy - BF.unit * 0.9, bw, BF.unit * 0.93); ctx.globalCompositeOperation = gc; }
      } else if (u.el === 'earth') { // 每只怪脚下顶起岩刺
        const si = sprite('fx_earth_spike') || sprite('fx_crystal_spike');
        for (const [sx, sy, d] of u.sp || []) {
          const tt = u.t - d; if (tt < 0 || !si) continue; const g = tt < 150 ? tt / 150 : tt < 1000 ? 1 : Math.max(0, 1 - (tt - 1000) / 400);
          const sh = BF.unit * 0.2 * g; const sw = sh * (si.width / si.height); ctx.globalAlpha = 1; ctx.drawImage((FX4.has('fx_earth_spike') && fxLive('fx_earth_spike', tt, 1400)) || si, sx - sw / 2, sy + BF.unit * 0.03 - sh, sw, sh);
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = gc;
    }
  }
  // 12-20 晚 立绘切入（照《地下城与勇士》）：属性色斜带和觉醒立绘一起从右边慢慢滑进来，停在右半边（立绘露出大半、右边出屏），
  // 左边弹出招式名；停一会儿再整块快速往右退回去。画面先暗一下，大招落下时（约 1 秒）变淡，看得见大招
  function drawUltCut() {
    if (!ultCut) return; const e = Date.now() - ultCut.at; const T = ultCut.T; if (e > T) { ultCut = null; return; }
    const p = ultCut.p; const el = ultCut.el; const col = ELEMENTS[el]?.glow || '255,215,100';
    const sh = ultCut.short; const IN = sh ? 150 : 650; const OUT = sh ? 140 : 180; const hold = T - OUT; // 先慢后快：慢慢进来，快速退去
    const easeOut = (t) => 1 - Math.pow(1 - t, 2); const easeIn = (t) => t * t;
    // slide：0 = 在屏幕右边外面，1 = 停好的位置
    const slide = e < IN ? easeOut(e / IN) : e < hold ? 1 : 1 - easeIn((e - hold) / OUT);
    const dimA = (e < 200 ? e / 200 : 1) * (sh ? 0.35 : e < 950 ? 0.5 : e < 1200 ? 0.5 - 0.3 * (e - 950) / 250 : 0.2) * (e > hold ? 1 - (e - hold) / OUT : 1);
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = dimA; ctx.fillStyle = '#000'; ctx.fillRect(-BF.w, -BF.h, BF.w * 3, BF.h * 3);
    const cy = BF.h * 0.4; const bh = Math.min(BF.h * 0.24, BF.unit * 0.62); const off = (1 - slide) * BF.w * 1.05; const tilt = bh * 0.14;
    ctx.translate(off, 0);
    // 斜带（右边宽、往左渐隐）
    const g = ctx.createLinearGradient(0, 0, BF.w, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.35, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},.95)`);
    ctx.globalAlpha = 0.92; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, cy - bh / 2 + tilt); ctx.lineTo(BF.w, cy - bh / 2 - tilt); ctx.lineTo(BF.w, cy + bh / 2 - tilt); ctx.lineTo(0, cy + bh / 2 + tilt); ctx.fill();
    // 上下两条白边
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = Math.max(2, BF.unit * 0.008);
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(BF.w * 0.25, cy + sg * bh / 2 + tilt * 0.5); ctx.lineTo(BF.w, cy + sg * bh / 2 - tilt); ctx.stroke(); }
    // 速度线：往右流（和滑进来的方向相反，显得在冲）
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) { const yy = cy - bh * 0.38 + (k / 7) * bh * 0.76; const x0 = ((e * 0.9 + k * 173) % (BF.w * 1.3)) - BF.w * 0.15; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + BF.w * 0.18, yy); ctx.stroke(); }
    const im = BF.awImg(p, 'b') || faceOf(p.key);
    if (im) {
      const ih = bh * 1.45 * (AWAKEN2.has(p.key) ? 1.18 * (im.width / 448) : 1); const iw = ih * (im.width / im.height);
      // 停在右边：有觉醒头像列时停在头像列左边、留一点空隙（不压住头像）；没有就让右边一截出屏
      const bs = ultBtns(); const right = bs.length ? bs[0].x - bs[0].r * 1.3 - BF.unit * 0.03 : BF.w + iw * 0.18;
      const ix = right - iw - (e < hold ? (e / hold) * BF.unit * 0.03 : BF.unit * 0.03); // 停住时还往左慢慢挪一点点
      ctx.globalAlpha = 1; ctx.drawImage(im, ix, cy - ih * 0.6, iw, ih);
    }
    // 招式名：停好后在左边弹出来
    if (e > IN * 0.6) {
      const v = Math.min(1, (e - IN * 0.6) / 180); const pop = v < 1 ? 0.6 + 0.5 * v : 1; const fs = Math.round(Math.max(26, BF.unit * 0.13) * Math.min(1.1, pop) * Math.min(1, 4.6 / ultName(p.key).length));
      const tx = BF.unit * 0.06; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = `900 ${Math.round(fs * 0.42)}px "GG Kuaile", sans-serif`; ctx.lineWidth = fs * 0.12; ctx.strokeStyle = '#3e1257'; ctx.strokeText('觉醒大招', tx, cy - fs * 0.78); ctx.fillStyle = '#ffd54f'; ctx.fillText('觉醒大招', tx, cy - fs * 0.78);
      ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.lineWidth = fs * 0.24; ctx.strokeText(ultName(p.key), tx, cy); ctx.fillStyle = '#fff8e1'; ctx.fillText(ultName(p.key), tx, cy);
    }
    ctx.restore();
  }
  // 12-20 觉醒一击：每打 5 下，这一下伤害 ×1.5，打出去的子弹变大、带紫金光；打中炸开紫金光花
  const awPop = (x, y, p) => { const el = p ? awEl(p) : 'light'; booms.push({ kind: `/sprites/cards/aw_burst_${AW_ART[el] || 'light'}_v2.webp`, x, y, r: BF.unit * 0.075, t: 0, dur: 380 }); fx.burst(x, y, '#ffe082', 4, 0.3); fx.burst(x, y, ELEMENTS[el]?.color || '#ffe082', 4, 0.3); };
  function softGlow(x, y, r, col, a) {
    if (a <= 0 || r <= 0) return;
    const gi = BF.glowImg(col);
    if (gi) {
      const ga = ctx.globalAlpha, gc = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ga * Math.min(1, a);
      ctx.drawImage(gi, x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = ga; ctx.globalCompositeOperation = gc;
      return;
    }
    softGlowGrad(x, y, r, col, a);
  }
  function softGlowGrad(x, y, r, col, a) {
    if (a <= 0 || r <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    try {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
    } catch { ctx.globalAlpha = a * 0.5; ctx.fillStyle = `rgb(${col})`; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // 大图一次缩到很小（384 → 几十像素）画布只按相邻 4 个点取色，边缘会有锯齿、发糊（12-12 小坚果）。
  // 先一半一半地缩好存一份（每次缩一半，取色不会漏），画的时候再缩 1.5～3 倍；按图和档位存着，不会每帧重做
  // 12-25：以前缩到「刚好够大」（128 画成 123），等于糊了两遍，怪物最明显；现在至少留 1.5 倍（SPARE），边缘清楚两成多
  const SPARE = 1.5;
  const shrunk = new Map();
  function crisp(img, px) {
    const W = img.width; const H = img.height || W;
    if (!(W > 0) || !(px > 0) || W < px * SPARE * 2) return img;
    let lv = shrunk.get(img);
    if (!lv) { lv = []; shrunk.set(img, lv); }
    let src = img; let cw = W; let ch = H; let i = 0;
    while (cw / 2 >= px * SPARE) {
      cw = Math.max(1, Math.round(cw / 2)); ch = Math.max(1, Math.round(ch / 2));
      if (!lv[i]) {
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        const c = cv.getContext('2d');
        if (!c) return src;
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(src, 0, 0, cw, ch);
        lv[i] = cv;
      }
      src = lv[i]; i++;
    }
    return src;
  }
  // 画小坚果：就是那颗坚果的图缩小（只取土堆上面的身子），一蹦一蹦往前走；挨打抖一下、出拳往前一顶；受伤了头上一条血
  // 12-16 小坚果的打法记号（都很小）：爆炸兵头顶一小簇火苗，冲锋的身后有速度线
  function kidMark(k, x, y, sz, now, moving) {
    if (k.st === 'boom') { const fi = sprite('fx_fire'); if (fi) { const fh = sz * (0.32 + 0.03 * Math.sin(now / 300 + k.born)); ctx.drawImage(fi, x - fh * 0.4, y - sz * 0.88 - fh * 0.85, fh * 0.8, fh); } }
    if (k.charge && moving) { const sl = fxLive('fx_speed_lines', now % 1e5 + 200); if (sl) { ctx.save(); ctx.translate(x - k.face * sz * 0.55, y - sz * 0.4); ctx.scale(-k.face, 1); ctx.globalAlpha *= 0.8; ctx.drawImage(sl, -sz * 0.5, -sz * 0.25, sz, sz * 0.5); ctx.restore(); } }
  }
  function drawRolls() {
    for (const o of rolls) {
      const [x, y] = posAt(o.dist, o.pi); const sz = BF.unit * 0.15;
      const ac = sprite('fx_acorn');
      const du = sprite('fx_dust');
      if (du) { ctx.globalAlpha = 0.55; ctx.drawImage(du, x - sz * 0.6, y - sz * 0.12, sz * 1.2, sz * 0.27); }
      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(30,15,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + sz * 0.04, sz * 0.4, sz * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x, y - sz * 0.42); ctx.rotate(-o.spin * (o.dir || 1));
      // 橡果图左边带速度线：只取右边 72% 的果子，速度线不跟着转（12-16 滚坚果专用的圆坚果图出好后换）
      if (ac) { const iw = ac.width; const ih = ac.height; const w = sz * 0.75; const h = w * (ih / (iw * 0.72)); ctx.drawImage(ac, iw * 0.28, 0, iw * 0.72, ih, -w / 2, -h / 2, w, h); }
      else { ctx.fillStyle = '#a1887f'; ctx.beginPath(); ctx.arc(0, 0, sz * 0.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }
  function drawKids(now) {
    drawRolls();
    const dpr = BF.cvDpr || 1;
    for (const k of kids) {
      const [x, y] = posAt(k.dist, k.pi);
      const age = BF.clock - k.born;
      const pop = Math.min(1, age / 220);
      const dig = k.dig ? Math.min(1, k.gone / KID_DIG) : 0; // 钻地：0 → 1 往土里沉
      const fade = k.dig ? 1 - Math.max(0, dig - 0.7) / 0.3 : k.gone ? Math.max(0, 1 - k.gone / 360) : 1;
      const left = k.life - age; const warn = !k.gone && left < KID_WARN; // 快到时间了
      const X = nx(k);
      if (k.under) { // 在土里拱：一个土包往前走，带点土屑
        ctx.globalAlpha = 1; const w = BF.unit * 0.075 * (1 + 0.1 * Math.sin(now / 80 + k.born)); const hh = w * 0.7;
        ctx.fillStyle = 'rgba(30,15,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + BF.unit * 0.006, w * 1.1, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
        const md = sprite('fx_dirt_mound');
        if (md) { const mw = w * 2.6; ctx.drawImage(md, x - mw / 2, y + BF.unit * 0.012 - mw * 0.5, mw, mw * 0.5); }
        else {
          ctx.fillStyle = '#795548'; ctx.strokeStyle = '#3e2723'; ctx.lineWidth = Math.max(1.5, BF.unit * 0.004);
          ctx.beginPath(); ctx.ellipse(x, y + BF.unit * 0.006, w, hh, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#a1887f'; ctx.beginPath(); ctx.ellipse(x - w * 0.25, y - hh * 0.45, w * 0.35, hh * 0.25, -0.3, 0, Math.PI * 2); ctx.fill();
        }
        for (let q = 0; q < 3; q++) { const a = now / 120 + q * 2.1 + k.born; ctx.fillStyle = '#6d4c41'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * w * 0.8, y - Math.abs(Math.sin(a)) * hh * 1.3, BF.unit * 0.007, 0, Math.PI * 2); ctx.fill(); } // 往外蹦的小土粒
        if (Math.random() < 0.12) puffs.push({ x: x + (Math.random() - 0.5) * w, y, r: BF.unit * 0.022, t: 0, dur: 360, col: '#bcaaa4' });
        continue;
      }
      const fallU = k.fallAt ? Math.min(1, (BF.clock - k.fallAt) / FALL_MS) : 1; // 从天上掉下来
      const fallE = fallU * fallU; const fallDx = (1 - fallE) * BF.unit * 0.45; // 越掉越快，从右上方斜着砸下来
      const rise = k.popAt && BF.clock - k.popAt < 300 ? 1 - (BF.clock - k.popAt) / 300 : 0; // 从土里冒出来
      const leapU = k.leapAt && BF.clock - k.leapAt < 320 ? (BF.clock - k.leapAt) / 320 : 1; // 跳到下一只头上
      const lift = (k.fly ? BF.unit * (0.15 + 0.02 * Math.sin(now / 300 + k.born)) : 0) + (1 - fallE) * BF.unit * 0.9 + (leapU < 1 ? Math.sin(leapU * Math.PI) * BF.unit * 0.09 : X.mv === 'hop' ? Math.abs(Math.sin(now / 160 + k.born)) * BF.unit * 0.03 : 0);
      const blink = warn ? 0.55 + 0.45 * Math.cos((KID_WARN - left) / (left < 1000 ? 70 : 130)) : 1;
      const sz = BF.unit * 0.13 * Math.min(2.2, (X.sz || 1) * KID_GROW[modOf(k.p.key).giant || 0]) * (k.mini ? 0.75 : 1) * (1 + 0.05 * (k.grow || 0)) * (0.6 + 0.4 * pop) * (k.gone && k.hp <= 0 ? 1 + 0.4 * (1 - fade) : 1); // 12-17：个头 × 巨大化最多 1.5 倍（松果城墙巨大化后太大）
      const moving = !k.gone && BF.clock - k.holdAt > 150;
      const hop = moving && !k.fly ? Math.abs(Math.sin(BF.clock / 130 + k.born)) * BF.unit * 0.014 : 0; // 飞的不颠（12-19：以前飞的也一步一颠，像在地上走）
      const hurtK = BF.clock - k.hitAt < 140 ? Math.sin(now / 22) * BF.unit * 0.004 : 0;
      const punch = Math.max(0, 1 - (BF.clock - (k.hitAt2 || -1e9)) / 180);
      ctx.globalAlpha = fade;
      if (k.st === 'aura' && !k.gone) { ctx.globalAlpha = fade * 0.35; ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = Math.max(2, BF.unit * 0.005); ctx.beginPath(); ctx.ellipse(x, y, BF.unit * 0.13, BF.unit * 0.13 * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = fade; } // 守护圈
      ctx.fillStyle = k.fly ? 'rgba(30,15,0,.34)' : 'rgba(30,15,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + sz * 0.05, sz * 0.36 * (lift ? (k.fly ? 0.55 : 0.8) : 1), sz * 0.1 * (lift ? (k.fly ? 0.55 : 0.8) : 1), 0, 0, Math.PI * 2); ctx.fill();
      if (k.st === 'gold' && age < 3000) softGlow(x, y - sz * 0.35 - lift, sz * 0.7, '255,213,79', 0.6 * fade); // 金光护体
      if (k.dig) { // 脚下鼓起一个小土包
        const md = sprite('fx_dirt_mound'); const mw = sz * (0.5 + 0.5 * Math.min(1, dig * 3));
        if (md) ctx.drawImage(md, x - mw / 2, y + sz * 0.06 - mw * 0.5, mw, mw * 0.5);
        else { ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.ellipse(x, y + sz * 0.02, sz * (0.2 + 0.18 * Math.min(1, dig * 3)), sz * 0.09, 0, Math.PI, 0); ctx.fill(); }
      }
      if (fallU < 1) { // 流星坚果：落点先亮红圈（越来越小），身后拖一团火
        const wr = sprite('fx_warn_ring'); const rr = BF.unit * 0.12 * (1.35 - 0.35 * fallU);
        ctx.globalAlpha = 0.55 + 0.4 * Math.sin(now / 60); if (wr) ctx.drawImage(wr, x - rr, y - rr * 0.5, rr * 2, rr); ctx.globalAlpha = 1;
        const fs = sprite('fx_el_fire_shot'); const an = Math.atan2(BF.unit * 0.9, -BF.unit * 0.45); // 往左下掉
        if (fs) { const fw = sz * 1.9; ctx.save(); ctx.translate(x + fallDx, y - lift - sz * 0.4); ctx.rotate(an); ctx.drawImage(fs, -fw * 0.85, -fw * 0.3, fw, fw * 0.6); ctx.restore(); }
      }
      ctx.globalAlpha = fade * blink;
      const w4 = FX4.has('fx_nut_wings'); const wg = k.fly && !k.gone && sprite('fx_nut_wings');
      if (wg) { // 天上飞的小兵：背后一对翅膀，一扇一扇
        const ww = sz * 2; const fl = 0.55 + 0.45 * Math.sin(now / 55 + k.born); // 翅膀大一点、扇得更用力
        ctx.save(); ctx.translate(x, y - hop - lift - sz * 0.5); if (!w4) ctx.scale(1, fl); const wi = Math.floor(now / 70 + k.born) % 4; ctx.drawImage((w4 && wi !== 1 && sprite(`fx_nut_wings_f${wi}`)) || wg, -ww / 2, -ww * 0.3, ww, ww * 0.5); ctx.restore(); // 12-31 四格就是扇一下翅膀
      }
      if (runMax[k.p.key]) softGlow(x, y - sz * 0.35, sz * (0.62 + 0.05 * Math.sin(now / 200 + k.born)), '255,213,79', 0.55 * fade); // 练满的坚果派出来的小坚果也带金光
      const kidN = BF.plantSkin(k.p.key).kid; const dino = kidN && (sprite(BF.clock - (k.hitAt2 || -1e9) < 260 ? `${kidN}_b.webp` : `${kidN}.webp`) || sprite(`${kidN}.webp`)); // 12-26 新皮肤派出去的小兵（图没到就还是小坚果）
      const big = !dino && BF.sprOf(k.p.key) && sprite(BF.sprOf(k.p.key));
      // 整张图画出来的宽度是 sz / 0.8（只取中间 80%），按屏幕实际像素要这么大
      const spi = big && crisp(big, BF.unit * 0.13 / 0.8 * dpr);
      const dbase = dino && sprite(`${kidN}.webp`); // 两张同一个比例，按平时那张的宽度放大
      const shake = warn && left < 1500 ? Math.sin(now / 30) * BF.unit * 0.003 : 0;
      ctx.save();
      const sink = Math.max(dig * dig, rise * rise);
      if (k.dig || rise) { ctx.beginPath(); ctx.rect(x - sz, y - sz * 2, sz * 2, sz * 2 + sz * 0.02); ctx.clip(); } // 地面以下不画：像钻进土里 / 从土里冒出来
      ctx.translate(x + fallDx + hurtK + shake - k.face * punch * BF.unit * 0.012, y - hop - lift + sink * sz * 0.95); ctx.scale(k.face * (1 + punch * 0.08), 1 - punch * 0.08); if (k.fly && !k.gone) ctx.rotate(Math.sin(now / 360 + k.born) * 0.12); // 飞的：身子左右轻轻摆，像在空中滑翔
      if (dino) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; const dw = sz * 1.3 * (dino.width / (dbase?.width || dino.width)); ctx.drawImage(dino, -dw / 2, sz * 0.03 - dw * 0.85, dw, dw); } // 脚在图的 85% 高
      else if (spi) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        // 512 方图：身子大约在 8%～76% 高，底下是土堆，不画
        const iw = spi.width; const ih = spi.height || iw;
        ctx.drawImage(spi, iw * 0.1, ih * 0.06, iw * 0.8, ih * 0.7, -sz / 2, -sz * 0.875, sz, sz * 0.875);
      } else {
        ctx.fillStyle = '#a1887f'; ctx.beginPath(); ctx.ellipse(0, -sz * 0.4, sz * 0.34, sz * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (!k.gone && kidShield(k)) { // 护盾花：套着泡泡盾
        const bb = sprite('fx_shield_bubble'); const bw2 = sz * 1.25;
        if (bb) { ctx.globalAlpha = 0.6 + 0.12 * Math.sin(now / 300 + k.born); ctx.drawImage(bb, x - bw2 / 2, y - hop - lift - sz * 0.45 - bw2 / 2, bw2, bw2); ctx.globalAlpha = 1; }
      }
      if (!k.gone) kidMark(k, x, y - hop - lift, sz, now, moving);
      if (!k.gone && k.hp < k.max) {
        const bw = BF.unit * 0.07; const f = k.hp / k.max; const by0 = y - hop - lift - sz * 0.95;
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - bw / 2 - 1, by0 - 1, bw + 2, 5);
        ctx.fillStyle = f < 0.4 ? '#ff9800' : '#7cb342'; ctx.fillRect(x - bw / 2, by0, bw * f, 3);
      }
      // 倒计时小圈（头的右上角）：一圈慢慢变短，最后 3 秒变红、跳数字
      if (!k.gone && age > 220) {
        ctx.save(); ctx.globalAlpha = 1;
        const r = Math.max(7, BF.unit * 0.029); const cx = x + sz * 0.6; const cy = y - hop - lift - sz * 0.86; // 圈大小固定，不跟着巨大化变大
        const f = Math.max(0, left / k.life); const sc = warn ? 1.15 + 0.1 * Math.max(0, Math.cos((KID_WARN - left) / 1000 * Math.PI * 2)) : 1;
        ctx.fillStyle = warn ? 'rgba(120,20,10,.78)' : 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.arc(cx, cy, r * sc, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = warn ? '#ff5252' : f < 0.4 ? '#ffb300' : '#c5e1a5'; ctx.lineWidth = Math.max(2, r * 0.32); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, r * sc * 0.82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); ctx.lineCap = 'butt';
        if (warn) {
          ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(r * sc * 1.15)}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.ceil(left / 1000)), cx, cy + r * 0.06);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }

  // 范围圈：淡淡的一片 + 慢慢转的虚线边
  function rangeCircle(x, y, r, col, now, a) {
    const ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = ga * Math.min(1, a * 5); ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    if (ctx.setLineDash) { ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now / 60; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    if (ctx.setLineDash) { ctx.setLineDash([]); ctx.lineDashOffset = 0; }
    ctx.globalAlpha = ga;
  }

  function star(c, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.stroke();
  }

  return {
    ULT_MS, ults, awEl, awakeAct, drawUltBar, ultBtns, tapUlt, drawUltBtns, drawUltGround, drawUltSum, drawUlts, drawUltCut, awPop, softGlow, crisp, drawKids, rangeCircle, star,
  };
}
