// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { performance } from '../../dom/globals.js';
// 对战：口算炮、阳光冲击动画（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { shadowAt } from '../../web/feel.js';
import { sfx } from '../../web/sound.js';
import { sprite, fxAt, fxLive } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';

export function initCannon(BF) {
  const {
    ctx, CSK, CIMG, CCOL, posAt, lenOf, booms, volleys, zombies, rings, glows, fx, zPos, seen, hurt, chill,
  } = BF;

  // ---- 口算炮、阳光冲击的大动画（2026-12-11 孩子反馈：点了以后只闪一下，没感觉） ----
  // 口算炮：家门口升起一门大炮，炮管转向目标，一颗颗打出去（连对越多炮弹越多），炮弹落地炸开才掉血
  // 阳光冲击：天上降下一个大太阳，光芒转起来，几道光柱同时打到画面里每只怪物身上
  const CANNON_N = 4;
  // 12-15 孩子反馈太快：每发之前先蓄力（炮口光球越聚越大、能量往里吸、炮管抖），再打出去；激光蓄得更久，打出一道粗激光
  const C_LASER = CSK === 'laser';
  const C_CHG = C_LASER ? 900 : 620; // 每发蓄力多久
  const fireAt = (i) => (C_LASER ? 1300 : 1000) + i * (C_LASER ? 1150 : 780); // 第 i 发什么时候打出去
  const LASER_MS = 680; // 粗激光一共亮多久
  const cannonPivot = () => [BF.w / 2, BF.h * 0.87];
  const frontFoes = () => zombies.filter((z) => !z.dead && seen(z)).sort((a, b) => b.dist - a.dist);
  // 空靶（没有怪）的落点：随便一条路的中段
  const groundSpot = () => { const pi = Math.floor(Math.random() * BF.paths.length); return posAt(BF.paths[pi].len * (0.25 + Math.random() * 0.4), pi); };
  function fireCannon(targets, k) {
    if (CSK === 'bomber') { fireBombers(targets, k); return; }
    volleys.push({ kind: 'cannon', t: 0, targets, k, shells: [], kick: 0, ang: -Math.PI / 2, spots: targets.map(() => groundSpot()), beams: [] });
  }
  // 轰炸机群：一大群小飞机从左往右飞过天上，经过目标头顶时扔炸弹（炸弹数 = 原来的炮弹数，伤害一样）
  function fireBombers(targets, k) {
    const n = 14 + targets.length * 2;
    const planes = Array.from({ length: n }, (_, i) => ({ d: (i % 7) * 130 + Math.floor(i / 7) * 240 + Math.random() * 80, y: BF.h * (0.06 + ((i * 37) % 23) / 23 * 0.3), s: 0.85 + ((i * 13) % 7) / 12, dur: 2300 + ((i * 29) % 5) * 140 }));
    volleys.push({ kind: 'bomber', t: 0, targets, k, planes, bombs: [], spots: targets.map(() => groundSpot()) });
    fx.shake(2, 400);
  }
  // 炮弹 / 炸弹落地：炸开、掉血、按皮肤加一点小效果（水冲退一点、火烧一会儿、冰雾变慢）
  // 12-15 孩子说不够炫：落地的爆炸放大一倍，加冲击波、一大团闪光、两层碎屑，每种皮肤再加自己的花样，屏幕震得更狠
  function shellLand(z, lx, ly, k) {
    booms.push({ kind: 'fx_ground_ring', x: lx, y: ly + BF.unit * 0.01, r: BF.unit * 0.42, t: 0, dur: 620 });
    booms.push({ kind: 'fx_shockwave', x: lx, y: ly, r: BF.unit * 0.46, t: 0, dur: 650 });
    booms.push({ kind: CIMG.boom, x: lx, y: ly - BF.unit * 0.07, r: BF.unit * (CSK === 'laser' ? 0.3 : 0.36), t: 0, dur: 760 });
    glows.push({ x: lx, y: ly - BF.unit * 0.05, r: BF.unit * 0.42, t: 0, dur: 320, col: '255,255,240' });
    glows.push({ x: lx, y: ly - BF.unit * 0.05, r: BF.unit * 0.6, t: 0, dur: 520, col: CCOL[1] });
    rings.push({ x: lx, y: ly, r: BF.unit * 0.5, t: 0, color: CCOL[0] });
    fx.burst(lx, ly - BF.unit * 0.03, CCOL[2], 30, 0.85); fx.burst(lx, ly - BF.unit * 0.05, '#ffffff', 14, 0.55);
    const extra = { classic: ['#8d6e63', '#ffd54f'], water: ['#e1f5fe', '#4fc3f7'], fire: ['#ff7043', '#ffeb3b'], frost: ['#ffffff', '#81d4fa'], laser: ['#e0f7fa', '#00e5ff'], bomber: ['#8d6e63', '#ffb74d'] }[CSK] || ['#fff', '#ffd54f'];
    fx.burst(lx, ly - BF.unit * 0.02, extra[0], 16, 0.7); fx.burst(lx, ly - BF.unit * 0.08, extra[1], 12, 1);
    if (CSK === 'fire') glows.push({ x: lx, y: ly - BF.unit * 0.16, r: BF.unit * 0.34, t: 0, dur: 700, col: '255,110,40' }); // 火柱
    if (CSK === 'frost' || CSK === 'water') rings.push({ x: lx, y: ly, r: BF.unit * 0.32, t: -80, color: extra[1], thin: true });
    fx.shake(CSK === 'laser' ? 8 : 10, 360); sfx.crit?.();
    if (!z || z.dead) return;
    hurt(z, z.maxHp * (z.boss ? 0.12 : 0.5) * k, null, false, CSK === 'frost' ? { freeze: true } : {});
    if (z.dead) return;
    if (CSK === 'water') z.dist = Math.max(0, z.dist - (z.boss ? 0.01 : 0.04) * lenOf(z));
    else if (CSK === 'fire') z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, z.maxHp * (z.boss ? 0.01 : 0.05)), until: BF.clock + 2000, p: null, fire: true };
    else if (CSK === 'frost') chill(z, 0.4, 2000, BF.clock);
  }
  function fireSun(dmg) {
    volleys.push({ kind: 'sun', t: 0, dmg, hit: null });
  }
  // 大炮用出的图拼（2026-12-11）：炮架 skill_cannon_base（托炮管的凹槽在图宽 50%、图高 35%）+ 炮管 skill_cannon_barrel（炮口朝右，转轴在图宽 25%、图高 50%）
  const cannonSize = () => BF.unit * 0.3;
  const barrelLen = () => cannonSize() * 1.15;
  const BASE_W = 1.1; // 炮架宽 = S × 1.1，高按图 4:3
  const pivotOf = (cy) => { const S = cannonSize(); return cy + S * 0.4 - S * BASE_W * 0.75 * 0.65; }; // 炮架底边在 cy + 0.4S，凹槽在图高 35%
  const muzzleOf = (v) => { const [cx, cy] = cannonPivot(); const py = pivotOf(cy); const L = barrelLen() * 0.75; return [cx + Math.cos(v.ang) * L, py + Math.sin(v.ang) * L]; };
  function volleysAct(ms) {
    for (const v of volleys) {
      v.t += ms;
      if (v.kind === 'cannon') {
        // 炮管慢慢转向下一颗要打的怪物
        const ni = v.targets.findIndex((z, i) => !v.shells[i]);
        const next = ni >= 0 ? v.targets[ni] : null;
        const aimZ = next && !next.dead ? next : (ni >= 0 ? frontFoes()[0] : v.shells.filter(Boolean).slice(-1)[0]?.z);
        const aimAt = aimZ && !aimZ.dead ? zPos(aimZ) : ni >= 0 ? v.spots[ni] : v.shells.filter(Boolean).slice(-1)[0]?.last;
        if (aimAt) { const [tx, ty] = aimAt; const [cx, cy] = cannonPivot(); const want = Math.atan2(ty - pivotOf(cy), tx - cx); v.ang += (want - v.ang) * Math.min(1, ms / 90); }
        // 刚升起来：地上炸开一圈光
        if (!v.ring) { v.ring = true; const [cx, cy] = cannonPivot(); booms.push({ kind: 'fx_ground_ring', x: cx, y: cy + cannonSize() * 0.36, r: cannonSize() * 0.75, t: 0, dur: 480 }); }
        v.targets.forEach((z, i) => {
          if (v.shells[i] || v.t < fireAt(i)) return;
          const tgt = z && !z.dead ? z : frontFoes()[0];
          const [mx, my] = muzzleOf(v);
          const last = tgt ? zPos(tgt) : v.spots[i];
          v.shells[i] = { z: tgt || null, x0: mx, y0: my, t: 0, dur: C_LASER ? 110 : 480 + (Math.hypot(last[0] - mx, last[1] - my) / BF.h) * 520, done: false, trail: [], last };
          v.kick = 1; v.flashAt = v.t;
          if (C_LASER) v.beams.push({ sh: v.shells[i], t: 0 }); // 激光一打出去就亮，跟着目标走
          fx.burst(mx, my, CCOL[0], C_LASER ? 26 : 16, C_LASER ? 0.6 : 0.45); fx.shake(C_LASER ? 7 : 4, C_LASER ? 380 : 180);
          glows.push({ x: mx, y: my, r: BF.unit * (C_LASER ? 0.3 : 0.16), t: 0, dur: C_LASER ? 420 : 240, col: CCOL[1] });
          sfx.skill?.();
        });
        // 蓄力：四面八方的小光点往炮口吸
        const ci = v.targets.findIndex((z, i) => !v.shells[i]);
        v.chg = ci >= 0 ? Math.max(0, Math.min(1, (v.t - (fireAt(ci) - C_CHG)) / C_CHG)) : 0;
        v.sparks ||= [];
        if (v.chg > 0 && Math.random() < (C_LASER ? 0.9 : 0.55)) {
          const a0 = Math.random() * Math.PI * 2; const d0 = BF.unit * (0.16 + Math.random() * 0.14);
          v.sparks.push({ a: a0, d: d0, d0, t: 0, dur: 260 + Math.random() * 180 });
        }
        for (const q of v.sparks) q.t += ms;
        v.sparks = v.sparks.filter((q) => q.t < q.dur);
        if (v.chg > 0.3 && v.chg < 1) fx.shake(C_LASER ? 1.6 * v.chg : 0.8 * v.chg, 60);
        for (const sh of v.shells) {
          if (!sh || sh.done) continue;
          sh.t += ms;
          if (sh.z && !sh.z.dead) sh.last = zPos(sh.z);
          const p = Math.min(1, sh.t / sh.dur);
          const x = sh.x0 + (sh.last[0] - sh.x0) * p; const y = sh.y0 + (sh.last[1] - sh.y0) * p - (CSK === 'laser' ? 0 : Math.sin(Math.PI * p) * BF.h * 0.12);
          sh.trail.push([x, y]); if (sh.trail.length > 9) sh.trail.shift();
          sh.x = x; sh.y = y;
          if (p < 1) continue;
          sh.done = true; v.lastLand = v.t;
          const [lx, ly] = sh.last;
          shellLand(sh.z, lx, ly, v.k);
        }
        for (const b of v.beams) b.t += ms;
        v.kick = Math.max(0, v.kick - ms / 220);
        if (v.shells.length === v.targets.length && v.shells.every((x) => x?.done) && v.t > (v.lastLand || 0) + (C_LASER ? 1100 : 800)) v.done = true;
      } else if (v.kind === 'bomber') {
        v.targets.forEach((z, i) => {
          if (v.bombs[i] || v.t < 700 + i * 420) return;
          const tgt = z && !z.dead ? z : frontFoes()[0]; const last = tgt ? zPos(tgt) : v.spots[i];
          v.bombs[i] = { z: tgt || null, x: last[0] - BF.unit * 0.08, y0: BF.h * (0.1 + Math.random() * 0.15), t: 0, dur: 820, last, done: false };
          sfx.skill?.();
        });
        for (const b of v.bombs) {
          if (!b || b.done) continue;
          b.t += ms; if (b.z && !b.z.dead) b.last = zPos(b.z);
          if (b.t < b.dur) continue;
          b.done = true; v.lastLand = v.t; shellLand(b.z, b.last[0], b.last[1], v.k);
        }
        if (v.bombs.length === v.targets.length && v.bombs.every((b) => b?.done) && v.t > Math.max(...v.planes.map((q) => q.d + q.dur))) v.done = true;
      } else if (v.kind === 'sun') {
        if (!v.hit && v.t >= 720) {
          v.hit = frontFoes().map((z) => ({ z, at: zPos(z) }));
          for (const { z, at: [x, y] } of v.hit) { hurt(z, v.dmg, null); booms.push({ kind: 'fx_sun_hit', x, y: y - BF.unit * 0.03, r: BF.unit * 0.15, t: 0, dur: 520 }); fx.burst(x, y - BF.unit * 0.04, '#ffe066', 10, 0.35); }
          rings.push({ x: BF.fx0 + BF.fw / 2, y: BF.h / 2, r: Math.max(BF.fw, BF.h) * 0.6, t: 0, color: '#ffd23f' });
          fx.shake(5, 300);
        }
        if (v.t > 1500) v.done = true;
      }
    }
    for (let i = volleys.length - 1; i >= 0; i--) if (volleys[i].done) volleys.splice(i, 1);
  }
  function drawCannon(v) {
    const [cx, cy0] = cannonPivot(); const S = cannonSize();
    // 升起来 / 落下去
    const endT = v.shells.length === v.targets.length && v.shells.every((x) => x?.done) ? v.t - (v.lastLand || 0) - (C_LASER ? 650 : 380) : -1;
    const rise = Math.min(1, v.t / 520); const sink = endT > 0 ? Math.min(1, endT / 400) : 0;
    // 弹上来有一点过头再落回（落地一震）
    const e = rise < 1 ? 1 - (1 - rise) ** 3 * Math.cos(rise * 4) : 1;
    const cy = cy0 + (1 - e) * S * 1.4 + sink * S * 1.4;
    const a = Math.min(Math.min(1, rise * 1.6), 1 - sink);
    if (a <= 0) return;
    const base = sprite(CIMG.base); const barrel = sprite(CIMG.barrel);
    ctx.save(); ctx.globalAlpha = a;
    shadowAt(ctx, cx, cy + S * 0.36, S * 0.6, 1, 0.3);
    const py = pivotOf(cy); const bl = barrelLen();
    // 炮管（绕转轴转，开炮时往后一缩；朝左的时候上下翻过来，不然画倒了）
    ctx.save(); ctx.translate(cx, py); ctx.rotate(v.ang);
    if (Math.cos(v.ang) < 0) ctx.scale(1, -1);
    const kb = v.kick * bl * (C_LASER ? 0.22 : 0.16);
    // 开炮前蓄力（12-15 加长）：炮管越抖越厉害、往后缩，炮口一团光球越聚越大，外面一圈光环往里收
    const charge = v.chg || 0;
    if (charge > 0) {
      ctx.translate(-charge * bl * 0.05 + Math.sin(performance.now() / 22) * bl * 0.012 * charge, Math.cos(performance.now() / 27) * bl * 0.01 * charge);
      const mx0 = bl * 0.75; const R = bl * (C_LASER ? 0.1 + 0.32 * charge : 0.08 + 0.22 * charge) * (1 + 0.08 * Math.sin(performance.now() / 45));
      const [c0, rgb] = CCOL;
      ctx.globalAlpha = a * Math.min(1, 0.35 + charge);
      const gr = ctx.createRadialGradient(mx0, 0, 0, mx0, 0, R);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, C_LASER ? c0 : 'rgba(255,240,170,1)'); gr.addColorStop(1, C_LASER ? `rgba(${rgb},0)` : 'rgba(255,170,40,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(mx0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = a * charge * 0.8; ctx.strokeStyle = C_LASER ? c0 : '#ffe082'; ctx.lineWidth = Math.max(2, BF.unit * 0.006);
      ctx.beginPath(); ctx.arc(mx0, 0, R * (2.6 - 1.4 * ((performance.now() / 380) % 1)), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = a;
    }
    if (barrel) ctx.drawImage(barrel, -bl * 0.25 - kb, -bl * 0.25, bl, bl * 0.5);
    else { ctx.fillStyle = '#8d6e3f'; ctx.fillRect(-bl * 0.25 - kb, -bl * 0.12, bl, bl * 0.24); }
    // 炮口喷火：开炮后 180 毫秒，火的根部贴着炮口
    const ft = v.t - (v.flashAt ?? -1e9);
    const mf = ft < 180 && (CSK === 'classic' || CSK === 'fire') && fxAt('fx_muzzle_flash', ft / 180);
    if (mf) { const k = ft / 180; const fw2 = bl * (0.55 + 0.35 * k); ctx.globalAlpha = a * (1 - k * k); ctx.drawImage(mf, bl * 0.72 - kb, -fw2 / 3, fw2, (fw2 * 2) / 3); ctx.globalAlpha = a; }
    ctx.restore();
    // 蓄力时往炮口吸的小光点
    if (v.sparks?.length) {
      const [mx, my] = muzzleOf(v); ctx.fillStyle = C_LASER ? CCOL[0] : '#fff3b0';
      for (const q of v.sparks) { const k = q.t / q.dur; const d = q.d0 * (1 - k * k); ctx.globalAlpha = a * Math.min(1, k * 3) * (1 - k * 0.3); ctx.beginPath(); ctx.arc(mx + Math.cos(q.a) * d, my + Math.sin(q.a) * d, BF.unit * (0.006 + 0.008 * (1 - k)), 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = a;
    }
    // 炮架盖在炮管前面（凹槽前沿挡住炮管根部）
    const bw = S * BASE_W; const bh = bw * 0.75;
    if (base) ctx.drawImage(base, cx - bw / 2, cy + S * 0.4 - bh, bw, bh);
    else { ctx.fillStyle = '#a0662f'; ctx.fillRect(cx - bw / 2, cy + S * 0.4 - bh * 0.6, bw, bh * 0.6); }
    ctx.restore();
    // 炮弹：一路冒烟、身后一团暖光，边飞边转
    // 激光：一道光从炮口直直打到怪身上，0.3 秒淡掉
    const beam = CSK === 'laser' && sprite(CIMG.shot); const b4 = FX4.has(CIMG.shot); // 12-31 重画的光束自己有白芯、有描边：只画图，不再垫色块和光圈
    // 12-15：粗激光——0.08 秒冲出去变粗，撑住一会儿（边缘一闪一闪），再收细散掉；外面一层光晕、中间一道白芯
    for (const b of v.beams || []) {
      if (b.t > LASER_MS) continue;
      const [x0, y0] = muzzleOf(v); const [x1, y1r] = b.sh.last; const y1 = y1r - BF.unit * 0.04;
      const L = Math.hypot(x1 - x0, y1 - y0); const k = b.t / LASER_MS;
      const grow = Math.min(1, b.t / 80); const thin = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      const bh = BF.unit * 0.1 * grow * thin * (1 + 0.1 * Math.sin(b.t / 18)); if (bh < 0.5) continue;
      const reach = L * Math.min(1, b.t / 60);
      ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
      if (b4 && beam) { const d = BF.unit * (0.05 + 0.05 * Math.max(0, 1 - b.t / 120)); const W = (reach + d) / 0.92; ctx.drawImage(fxLive(CIMG.shot, b.t, LASER_MS), -d - W * 0.04, -bh * 1.3, W, bh * 2.6); /* 图两头各有 4% 是透明的：从炮口的镜片里射出来，中间不空一截；刚射出时炮身往后坐，多接一点 */ ctx.restore(); continue; }
      ctx.globalAlpha = 0.35 * thin; ctx.fillStyle = CCOL[2]; ctx.fillRect(0, -bh * 1.9, reach, bh * 3.8);
      ctx.globalAlpha = Math.min(1, 0.4 + thin);
      if (beam) ctx.drawImage(beam, 0, -bh * 1.25, reach, bh * 2.5); else { ctx.fillStyle = CCOL[0]; ctx.fillRect(0, -bh, reach, bh * 2); }
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9 * thin; ctx.fillRect(0, -bh * 0.32, reach, bh * 0.64);
      ctx.restore();
      // 两头各一团亮光
      BF.softGlow(x0, y0, bh * 2.6, CCOL[1], 0.8 * thin);
      if (b.t > 60) BF.softGlow(x1, y1, bh * 3.2, CCOL[1], 0.8 * thin);
    }
    if (CSK === 'laser') return;
    const ball = sprite(CIMG.shot);
    for (const sh of v.shells) {
      if (!sh || sh.done || sh.x == null) continue;
      sh.trail.forEach(([x, y], i) => { ctx.globalAlpha = (i / sh.trail.length) * 0.5; ctx.fillStyle = i > sh.trail.length - 3 ? CCOL[0] : '#e0e0e0'; ctx.beginPath(); ctx.arc(x, y, BF.unit * (0.012 + 0.016 * (i / sh.trail.length)), 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      const r = BF.unit * 0.045;
      if (ball && (CSK === 'fire' || FX4.has(CIMG.shot))) { // 火球带尾巴：不转圈，头朝飞的方向
        const tr = sh.trail; const [px, py] = tr[Math.max(0, tr.length - 3)] || [sh.x0, sh.y0]; const fw2 = r * 3; const ball = fxLive(CIMG.shot, sh.t); const fh = fw2 * (ball.height / ball.width);
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(Math.atan2(sh.y - py, sh.x - px)); ctx.drawImage(ball, -fw2 * 0.7, -fh / 2, fw2, fh); ctx.restore();
      } else if (ball) { ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.t / 120); ctx.drawImage(ball, -r, -r, r * 2, r * 2); ctx.restore(); }
      else { ctx.fillStyle = '#3e2723'; ctx.beginPath(); ctx.arc(sh.x, sh.y, r * 0.7, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  function drawSunStrike(v, now) {
    const sx = BF.fx0 + BF.fw / 2;
    const t = v.t;
    const inK = Math.min(1, t / 520); const e = 1 - (1 - inK) ** 3;
    const outK = Math.max(0, (t - 1000) / 500);
    let sy = -BF.unit * 0.3 + e * (BF.h * 0.2 + BF.unit * 0.3) - outK * BF.h * 0.1;
    const a = 1 - outK;
    if (a <= 0) return;
    // 画面先暗一点（太阳更显眼），打中时整个亮一下
    const dim = Math.min(1, t / 300) * (1 - Math.min(1, Math.max(0, (t - 700) / 200)));
    if (dim > 0) { ctx.fillStyle = `rgba(30,15,40,${(0.28 * dim).toFixed(3)})`; ctx.fillRect(-20, -20, BF.w + 40, BF.h + 40); }
    const flash = t > 680 && t < 1100 ? Math.sin(((t - 680) / 420) * Math.PI) : 0;
    if (flash > 0) { ctx.fillStyle = `rgba(255,236,140,${(0.3 * flash).toFixed(3)})`; ctx.fillRect(-20, -20, BF.w + 40, BF.h + 40); }
    // 蓄力：越来越亮、轻轻抖
    const chg = t > 420 && t < 720 ? (t - 420) / 300 : 0;
    const jx = chg ? Math.sin(now / 25) * BF.unit * 0.006 * chg : 0; sy += chg ? Math.cos(now / 31) * BF.unit * 0.005 * chg : 0;
    // 光柱：从太阳长到每只怪物身上，打中以后变粗再散掉（图是竖的，底部最亮那头对着怪物）
    const beam = fxLive('fx_sun_beam', t - 520, 680);
    const list = v.hit || (t > 520 ? frontFoes().map((z) => ({ z, at: zPos(z) })) : []);
    if (t > 520) {
      const grow = Math.min(1, (t - 520) / 200); const fade = t > 900 ? Math.max(0, 1 - (t - 900) / 300) : 1;
      for (const { z, at } of list) {
        const [tx, ty0] = !z.dead ? zPos(z) : at; const ty = ty0 - BF.unit * 0.03;
        const ex = sx + (tx - sx) * grow; const ey = sy + (ty - sy) * grow;
        const L = Math.hypot(sx - ex, sy - ey); if (L < 2) continue;
        const bw = BF.unit * (v.hit ? 0.11 : 0.07);
        ctx.save(); ctx.globalAlpha = fade * a; ctx.translate(ex, ey); ctx.rotate(Math.atan2(sy - ey, sx - ex) + Math.PI / 2);
        if (beam) ctx.drawImage(beam, -bw / 2, -L, bw, L);
        else { ctx.fillStyle = '#fff59d'; ctx.fillRect(-bw / 4, -L, bw / 2, L); }
        ctx.restore();
      }
    }
    // 太阳：金色光晕 + 两圈光芒（反着转）+ 太阳公公的脸
    const core = sprite('skill_sun_core'); const rays = sprite('skill_sun_rays');
    const R = BF.unit * (0.17 + 0.05 * outK) * (1 + 0.05 * Math.sin(now / 90) + 0.12 * chg);
    const cx = sx + jx;
    ctx.save(); ctx.globalAlpha = a;
    const halo = ctx.createRadialGradient(cx, sy, R * 0.6, cx, sy, R * 3);
    halo.addColorStop(0, `rgba(255,236,140,${(0.6 + 0.35 * chg).toFixed(2)})`); halo.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, sy, R * 3, 0, Math.PI * 2); ctx.fill();
    if (rays) {
      for (const [k, sp, al] of [[4.4, 1, 0.65], [3.7, -1.5, 1]]) {
        const rr = R * k; ctx.save(); ctx.translate(cx, sy); ctx.rotate((now / 1400) * sp); ctx.globalAlpha = a * al; ctx.drawImage(rays, -rr / 2, -rr / 2, rr, rr); ctx.restore();
      }
      ctx.globalAlpha = a;
    }
    if (core) ctx.drawImage(core, cx - R * 1.08, sy - R * 1.08, R * 2.16, R * 2.16);
    else { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#f57f17'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, sy, R * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  function drawBombers(v) {
    const pl = sprite(CIMG.plane); const bomb = sprite(CIMG.shot);
    // 炸弹先画（在飞机下面），边掉边转一点
    for (const b of v.bombs) {
      if (!b || b.done) continue;
      const p = b.t / b.dur; const x = b.x + (b.last[0] - b.x) * p; const y = b.y0 + (b.last[1] - BF.unit * 0.03 - b.y0) * p * p; const r = BF.unit * (0.05 + 0.025 * p);
      // 12-15：地上先亮一个红色瞄准圈，越掉越近越收紧、越闪越快
      ctx.save(); ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(b.t / (140 - 100 * p))); ctx.strokeStyle = '#ff5252'; ctx.lineWidth = Math.max(2, BF.unit * 0.006);
      ctx.beginPath(); ctx.ellipse(b.last[0], b.last[1] + BF.unit * 0.01, BF.unit * (0.2 - 0.1 * p), BF.unit * (0.07 - 0.035 * p), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      BF.softGlow(x, y, r * 1.6, '255,180,90', 0.35);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(b.t / 90) * 0.15);
      if (bomb) { const bw = r * 2 * (bomb.width / bomb.height); ctx.drawImage(bomb, -bw / 2, -r, bw, r * 2); } else { ctx.fillStyle = '#33691e'; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    for (const q of v.planes) {
      const p = (v.t - q.d) / q.dur; if (p <= 0 || p >= 1) continue;
      const pw = BF.unit * 0.11 * q.s; const x = -pw + p * (BF.w + pw * 2); const y = q.y + Math.sin(v.t / 160 + q.d) * BF.unit * 0.006;
      shadowAt(ctx, x, y + BF.h * 0.18, pw * 0.35, 1, 0.12);
      if (pl) { const ph = pw * (pl.height / pl.width); ctx.drawImage(pl, x - pw / 2, y - ph / 2, pw, ph); }
      else { ctx.fillStyle = '#7cb342'; ctx.fillRect(x - pw / 2, y - pw / 8, pw, pw / 4); }
    }
  }
  function drawVolleys(now) {
    for (const v of volleys) { if (v.kind === 'cannon') drawCannon(v); else if (v.kind === 'bomber') drawBombers(v); else drawSunStrike(v, now); }
  }

  return {
    CANNON_N, frontFoes, fireCannon, fireSun, volleysAct, drawVolleys,
  };
}
