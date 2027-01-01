// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：蘑菇招式（每株打法、特效、画法）（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { sfx } from '../../web/sound.js';
import { fxAt, fxLive, sprite } from '../../web/battle.js';
import { FX4 } from '../../web/redraw.js';

export function initMush(BF) {
  const {
    FLY_H, modOf, ctx, posAt, lenOf, booms, zombies, shots, puffs, glows, mfx, zones, scorches, gears, mfLog, fx, hiddenFoe, zPos, strokeBolt, boltPts,
    hurt, stun, rideGo, hitFx,
  } = BF;

  // ---- 12-12 蘑菇招式（battle.js 的 MUSH_FORM）：正式特效图（fx_mf_*）出来前，都先用程序画 ----
  const MF_COL = { sweep: ['#c5e1a5', '197,225,165'], spray: ['#ce93d8', '200,130,255'], lob: ['#ff7043', '255,150,90'], cannon: ['#ffb74d', '255,190,90'],
    rune: ['#b388ff', '170,130,255'], wave: ['#ffd54f', '255,215,90'], light: ['#fff59d', '255,240,150'], bolt: ['#fff176', '255,245,140'], paint: ['#f48fb1', '255,160,200'], gear: ['#ffca28', '255,205,80'] };
  // 个别植物换颜色：猪笼草是绿色酸汤、水晶菇是冰蓝法阵、水母菇是青色的光
  const MF_TINT = { pitcher_plant: ['#aed581', '170,220,110'], crystal_shroom: ['#81d4fa', '130,210,255'], jelly_shroom: ['#80deea', '120,225,240'] };
  const mfCol = (p) => MF_TINT[p.key] || MF_COL[p.form.key];
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // 最挤的那只怪物（rad 以内的同伴最多）
  function densest(list, rad) {
    let best = list[0]; let bestN = 0;
    for (const z of list) {
      const [zx, zy] = zPos(z); let n = 0;
      for (const o of list) { const [ox, oy] = zPos(o); if (Math.hypot(ox - zx, oy - zy) <= rad) n++; }
      if (n > bestN) { bestN = n; best = z; }
    }
    return best;
  }
  // 蘑菇出一招：inRange 已经按离家近排好
  function mushAct(p, st2, inRange, px, py, frz) {
    const f = p.form; const md = modOf(p.key);
    const dmg = st2.dmg * f.k; const [col, rgb] = mfCol(p);
    const cy = py - BF.unit * 0.03;
    const log = { key: p.key, form: f.key, hits: 0 }; mfLog.push(log); if (mfLog.length > 40) mfLog.shift();
    const hit = (z, opts = {}, k = 1) => { hurt(z, dmg * k, p, false, { area: true, freeze: frz, ...opts }); if (BF.clock < (z.skPopT || 0)) z.jolt = BF.clock; else if (BF.skinPop(p, z)) { z.jolt = BF.clock; z.skPopT = BF.clock + 220; } else hitFx(z, p.role, col, rgb); log.hits++; }; // 穿着皮肤：打中放皮肤自己的，连着打的不叠好几朵
    glows.push({ x: px, y: cy, r: BF.unit * 0.2, t: 0, dur: 300, col: rgb, back: true });
    if (MUSH_KEY[p.key] && mushKey(MUSH_KEY[p.key], p, st2, inRange, px, py, cy, dmg, col, rgb, hit, frz, md)) return;
    if (f.key === 'sweep' || f.key === 'spray') {
      // 横扫 / 喷雾：朝最挤的那边扇形打
      const [tx, ty] = zPos(densest(inRange, BF.unit * 0.12));
      const ang = Math.atan2(ty - cy, tx - px); const half = f.arc / 2;
      for (const z of inRange) {
        const [zx, zy] = zPos(z);
        if (angDiff(Math.atan2(zy - cy, zx - px), ang) > half + 0.12 && Math.hypot(zx - px, zy - cy) > BF.unit * 0.08) continue;
        hit(z);
        if (z.dead) continue;
        if (f.push) z.kbNext = 'spin';
        if (f.push) z.dist = Math.max(0, z.dist - (z.boss ? 0.3 : 1) * f.push * lenOf(z));
        if (f.dot) z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, dmg * f.dot), until: BF.clock + 3000, p, poison: true };
      }
      mfx.push({ kind: f.key, x: px, y: cy, ang, arc: f.arc, r: st2.range, t: 0, dur: f.key === 'sweep' ? 380 : 520, col, rgb });
      if (f.key === 'spray') {
        for (let i = 0; i < 14; i++) {
          const u = (i + 1) / 14; const a = ang + (Math.random() - 0.5) * f.arc * 0.8; const d = st2.range * (0.12 + 0.85 * u);
          puffs.push({ x: px + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: BF.unit * (0.02 + 0.035 * u), t: -i * 16, dur: 560, col: i % 3 ? col : '#f3e5f5' });
        }
      } else fx.burst(px + Math.cos(ang) * st2.range * 0.55, cy + Math.sin(ang) * st2.range * 0.55, '#aed581', 10, 0.45);
    } else if (f.key === 'lob' || f.key === 'cannon') {
      // 抛投 / 炮击：扔到最挤的地方（落地才算打中，见 shotsAct）
      const sp = f.r * BF.unit * md.splash;
      const [tx, ty] = zPos(densest(inRange, sp));
      shots.push({ kind: 'lob', x: px, y: cy, sx: px, sy: cy, tx, ty, t: 0, dur: 620, p, dmg, splash: sp, color: col, rgb, frz, log,
        look: f.key === 'lob' ? 'pizza' : 'ball', sauce: f.key === 'lob' ? f : null });
    } else if (f.key === 'rune') {
      // 法阵：最挤的地方先亮法阵，f.warn 毫秒后炸
      const rr = f.r * BF.unit * md.splash;
      const [tx, ty] = zPos(densest(inRange, rr));
      mfx.push({ kind: 'rune', x: tx, y: ty, r: rr, t: 0, dur: f.warn + 360, at: f.warn, col, rgb, fn: () => {
        for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); if (Math.hypot(zx - tx, zy - ty) <= rr) hit(z); }
        glows.push({ x: tx, y: ty, r: rr * 1.5, t: 0, dur: 340, col: rgb });
        booms.push({ kind: 'fx_shockwave', x: tx, y: ty, r: rr * 1.15, t: 0, dur: 420 });
        fx.burst(tx, ty - BF.unit * 0.03, col, 14, 0.45); fx.burst(tx, ty - BF.unit * 0.03, '#ffffff', 6, 0.3);
        fx.shake(2, 120); sfx.hit?.();
      } });
    } else if (f.key === 'wave') {
      // 声波：一圈圈往外推，经过谁打谁（mfxAct 里判断）
      for (let i = 0; i < f.n; i++) mfx.push({ kind: 'wave', x: px, y: cy, r: st2.range, t: -i * f.gap, dur: 460, col, rgb, hit: new Set(), go: (z) => { hit(z); if (!z.dead) BF.chill(z, f.slow, 1200, BF.clock); } });
      for (let i = 0; i < 3; i++) mfx.push({ kind: 'note', x: px + (i - 1) * BF.unit * 0.05, y: cy - BF.unit * 0.07, t: -i * 110, dur: 900, col, ph: Math.random() * 6 });
    } else if (f.key === 'light') {
      // 照亮：被照到的 f.ms 毫秒内谁打它都多 f.vuln（hurt 里的 vulnK）
      for (const z of inRange) {
        hit(z);
        if (z.dead) continue;
        z.vulnK = BF.clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, f.vuln) : f.vuln;
        z.vulnUntil = Math.max(z.vulnUntil || 0, BF.clock + f.ms); z.litUntil = BF.clock + f.ms; z.litCol = rgb;
      }
      mfx.push({ kind: 'light', x: px, y: cy, r: st2.range, t: 0, dur: 480, col, rgb });
    } else if (f.key === 'bolt') {
      // 落雷：离家最近的几只，飞的也劈得到（不减半）
      // 12-19 雷云罩顶：这几只头顶飘来一大朵乌云，下着小雨，几道雷从云里同时劈下来（学霸豆是单道天雷，一眼分得开）
      const tz = inRange.slice(0, f.n); const ps = tz.map((z) => zPos(z));
      const cx = ps.reduce((a, q) => a + q[0], 0) / ps.length; const spread = Math.max(...ps.map((q) => Math.abs(q[0] - cx)));
      const cy = Math.min(...ps.map((q) => q[1])) - BF.unit * 0.42; const cw = Math.max(BF.unit * 0.3, spread * 2 + BF.unit * 0.16);
      mfx.push({ kind: 'tcloud', x: cx, y: cy, w: cw, t: 0, dur: 1100, rgb, seed: Math.random() * 100 });
      for (const [k, z] of tz.entries()) {
        const [zx, zy] = ps[k];
        hit(z, { air: true });
        if (!z.dead) stun(z, f.stun);
        const sx = cx + Math.max(-cw * 0.32, Math.min(cw * 0.32, (zx - cx) * 0.6));
        mfx.push({ kind: 'bolt', x: zx, y: zy - BF.unit * 0.05, sx, sy: cy + cw * 0.12, t: -140 - k * 45, dur: 420, col, rgb, seed: Math.random() * 100 });
        glows.push({ x: zx, y: zy - BF.unit * 0.05, r: BF.unit * 0.1, t: 0, dur: 260, col: rgb });
      }
    } else if (f.key === 'paint') {
      // 涂色：在离家最近那只（地上走的）脚下往前画一道，留一会儿
      const z = inRange.find((o) => !o.fly) || inRange[0];
      const L = lenOf(z); const pi = z.pi || 0;
      const d0 = Math.max(0, z.dist - L * 0.012); const d1 = Math.min(L, d0 + L * f.len);
      zones.push({ kind: 'paint', pi, d0, d1, t: 0, dur: f.ms, p, dmg, every: f.every, slow: f.slow, tick: 0, log });
      const [mx, my] = posAt((d0 + d1) / 2, pi); fx.burst(mx, my, col, 10, 0.4); fx.burst(mx, my, '#80deea', 6, 0.35);
    } else if (f.key === 'gear') {
      // 回旋：朝离家最近的那只飞出去，再飞回来；去、回各打一次
      const [tx, ty] = zPos(inRange[0]);
      gears.push({ p, sx: px, sy: cy, ang: Math.atan2(ty - cy, tx - px), R: st2.range * 1.05, t: 0, dur: 1000, w: f.w * BF.unit, out: new Set(), back: new Set(), tgt: inRange[0], go: hit }); // 12-17 回程也拐弯穿过目标（和回旋镖一样）
    }
  }

  // ---- 12-19 同一组蘑菇按植物分打法（每组留一株原样：披萨菇、魔法菇、旋律菇、荧光菇、喷喷菇）；说明在 battle.js 的 PS_KEY ----
  const MUSH_KEY = { chef: 'spatula', picnic_shroom: 'picnic', family_chef: 'soup', archmage: 'chain', wizard: 'frog', crystal_shroom: 'crystal', kindbell: 'bell', harmony_bell: 'hop', lantern: 'lantern', jelly_shroom: 'jelly', pitcher_plant: 'gulp' };
  const litUp = (z, v, ms, rgb) => { z.vulnK = BF.clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, v) : v; z.vulnUntil = Math.max(z.vulnUntil || 0, BF.clock + ms); z.litUntil = Math.max(z.litUntil || 0, BF.clock + ms); z.litCol = rgb; };
  const zText = (z, t, c) => { const [x, y] = zPos(z); fx.text(x, y - BF.unit * 0.17, t, c, 0.55); };
  // 返回 false 就照这一组原来的打（比如只剩 Boss、摆弄不了）
  function mushKey(k, p, st2, inRange, px, py, cy, dmg, col, rgb, hit, frz, md) {
    const free = inRange.filter((z) => !z.boss && !z.vault && !z.kb && !hiddenFoe(z) && !(BF.clock < (z.rideCd || 0)) && !(BF.clock < (z.steadyUntil || 0)));
    const lob = (tz, img, imgW, dur, extra) => { const [tx, ty] = zPos(tz); shots.push({ kind: 'lob', x: px, y: cy, sx: px, sy: cy, tx, ty, t: 0, dur, p, dmg, color: col, rgb, frz, img, imgW, spin: img === 'fx_spatula', lz: tz, ldx: 0, ldy: 0, ...extra }); };
    if (k === 'spatula') { // 厨师菇：锅铲转着飞向血最多的那只，「啪」地拍扁，扁着动不了
      const tz = inRange.reduce((a, b) => (b.hp > a.hp ? b : a));
      lob(tz, 'fx_spatula', 0.085, 480, { splash: BF.unit * 0.05, land: (o) => {
        const q = o.lz && !o.lz.dead ? o.lz : null; if (!q) return; hit(q, {}, 1.5); if (q.dead) return;
        if (!q.boss && !q.vault && !q.kb) { rideGo(q, 'squash', 900, 0, {}, null, false); stun(q, 900); } else stun(q, 250);
        booms.push({ kind: 'fx_impact', x: o.tx, y: o.ty - BF.unit * 0.03, r: BF.unit * 0.07, t: 0, dur: 280 }); zText(q, '啪!', '#ffb74d'); fx.shake(2, 90);
      } });
      return true;
    }
    if (k === 'picnic') { // 野餐菇：野餐篮扔到最挤的地方，打翻了，旁边 3 只围过来吃，吃完才走
      const sp = 0.13 * BF.unit * md.splash; const tz = densest(inRange, sp);
      lob(tz, 'fx_picnic_basket', 0.08, 620, { splash: sp, land: (o) => {
        for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - o.tx, zPos(z)[1] - o.ty) <= sp) hit(z);
        for (let i = zones.length - 1; i >= 0; i--) if (zones[i].kind === 'picnic' && zones[i].p === p) zones.splice(i, 1);
        zones.push({ kind: 'picnic', x: o.tx, y: o.ty, r: sp * 1.5, t: 0, dur: 2200, p, n: 3 });
        ['fx_fruit_apple', 'fx_fruit_orange', 'fx_fruit_lime'].forEach((im, j) => booms.push({ kind: im, x: o.tx + (j - 1) * BF.unit * 0.05, y: o.ty + BF.unit * 0.01, r: BF.unit * 0.025, t: -j * 60, dur: 360 }));
      } });
      return true;
    }
    if (k === 'soup') { // 家宴菇：一锅热汤泼下去，地上一大摊汤，踩上去烫
      const sp = 0.13 * BF.unit * md.splash * 1.3; const tz = densest(inRange, sp);
      lob(tz, 'fx_soup_pot', 0.085, 680, { splash: sp, land: (o) => {
        for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - o.tx, zPos(z)[1] - o.ty) <= sp) hit(z, {}, 0.6);
        zones.push({ kind: 'soup', x: o.tx, y: o.ty, r: sp * 1.2, t: 0, dur: 3000, p, dps: dmg * 0.35, tick: 0 });
        for (let j = 0; j < 9; j++) { const a = (j / 9) * Math.PI * 2; puffs.push({ x: o.tx + Math.cos(a) * sp * 0.7, y: o.ty + Math.sin(a) * sp * 0.45, r: BF.unit * 0.022, t: -j * 12, dur: 400, col: j % 2 ? '#ffcc80' : '#ff8a65' }); }
        zText(tz, '烫!', '#ff7043'); sfx.hit?.();
      } });
      return true;
    }
    if (k === 'chain') { // 大法师菇：从最前面那只往后，沿路一串 3 个小法阵，一个接一个炸
      const z0 = inRange[0]; const rr = 0.16 * BF.unit * md.splash * 0.75;
      for (let j = 0; j < 3; j++) {
        const d = Math.max(0, z0.dist - j * rr * 1.8); const [tx, ty] = posAt(d, z0.pi || 0); if (d <= 0 && j) break;
        mfx.push({ kind: 'rune', x: tx, y: ty, r: rr, t: 0, dur: 360 + j * 200 + 340, at: 360 + j * 200, col: '#ffd54f', rgb: '255,213,79', fn: () => {
          for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); if (Math.hypot(zx - tx, zy - ty) <= rr) hit(z, {}, 0.6); }
          glows.push({ x: tx, y: ty, r: rr * 1.6, t: 0, dur: 300, col: '255,213,79' }); booms.push({ kind: 'fx_shockwave', x: tx, y: ty, r: rr * 1.1, t: 0, dur: 380 });
          fx.burst(tx, ty - BF.unit * 0.03, '#ffd54f', 10, 0.4); fx.burst(tx, ty - BF.unit * 0.03, '#ffffff', 4, 0.3); sfx.hit?.();
        } });
      }
      return true;
    }
    if (k === 'frog') { // 大巫师菇：把血最多的那只变成小青蛙，蹦着往回走，变回来之前挨打更疼（Boss 变不了）
      if (!free.length) return false;
      const z = free.reduce((a, b) => (b.hp > a.hp ? b : a)); const [tx, ty] = zPos(z);
      mfx.push({ kind: 'rune', x: tx, y: ty, r: BF.unit * 0.07, t: 0, dur: 560, at: 260, col, rgb, fn: () => {
        if (z.dead || z.vault) return; hit(z, {}, 0.6); if (z.dead) return;
        rideGo(z, 'frog', 2200, 0.03, {}, (q) => { const [x, y] = zPos(q); booms.push({ kind: 'fx_poof', x, y: y - BF.unit * 0.05, r: BF.unit * 0.08, t: 0, dur: 360 }); }, false);
        litUp(z, 0.3, 2200, '200,170,255'); const [x, y] = zPos(z);
        booms.push({ kind: 'fx_poof', x, y: y - BF.unit * 0.05, r: BF.unit * 0.09, t: 0, dur: 380 }); fx.burst(x, y - BF.unit * 0.05, '#b388ff', 10, 0.35); zText(z, '呱!', '#7cb342');
      } });
      return true;
    }
    if (k === 'crystal') { // 水晶菇：最挤的地方先结一圈冰，地里冒出水晶尖刺，扎到的冻住
      const rr = 0.16 * BF.unit * md.splash; const tz = densest(inRange, rr); const [tx, ty] = zPos(tz);
      mfx.push({ kind: 'spike', x: tx, y: ty, r: rr, t: 0, dur: 350 + 900, at: 350, fn: () => {
        for (const z of zombies) { if (z.dead || z.dist <= 0) continue; const [zx, zy] = zPos(z); if (Math.hypot(zx - tx, zy - ty) > rr) continue; hit(z, {}, 0.8); if (!z.dead) { const ms = z.boss ? 250 : 800; stun(z, ms); z.frozeUntil = Math.max(z.frozeUntil || 0, BF.clock + ms); } }
        fx.burst(tx, ty - BF.unit * 0.04, '#b3e5fc', 12, 0.4); fx.burst(tx, ty - BF.unit * 0.04, '#ffffff', 6, 0.3); fx.shake(2, 100); sfx.hit?.();
      } });
      return true;
    }
    if (k === 'bell') { // 善良铃：一口大铜铃从天上罩住最前面那只，当当当响 3 下震旁边的，掀开时它晕乎乎
      if (!free.length) return false;
      const z = free[0]; const R = BF.unit * 0.13;
      rideGo(z, 'bell', 1700, 0, {}, (q) => { if (!q.dead) { stun(q, 500); zText(q, '晕~', '#ffd54f'); } }, true);
      for (const at of [300, 800, 1300]) mfx.push({ kind: 'ding', t: 0, dur: at + 10, at, fn: () => {
        if (z.dead || z.vault?.ride?.k !== 'bell') return; z.vault.ring = BF.clock; const [x, y] = zPos(z);
        for (const o of zombies) if (!o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= R) { hit(o, {}, o === z ? 0.5 : 0.4); if (!o.dead && o !== z) BF.chill(o, 0.3, 800, BF.clock); }
        booms.push({ kind: 'fx_shockwave', x, y: y - BF.unit * 0.04, r: R, t: 0, dur: 360 }); fx.text(x, y - BF.unit * 0.2, '当~', '#ffca28', 0.5); sfx.pop?.();
      } });
      return true;
    }
    if (k === 'hop') { // 和睦铃：一个音符在怪物之间一只一只蹦过去，最多 5 只，每只都挨一下、变慢
      const tg = [inRange[0]];
      while (tg.length < 5) { const [lx, ly] = zPos(tg[tg.length - 1]); let best = null; let bd = BF.unit * 0.26; for (const z of zombies) { if (z.dead || z.dist <= 0 || tg.includes(z)) continue; const d = Math.hypot(zPos(z)[0] - lx, zPos(z)[1] - ly); if (d < bd) { bd = d; best = z; } } if (!best) break; tg.push(best); }
      mfx.push({ kind: 'hop', x: px, y: cy - BF.unit * 0.06, tg, i: 0, seg: 170, t: 0, dur: 170 * tg.length + 120, go: (z) => { hit(z); if (!z.dead) BF.chill(z, 0.25, 1200, BF.clock); const [x, y] = zPos(z); fx.burst(x, y - BF.unit * 0.06, '#ffd54f', 5, 0.25); } });
      return true;
    }
    if (k === 'lantern') { // 灯笼菇：放一盏灯笼飘到怪物最多的地方，停在上面照着，底下的一直被照亮、挨烫
      for (let i = mfx.length - 1; i >= 0; i--) if (mfx[i].kind === 'lamp' && mfx[i].p === p) mfx[i].dur = Math.min(mfx[i].dur, mfx[i].t + 300);
      const tz = densest(inRange, BF.unit * 0.15); const [tx, ty] = zPos(tz);
      mfx.push({ kind: 'lamp', p, sx: px, sy: cy - BF.unit * 0.06, x: tx, y: ty, r: BF.unit * 0.15, t: 0, fly: 600, dur: 600 + Math.max(1800, st2.rate * 2), tick: 0,
        go: (z) => { hit(z, {}, 0.3); if (!z.dead) litUp(z, 0.2, 1200, '255,200,120'); } });
      return true;
    }
    if (k === 'jelly') { // 水母菇：一只小水母飘过去趴在最前面那只头上，一下一下电它，顺带电旁边一只
      for (let i = mfx.length - 1; i >= 0; i--) if (mfx[i].kind === 'jelly' && mfx[i].p === p) mfx[i].dur = Math.min(mfx[i].dur, mfx[i].t + 200);
      const z = inRange[0];
      mfx.push({ kind: 'jelly', p, z, sx: px, sy: cy - BF.unit * 0.06, t: 0, fly: 380, dur: 380 + 2000, tick: 0, arc: null,
        go: (q) => { hit(q, { air: true }, 0.45); if (q.dead) return; stun(q, 120); litUp(q, 0.15, 800, '120,225,240'); } });
      return true;
    }
    if (k === 'gulp') { // 猪笼草：一口把最前面那只吞进肚子，咕嘟咕嘟消化一会儿，再「呸」地吐回后面去（Boss 吞不下）
      if (!free.length) return false;
      const z = free[0]; zText(z, '啊呜!', '#9ccc65');
      rideGo(z, 'gulp', 1800, 0.08, { mx: px, my: py - BF.unit * 0.09 }, (q) => {
        if (q.dead) return; hit(q, {}, 2.2); if (q.dead) return; const [x, y] = zPos(q);
        q.dot = { dps: Math.max(q.dot && BF.clock < q.dot.until ? q.dot.dps : 0, dmg * 0.3), until: BF.clock + 3000, p, poison: true };
        for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; puffs.push({ x: x + Math.cos(a) * BF.unit * 0.05, y: y + Math.sin(a) * BF.unit * 0.03, r: BF.unit * 0.02, t: -j * 10, dur: 380, col: j % 2 ? '#c5e1a5' : '#7cb342' }); }
        zText(q, '呸!', '#7cb342');
      }, true);
      mfx.push({ kind: 'ding', t: 0, dur: 900, at: 800, fn: () => { fx.text(px, py - BF.unit * 0.2, '咕嘟~', '#9ccc65', 0.5); for (let j = 0; j < 5; j++) puffs.push({ x: px + (Math.random() - 0.5) * BF.unit * 0.06, y: py - BF.unit * (0.06 + 0.03 * j), r: BF.unit * 0.012, t: -j * 70, dur: 500, col: '#dcedc8' }); } });
      return true;
    }
    return false;
  }
  // 每一步：招式特效走时间、声波打人、地上的酱和颜料生效、齿轮飞
  function mfxAct(ms) {
    for (let i = mfx.length - 1; i >= 0; i--) {
      const m = mfx[i]; m.t += ms;
      if (m.fn && m.t >= m.at) { const fn = m.fn; m.fn = null; fn(); }
      if (m.kind === 'wave' && m.t >= 0) {
        const rad = m.r * Math.min(1, (m.t / m.dur) * 1.2);
        for (const z of zombies) {
          if (z.dead || z.dist <= 0 || m.hit.has(z)) continue;
          const [zx, zy] = zPos(z);
          if (Math.hypot(zx - m.x, zy - m.y) <= rad) { m.hit.add(z); m.go(z); }
        }
      }
      if (m.kind === 'hop') { while (m.i < m.tg.length && m.t >= m.seg * (m.i + 1)) { const z = m.tg[m.i++]; if (!z.dead) m.go(z); } }
      if ((m.kind === 'lamp' || m.kind === 'jelly') && m.t >= m.fly) {
        if (m.kind === 'jelly' && (m.z.dead || m.z.dist <= 0)) m.dur = Math.min(m.dur, m.t + 150);
        m.tick -= ms;
        if (m.tick <= 0 && m.t < m.dur - 250) {
          m.tick += m.kind === 'lamp' ? 500 : 400;
          if (m.kind === 'lamp') { for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - m.x, zPos(z)[1] - m.y) <= m.r) m.go(z); }
          else { m.go(m.z); const [x, y] = zPos(m.z); let nb = null; let bd = BF.unit * 0.16; for (const o of zombies) { if (o === m.z || o.dead || o.dist <= 0) continue; const d = Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y); if (d < bd) { bd = d; nb = o; } } if (nb) { hurt(nb, 1, m.p, true); m.go(nb); } m.arc = { z: nb, t: BF.clock }; }
        }
      }
      if (m.t > m.dur) mfx.splice(i, 1);
    }
    for (let i = zones.length - 1; i >= 0; i--) {
      const zn = zones[i]; zn.t += ms;
      if (zn.t > zn.dur) { zones.splice(i, 1); continue; }
      if (zn.kind === 'sauce' || zn.kind === 'ice' || zn.kind === 'honey' || zn.kind === 'quake') {
        for (const z of zombies) if (!z.dead && !z.fly && z.dist > 0 && Math.hypot(zPos(z)[0] - zn.x, zPos(z)[1] - zn.y) <= zn.r) BF.chill(z, zn.slow, 300, BF.clock);
        continue;
      }
      if (zn.kind === 'picnic') {
        let n = 0;
        for (const z of zombies) {
          if (n >= zn.n || z.dead || z.boss || z.fly || z.dist <= 0 || Math.hypot(zPos(z)[0] - zn.x, zPos(z)[1] - zn.y) > zn.r) continue;
          n++; z.stopUntil = Math.max(z.stopUntil || 0, BF.clock + 120); z.chewing = false; z.laughUntil = BF.clock + 120;
          if (!z.yumT || BF.clock - z.yumT > 900) { z.yumT = BF.clock; zText(z, n % 2 ? '好吃!' : '吧唧~', '#ff8a65'); }
        }
        continue;
      }
      if (zn.kind === 'fire' || zn.kind === 'cloud' || zn.kind === 'soup' || zn.kind === 'prain') {
        if (zn.kind === 'prain') zn.x += (zn.vx ??= (Math.random() < 0.5 ? -1 : 1) * BF.unit * 0.000012) * ms; // 毒雨云慢慢飘
        zn.tick -= ms; if (zn.tick > 0) continue; zn.tick += 250;
        const fire = zn.kind !== 'cloud' && zn.kind !== 'prain'; // 热汤也算烫
        for (const z of zombies) {
          if (z.dead || z.dist <= 0 || (fire && z.fly) || Math.hypot(zPos(z)[0] - zn.x, zPos(z)[1] - zn.y) > zn.r) continue;
          z.dot = { dps: Math.max(z.dot && BF.clock < z.dot.until ? z.dot.dps : 0, zn.dps), until: BF.clock + (fire ? 1200 : 1800), p: zn.p, fire, poison: !fire };
        }
        continue;
      }
      zn.tick -= ms;
      if (zn.tick > 0) continue;
      zn.tick += zn.every;
      for (const z of zombies) {
        if (z.dead || z.fly || (z.pi || 0) !== zn.pi || z.dist < zn.d0 || z.dist > zn.d1) continue;
        hurt(z, zn.dmg, zn.p, false, { area: true });
        if (z.dead) continue;
        BF.chill(z, zn.slow, zn.every + 200, BF.clock); z.paintUntil = BF.clock + 700; zn.log.hits++;
      }
    }
    BF.starFxAct(ms); BF.rocketFxAct(ms);
    for (let i = gears.length - 1; i >= 0; i--) {
      const g = gears[i]; g.t += ms;
      const u = Math.min(1, g.t / g.dur); const o = Math.sin(u * Math.PI);
      g.x = g.sx + Math.cos(g.ang) * g.R * o; g.y = g.sy + Math.sin(g.ang) * g.R * o;
      // 12-17 回旋镖飞回来：以前原路直线返回，怪物这半秒走开了就打不着。改成拐个弯从目标现在的位置穿过去
      // （目标死了就找离得最近、回程还没打过的怪物）；齿轮（发明菇）没有 tgt，照旧直线来回
      if (g.tgt !== undefined && u > 0.5) {
        const hitBack = g.tgt && g.back.has(g.tgt); // 回程已经打到它了：路线就定住，不再换人（不然镖会跳一下）
        if (hitBack || (u > 0.75 && g.tx != null)) g.tgt = null;
        else if (!g.tgt || g.tgt.dead || g.tgt.dist <= 0) {
          g.tgt = null; let bd = g.R;
          for (const z of zombies) { if (z.dead || z.dist <= 0 || g.back.has(z)) continue; const [zx, zy] = zPos(z); const dd = Math.hypot(zx - g.sx, zy - g.sy); if (dd <= g.R && Math.hypot(zx - g.x, zy - g.y) < bd) { bd = Math.hypot(zx - g.x, zy - g.y); g.tgt = z; } }
        }
        if (g.tgt) { const [zx, zy] = zPos(g.tgt); g.tx = zx; g.ty = zy - BF.unit * 0.04; }
        if (g.tx != null) {
          const ax = g.sx + Math.cos(g.ang) * g.R; const ay = g.sy + Math.sin(g.ang) * g.R;
          const q = 1 - o; const cx = 2 * g.tx - (ax + g.sx) / 2; const cy = 2 * g.ty - (ay + g.sy) / 2;
          g.x = (1 - q) * (1 - q) * ax + 2 * (1 - q) * q * cx + q * q * g.sx; g.y = (1 - q) * (1 - q) * ay + 2 * (1 - q) * q * cy + q * q * g.sy;
        }
      }
      const done = u < 0.5 ? g.out : g.back;
      for (const z of zombies) {
        if (z.dead || z.dist <= 0 || done.has(z)) continue;
        const [zx, zy] = zPos(z);
        if (Math.hypot(zx - g.x, zy - BF.unit * 0.04 - g.y) <= g.w) { done.add(z); g.go(z); if (g.tgt !== undefined) BF.faHit(u < 0.5 ? 'boomOut' : 'boomBack'); }
      }
      if (u >= 1) gears.splice(i, 1);
    }
  }
  // 地上的一层（画在植物、怪物下面）：酱、颜料、法阵、横扫 / 喷雾的扇形、照亮的光、声波圈
  // 12-16 豌豆留在地上的：岩浆小坑 + 两簇慢慢摇的火苗 / 一圈冰霜 / 一团慢慢鼓的毒云（都用现成图，一株只有一块）
  // 地裂：有图用图，没图画几道锯齿裂缝（土系绊倒、重炮地裂共用）
  function drawCrack(x, y, r, a, seed) {
    const im = sprite('fx_earth_crack');
    if (im) { const w = r * 2.4; const h = w * (im.height / im.width); ctx.globalAlpha = a; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = a; ctx.strokeStyle = '#4e342e'; ctx.lineWidth = Math.max(1.5, BF.unit * 0.005); ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const an = seed + k * 1.26; let px = x; let py = y; ctx.beginPath(); ctx.moveTo(px, py);
      for (let j = 1; j <= 3; j++) { px = x + Math.cos(an + (j % 2 ? 0.35 : -0.35)) * r * j / 3; py = y + Math.sin(an + (j % 2 ? 0.35 : -0.35)) * r * 0.45 * j / 3; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawStyleZone(zn, fade, now) {
    const grow = Math.min(1, 0.55 + zn.t / 260);
    if (zn.kind === 'quake') { // 土：地裂一道，边上冒灰土
      drawCrack(zn.x, zn.y, zn.r * grow, 0.9 * fade, zn.seed);
      for (let k = 0; k < 3; k++) { const u = (now / 900 + k / 3 + zn.seed) % 1; ctx.globalAlpha = 0.35 * fade * (1 - u); ctx.fillStyle = '#bcaaa4'; ctx.beginPath(); ctx.arc(zn.x + (k - 1) * zn.r * 0.6, zn.y - u * BF.unit * 0.04, BF.unit * (0.01 + 0.012 * u), 0, Math.PI * 2); ctx.fill(); }
    } else if (zn.kind === 'fire') {
      // 12-19 火地：底下烧焦一块，三簇火苗一高一低地窜，往上飘火星和黑烟（以前两朵小火苗平平的）
      const sc = sprite('fx_fire_scorch'); const im = sc || sprite('fx_lava_puddle'); const fi = sprite('fx_fire');
      const w = zn.r * 2.3 * grow;
      if (im) { const hh = w * (im.height / im.width); ctx.globalAlpha = (sc ? 0.9 : 0.8) * fade; ctx.drawImage(im, zn.x - w / 2, zn.y - hh * 0.5, w, hh); }
      for (let k = 0; k < 4; k++) { // 黑烟
        const u = (now / 1400 + k / 4 + (zn.seed || 0)) % 1; const sx = zn.x + (k - 1.5) * zn.r * 0.4 + Math.sin(u * 5 + k) * BF.unit * 0.008; const sy = zn.y - BF.unit * 0.04 - u * BF.unit * 0.12; const sr = BF.unit * (0.015 + 0.025 * u);
        ctx.globalAlpha = 0.45 * fade * Math.sin(u * Math.PI); const sm = fxAt('fx_smoke', u);
        if (sm) ctx.drawImage(sm, sx - sr, sy - sr, sr * 2, sr * 2); else { ctx.fillStyle = '#5d5d5d'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); }
      }
      if (fi) for (let k = 0; k < 3; k++) {
        const fl = 0.75 + 0.25 * Math.sin(now / (150 + k * 40) + k * 2) + 0.1 * Math.sin(now / 67 + k);
        const fh = BF.unit * (k === 1 ? 0.085 : 0.06) * fl * grow; const fx0 = zn.x + (k - 1) * 0.42 * zn.r;
        ctx.globalAlpha = 0.95 * fade; ctx.drawImage(fi, fx0 - fh * 0.4, zn.y - fh * 0.85, fh * 0.8, fh);
      }
      ctx.fillStyle = '#ffb74d'; for (let k = 0; k < 6; k++) { // 火星往上飘
        const u = (now / 700 + k * 0.17 + (zn.seed || 0)) % 1; ctx.globalAlpha = fade * (1 - u);
        ctx.beginPath(); ctx.arc(zn.x + Math.sin(k * 2.4 + u * 4) * zn.r * 0.7, zn.y - BF.unit * 0.02 - u * BF.unit * 0.1, BF.unit * 0.0045, 0, Math.PI * 2); ctx.fill();
      }
    } else if (zn.kind === 'honey') {
      // 蜂蜜一滩（12-17 出图）：贴地，不闪
      const im = sprite('fx_honey_puddle'); const R = zn.r * grow;
      if (im) { ctx.globalAlpha = 0.95 * fade; const w = R * 2.2; const hh = w * (im.height / im.width); ctx.drawImage(im, zn.x - w / 2, zn.y - hh / 2, w, hh); ctx.globalAlpha = 1; }
    } else if (zn.kind === 'prain') {
      // 毒雨云：地上积一滩毒水，头顶一朵紫绿色毒云，一直往下落毒雨滴、落地溅小水花（云画在 drawPoisonRain 里，压在怪物上面）
      const pim = sprite('fx_psn_puddle'); const R = zn.r * Math.min(1, 0.3 + zn.t / 1600);
      if (pim) { ctx.globalAlpha = 0.85 * fade; const w = R * 2.3; const hh = w * (pim.height / pim.width); ctx.drawImage(pim, zn.x - w / 2, zn.y - hh / 2, w, hh); }
      else { ctx.save(); ctx.translate(zn.x, zn.y); ctx.scale(1, 0.45); ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = '#7b3fa0'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.5 * fade; ctx.fillStyle = '#9ccc65'; ctx.beginPath(); ctx.arc(-R * 0.2, -R * 0.15, R * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      for (let k = 0; k < 3; k++) { const u = (now / 800 + k / 3 + zn.seed) % 1; ctx.globalAlpha = 0.6 * fade * Math.sin(u * Math.PI); ctx.strokeStyle = '#d1a8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(zn.x + (k - 1) * R * 0.5, zn.y - R * 0.05, BF.unit * (0.006 + 0.01 * u), 0, Math.PI * 2); ctx.stroke(); } // 冒泡
    } else if (zn.kind === 'ice') {
      // 12-19 冰面：一块亮晶晶的冰，表面一道反光扫过去，往上冒白色寒气
      const ip = sprite('fx_ice_patch'); const im = ip || sprite('fx_slow'); const w = zn.r * 2.3 * grow;
      if (im) { const hh = ip ? w * (ip.height / ip.width) : w * 0.5; ctx.globalAlpha = 0.85 * fade; ctx.drawImage(im, zn.x - w / 2, zn.y - hh * 0.5, w, hh); }
      const gl = ((now / 1600) + (zn.seed || 0)) % 1; ctx.globalAlpha = 0.5 * fade * Math.sin(gl * Math.PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, BF.unit * 0.004);
      ctx.beginPath(); ctx.moveTo(zn.x - w * 0.4 + gl * w * 0.6, zn.y + w * 0.08); ctx.lineTo(zn.x - w * 0.3 + gl * w * 0.6, zn.y - w * 0.08); ctx.stroke();
      for (let k = 0; k < 4; k++) { // 寒气
        const u = (now / 1500 + k / 4 + (zn.seed || 0)) % 1; ctx.globalAlpha = 0.4 * fade * Math.sin(u * Math.PI); ctx.fillStyle = '#eaf8ff';
        ctx.beginPath(); ctx.ellipse(zn.x + (k - 1.5) * zn.r * 0.5 + Math.sin(u * 4 + k) * BF.unit * 0.01, zn.y - u * BF.unit * 0.07, BF.unit * (0.014 + 0.016 * u), BF.unit * (0.008 + 0.008 * u), 0, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const im = fxLive('fx_spore_cloud', zn.t, zn.dur); const k = 1 + 0.04 * Math.sin(now / 520); const w = zn.r * 2.5 * grow * k;
      if (im) { ctx.globalAlpha = 0.72 * fade; ctx.drawImage(im, zn.x - w / 2, zn.y - w * 0.42, w, w * 0.6); }
    }
    ctx.globalAlpha = 1;
  }
  // 12-19 地上：打翻的野餐篮（铺块格子布）、一摊热汤（冒热气）
  function drawMushZone(zn, fade, now) {
    const grow = Math.min(1, 0.5 + zn.t / 200);
    if (zn.kind === 'soup') {
      const im = sprite('fx_soup_puddle') || fxLive('fx_mf_sauce', zn.t, zn.dur); const w = zn.r * 2.3 * grow;
      if (im) { ctx.globalAlpha = 0.92 * fade; ctx.drawImage(im, zn.x - w / 2, zn.y - w * 0.32, w, w * (im.height / im.width) * 0.64); }
      for (let k = 0; k < 3; k++) { const u = ((now / 900 + k / 3) % 1); const sx = zn.x + (k - 1) * zn.r * 0.5 + Math.sin(now / 300 + k) * BF.unit * 0.01;
        ctx.globalAlpha = 0.45 * fade * Math.sin(u * Math.PI); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, zn.y - u * BF.unit * 0.12, BF.unit * (0.012 + 0.014 * u), 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.save(); ctx.translate(zn.x, zn.y); ctx.scale(1, 0.5); ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = '#ef5350'; const R = zn.r * 0.55 * grow;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.6 * fade;
      for (let k = -2; k <= 2; k++) { ctx.fillRect(k * R * 0.36 - R * 0.08, -R, R * 0.16, R * 2); ctx.fillRect(-R, k * R * 0.36 - R * 0.08, R * 2, R * 0.16); }
      ctx.restore();
      const im = sprite('fx_picnic_basket'); const S = BF.unit * 0.1 * grow;
      if (im) { ctx.globalAlpha = fade; ctx.save(); ctx.translate(zn.x, zn.y); ctx.rotate(0.5); ctx.drawImage(im, -S / 2, -S * 0.75, S, S); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }
  function drawMfGround(now) {
    const scim = scorches.length && sprite('fx_ltn_scorch'); const scF = scim && FX4.has('fx_ltn_scorch'); // 12-19 晚 雷劈过的焦痕，慢慢淡掉
    if (scim) for (const c of scorches) { const a = Math.min(1, (c.dur - c.t) / 600) * 0.85; ctx.globalAlpha = a; const sI = scF ? fxAt('fx_ltn_scorch', c.t / c.dur) : scim; ctx.drawImage(sI, c.x - c.r, c.y - c.r * 0.45, c.r * 2, c.r * 0.9); }
    ctx.globalAlpha = 1;
    BF.drawFireRings(now);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const zn of zones) {
      const fade = Math.min(1, (zn.dur - zn.t) / 400, zn.t / 120 + 0.2);
      if (zn.kind === 'fire' || zn.kind === 'ice' || zn.kind === 'cloud' || zn.kind === 'honey' || zn.kind === 'prain' || zn.kind === 'quake') { drawStyleZone(zn, fade, now); continue; }
      if (zn.kind === 'picnic' || zn.kind === 'soup') { drawMushZone(zn, fade, now); continue; }
      if (zn.kind === 'sauce' && sprite('fx_mf_sauce')) {
        const sw = zn.r * 2.3 * Math.min(1, 0.6 + zn.t / 300);
        ctx.globalAlpha = 0.9 * fade; ctx.drawImage(fxLive('fx_mf_sauce', zn.t, zn.dur), zn.x - sw / 2, zn.y - sw * 0.42, sw, sw * 0.84);
        continue;
      }
      if (zn.kind === 'sauce') {
        ctx.save(); ctx.translate(zn.x, zn.y); ctx.scale(1, 0.55);
        ctx.globalAlpha = 0.6 * fade; ctx.fillStyle = '#d84315'; ctx.strokeStyle = '#8d2b0b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, zn.r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * zn.r * 0.85, Math.sin(a) * zn.r * 0.85, zn.r * 0.18, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ffe082'; for (let k = 0; k < 4; k++) { const a = k * 1.7 + 1; ctx.beginPath(); ctx.arc(Math.cos(a) * zn.r * 0.4, Math.sin(a) * zn.r * 0.4, zn.r * 0.09, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-zn.r * 0.3, -zn.r * 0.3, zn.r * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }
      // 颜料：沿路画一道三色彩带，刚画上时从前往后长出来
      const grow = Math.min(1, zn.t / 220); const d1 = zn.d0 + (zn.d1 - zn.d0) * grow;
      const pim = fxLive('fx_mf_paint', 1e6);
      if (pim) {
        // 颜料图：从起点朝终点摆，刚画上时从前往后露出来
        const [ax, ay] = posAt(zn.d0, zn.pi); const [bx, by] = posAt(zn.d1, zn.pi);
        const len = Math.max(BF.unit * 0.12, Math.hypot(bx - ax, by - ay) * 1.3); const an = Math.atan2(by - ay, bx - ax);
        ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2); ctx.rotate(an); if (Math.cos(an) < 0) ctx.scale(1, -1);
        ctx.globalAlpha = 0.95 * fade;
        ctx.drawImage(pim, 0, 0, pim.width * grow, pim.height, -len / 2, -len * 0.4, len * grow, len * 0.8);
        ctx.restore();
        continue;
      }
      const pts = []; for (let k = 0; k <= 12; k++) pts.push(posAt(zn.d0 + ((d1 - zn.d0) * k) / 12, zn.pi));
      const band = (wd, c, a) => { ctx.globalAlpha = a * fade; ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
      band(BF.unit * 0.085, '#6d4c41', 0.25); band(BF.unit * 0.075, '#f48fb1', 0.8); band(BF.unit * 0.05, '#fff176', 0.85); band(BF.unit * 0.024, '#80deea', 0.9);
    }
    for (const m of mfx) {
      if (m.t < 0) continue;
      const t = Math.min(1, m.t / m.dur);
      if (m.kind === 'crack') { const g = Math.min(1, m.t / 90); drawCrack(m.x, m.y, m.r * g, Math.min(1, (m.dur - m.t) / 400) * 0.9, m.seed); continue; }
      if (m.kind === 'splash') { // 颜料豆：地上溅开一片紫颜料，慢慢干掉
        const a = Math.min(1, m.t / 80) * (m.t > m.dur - 500 ? Math.max(0, (m.dur - m.t) / 500) : 1); const g = Math.min(1, m.t / 140);
        const sim = sprite('fx_paint_splash');
        if (sim) { const w = m.r * 2.6 * g; const hh = w * (sim.height / sim.width) * 0.55; ctx.globalAlpha = 0.9 * a; ctx.drawImage(sim, m.x - w / 2, m.y - hh / 2, w, hh); }
        else { ctx.fillStyle = '#9c4dcc'; for (let k = 0; k < 7; k++) { const an = m.seed + k * 0.9; const d = m.r * (k ? 0.55 + 0.4 * ((k * 0.37) % 1) : 0) * g; ctx.globalAlpha = 0.75 * a; ctx.beginPath(); ctx.ellipse(m.x + Math.cos(an) * d, m.y + Math.sin(an) * d * 0.45, m.r * (k ? 0.2 : 0.5) * g, m.r * (k ? 0.1 : 0.24) * g, 0, 0, Math.PI * 2); ctx.fill(); } }
        ctx.globalAlpha = 1; continue;
      }
      if (m.kind === 'sweep' || m.kind === 'spray') {
        const half = m.arc / 2; const a0 = m.ang - half;
        const fim = m.kind === 'spray' ? fxAt('fx_mf_spray', t) : sprite(`fx_mf_${m.kind}`);
        if (fim) {
          // 正式图：淡淡的扇形标出打到的范围，图朝出招方向（图本身朝右；朝左时上下翻过来，别倒着）
          ctx.globalAlpha = 0.22 * (1 - t); ctx.fillStyle = m.kind === 'sweep' ? '#9ccc65' : m.col;
          ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, m.r, a0, a0 + m.arc); ctx.closePath(); ctx.fill();
          ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.ang); if (Math.cos(m.ang) < 0) ctx.scale(1, -1);
          ctx.globalAlpha = Math.min(1, (1 - t) * 1.8);
          if (m.kind === 'sweep') { const sw = m.r * (0.8 + 0.3 * t); ctx.drawImage(fim, m.r * 0.05, -sw * 0.5, sw, sw); }
          else { const sw = m.r * Math.min(1.05, 0.3 + t * 1.6); ctx.drawImage(fim, 0, -sw * 0.32, sw, sw * 0.64); }
          ctx.restore();
        } else if (m.kind === 'sweep') {
          // 横扫：扇形从一边扫到另一边，前沿一道白光
          const to = a0 + m.arc * Math.min(1, t * 1.7);
          ctx.globalAlpha = 0.55 * (1 - t * t); ctx.fillStyle = '#9ccc65';
          ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, m.r, a0, to); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 0.7 * (1 - t); ctx.strokeStyle = '#33691e'; ctx.lineWidth = BF.unit * 0.006; ctx.stroke();
          ctx.globalAlpha = 0.95 * (1 - t); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = BF.unit * 0.016;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.82, Math.max(a0, to - 0.8), to); ctx.stroke();
          ctx.strokeStyle = '#558b2f'; ctx.lineWidth = BF.unit * 0.012;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.97, Math.max(a0, to - 0.6), to); ctx.stroke();
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.62, Math.max(a0, to - 0.45), to); ctx.stroke();
        } else {
          // 喷雾：一道往外伸的淡淡扇形（雾团是 puffs）
          ctx.globalAlpha = 0.3 * (1 - t); ctx.fillStyle = m.col;
          ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, m.r * Math.min(1, t * 2.2), a0, a0 + m.arc); ctx.closePath(); ctx.fill();
        }
      } else if (m.kind === 'rune') {
        // 法阵：地上亮起两圈 + 六芒星 + 一圈小星星，慢慢转；到时间一闪就散
        const warn = m.t < m.at; const k = Math.min(1, m.t / m.at); const e = warn ? 0 : (m.t - m.at) / (m.dur - m.at);
        const a = warn ? 0.35 + 0.6 * k : 1 - e; const R = m.r * (warn ? 0.6 + 0.4 * k : 1 + 0.25 * e);
        const rim = fxLive('fx_mf_rune', m.t, m.dur);
        if (rim) {
          // 正式图：法阵图一亮一亮，上面叠一个慢慢转的白色六芒星
          const sw = R * 2.3; ctx.globalAlpha = a * (warn ? 0.75 + 0.25 * Math.sin(now / 60) : 1);
          ctx.drawImage(rim, m.x - sw / 2, m.y - sw * 0.45, sw, sw * 0.9);
          if (FX4.has('fx_mf_rune')) { BF.softGlow(m.x, m.y, R * 0.8, m.rgb, warn ? 0.25 * k : 0.8 * (1 - e)); continue; } // 12-31 换成一圈小蘑菇，不再画六芒星
          ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1, 0.55); ctx.rotate(now / 500);
          ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = BF.unit * 0.006;
          for (let tri = 0; tri < 2; tri++) { ctx.beginPath(); for (let v = 0; v < 3; v++) { const an = (v / 3) * Math.PI * 2 + tri * Math.PI / 3; ctx.lineTo(Math.cos(an) * R * 0.62, Math.sin(an) * R * 0.62); } ctx.closePath(); ctx.stroke(); }
          ctx.restore();
          BF.softGlow(m.x, m.y, R * 0.8, m.rgb, warn ? 0.25 * k : 0.8 * (1 - e));
          continue;
        }
        ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1, 0.55);
        ctx.globalAlpha = 0.25 * a; ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a; ctx.strokeStyle = m.col; ctx.lineWidth = BF.unit * 0.012;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = BF.unit * 0.007; ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(now / 500);
        for (let tri = 0; tri < 2; tri++) { ctx.beginPath(); for (let v = 0; v < 3; v++) { const an = (v / 3) * Math.PI * 2 + tri * Math.PI / 3; ctx.lineTo(Math.cos(an) * R * 0.7, Math.sin(an) * R * 0.7); } ctx.closePath(); ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = m.col; ctx.lineWidth = 1.5;
        for (let v = 0; v < 6; v++) { const an = (v / 6) * Math.PI * 2 + Math.PI / 6; ctx.save(); ctx.translate(Math.cos(an) * R * 0.86, Math.sin(an) * R * 0.86); BF.star(ctx, BF.unit * 0.016); ctx.restore(); }
        ctx.restore();
        BF.softGlow(m.x, m.y, R * 0.8, m.rgb, warn ? 0.3 * k : 0.8 * (1 - e));
      } else if (m.kind === 'light') {
        // 照亮：一团光往外鼓 + 一圈光线
        const e = 1 - (1 - t) * (1 - t); const R = m.r * (0.35 + 0.7 * e);
        BF.softGlow(m.x, m.y, R, m.rgb, 0.75 * (1 - t));
        ctx.globalAlpha = 0.3 * (1 - t); ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(m.x, m.y, R, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8 * (1 - t); ctx.strokeStyle = '#f9a825'; ctx.lineWidth = BF.unit * 0.008; ctx.stroke();
        const rays = (wd, c) => { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath();
          for (let v = 0; v < 12; v++) { const an = (v / 12) * Math.PI * 2 + now / 900; ctx.moveTo(m.x + Math.cos(an) * R * 0.45, m.y + Math.sin(an) * R * 0.45); ctx.lineTo(m.x + Math.cos(an) * R * 0.88, m.y + Math.sin(an) * R * 0.88); }
          ctx.stroke(); };
        ctx.globalAlpha = 0.9 * (1 - t); rays(BF.unit * 0.017, '#f9a825'); rays(BF.unit * 0.008, '#fffde7');
      } else if (m.kind === 'wave') {
        // 声波：一圈金色的波浪边，往外推、越推越淡
        const R = m.r * Math.min(1, t * 1.2);
        const wim = fxAt('fx_mf_wave', t);
        if (wim) { const sw = m.r * 2.3; ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3; ctx.drawImage(wim, m.x - sw / 2, m.y - sw / 2, sw, sw); continue; }
        const wob = (wd, c) => { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath();
          for (let v = 0; v <= 36; v++) { const an = (v / 36) * Math.PI * 2; const rr = R * (1 + 0.035 * Math.sin(an * 8 + now / 50)); ctx.lineTo(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr); }
          ctx.stroke(); };
        ctx.globalAlpha = 0.9 * (1 - t); wob(BF.unit * (0.03 - 0.014 * t), '#ef8f00'); wob(BF.unit * (0.02 - 0.01 * t), m.col);
        ctx.globalAlpha = 0.6 * (1 - t); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = BF.unit * 0.006;
        ctx.beginPath(); ctx.arc(m.x, m.y, R * 0.93, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // 上面一层：闪电、音符、齿轮
  // 12-19 蘑菇分打法：水晶尖刺、蹦来蹦去的音符、飘着的灯笼、趴在头上的小水母
  // 12-19 毒雾豆的毒雨云：一朵紫绿色的云浮在头顶，一直往下落毒雨滴，落到地上溅开（压在怪物上面画）
  function drawPoisonRain(now) {
    const dim = sprite('fx_psn_drop');
    for (const zn of zones) {
      if (zn.kind !== 'prain') continue;
      const fade = Math.min(1, (zn.dur - zn.t) / 400, zn.t / 200); const cim = fxLive('fx_psn_cloud', zn.t, zn.dur) || sprite('fx_spore_cloud');
      const W = zn.r * 2.6; const cy = zn.y - BF.unit * 0.34 + Math.sin(now / 500 + zn.seed) * BF.unit * 0.006; const top = cy + W * 0.12; const ground = zn.y;
      for (let k = 0; k < 12; k++) { // 雨滴：每颗按自己的节奏从云底落到地上，落地溅一下
        const rx = zn.x - zn.r * 0.85 + ((k * 0.618 + zn.seed) % 1) * zn.r * 1.7; const ph = (now / 520 + k * 0.29 + zn.seed) % 1;
        const gy = ground + (((k * 0.37) % 1) - 0.5) * zn.r * 0.5;
        if (ph < 0.82) {
          const y = top + (gy - top) * (ph / 0.82); const dh = BF.unit * 0.026;
          ctx.globalAlpha = 0.9 * fade;
          if (dim) ctx.drawImage(dim, rx - dh * 0.35, y - dh, dh * 0.7, dh);
          else { ctx.fillStyle = k % 3 ? '#b56ee0' : '#9ccc65'; ctx.beginPath(); ctx.moveTo(rx, y - dh); ctx.quadraticCurveTo(rx + dh * 0.35, y - dh * 0.2, rx, y); ctx.quadraticCurveTo(rx - dh * 0.35, y - dh * 0.2, rx, y - dh); ctx.fill(); }
        } else {
          const u = (ph - 0.82) / 0.18; ctx.globalAlpha = 0.7 * fade * (1 - u); ctx.strokeStyle = '#c792ea'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(rx, gy, BF.unit * (0.006 + 0.018 * u), BF.unit * (0.003 + 0.007 * u), 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
      if (cim) { // 云：飘进来时从小变大，最后变淡
        const k = Math.min(1, 0.6 + zn.t / 500); const w = W * k; const h = w * (cim.height / cim.width);
        ctx.globalAlpha = 0.95 * fade; ctx.drawImage(cim, zn.x - w / 2, cy - h * 0.6, w, h);
      }
      ctx.globalAlpha = 1;
    }
  }
  function drawMushTop(now) {
    for (const m of mfx) {
      if (m.t < 0) continue;
      if (m.kind === 'spike') {
        if (m.t < m.at) { const k = m.t / m.at; BF.softGlow(m.x, m.y, m.r * (0.5 + 0.5 * k), '150,220,255', 0.5 * k); const wi = sprite('fx_warn_ring_ice'); if (wi) { const S = m.r * 2.2; ctx.globalAlpha = 0.5 + 0.4 * k; ctx.drawImage(wi, m.x - S / 2, m.y - S * 0.28, S, S * 0.56); ctx.globalAlpha = 1; } continue; }
        const e = (m.t - m.at) / (m.dur - m.at); const up = Math.min(1, (m.t - m.at) / 110); const al = e > 0.7 ? 1 - (e - 0.7) / 0.3 : 1;
        const im = sprite('fx_crystal_spike') || sprite('fx_el_ice_hit');
        if (im) for (const [dx, dy, k] of [[-0.55, -0.1, 0.65], [0.55, -0.05, 0.7], [0, 0.12, 1], [-0.3, 0.3, 0.55], [0.35, 0.32, 0.5]]) {
          const S = m.r * 1.3 * k; const H = S * up; const bx = m.x + dx * m.r; const by = m.y + dy * m.r * 0.6;
          ctx.globalAlpha = al; ctx.drawImage(im, 0, 0, im.width, im.height * up, bx - S / 2, by - H, S, H);
        }
        ctx.globalAlpha = 1; continue;
      }
      if (m.kind === 'hop') {
        const nim = fxLive('fx_mf_note', m.t % m.seg, m.kind === 'hop' && m.t > m.dur - 140 ? m.t % m.seg : 1e9); const j = Math.min(m.tg.length - 1, Math.floor(m.t / m.seg)); const u = Math.min(1, (m.t - j * m.seg) / m.seg);
        const from = j ? zPos(m.tg[j - 1]) : [m.x, m.y + BF.unit * 0.06]; const to = zPos(m.tg[j]); const hy = BF.unit * 0.07;
        const x = from[0] + (to[0] - from[0]) * u; const y = from[1] - hy + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * BF.unit * 0.08;
        const al = m.t > m.dur - 120 ? (m.dur - m.t) / 120 : 1;
        for (let q = 1; q <= 3; q++) { const uu = Math.max(0, u - q * 0.12); ctx.globalAlpha = 0.25 * al * (1 - q / 4); ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(from[0] + (to[0] - from[0]) * uu, from[1] - hy + (to[1] - from[1]) * uu - Math.sin(uu * Math.PI) * BF.unit * 0.08, BF.unit * 0.012, 0, Math.PI * 2); ctx.fill(); }
        if (nim) { const S = BF.unit * 0.065; ctx.globalAlpha = al; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(now / 70) * 0.3); ctx.drawImage(nim, -S / 2, -S * 0.7, S, S); ctx.restore(); }
        ctx.globalAlpha = 1; continue;
      }
      if (m.kind === 'lamp') {
        const fl = Math.min(1, m.t / m.fly); const a = BF.smooth(fl); const al = Math.min(1, (m.dur - m.t) / 300);
        const lx = m.sx + (m.x - m.sx) * a; const ly = m.sy + (m.y - BF.unit * 0.26 - m.sy) * a - Math.sin(a * Math.PI) * BF.unit * 0.06 + Math.sin(now / 400) * BF.unit * 0.008;
        if (fl >= 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(m.x, m.y, m.r, '255,200,120', 0.4 * al);
          const g = ctx.createLinearGradient(0, ly, 0, m.y); g.addColorStop(0, 'rgba(255,220,140,0.45)'); g.addColorStop(1, 'rgba(255,200,120,0.05)'); ctx.globalAlpha = al; ctx.fillStyle = g; // 灯笼往下照一道光
          ctx.beginPath(); ctx.moveTo(lx - BF.unit * 0.025, ly + BF.unit * 0.03); ctx.lineTo(lx + BF.unit * 0.025, ly + BF.unit * 0.03); ctx.lineTo(m.x + m.r * 0.8, m.y); ctx.lineTo(m.x - m.r * 0.8, m.y); ctx.closePath(); ctx.fill(); ctx.restore(); }
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(lx, ly, BF.unit * 0.06, '255,210,130', 0.6 * al); ctx.restore();
        const im = fxLive('fx_mf_lamp', m.t, m.dur); if (im) { const S = BF.unit * 0.12; ctx.globalAlpha = al; ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.sin(now / 500) * 0.12); ctx.drawImage(im, -S / 2, -S / 2, S, S * (im.height / im.width)); ctx.restore(); }
        ctx.globalAlpha = 1; continue;
      }
      if (m.kind === 'jelly') {
        const fl = Math.min(1, m.t / m.fly); const a = BF.smooth(fl); const al = Math.min(1, (m.dur - m.t) / 200); const [zx, zy] = zPos(m.z);
        const hz = zy - BF.unit * 0.14 * (m.z.sz || 1) - (m.z.fly ? BF.unit * FLY_H : 0);
        const jx = m.sx + (zx - m.sx) * a; const jy = m.sy + (hz - m.sy) * a - Math.sin(a * Math.PI) * BF.unit * 0.08 + Math.sin(now / 200) * BF.unit * 0.006;
        const zap = m.arc && BF.clock - m.arc.t < 160;
        if (zap) { const k = 1 - (BF.clock - m.arc.t) / 160; const zig = (x0, y0, x1, y1) => { const pts = []; for (let v = 0; v <= 5; v++) { const u = v / 5; pts.push([x0 + (x1 - x0) * u + (v && v < 5 ? (Math.random() - 0.5) * BF.unit * 0.03 : 0), y0 + (y1 - y0) * u]); } return pts; };
          strokeBolt(zig(jx, jy, zx, zy - BF.unit * 0.06), 0.6, '120,225,240', k);
          if (m.arc.z && !m.arc.z.dead) { const [nx, ny] = zPos(m.arc.z); strokeBolt(zig(zx, zy - BF.unit * 0.06, nx, ny - BF.unit * 0.06), 0.45, '120,225,240', k); } }
        const q = BF.actPic(m.p); const im = q?.im; if (im) { const S = BF.unit * 0.13 * (1 + (zap ? 0.12 : 0)) * q.r; ctx.save(); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(jx, jy - S * 0.3, S * 0.75, '120,225,240', (zap ? 0.8 : 0.45) * al); ctx.restore(); ctx.globalAlpha = al; ctx.drawImage(im, jx - S / 2, jy - S * 0.75, S, S); }
        ctx.globalAlpha = 1; continue;
      }
    }
  }
  function drawMfTop(now) {
    drawPoisonRain(now);
    drawMushTop(now);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 被照亮的怪物：小灯笼挂在血条右边（12-16 挪过去，见画血条的地方；以前整张带光柱的图盖在头上）
    for (const m of mfx) {
      if (m.t < 0) continue;
      const t = Math.min(1, m.t / m.dur);
      if (m.kind === 'tcloud') {
        // 雷云菇的乌云：飘进来、肚子里一闪一闪、下小雨，最后散掉（图是 fx_ltn_cloud，没加载好就画几团灰圆）
        const a = Math.min(1, m.t / 120) * (m.t > m.dur - 260 ? Math.max(0, (m.dur - m.t) / 260) : 1);
        const cim = sprite('fx_ltn_cloud'); const W = m.w; const Hc = W * 0.62; const dx = Math.sin(m.t / 140 + m.seed) * BF.unit * 0.006;
        ctx.globalAlpha = 0.55 * a; ctx.strokeStyle = 'rgba(190,215,255,.85)'; ctx.lineWidth = Math.max(1, BF.unit * 0.004);
        for (let k = 0; k < 16; k++) { // 雨丝：从云底往下斜着落，一根根循环
          const rx = m.x - W * 0.38 + ((k * 0.618 + m.seed) % 1) * W * 0.76; const ph = ((m.t / 380 + k * 0.37) % 1);
          const ry = m.y + Hc * 0.12 + ph * BF.unit * 0.3; ctx.beginPath(); ctx.moveTo(rx - ph * BF.unit * 0.02, ry); ctx.lineTo(rx - ph * BF.unit * 0.02 - BF.unit * 0.008, ry + BF.unit * 0.035); ctx.stroke();
        }
        ctx.globalAlpha = a;
        if (cim) ctx.drawImage(cim, m.x - W / 2 + dx, m.y - Hc * 0.6, W, Hc);
        else { ctx.fillStyle = '#5b6270'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(m.x + k * W * 0.17 + dx, m.y - Math.abs(k) * BF.unit * 0.01, W * (0.2 - Math.abs(k) * 0.03), 0, Math.PI * 2); ctx.fill(); } }
        if (m.t > 100 && m.t < 420 && Math.floor(m.t / 50) % 2) { const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; BF.softGlow(m.x + dx, m.y, W * 0.32, m.rgb || '200,180,255', 0.7); ctx.globalCompositeOperation = gc; }
        ctx.globalAlpha = 1;
      } else if (m.kind === 'bolt') {
        // 落雷（12-16 重做：以前一大张卡通闪电图、25 毫秒闪一次，太刺眼）：
        // 一道细电弧从上往下 80 毫秒长出来（带一个小分叉），亮一下后慢慢淡掉，不闪；落点一圈细光环往外扩、溅几颗小火花
        const top = m.sy ?? m.y - BF.unit * 0.5; const x0 = m.sx ?? m.x; const grow = Math.min(1, m.t / 80); const fade = m.t < 80 ? 1 : Math.max(0, 1 - (m.t - 80) / (m.dur - 80));
        const pts = [];
        for (let v = 0; v <= 8; v++) { const u = v / 8; pts.push([x0 + (m.x - x0) * u + (v && v < 8 ? Math.sin(m.seed + v * 2.7) * BF.unit * 0.022 * (1 - u * 0.4) : 0), top + (m.y - top) * u]); }
        const nVis = Math.max(1, Math.round(8 * grow));
        const path = (arr) => { ctx.beginPath(); arr.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
        const fk = pts[3]; const fork = [fk, [fk[0] + BF.unit * 0.05, fk[1] + BF.unit * 0.05], [fk[0] + BF.unit * 0.07, fk[1] + BF.unit * 0.11]];
        const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
        const rgb = m.rgb || '180,150,255';
        strokeBolt(pts.slice(0, nVis + 1), m.sx != null ? 1.35 : 1, rgb, fade); // 12-19 加粗：三层（光晕 / 彩色 / 白芯）
        if (grow >= 1) strokeBolt(fork, 0.55, rgb, fade * 0.7);
        ctx.globalCompositeOperation = 'lighter';
        if (grow >= 1) {
          const u = Math.min(1, (m.t - 80) / 260);
          ctx.globalAlpha = 0.7 * (1 - u); ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(m.x, m.y + BF.unit * 0.03, BF.unit * (0.03 + 0.07 * u), BF.unit * (0.012 + 0.028 * u), 0, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 4; k++) { const an = m.seed + k * 1.6; const d = BF.unit * 0.06 * u; ctx.globalAlpha = 0.8 * (1 - u); ctx.fillStyle = k % 2 ? '#fff9c4' : `rgb(${rgb})`; ctx.beginPath(); ctx.arc(m.x + Math.cos(an) * d, m.y + BF.unit * 0.02 - Math.abs(Math.sin(an)) * d * 0.8, Math.max(1, BF.unit * 0.006), 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalCompositeOperation = gc;
      } else if (m.kind === 'note') {
        // 音符：飘上去、左右晃
        const x = m.x + Math.sin(m.ph + t * 6) * BF.unit * 0.03; const y = m.y - t * BF.unit * 0.16;
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.6);
        const nim = fxAt('fx_mf_note', t);
        if (nim) { const S = BF.unit * 0.06; ctx.drawImage(nim, x - S / 2, y - S * 0.7, S, S); continue; } ctx.fillStyle = m.col; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y, BF.unit * 0.014, BF.unit * 0.011, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + BF.unit * 0.012, y - BF.unit * 0.004); ctx.lineTo(x + BF.unit * 0.012, y - BF.unit * 0.045); ctx.quadraticCurveTo(x + BF.unit * 0.03, y - BF.unit * 0.035, x + BF.unit * 0.028, y - BF.unit * 0.02); ctx.stroke();
      }
    }
    // 爱心光环里打倒的怪物：飘起几颗小爱心
    for (const m of mfx) {
      if (m.kind !== 'heart' || m.t < 0) continue;
      const t = Math.min(1, m.t / m.dur);
      const x = m.x + Math.sin(m.ph + t * 5) * BF.unit * 0.025; const y = m.y - t * BF.unit * 0.14;
      ctx.globalAlpha = Math.min(1, (1 - t) * 1.8);
      BF.heartPath(x, y, BF.unit * 0.018 * (0.8 + 0.4 * Math.min(1, t * 4)));
      ctx.fillStyle = '#f06292'; ctx.strokeStyle = '#7a2848'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
    }
    for (const g0 of gears) {
      const gq = BF.fromMouth(g0, g0.p, g0.x, g0.y, g0.t); const g = gq ? Object.create(g0) : g0; if (gq) { g.x += gq[0]; g.y += gq[1]; }
      if (BF.drawSkinShot(g.p, g.x, g.y, BF.unit * 0.13 * (g.gk || 1), now / 60, g.t, 1, true)) continue; // 穿着皮肤的回旋镖、齿轮、电盘都用自己的子弹
      const gim = fxLive(g.img || 'fx_mf_gear', g.t);
      if (gim) {
        const S = BF.unit * 0.13 * (g.gk || 1); if (g.zap) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; BF.softGlow(g.x, g.y, S * 0.75, '255,230,90', 0.55); ctx.restore(); }
        ctx.globalAlpha = 1; ctx.save(); ctx.translate(g.x, g.y); const sf = g.img === 'fx_star_bolt' && FX4.has(g.img); if (sf) { if (g.lx != null && Math.hypot(g.x - g.lx, g.y - g.ly) > 0.5) g.fa = Math.atan2(g.y - g.ly, g.x - g.lx); g.lx = g.x; g.ly = g.y; } ctx.rotate(sf ? g.fa ?? g.ang : now / (g.zap ? 28 : 45)); ctx.drawImage(gim, -S / 2, -S / 2, S, S); ctx.restore();
        if (g.zap) { const sd = Math.floor(now / 70); for (let k = 0; k < 3; k++) { const a0 = sd * 2.1 + k * 2.1; strokeBolt(boltPts(g.x + Math.cos(a0) * S * 0.3, g.y + Math.sin(a0) * S * 0.3, g.x + Math.cos(a0 + 0.5) * S * 0.75, g.y + Math.sin(a0 + 0.5) * S * 0.75, sd + k, S * 0.08, 3), 0.5, '255,230,90', 0.9); } } // 电盘边上噼啪冒小电
        continue;
      }
      // 齿轮：黄铜色，一边飞一边转
      ctx.globalAlpha = 1; ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(now / 45);
      const R = BF.unit * 0.046;
      ctx.fillStyle = '#ffca28'; ctx.strokeStyle = '#6d4c1e'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let v = 0; v < 16; v++) { const an = (v / 16) * Math.PI * 2; const rr = v % 2 ? R * 0.78 : R; ctx.lineTo(Math.cos(an - 0.12) * rr, Math.sin(an - 0.12) * rr); ctx.lineTo(Math.cos(an + 0.12) * rr, Math.sin(an + 0.12) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8d6e63'; ctx.beginPath(); ctx.arc(0, 0, R * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.ellipse(R * 0.1, -R * 0.05, R * 0.18, R * 0.09, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = BF.unit * 0.006;
      ctx.beginPath(); ctx.arc(g.x, g.y, R * 1.35, now / 60, now / 60 + 1.6); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // 抛投的披萨（在 ctx 原点画，一边飞一边转）
  function drawPizza(now) {
    const R = BF.unit * 0.045;
    ctx.rotate(now / 90);
    const pim = fxLive('fx_mf_pizza');
    if (pim) { const S = R * 2.6; ctx.drawImage(pim, -S / 2, -S / 2, S, S); return; }
    ctx.fillStyle = '#f6c177'; ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8533a'; ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe082';
    for (let v = 0; v < 5; v++) { const an = v * 1.3; ctx.beginPath(); ctx.arc(Math.cos(an) * R * 0.45, Math.sin(an) * R * 0.45, R * 0.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#b71c1c';
    for (let v = 0; v < 3; v++) { const an = v * 2.1 + 0.7; ctx.beginPath(); ctx.arc(Math.cos(an) * R * 0.5, Math.sin(an) * R * 0.5, R * 0.14, 0, Math.PI * 2); ctx.fill(); }
  }

  return {
    mfCol, mushAct, MUSH_KEY, zText, mfxAct, drawMfGround, drawMfTop, drawPizza,
  };
}
