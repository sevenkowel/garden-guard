// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：花的光环和本事、摆弄怪物、击退（12-22 从 arena.js 拆出来）
// BF 是整局共用的东西：会变的（时间 clock、怪 zombies、尺寸 unit……）写 BF.xxx，不变的开头一次取好
import { tintOf } from '../../web/feel.js';
import { sprite } from '../../web/battle.js';

export function initFlower(BF) {
  const {
    AURA_COL, AURA_WAVE, AURA_IMG, slots, ctx, slotXY, posAt, booms, fx, auraOf, zPos, strokeBolt,
  } = BF;

  // ---- 12-12 花光环按作用分 4 种样子（battle.js 的 flowerAura）：阳光加速、力量加伤害、黏黏减速、爱心加经验 ----
  function heartPath(x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.1, x, y + r * 0.9); ctx.closePath();
  }
  // 地上的光环（12-15 第二次改）：用户嫌花圈又粗又大、干扰视线。
  // 花圈图只画在花自己脚下（小小一圈，表示「我是辅助花」）；范围只留一条细边 + 一段绕着转的亮弧 + 三个小东西；
  // 谁被罩到看连线（drawAuraLinks）
  function drawAura(x, y, R, kind, now, seed, fa) {
    const [col, rgb] = AURA_COL[kind] || AURA_COL.sun;
    const img = sprite(AURA_IMG[kind] || `fx_aura_${kind}`);
    const ga = ctx.globalAlpha; const ps = BF.unit * 0.16;
    const br = 0.5 + 0.5 * Math.sin(now / 520 + seed * 1.7);
    // 12-16：圈里铺一层淡淡的同色（中间最淡、往边上慢慢变浓），一眼看出罩到哪；圈线加粗 1 像素
    // 12-17：底色再浓一点，再按花的本事加一种波纹（声波、海浪、旋转、从圆心往外扩）
    const gr = ctx.createRadialGradient(x, y, R * 0.1, x, y, R);
    gr.addColorStop(0, `rgba(${rgb},0.07)`); gr.addColorStop(0.7, `rgba(${rgb},0.11)`); gr.addColorStop(1, `rgba(${rgb},0.2)`);
    ctx.globalAlpha = ga * (0.85 + 0.15 * br); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = ga; auraRipple(x, y, R, AURA_WAVE[fa] || 'grow', rgb, now, seed);
    ctx.save(); ctx.lineCap = 'round';
    ctx.globalAlpha = ga * (0.3 + 0.1 * br); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.2, BF.unit * 0.004 + 1);
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
    const a0 = now / 1600 + seed;
    ctx.globalAlpha = ga * 0.6; ctx.lineWidth = Math.max(3, BF.unit * 0.007 + 1); ctx.strokeStyle = `rgba(${rgb},1)`;
    ctx.beginPath(); ctx.arc(x, y, R, a0, a0 + 0.55); ctx.stroke();
    ctx.restore();
    if (img) {
      const fw = ps * 1.32; const fh = fw * (img.height / img.width); const fy = y + ps * 0.42; // 12-25 重画：本来就是压扁贴地的一片光，按图的比例画
      ctx.globalAlpha = ga * (0.8 + 0.2 * br); ctx.drawImage(img, x - fw / 2, fy - fh / 2, fw, fh);
      if (AURA_IMG[kind]) { const t = tintOf(img, col); if (t) { ctx.globalAlpha = ga * 0.5; ctx.drawImage(t, x - fw / 2, fy - fh / 2, fw, fh); } }
    }
    ctx.save(); ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const an = now / 1600 + seed + (i / 3) * Math.PI * 2;
      const ox = x + Math.cos(an) * R; const oy = y + Math.sin(an) * R;
      const tw = 0.6 + 0.4 * Math.sin(now / 180 + i * 2 + seed); const r = BF.unit * 0.011 * (0.8 + 0.3 * tw);
      ctx.globalAlpha = ga * (0.4 + 0.25 * tw);
      auraMark(kind, ox, oy, r, now / 400 + i, col);
    }
    ctx.restore();
    ctx.globalAlpha = ga;
  }
  // 12-17 光环里的波纹：每朵花按本事配一种，都画在圈里、越往外越淡
  //   sound 声波：左右两边一道道「)))」往外传；sea 海浪：一圈圈带波浪边的水纹慢慢往外推；
  //   spin 旋转：三片淡淡的扇形绕着圆心转；grow 扩散：圆心一团光慢慢长大、淡出
  function auraRipple(x, y, R, wave, rgb, now, seed) {
    const ga = ctx.globalAlpha; const TAU = Math.PI * 2;
    ctx.save(); ctx.lineCap = 'round';
    if (wave === 'sound') {
      ctx.lineWidth = Math.max(2, BF.unit * 0.005);
      for (let i = 0; i < 3; i++) {
        const u = ((now / 1500) + i / 3 + seed * 0.13) % 1; const r = R * (0.18 + 0.8 * u);
        ctx.strokeStyle = `rgba(${rgb},${(0.62 * Math.sin(u * Math.PI)).toFixed(3)})`;
        for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.arc(x, y, r, a - 0.6, a + 0.6); ctx.stroke(); }
      }
    } else if (wave === 'sea') {
      ctx.lineWidth = Math.max(2, BF.unit * 0.0045);
      for (let i = 0; i < 2; i++) {
        const u = ((now / 2800) + i / 2 + seed * 0.11) % 1; const r0 = R * (0.2 + 0.78 * u);
        ctx.strokeStyle = `rgba(${rgb},${(0.58 * Math.sin(u * Math.PI)).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU; const rr = r0 * (1 + 0.045 * Math.sin(a * 7 + now / 380 + i)); const px = x + Math.cos(a) * rr; const py = y + Math.sin(a) * rr; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.stroke();
      }
    } else if (wave === 'spin') {
      const a0 = now / 2400 + seed;
      for (let i = 0; i < 3; i++) {
        const a = a0 + (i / 3) * TAU;
        for (const [w, al] of [[0.7, 0.09], [0.35, 0.12]]) { ctx.fillStyle = `rgba(${rgb},${al})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * 0.97, a, a + w); ctx.closePath(); ctx.fill(); }
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const u = ((now / 2600) + i / 2 + seed * 0.17) % 1; const r = R * (0.08 + 0.92 * u);
        const g2 = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
        g2.addColorStop(0, `rgba(${rgb},0)`); g2.addColorStop(1, `rgba(${rgb},${(0.3 * (1 - u)).toFixed(3)})`);
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    }
    ctx.restore(); ctx.globalAlpha = ga;
  }
  // 光环种类的小记号（绕圈的、连线上流的都用它）：爱心、黏黏泡泡、星星
  function auraMark(kind, ox, oy, r, rot, col) {
    if (kind === 'heart') { heartPath(ox, oy, r); ctx.fillStyle = '#f48fb1'; ctx.strokeStyle = '#7a2848'; ctx.fill(); ctx.stroke(); }
    else if (kind === 'goo') { ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,236,150,.75)'; ctx.strokeStyle = '#a1741a'; ctx.fill(); ctx.stroke(); }
    else { ctx.save(); ctx.translate(ox, oy); ctx.rotate(rot); ctx.fillStyle = kind === 'power' ? '#ff7043' : kind === 'sun' ? '#fff59d' : col; ctx.strokeStyle = kind === 'power' ? '#8d2b0b' : kind === 'sun' ? '#a1741a' : 'rgba(40,30,60,.75)'; BF.star(ctx, r * 1.2); ctx.restore(); }
  }
  // 12-15 光环连线：辅助花和它罩着的每一株植物之间一直连着一道「能量流」（以前只有出手时闪一下淡黄线）。
  // 从花脚下拱起一道弧到植物脚下：外面一层这种光环颜色的光、里面一串亮点一直往植物那边流、
  // 再有两颗这种光环的小记号（爱心、星星…）顺着流过去；植物脚下一个同色小圈，看得出连到了谁。
  // 花出手时（加速一下）多一颗大亮珠冲过去（beams 里 surge）
  function linkCurve(x1, y1, x2, y2) {
    // 往前进方向的左手边拱：两朵花互相罩着时，来回两道弧分在两边，不叠在一起
    const dx = x2 - x1; const dy = y2 - y1;
    return [x1, y1, (x1 + x2) / 2 + dy * 0.2, (y1 + y2) / 2 - dx * 0.2, x2, y2];
  }
  const qAt = (c, u) => { const v = 1 - u; return [v * v * c[0] + 2 * v * u * c[2] + u * u * c[4], v * v * c[1] + 2 * v * u * c[3] + u * u * c[5]]; };
  function drawAuraLinks(now) {
    const ps = BF.unit * 0.16; const ga = ctx.globalAlpha;
    const hit = new Map(); // 植物坑 → 罩着它的光环颜色（脚下小圈用）
    ctx.save(); ctx.lineCap = 'round';
    for (const s of slots) {
      const p = s.plant;
      if (!p || !p.role.support) continue;
      const kind = p.aura || 'sun'; const [col, rgb, inner] = AURA_COL[kind] || AURA_COL.sun;
      const [x, y] = slotXY(s); const ar = auraOf(p);
      for (const q of slots) {
        if (!q.plant || q === s) continue;
        const [qx, qy] = slotXY(q);
        if (Math.hypot(qx - x, qy - y) > ar) continue;
        if (!hit.has(q)) hit.set(q, []);
        hit.get(q).push(col);
        const c = linkCurve(x, y + ps * 0.22, qx, qy + ps * 0.24);
        const path = () => { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]); };
        const seed = s.i * 7 + q.i;
        // 外层颜色光（电击的会闪）
        const flick = kind === 'zap' ? 0.7 + 0.3 * Math.sin(now / 37 + seed) : 1;
        ctx.globalAlpha = ga * 0.3 * flick; ctx.strokeStyle = `rgba(${rgb},1)`; ctx.lineWidth = BF.unit * 0.022; path(); ctx.stroke();
        ctx.globalAlpha = ga * 0.55; ctx.strokeStyle = inner; ctx.lineWidth = BF.unit * 0.004; path(); ctx.stroke();
        // 往植物那边流的一节一节（这种光环的颜色，中间一点白芯）
        if (ctx.setLineDash) {
          const per = BF.unit * 0.05; const off = -((now / 9) % per);
          ctx.setLineDash([BF.unit * 0.018, BF.unit * 0.032]); ctx.lineDashOffset = off;
          ctx.globalAlpha = ga * 0.95 * flick; ctx.strokeStyle = col; ctx.lineWidth = BF.unit * 0.012; path(); ctx.stroke();
          ctx.setLineDash([BF.unit * 0.008, BF.unit * 0.042]); ctx.lineDashOffset = off - BF.unit * 0.005;
          ctx.globalAlpha = ga; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = BF.unit * 0.005; path(); ctx.stroke();
          ctx.setLineDash([]); ctx.lineDashOffset = 0;
        }
        // 两颗小记号顺着流过去（快到头时淡掉）
        for (let k = 0; k < 2; k++) {
          const u = ((now / 1300) + k / 2 + seed * 0.13) % 1;
          const [mx, my] = qAt(c, u);
          const fade = Math.min(1, u * 6, (1 - u) * 6);
          BF.softGlow(mx, my, BF.unit * 0.035, rgb, 0.7 * fade);
          ctx.globalAlpha = ga * fade; ctx.lineWidth = 1;
          auraMark(kind, mx, my, BF.unit * 0.011, now / 300 + k, col);
        }
      }
    }
    // 被罩着的植物脚下：同色小圈一明一暗（被几朵花罩着就几层）
    for (const [q, cols] of hit) {
      const [qx, qy] = slotXY(q);
      cols.slice(0, 3).forEach((col, i) => {
        const br = 0.5 + 0.5 * Math.sin(now / 300 + q.i + i);
        ctx.globalAlpha = ga * (0.45 + 0.35 * br); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, BF.unit * 0.005);
        ctx.beginPath(); ctx.ellipse(qx, qy + ps * 0.26, ps * (0.4 + i * 0.07), ps * (0.14 + i * 0.025), 0, 0, Math.PI * 2); ctx.stroke();
      });
    }
    ctx.restore(); ctx.globalAlpha = ga;
  }
  // 被光环帮着的植物出手：力量光环闪小火花，阳光光环每三下冒一道速度线
  function auraKick(p, px, py) {
    const k = p.auraKinds;
    if (k.has('crown') && BF.clock - (p.crownAt || -1e9) < 400) { fx.burst(px, py - BF.unit * 0.08, '#ff7043', 4, 0.22); fx.burst(px, py - BF.unit * 0.08, '#ffd54f', 3, 0.18); }
    if (k.has('haste') && p.atkN % 3 === 0) booms.push({ kind: 'fx_speed_lines', x: px + (p.aimDir === 1 ? -1 : 1) * BF.unit * 0.085, y: py, r: BF.unit * 0.07, t: 0, dur: 320 });
  }
  // 12-15 电击花：每 2.5 秒电光环里离家最近的 3 只（普通怪掉 7% 血、Boss 2%，跟着波数一起涨）；
  // 冰冻花：每 6 秒把光环里的怪物冻住 1 秒（Boss 只停一下，stun 自己打折）
  // 12-17 光环花每帧：按自己的本事（p.fa）隔一会儿放一次，或者一直罩着；再加局内特技（脉冲、灼热）
  // ---- 12-19 花摆弄怪物：借撑杆跳的 z.vault（ride 写怎么动），这段时间不走、不啃 ----
  const RIDE_FA = { bubble: { cd: 5000, fly: true }, fluff: { cd: 6500, fly: true }, whirl: { cd: 6500 }, nap: { cd: 5500 }, portal: { cd: 7000 }, rewind: { cd: 8000 }, vine: { cd: 4500 } };
  const smooth = (t) => t * t * (3 - 2 * t);
  // ---- 12-19 弹簧类击退各不一样（用户：不要都贴着地往后滑；蹦床草是拉上蹦床弹飞）----
  // punch 弹簧草：弹簧拳头一拳打飞，翻跟头飞回去；sprout 技能芽：脚下钻出小芽把它撬飞；snowball 雪兔草：裹成雪球滚回去；
  // zap 闪电兔：电得往后一蹦一蹦；moon 月兔：失重慢慢飘回去（就是原来晕的那 1 秒）；spin 扫帚：转着圈被扫回去
  const KB_OF = { spring: 'punch', sprout: 'sprout', bunny_grass: 'snowball', thunder_bunny: 'zap', moon_rabbit: 'moon' };
  const KB_ST = { punch: 520, sprout: 560, snowball: 650, zap: 380, moon: 1000, spin: 420 };
  function kbStart(z, st) {
    const [x, y] = zPos(z);
    if (st === 'punch') { booms.push({ kind: 'fx_glove_hit', x, y: y - BF.unit * 0.06, r: BF.unit * 0.08, t: 0, dur: 340 }); fx.text(x, y - BF.unit * 0.18, '砰!', '#ef5350', 0.5); }
    else if (st === 'zap') booms.push({ kind: 'fx_el_electric_hit', x, y: y - BF.unit * 0.05, r: BF.unit * 0.05, t: 0, dur: 260 });
    else if (st === 'snowball') fx.burst(x, y - BF.unit * 0.04, '#e1f5fe', 8, 0.3);
    else if (st === 'moon') fx.burst(x, y - BF.unit * 0.05, '#d1c4e9', 8, 0.3);
  }
  function kbLand(z) {
    const [x, y] = zPos(z); const st = z.kb.st;
    if (st === 'snowball') { booms.push({ kind: 'fx_el_ice_hit', x, y: y - BF.unit * 0.04, r: BF.unit * 0.07, t: 0, dur: 300 }); fx.burst(x, y - BF.unit * 0.04, '#ffffff', 10, 0.35); return; }
    if (sprite('fx_dust')) booms.push({ kind: 'fx_dust', x, y: y + BF.unit * 0.01, r: BF.unit * (st === 'moon' ? 0.05 : 0.08), t: 0, dur: 380, foot: true });
    if (st !== 'moon' && st !== 'spin') fx.burst(x, y, '#cdb89c', 5, 0.15);
  }
  function kbPose(z) {
    const kb = z.kb; const k = Math.min(1, (BF.clock - kb.t0) / kb.dur); const [x, y] = zPos(z); const back = -kb.dirx; // 往后飞的方向（翻跟头朝这边转）
    if (kb.st === 'punch') { const lift = Math.sin(k * Math.PI) * BF.unit * 0.11; return { x, y: y - lift, dy: 0, sx: 1, sy: 1, rot: -back * k * Math.PI * 2, shadow: 1 - lift / (BF.unit * 0.2) }; }
    if (kb.st === 'sprout') { const lift = Math.sin(k * Math.PI) * BF.unit * 0.16; return { x, y: y - lift, dy: 0, sx: 1, sy: 1, rot: -back * Math.sin(k * Math.PI) * 0.6, shadow: 1 - lift / (BF.unit * 0.25) }; }
    if (kb.st === 'snowball') { const s2 = k < 0.15 ? 1 - 0.45 * (k / 0.15) : k > 0.88 ? 0.55 + 0.45 * ((k - 0.88) / 0.12) : 0.55; return { x, y: y - BF.unit * 0.03 * (1 - s2) / 0.45, dy: 0, sx: s2, sy: s2, rot: -back * k * 9, shadow: 0.3 }; }
    if (kb.st === 'zap') { const lift = Math.abs(Math.sin(k * Math.PI * 2)) * BF.unit * 0.045; return { x: x + (Math.random() - 0.5) * BF.unit * 0.006, y: y - lift, dy: 0, sx: 1, sy: 1, rot: Math.sin(BF.clock / 25) * 0.12, shadow: 1 }; }
    if (kb.st === 'moon') { const lift = Math.sin(k * Math.PI) * BF.unit * 0.13; return { x, y: y - lift, dy: 0, sx: 1, sy: 1, rot: Math.sin(k * Math.PI * 3) * 0.35, shadow: 1 - lift / (BF.unit * 0.25) }; }
    return { x, y, dy: 0, sx: 1, sy: 1, rot: -back * k * Math.PI * 4, shadow: 1 }; // spin
  }
  // 画在怪物前面：弹簧拳头、小芽、雪球、电火花、月光
  function drawKbFront(zs) {
    for (const z of zs) {
      const kb = !z.dead && z.kb?.st ? z.kb : null; if (!kb) continue; const k = Math.min(1, (BF.clock - kb.t0) / kb.dur); const p2 = kbPose(z); const sz = BF.unit * 0.19 * (z.sz || 1);
      ctx.save();
      if (kb.st === 'punch' && k < 0.3) { const gl = sprite(`fx_spring_glove_f${k < 0.1 ? 0 : 1}`) || sprite('fx_spring_glove'); if (gl) { const S = sz * 1.1; const Sh = S * gl.height / gl.width; const [x0, y0] = posAt(kb.d0, z.pi || 0); const dir = kb.dirx; ctx.globalAlpha = 1 - k / 0.3; ctx.translate(x0 - dir * sz * 0.3, y0 - sz * 0.35); ctx.scale(dir, 1); ctx.drawImage(gl, -S * 0.7, -Sh / 2, S, Sh); } }
      else if (kb.st === 'sprout') { const im = sprite(BF.sprOf('sprout')); const [x0, y0] = posAt(kb.d0, z.pi || 0); const g = k < 0.25 ? k / 0.25 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; if (im && g > 0) { const S = sz * 0.7; ctx.globalAlpha = Math.min(1, g * 1.5); ctx.drawImage(im, 0, 0, im.width, im.height * g, x0 - S / 2, y0 - S * g, S, S * g); } }
      else if (kb.st === 'snowball') { const im = sprite('fx_snowball_shot'); if (im && k < 0.92) { const S = sz * 0.85; ctx.globalAlpha = 0.95; ctx.translate(p2.x, p2.y - S * 0.4); ctx.rotate(p2.rot); ctx.drawImage(im, 0, im.height * 0.14, im.width * 0.6, im.width * 0.6, -S / 2, -S / 2, S, S); } }
      else if (kb.st === 'zap') { const pts = []; for (let v = 0; v <= 4; v++) pts.push([p2.x + (Math.random() - 0.5) * sz * 0.6, p2.y - sz * (0.1 + 0.15 * v)]); strokeBolt(pts, 0.4, '255,235,90', 1 - k); }
      else if (kb.st === 'moon') { ctx.globalCompositeOperation = 'lighter'; BF.softGlow(p2.x, p2.y - sz * 0.35, sz * 0.55, '200,190,255', 0.45 * Math.sin(k * Math.PI)); }
      ctx.restore();
    }
  }

  return {
    heartPath, drawAura, linkCurve, qAt, drawAuraLinks, auraKick, RIDE_FA, smooth, KB_OF, KB_ST, kbStart, kbLand, kbPose, drawKbFront,
  };
}
