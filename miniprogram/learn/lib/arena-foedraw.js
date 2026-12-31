// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 对战：怪物词缀、状态、血条的画法（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { MOBS, AFFIXES } from '../../web/monsters.js';
import { foeBadge, BADGE_RIM } from './foetext.js';
import { tintOf, drawBent } from '../../web/feel.js';
import { ZTYPES } from '../../web/data.js';
import { sfx } from '../../web/sound.js';
import { ELEMENTS } from '../../web/traits.js';
import { WARN_RING, sprite, fxAt, fxLive, plantSpriteName } from '../../web/battle.js';
import { AW_ART } from './ult-info.js';

export function initFoeDraw(BF, spriteOf = plantSpriteName) {
  const {
    FT, TURN_MS, HEARTS, slots, ctx, slotXY, posAt, lenOf, dangers, fx, bossWeak, FOE_AURA_COL, fxImg, drawAuraRing, drawGoo, EL_COL, stackOn,
  } = BF;

  // ---- 怪物词缀 / 技能的样子（正式徽章图出来前：彩色圆 + 一个字；金边词缀、紫边怪物技能、红边 Boss 技能） ----
  // 地上：精英脚下一圈金光、狂暴 / 暴怒身后冒红光、冲刺前地上亮红箭头、冲刺时身后风线
  function drawFoeGround(z, x, y, sz, now, runFast = false) {
    if (BF.clock < (z.gooUntil || 0)) drawGoo(x, y + sz * 0.12, sz, now, z.maxHp || 0);
    if (z.trait && FOE_AURA_COL[z.trait]) drawAuraRing(z, x, y + sz * 0.12, now);
    if (z.golden) BF.softGlow(x, y - sz * 0.35, sz * (0.72 + 0.06 * Math.sin(now / 200)), '255,213,79', 0.65); // 金色怪物
    const aura = (z.elite || (z.boss && z.affix?.length)) && sprite('fx_elite_aura');
    if (aura) {
      const k = 0.75 + 0.25 * Math.sin(now / 260); const w = sz * 1.0; const h = w * (aura.height / aura.width);
      ctx.globalAlpha = 0.6 + 0.4 * k; ctx.drawImage(aura, x - w / 2, y + sz * 0.12 - h / 2, w, h); ctx.globalAlpha = 1;
    } else if (z.elite || (z.boss && z.affix?.length)) {
      const k = 0.75 + 0.25 * Math.sin(now / 260);
      ctx.globalAlpha = 0.55 * k; ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = Math.max(2, BF.unit * 0.006);
      ctx.beginPath(); ctx.ellipse(x, y + sz * 0.12, sz * 0.42, sz * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.18 * k; ctx.fillStyle = '#ffe082'; ctx.fill(); ctx.globalAlpha = 1;
    }
    // 狂暴 / 暴怒（12-12 重做，不再在背后贴一团火圈）：脚下一圈一跳一跳的红色地裂光 + 身上往上飘的火星；身体本身发红在 drawFoeStatus
    if (z.raged || z.enraged) {
      const beat = Math.pow(Math.abs(Math.sin(now / (z.enraged ? 140 : 190))), 3);
      const gr = sprite('fx_ground_ring');
      if (gr) { const w = sz * (z.boss ? 1.25 : 1.05) * (1 + 0.08 * beat); const h = w * (gr.height / gr.width); ctx.globalAlpha = 0.5 + 0.45 * beat; ctx.drawImage(gr, x - w / 2, y + sz * 0.1 - h / 2, w, h); ctx.globalAlpha = 1; }
      BF.softGlow(x, y + sz * 0.08, sz * (0.45 + 0.08 * beat), '255,60,20', 0.35 + 0.3 * beat);
      const n = z.boss ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const ph = (now / (z.boss ? 700 : 850) + i / n + (z.wob || 0)) % 1;
        const ex = x + Math.sin(i * 2.4 + (z.wob || 0) * 3 + ph * 2) * sz * 0.34; const ey = y - sz * (0.05 + ph * 0.95);
        const er = sz * (z.boss ? 0.03 : 0.024) * (1 - ph * 0.6);
        ctx.globalAlpha = (1 - ph) * 0.95; ctx.fillStyle = i % 3 ? '#ff7a1a' : '#ffd54f';
        ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (z.warnUntil) {
      // 红箭头：从脚下沿路往前，一闪一闪
      const [x1, y1] = posAt(z.dist, z.pi); const [x2, y2] = posAt(Math.min(lenOf(z), z.dist + BF.unit * 0.32), z.pi);
      const a = Math.atan2(y2 - y1, x2 - x1); const L = Math.hypot(x2 - x1, y2 - y1);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(a);
      ctx.globalAlpha = 0.45 + 0.35 * Math.abs(Math.sin(now / 80)); ctx.fillStyle = '#ff3b30';
      const hw = BF.unit * 0.022;
      const arrow = sprite('fx_warn_arrow');
      if (arrow) { const ah = L * (arrow.height / arrow.width); ctx.scale(-1, 1); ctx.drawImage(arrow, -L, -ah / 2, L, ah); } // 图是朝左的，翻过来朝前
      else for (let i = 0; i < 3; i++) { const cx0 = L * (0.25 + i * 0.27); ctx.beginPath(); ctx.moveTo(cx0 - hw, -hw * 1.3); ctx.lineTo(cx0 + hw * 0.6, 0); ctx.lineTo(cx0 - hw, hw * 1.3); ctx.lineTo(cx0 - hw * 0.4, 0); ctx.closePath(); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    if (runFast || (BF.clock < (z.rushUntil || 0) && z.skill !== 'dash') || (z.skill === 'slide' && BF.clock - (z.lastHit ?? z.bornAt ?? 0) > FT.slide.wait)) {
      const [px0, py0] = posAt(Math.max(0, z.dist - BF.unit * 0.05), z.pi); const [px1, py1] = posAt(z.dist, z.pi);
      const a = Math.atan2(py1 - py0, px1 - px0);
      ctx.save(); ctx.translate(x, y - sz * 0.4); ctx.rotate(a); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      const lines = fxLive('fx_speed_lines', now % 1e5 + 200);
      if (lines) { const w = sz * 0.9; const h = w * (lines.height / lines.width); const ox = -sz * (0.35 + ((now / 60) % 10) * 0.012); ctx.globalAlpha = 0.85; ctx.drawImage(lines, ox - w, -h / 2, w, h); ctx.globalAlpha = 1; }
      else for (let i = 0; i < 3; i++) { const oy = (i - 1) * sz * 0.22; const ox = -sz * (0.45 + ((now / 60 + i * 7) % 10) * 0.03); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox - sz * 0.35, oy); ctx.stroke(); }
      ctx.restore();
    }
  }
  // 身上（跟着身体压扁）：护盾泡泡、举盾
  // 状态染色 + 身上的特效（画在怪的坐标系里，原点在脚底）
  // 冻住：整只发蓝 + 套一块冰；着火：橙红一闪一闪 + 身上两团小火；中毒：紫色一闪一闪；减速：淡蓝；破甲：淡红一闪一闪
  function drawFoeStatus(z, img0, sz, ay, now) {
    const frozen = BF.clock < (z.frozeUntil || 0);
    const burn = z.dot && BF.clock < z.dot.until && z.dot.fire;
    const poison = z.dot && BF.clock < z.dot.until && z.dot.poison;
    const slow = BF.clock < z.slowUntil;
    const vuln = BF.clock < (z.vulnUntil || 0);
    if (BF.clock < (z.laughUntil || 0)) { // 被微笑花逗笑：头上顶一朵小微笑花，一跳一跳
      const sm = sprite(sprOf('smile_flower'));
      if (sm) { const bw = sz * 0.5; const hop = Math.abs(Math.sin(now / 130 + (z.wob || 0))) * sz * 0.06; ctx.globalAlpha = 1; ctx.drawImage(sm, sz * 0.12, -sz * ay - bw * 0.35 - hop, bw, bw); } // 斜挂在头的右上角，不和血条叠在一起
    }
    if (z.spore && BF.clock < z.spore.until) { // 孢子寄生：头顶长一朵小毒蘑菇，一鼓一鼓
      const mim = sprite('fx_psn_mush'); const w = sz * 0.46 * (1 + 0.06 * Math.sin(now / 200)); ctx.globalAlpha = 1;
      if (mim) ctx.drawImage(mim, -w / 2 + sz * 0.05, -sz * ay * 0.86 - w * 0.62, w, w * (mim.height / mim.width));
      else { const hx = sz * 0.05; const hy = -sz * ay; ctx.fillStyle = '#f3e5f5'; ctx.fillRect(hx - w * 0.08, hy - w * 0.3, w * 0.16, w * 0.3); ctx.fillStyle = '#8e24aa'; ctx.beginPath(); ctx.ellipse(hx, hy - w * 0.3, w * 0.4, w * 0.25, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#c5e1a5'; for (const d of [-0.18, 0.1]) { ctx.beginPath(); ctx.arc(hx + d * w, hy - w * 0.4, w * 0.06, 0, Math.PI * 2); ctx.fill(); } }
    }
    if (BF.clock < (z.paintUntil || 0)) { // 颜料豆：身上溅了几块紫颜料
      ctx.globalAlpha = 0.8 * Math.min(1, (z.paintUntil - BF.clock) / 400); ctx.fillStyle = '#9c4dcc';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(sz * [-0.12, 0.1, -0.02][k], -sz * ay * [0.35, 0.55, 0.75][k], sz * 0.07, sz * 0.045, k, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    const pulse = 0.5 + 0.5 * Math.sin(now / 160 + (z.wob || 0));
    const [col, a] = frozen ? ['#7fd3ff', 0.55] : burn ? ['#ff6d2a', 0.32] : poison ? ['#9c4dff', 0.28] // 12-16：烧、毒的颜色不再一明一暗
      : slow ? ['#7cc8ff', 0.42] : vuln ? ['#ff3030', 0.18 + 0.22 * pulse]
        : z.raged || z.enraged ? ['#ff2a12', 0.14 + 0.24 * Math.pow(Math.abs(Math.sin(now / (z.enraged ? 140 : 190))), 3)] : [null, 0];
    if (col) {
      const t = tintOf(img0, col);
      const iz = sz * (z.imgK || 1); if (t) { ctx.globalAlpha = a; drawBent(ctx, t, -iz / 2, -iz * ay, iz, iz, BF.curBend, 0, ay); ctx.globalAlpha = 1; }
    }
    if (slow && !frozen) { // 12-19 被冰减速：腿上结一层霜，偶尔闪一颗小冰晶
      const fr = sprite('fx_frost'); const w = sz * 0.36;
      if (fr) { ctx.globalAlpha = 0.85; ctx.drawImage(fr, -w / 2 - sz * 0.06, -sz * ay * 0.3 - w * 0.5, w, w * (fr.height / fr.width)); }
      else { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#e3f6ff'; ctx.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const bx = (k - 1.5) * sz * 0.12; const by = -sz * ay * 0.2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + sz * 0.03, by - sz * 0.08); ctx.moveTo(bx + sz * 0.015, by - sz * 0.04); ctx.lineTo(bx + sz * 0.05, by - sz * 0.05); ctx.stroke(); } }
      const tw = ((now / 700) + (z.wob || 0)) % 1; if (tw < 0.3) { ctx.globalAlpha = Math.sin(tw / 0.3 * Math.PI); ctx.fillStyle = '#fff'; const sx = sz * 0.15; const sy = -sz * ay * 0.45; const r = sz * 0.035; ctx.beginPath(); ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.25, sy); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.25, sy); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx - r, sy); ctx.lineTo(sx, sy + r * 0.25); ctx.lineTo(sx + r, sy); ctx.lineTo(sx, sy - r * 0.25); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    if (frozen) {
      const ice = sprite('fx_ice_block');
      if (ice) { const w = sz * 1.05; const h = w * (ice.height / ice.width); ctx.globalAlpha = 0.62; ctx.drawImage(ice, -w / 2, -h * 0.92, w, h); ctx.globalAlpha = 1; }
    } else if (burn) {
      const f = sprite('fx_fire');
      if (f) for (let k = 0; k < 2; k++) {
        const ph = (now / 320 + k * 3.1) % (Math.PI * 2); // 12-16：火苗慢慢轻轻地跳（以前 90 毫秒一跳，抖得眼花）
        const w = sz * (0.34 + 0.02 * Math.sin(ph)) * (k ? 0.85 : 1);
        ctx.globalAlpha = 0.85; ctx.drawImage(f, (k ? 0.14 : -0.16) * sz - w / 2, -sz * (k ? 0.62 : 0.42) - w * 0.8, w, w);
      }
      const u = ((now / 1100) + (z.wob || 0)) % 1; const sm = fxAt('fx_smoke', u); const sr = sz * (0.08 + 0.1 * u); // 12-19 着火：头上冒一缕黑烟、往下掉火星
      ctx.globalAlpha = 0.5 * Math.sin(u * Math.PI);
      if (sm) ctx.drawImage(sm, -sr + sz * 0.05, -sz * ay - sz * 0.15 - u * sz * 0.35 - sr, sr * 2, sr * 2); else { ctx.fillStyle = '#616161'; ctx.beginPath(); ctx.arc(sz * 0.05, -sz * ay - sz * 0.15 - u * sz * 0.35, sr, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ffab40'; for (let k = 0; k < 2; k++) { const e = ((now / 500) + k * 0.5 + (z.wob || 0)) % 1; ctx.globalAlpha = 1 - e; ctx.beginPath(); ctx.arc((k ? 0.18 : -0.2) * sz, -sz * ay * 0.6 + e * sz * ay * 0.6, sz * 0.02, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }

  // 12-13 动作第二轮 ----------
  // 转身（12-13 第二版：用户嫌第一版像纸片翻过来）：want 1 = 照原图朝左，-1 = 翻过来朝右
  // 不再把图压成一条线翻过去，而是 TURN_MS 里旧朝向淡出、新朝向淡入，同时轻轻一跳、身子收一下（turnLook）
  // 返回 s 现在朝哪、from 转身前朝哪、u 转了几成（0～1，缓动过）
  function turnTo(o, want, t, ms = TURN_MS) {
    if (o.faceS == null) { o.faceS = want; o.faceFrom = want; o.turnAt = -1e9; }
    if (want !== o.faceS) { o.faceFrom = o.faceS; o.faceS = want; o.turnAt = t; }
    const u = Math.min(1, Math.max(0, (t - o.turnAt) / ms));
    return { s: o.faceS, from: o.faceFrom, u: u * u * (3 - 2 * u) };
  }
  // 转身时的样子：narrow 横向收多少、hop 往上跳多少（按图大小）、a 新朝向的不透明度、b 旧朝向的不透明度
  const turnLook = (tn) => (tn.u >= 1 ? null : { narrow: 1 - 0.14 * Math.sin(tn.u * Math.PI), hop: Math.sin(tn.u * Math.PI) * 0.05, a: tn.u, b: 1 - tn.u * tn.u * tn.u });
  // 跑得快的（撑杆、老鼠、企鹅、辣椒这类快跑的，带「疾行」词缀的，狂暴了的）：残影、速度线、脚下踢土
  function fastFoe(z) { return !z.boss && !z.fly && !z.dead && (z.arch === 'fast' || !!z.affix?.includes('fast') || !!z.raged); }
  // 钻地冲刺（会「冲刺」的老鼠）：冲的一开始 120 毫秒钻下去，冲完 200 毫秒钻出来
  function burrowOf(z) {
    if (z.skill === 'burrow' && z.digAt) { // 12-13 钻地：钻下去 150 毫秒、在土里、冒出来 200 毫秒
      const t = BF.clock - z.digAt; const end = z.digAt + FT.burrow.ms;
      if (t < 0) return 0;
      if (BF.clock < end) return Math.min(1, t / 150);
      return Math.max(0, 1 - (BF.clock - end) / 200);
    }
    if (z.skill !== 'dash' || !z.rushUntil) return 0;
    const t = BF.clock - (z.rushUntil - FT.dash.ms);
    if (t < 0) return 0;
    if (BF.clock < z.rushUntil) return Math.min(1, t / 120);
    return Math.max(0, 1 - (BF.clock - z.rushUntil) / 200);
  }
  function drawFoeBody(z, sz, now) {
    const bub = z.ab > 0 && fxAt('fx_shield_bubble', (now / 420) % 1);
    if (bub) { const w = sz * (1.25 + 0.03 * Math.sin(now / 200)); ctx.globalAlpha = 0.8; ctx.drawImage(bub, -w / 2, -sz * 0.45 - w / 2, w, w); ctx.globalAlpha = 1; }
    else if (z.ab > 0) {
      ctx.globalAlpha = 0.25 + 0.05 * Math.sin(now / 200); ctx.fillStyle = '#90caf9';
      ctx.beginPath(); ctx.arc(0, -sz * 0.45, sz * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#e3f2fd'; ctx.lineWidth = Math.max(2, BF.unit * 0.006); ctx.stroke();
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-sz * 0.22, -sz * 0.78, sz * 0.1, sz * 0.05, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (BF.clock < (z.guardUntil || 0)) {
      // 一面圆盾挡在身前
      const r0 = sz * 0.24; const cx0 = sz * 0.22; const cy0 = -sz * 0.4;
      ctx.fillStyle = '#b0bec5'; ctx.strokeStyle = '#37474f'; ctx.lineWidth = Math.max(2, BF.unit * 0.006);
      ctx.beginPath(); ctx.arc(cx0, cy0, r0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.arc(cx0, cy0, r0 * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 血条上面一排徽章；精英刚出来 2.5 秒头顶写名字（「狂暴·小丑怪」）
  // 12-20：血条下面一排小点 = 身上叠了几层（火橙、冰蓝、毒紫）；血条左边一颗金色小十字 = 审判印记
  function drawElPips(z, x, by, bw, bh) {
    const rows = [['burnN', '#ff7043', 3], ['chillN', '#4fc3f7', 4], ['psnN', '#ba68c8', 5]];
    const r = Math.max(2.2, bh * 0.22); let yy = by + bh + r + 4;
    for (const [k, col, max] of rows) {
      const n = stackOn(z, k); if (!n) continue;
      const w0 = (max - 1) * r * 2.6; ctx.lineWidth = 1.2;
      for (let i = 0; i < max; i++) { const cx = x - w0 / 2 + i * r * 2.6; ctx.beginPath(); ctx.arc(cx, yy, r, 0, Math.PI * 2); ctx.fillStyle = i < n ? col : 'rgba(0,0,0,.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(40,20,10,.7)'; ctx.stroke(); }
      yy += r * 2.6;
    }
    if (BF.clock < (z.markUntil || 0)) {
      const s2 = bh * 0.75; const cx = x - bw / 2 - s2 * 0.9; const cy = by + bh / 2; const a = Math.min(1, (z.markUntil - BF.clock) / 300) * (0.8 + 0.2 * Math.sin(BF.clock / 120));
      ctx.save(); ctx.globalAlpha = a; BF.softGlow(cx, cy, s2 * 1.4, '255,215,90', 0.7); ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#8d5a00'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.rect(cx - s2 * 0.18, cy - s2 * 0.6, s2 * 0.36, s2 * 1.2); ctx.rect(cx - s2 * 0.5, cy - s2 * 0.25, s2 * 1.0, s2 * 0.36); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  function drawFoeBadges(z, x, top, sz) {
    if (bossWeak(z)) { // 弱点：头上一颗一跳一跳的金色爆闪 +「弱点 ×2」
      const im = sprite('fx_impact_crit'); const k = 1 + 0.15 * Math.sin(BF.clock / 70); const rs = BF.unit * 0.075 * k;
      if (im) ctx.drawImage(im, x - rs, top - BF.unit * 0.06 - rs, rs * 2, rs * 2);
      ctx.save(); ctx.font = `900 ${Math.max(13, Math.round(BF.unit * 0.034))}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#5d1a00'; ctx.fillStyle = '#ffd23f';
      ctx.strokeText('弱点 ×2', x, top - BF.unit * 0.13); ctx.fillText('弱点 ×2', x, top - BF.unit * 0.13); ctx.restore();
    }
    const keys = [...(z.affix || []), z.skill, z.trait, ...(z.bsk || [])].filter(Boolean);
    if (!keys.length) return;
    const r = Math.max(6.5, BF.unit * 0.017); const gap = r * 2.3;
    const by = top - r - 3;
    keys.forEach((k, i) => {
      const b = foeBadge(k); if (!b) return;
      const bx = x + (i - (keys.length - 1) / 2) * gap;
      const im = b.img && sprite(b.img);
      if (im) { const w = r * 2.5; ctx.drawImage(im, bx - w / 2, by - w / 2, w, w); return; } // 徽章图（第 22 轮）；没图的（硬皮）还是彩色圆 + 字
      ctx.fillStyle = b.color; ctx.strokeStyle = BADGE_RIM[b.kind]; ctx.lineWidth = Math.max(1.6, r * 0.28);
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(r * 1.25)}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.ch, bx, by + r * 0.05);
    });
    ctx.textBaseline = 'alphabetic';
    if (z.elite && BF.clock - (z.bornAt || 0) < 2500) {
      const name = `${AFFIXES[z.affix[0]].name}·${(z.look && MOBS[z.look]?.name) || ZTYPES[z.type]?.name || '怪物'}`;
      const fs = Math.max(11, Math.round(BF.unit * 0.026));
      ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center';
      const tw = ctx.measureText(name).width + fs; const ty = by - r - fs * 0.9;
      ctx.globalAlpha = Math.min(1, (2500 - (BF.clock - z.bornAt)) / 400);
      const tag = sprite('elite_tag');
      if (tag) { const w = tw * 1.3; const h = fs * 2; ctx.drawImage(tag, x - w / 2, ty - h / 2, w, h); }
      else {
        ctx.fillStyle = 'rgba(62,20,90,.88)'; ctx.fillRect(x - tw / 2, ty - fs * 0.6, tw, fs * 1.25);
        ctx.fillStyle = '#ffd54f'; ctx.fillRect(x - tw / 2, ty - fs * 0.6, tw, 1.5); ctx.fillRect(x - tw / 2, ty + fs * 0.65 - 1.5, tw, 1.5);
      }
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(name, x, ty + fs * 0.03); ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }
  }
  // 地上的预警圈：越到时间越亮
  function drawDangers(now) {
    for (const d of dangers) {
      const k = Math.min(1, d.t / d.dur); const col = d.col || '255,82,82';
      const ring = sprite(d.ring || WARN_RING[col] || 'fx_warn_ring'); // 预警圈图：爆炸红圈、冻结冰蓝圈（第 22 轮补图），没加载好还是画的
      ctx.globalAlpha = 0.12 + 0.25 * k; ctx.fillStyle = `rgb(${col})`;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.55, 0, 0, Math.PI * 2);
      if (ring) { ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(now / 70)); ctx.drawImage(ring, d.x - d.r * 1.08, d.y - d.r * 0.6, d.r * 2.16, d.r * 1.2); } else ctx.fill();
      ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(now / 70)); ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = Math.max(2, BF.unit * 0.006);
      if (!ring) ctx.stroke();
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * k, d.r * 0.55 * k, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // 被怪物弄停的植物：冻住盖一块冰、睡着冒 Zz、烧着冒火光、被扎转小星星
  // 12-17 只剩 1 颗心：植物都冒汗（图 battle/emo_sweat，没出图前不画）
  function drawPlantSweat(now) {
    if (BF.hearts > 1 || HEARTS <= 1) return; const im = sprite('emo_sweat'); if (!im) return;
    const es = BF.unit * 0.06;
    for (const sl of slots) {
      if (!sl.plant) continue; const [x, y] = slotXY(sl); const d = ((now / 900 + sl.i * 0.37) % 1);
      ctx.globalAlpha = 1 - d * 0.6; ctx.drawImage(im, x + BF.unit * 0.05, y - BF.unit * 0.16 + d * BF.unit * 0.04, es, es);
    }
    ctx.globalAlpha = 1;
  }
  function drawSleepers(now) {
    for (const sl of slots) {
      const p = sl.plant; if (!p || BF.clock >= (p.sleepUntil || 0)) continue;
      const [x, y] = slotXY(sl); const r = BF.unit * 0.075;
      const ice = p.sleepKind === 'ice' && sprite('fx_ice_block'); const cloud = p.sleepKind === 'spore' && fxLive('fx_spore_cloud', now % 1e5 + 200);
      if (ice) { const w = r * 2.5; const h = w * (ice.height / ice.width); ctx.globalAlpha = 0.85; ctx.drawImage(ice, x - w / 2, y + r * 0.2 - h, w, h); ctx.globalAlpha = 1; }
      else if (p.sleepKind === 'ice') {
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#b3e5fc'; ctx.strokeStyle = '#e1f5fe'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(x - r, y - r * 1.9, r * 2, r * 2.1); ctx.fill(); ctx.globalAlpha = 0.9; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7; ctx.fillRect(x - r * 0.75, y - r * 1.7, r * 0.25, r * 0.9); ctx.globalAlpha = 1;
      } else if (p.sleepKind === 'spore') {
        if (cloud) { const w = r * 2.6 * (1 + 0.04 * Math.sin(now / 300)); const h = w * (cloud.height / cloud.width); ctx.globalAlpha = 0.75; ctx.drawImage(cloud, x - w / 2, y - r * 1.4 - h / 2, w, h); ctx.globalAlpha = 1; }
        ctx.fillStyle = '#d1c4e9'; ctx.strokeStyle = 'rgba(40,20,60,.8)'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.textAlign = 'center';
        for (let i = 0; i < 2; i++) { const t = ((now / 900) + i / 2) % 1; const fs = Math.round(BF.unit * (0.03 + i * 0.012)); ctx.font = `900 ${fs}px sans-serif`; ctx.globalAlpha = 1 - t; ctx.strokeText('z', x + r * (0.4 + t * 0.5), y - r * (1.6 + t * 1.2)); ctx.fillText('z', x + r * (0.4 + t * 0.5), y - r * (1.6 + t * 1.2)); }
        ctx.globalAlpha = 1;
      } else if (p.sleepKind === 'hex' && fxImg('fx_hex_mark')) {
        const hm = fxLive('fx_hex_mark', now % 1e5 + 200); const w = r * 1.5;
        ctx.save(); ctx.translate(x, y - r * 2.1); ctx.rotate(now / 900); ctx.globalAlpha = 0.9; ctx.drawImage(hm, -w / 2, -w / 2, w, w * (hm.height / hm.width)); ctx.restore();
      } else if (p.sleepKind === 'fire') {
        BF.softGlow(x, y - r, r * (1.3 + 0.15 * Math.sin(now / 60)), '255,120,40', 0.6);
      } else {
        ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a06d00'; ctx.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) { const a = now / 200 + (k * Math.PI * 2) / 3; ctx.save(); ctx.translate(x + Math.cos(a) * r * 0.8, y - r * 2 + Math.sin(a) * r * 0.25); BF.star(ctx, BF.unit * 0.012); ctx.restore(); }
      }
    }
  }
  // 12-13：植物图名一局里不变（皮肤、觉醒都不会中途换），记一次；以前每帧每株查 4 遍存储层
  const sprNames = new Map();
  const sprOf = (k) => { let n = sprNames.get(k); if (n === undefined) { n = spriteOf(k) || ''; sprNames.set(k, n); } return n; };
  // 12-13：光团按颜色先画好一张 64px 的小图，之后每次贴图（以前每个光团每帧新建一个径向渐变，一帧几十个）
  const glowCache = new Map();
  const HALO_S = 160;
  const haloCache = new Map();
  function haloOf(img, col, blurK) {
    const key = `${img.src}|${col}`;
    let h = haloCache.get(key);
    if (h !== undefined) return h;
    h = null;
    try {
      const blur = Math.round(HALO_S * blurK); const pad = blur * 2;
      const c = document.createElement('canvas'); c.width = c.height = HALO_S + pad * 2;
      const g2 = c.getContext('2d');
      g2.shadowColor = col; g2.shadowBlur = blur; g2.drawImage(img, pad, pad, HALO_S, HALO_S);
      h = { c, pad };
    } catch { h = null; }
    haloCache.set(key, h);
    return h;
  }
  function glowImg(col) {
    let c = glowCache.get(col);
    if (c !== undefined) return c;
    c = null;
    try {
      c = document.createElement('canvas'); c.width = c.height = 64;
      const g2 = c.getContext('2d');
      const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.5, `rgba(${col},0.5)`); gr.addColorStop(1, `rgba(${col},0)`);
      g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
    } catch { c = null; }
    glowCache.set(col, c);
    return c;
  }
  // 觉醒光焰：属性 → 光焰图（和卡片上 AURA_EL 一样）
  const AW_EL = { fire: 'fire', ice: 'ice', earth: 'earth', light: 'light', poison: 'earth', thunder: 'light' };
  // 12-20 夜觉醒登场（第 4 版）：不再结茧（茧偏白、像个蛋）—— 天上落下一道属性色光柱砸在坑上（0.42 秒），
  // 落地那下冲击波两圈、光花、地面一震，植物变成觉醒造型弹出来，光柱变细淡掉；头顶「觉醒登场！」（按真实时间画，选卡暂停时也在动）
  const AW_IN = 1400; const AW_POP = 420;
  const EL_GLOW = { fire: '255,112,67', ice: '79,195,247', poison: '186,104,200', thunder: '253,216,53', light: '255,202,40', earth: '161,136,127' };
  const AW_PART = { fire: ['#ffab40', '#ff7043', '#ffe082'], ice: ['#e1f5fe', '#81d4fa', '#ffffff'], poison: ['#ce93d8', '#aed581', '#ba68c8'], thunder: ['#fff59d', '#fdd835', '#ffffff'], light: ['#ffe082', '#fff8e1', '#ffca28'], earth: ['#bcaaa4', '#a1887f', '#c5e1a5'] };
  function drawPillar(x, y, w0, col, a) { // 光柱：从画面顶上一直到 y，横向渐变（两边透明、中间白芯）
    if (a <= 0 || w0 <= 0) return; const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x - w0 / 2, 0, x + w0 / 2, 0);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.3, `rgba(${col},.55)`); g.addColorStop(0.5, 'rgba(255,255,240,.9)'); g.addColorStop(0.7, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - w0 / 2, -BF.fy0, w0, y + BF.fy0); ctx.globalCompositeOperation = gc; ctx.globalAlpha = 1;
  }
  function drawAwIntro() {
    const nowR = Date.now();
    for (const sl of slots) {
      const p = sl.plant; if (!p?.awAt) continue;
      const e = nowR - p.awAt; if (e > AW_IN) { p.awAt = 0; continue; }
      const [x, y] = slotXY(sl); const ps = BF.unit * 0.16; const gc = ctx.globalCompositeOperation;
      const gl = ELEMENTS[BF.awEl(p)]?.glow || '255,215,100';
      if (e < AW_POP) { // 光柱落下：头先从上面冲下来（越来越快），后面拖着光柱；坑上先亮一个小光圈预告
        const u = e / AW_POP; const hy = -BF.fy0 + (y + BF.fy0) * u * u; const w0 = ps * (0.55 + 0.25 * u);
        BF.softGlow(x, y + ps * 0.4, ps * (0.35 + 0.4 * u), gl, 0.35 + 0.4 * u);
        drawPillar(x, hy, w0, gl, 0.85);
        BF.softGlow(x, hy, ps * (0.3 + 0.15 * u), gl, 0.9); BF.softGlow(x, hy, ps * 0.14, '255,255,240', 0.9);
        ctx.globalAlpha = 1; continue;
      }
      const e2 = e - AW_POP; const ps2 = ps;
      { const v = e2 / 320; if (v < 1) drawPillar(x, y + ps2 * 0.3, ps2 * (0.8 + 0.4 * Math.sin(Math.min(1, v * 3) * Math.PI)) * (1 - v), gl, 0.85 * (1 - v)); } // 光柱砸下后变粗一下再收细淡掉
      const sw = sprite('fx_shockwave_f2') || sprite('fx_shockwave');
      for (let k = 0; k < 2; k++) {
        const u = (e2 - k * 120) / 560; if (u < 0 || u > 1 || !sw) continue;
        const rw = ps2 * (0.6 + 2.8 * u); const rh = rw * (sw.height / sw.width);
        ctx.globalAlpha = (1 - u) * 0.95; ctx.drawImage(sw, x - rw / 2, y + ps2 * 0.4 - rh / 2, rw, rh);
      }
      const u = e2 / 560;
      if (u < 1) {
        BF.softGlow(x, y - ps2 * 0.1, ps2 * (0.8 + 1.2 * u), gl, 0.6 * (1 - u));
        const bi = sprite(`/sprites/cards/aw_burst_${AW_ART[BF.awEl(p)] || 'light'}_v2.webp`);
        if (bi) { const bw = ps2 * (0.6 + 1.2 * Math.min(1, u * 1.6)); ctx.globalAlpha = (u < 0.4 ? 1 : 1 - (u - 0.4) / 0.6) * 0.7; ctx.drawImage(bi, x - bw / 2, y - ps2 * 0.15 - bw / 2, bw, bw); }
      }
      { // 头顶大字：弹出来、往上飘、淡掉
        const v = e2 / (AW_IN - AW_POP); const pop = v < 0.15 ? 0.5 + 0.7 * (v / 0.15) : v < 0.25 ? 1.2 - (v - 0.15) / 0.1 * 0.2 : 1;
        const fs = Math.round(Math.max(18, BF.unit * 0.085) * pop); const ty = Math.max(fs, y - ps * 1.05 - v * ps * 0.35);
        ctx.globalAlpha = v > 0.75 ? (1 - v) / 0.25 : 1; ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs * 0.22); ctx.strokeStyle = '#4a148c'; ctx.strokeText('觉醒登场！', x, ty);
        ctx.fillStyle = '#ffe066'; ctx.fillText('觉醒登场！', x, ty);
      }
      ctx.globalAlpha = 1;
      if (!p.awPop) { p.awPop = true; fx.shake(6, 300); sfx.boom?.(); const ec = EL_COL[BF.awEl(p)] || '#ffe082'; for (const c of ['#ffe082', ec, '#fff8e1', ec]) fx.burst(x, y - ps * 0.1, c, 6, 0.45); }
    }
  }

  return {
    drawFoeGround, drawFoeStatus, turnTo, turnLook, fastFoe, burrowOf, drawFoeBody, drawElPips, drawFoeBadges, drawDangers, drawPlantSweat,
    drawSleepers, sprOf, glowCache, HALO_S, haloCache, haloOf, glowImg, AW_IN, AW_POP, EL_GLOW, AW_PART, drawAwIntro,
  };
}
