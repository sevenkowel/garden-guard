// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document } from '../dom/globals.js';
// 战斗场景的背景（冒险关卡、夜袭共用）：左边房子、中间草坪、右边人行道；画好一次存起来，每帧直接贴上去
// o = { w, h, top, lanes, laneH, cell, houseW, world: { key, grass, sky, water } }

import { shakeK } from './sound.js';

const rnd = (seed) => { let x = seed * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; };

export function paintYard(ctx, o) {
  const { w, h, top, lanes, laneH, cell: c, houseW, world } = o;
  // 场地还没有尺寸（刚创建、被隐藏）：先不画，等 resize 再画，免得按 0 大小的格子无限循环
  if (!(c > 0) || !(w > 0) || !(laneH > 0)) return;
  const night = world.key === 'night';
  const lawnH = laneH * lanes;
  // 天空（竖屏时上面留给摄像头的那块）
  if (top > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, world.sky[0]); g.addColorStop(1, world.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, top);
  }
  // 草坪：棋盘格 + 草叶
  const r = rnd(world.key.length + 3);
  const cols = Math.ceil((w - houseW) / c) + 1;
  if (o.img) { const k = Math.max((w - houseW) / o.img.width, lawnH / o.img.height); const iw = o.img.width * k; const ih = o.img.height * k; ctx.save(); ctx.beginPath(); ctx.rect(houseW, top, w - houseW, lawnH); ctx.clip(); ctx.drawImage(o.img, houseW + (w - houseW - iw) / 2, top + (lawnH - ih) / 2, iw, ih); ctx.restore(); }
  for (let row = 0; row < lanes; row++) {
    const water = world.water && row === 1;
    if (o.img) { if (row % 2) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(houseW, top + row * laneH, w, laneH); } ctx.fillStyle = 'rgba(0,0,0,.12)'; if (row) ctx.fillRect(houseW, top + row * laneH - 1, w, 3); continue; } // 有画好的横版地图：只压一道淡淡的分界线
    for (let k = 0; k < cols; k++) {
      const x = houseW + k * c;
      const y = top + row * laneH;
      ctx.fillStyle = water ? ((k % 2) ? '#4fb6e6' : '#62c3ef') : ((row + k) % 2 ? world.grass[1] : world.grass[0]);
      ctx.fillRect(x, y, c + 1, laneH + 1);
      if (water) {
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) { const wy = y + laneH * (0.3 + i * 0.4); ctx.beginPath(); ctx.moveTo(x + c * 0.15, wy); ctx.quadraticCurveTo(x + c * 0.35, wy - 5, x + c * 0.5, wy); ctx.quadraticCurveTo(x + c * 0.65, wy + 5, x + c * 0.85, wy); ctx.stroke(); }
      } else {
        // 几根草叶和小花，按种子固定位置
        for (let i = 0; i < 5; i++) {
          const gx = x + r() * c; const gy = y + r() * laneH;
          ctx.strokeStyle = 'rgba(0,0,0,.1)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 5); ctx.stroke();
        }
        if (world.tomb && r() < 0.06) {
          // 古墓荒原：草地上零星的小墓碑
          const tx = x + c * (0.2 + r() * 0.5); const ty = y + laneH * (0.25 + r() * 0.4); const tw = c * 0.18; const th = c * 0.22;
          ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(tx - 2, ty + th - 2, tw + 4, 4);
          ctx.fillStyle = '#9e9e9e'; ctx.strokeStyle = '#2b2113'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(tx, ty + th); ctx.lineTo(tx, ty + tw / 2); ctx.arc(tx + tw / 2, ty + tw / 2, tw / 2, Math.PI, 0); ctx.lineTo(tx + tw, ty + th); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (world.rocks && r() < 0.07) {
          // 怪兽岛：地上的小石块
          const rx = x + c * (0.2 + r() * 0.6); const ry = y + laneH * (0.3 + r() * 0.5); const rr = c * (0.06 + r() * 0.05);
          ctx.fillStyle = '#9e9e9e'; ctx.strokeStyle = '#2b2113'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.4, rr, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (r() < 0.12) { ctx.fillStyle = ['#fff59d', '#f8bbd0', '#ffffff'][Math.floor(r() * 3)]; ctx.beginPath(); ctx.arc(x + r() * c, y + r() * laneH, 3, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // 每一路之间一点点阴影
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(houseW, top + row * laneH, w, 3);
  }
  // 右边的人行道：怪物从街上走过来
  if (!o.img) {
  const sideW = c * 0.55;
  const sx = w - sideW;
  ctx.fillStyle = '#cfc8bb'; ctx.fillRect(sx, top, sideW, lawnH);
  ctx.fillStyle = '#a9a294'; ctx.fillRect(sx, top, 5, lawnH);
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
  for (let y = top + laneH * 0.5; y < top + lawnH; y += laneH * 0.5) { ctx.beginPath(); ctx.moveTo(sx + 5, y); ctx.lineTo(w, y); ctx.stroke(); }
  }
  // 左边的房子：墙、门、窗、台阶
  ctx.fillStyle = night ? '#8a7c6e' : '#f3e1c0'; ctx.fillRect(0, top, houseW, lawnH);
  ctx.strokeStyle = night ? '#776a5d' : '#e2c99e'; ctx.lineWidth = 2;
  for (let y = top + 12; y < top + lawnH; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(houseW, y); ctx.stroke(); }
  const midY = top + laneH * Math.floor(lanes / 2);
  // 门在中间一路
  ctx.fillStyle = night ? '#5d3a22' : '#8d5a33'; ctx.fillRect(houseW * 0.18, midY + laneH * 0.08, houseW * 0.6, laneH * 0.84);
  ctx.strokeStyle = '#2b2113'; ctx.lineWidth = 3; ctx.strokeRect(houseW * 0.18, midY + laneH * 0.08, houseW * 0.6, laneH * 0.84);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(houseW * 0.66, midY + laneH * 0.52, Math.max(2.5, houseW * 0.05), 0, Math.PI * 2); ctx.fill();
  // 窗户在第一路
  const wy = top + laneH * 0.18;
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(houseW * 0.14, wy, houseW * 0.68, laneH * 0.6);
  ctx.fillStyle = night ? '#ffd54f' : '#9fd8ff'; ctx.fillRect(houseW * 0.22, wy + laneH * 0.06, houseW * 0.52, laneH * 0.48);
  ctx.strokeStyle = '#2b2113'; ctx.lineWidth = 2.5; ctx.strokeRect(houseW * 0.14, wy, houseW * 0.68, laneH * 0.6);
  // 墙的边缘阴影
  const sg = ctx.createLinearGradient(houseW - 10, 0, houseW + 8, 0);
  sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(0.55, 'rgba(0,0,0,.28)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(houseW - 10, top, 18, lawnH);
  ctx.fillStyle = '#4f2e12'; ctx.fillRect(houseW - 3, top, 4, lawnH);
  // 底下按钮区：泥土
  ctx.fillStyle = '#6b4220'; ctx.fillRect(0, top + lawnH, w, h);
  ctx.fillStyle = '#4f2e12'; ctx.fillRect(0, top + lawnH, w, 4);
  // 夜里：整体变暗，右上角一点月光，门口一盏灯
  if (night) {
    ctx.fillStyle = 'rgba(10,20,60,.32)'; ctx.fillRect(houseW, top, w, lawnH);
    const mg = ctx.createRadialGradient(w * 0.85, top, 10, w * 0.85, top, w * 0.6);
    mg.addColorStop(0, 'rgba(255,250,200,.18)'); mg.addColorStop(1, 'rgba(255,250,200,0)');
    ctx.fillStyle = mg; ctx.fillRect(houseW, top, w, lawnH);
    const lg = ctx.createRadialGradient(houseW, midY, 4, houseW, midY, c * 1.6);
    lg.addColorStop(0, 'rgba(255,213,79,.35)'); lg.addColorStop(1, 'rgba(255,213,79,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, top, c * 2, lawnH);
  }
}

// 冒险竖屏战场（2026-12-01）：世界的竖版底图往下接着铺，三列路各压一层淡淡的割草条纹，最下面一排木篱笆 + 小屋门（怪物要啃的家）
// o = { w, h, top, fieldH, lanes, cell, world, img（竖版图，没加载好是 null）, houseH }
// 画好的家门口（日常运动、冒险共用）：铺满宽度，底边贴着 y；屏幕很宽时压扁一点，别挡住植物
export function drawHouse(ctx, img, w, y, maxH = 1e9) {
  const hh = Math.min((img.height * w) / img.width, maxH); const g = ctx.createLinearGradient(0, y - hh * 1.12, 0, y - hh * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
  ctx.fillStyle = g; ctx.fillRect(0, y - hh * 1.12, w, hh); ctx.drawImage(img, 0, y - hh, w, hh); return hh;
}
export function paintField(ctx, o) {
  const { w, h, top, fieldH, lanes, cell: c, world, img, house, houseH } = o;
  if (!(c > 0) || !(w > 0) || !(fieldH > 0)) return;
  const night = world.key === 'night';
  if (top > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, world.sky[0]); g.addColorStop(1, world.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, top);
  }
  // 草地一直铺到画布最底下（2026-12-09）：底下 84 像素留给动作按钮，小程序里按钮矮一点，以前篱笆和按钮中间露出一行空白
  const gEnd = Math.max(top + fieldH, h || 0);
  if (img) {
    const ih = (img.height * w) / img.width;
    for (let y = top + fieldH - ih; y > top - ih; y -= ih) ctx.drawImage(img, 0, y, w, ih);
    for (let y = top + fieldH; y < gEnd; y += ih) ctx.drawImage(img, 0, y, w, ih);
  } else {
    const g = ctx.createLinearGradient(0, top, 0, top + fieldH);
    g.addColorStop(0, world.grass[1]); g.addColorStop(1, world.grass[0]);
    ctx.fillStyle = g; ctx.fillRect(0, top, w, fieldH);
    ctx.fillStyle = world.grass[0]; ctx.fillRect(0, top + fieldH, w, gEnd - top - fieldH);
  }
  // 篱笆下面那一截草压暗一点，看着是家门口的阴影，按钮站在上面
  if (gEnd > top + fieldH) { const sg = ctx.createLinearGradient(0, top + fieldH, 0, gEnd); sg.addColorStop(0, 'rgba(0,0,0,.28)'); sg.addColorStop(1, 'rgba(0,0,0,.05)'); ctx.fillStyle = sg; ctx.fillRect(0, top + fieldH, w, gEnd - top - fieldH); }
  // 三列路：中间一条浅色割草带，列之间一道淡阴影；泳池世界中间一列是水
  const lw = w / lanes;
  for (let i = 0; i < lanes; i++) {
    const x = i * lw;
    if (world.water && i === 1) {
      ctx.fillStyle = 'rgba(79,182,230,.55)'; ctx.fillRect(x + lw * 0.08, top, lw * 0.84, fieldH);
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
      for (let y = top + 20; y < top + fieldH; y += 46) { ctx.beginPath(); ctx.moveTo(x + lw * 0.25, y); ctx.quadraticCurveTo(x + lw * 0.4, y - 5, x + lw * 0.5, y); ctx.quadraticCurveTo(x + lw * 0.6, y + 5, x + lw * 0.75, y); ctx.stroke(); }
    } else {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.04)'; ctx.fillRect(x + lw * 0.1, top, lw * 0.8, fieldH);
    }
    if (i) { ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(x - 1, top, 2, fieldH); }
  }
  if (night && !img) { ctx.fillStyle = 'rgba(10,20,60,.3)'; ctx.fillRect(0, top, w, fieldH); }
  // 家：最下面一排篱笆，中间一扇小门
  const hy = top + fieldH - houseH;
  if (house) { drawHouse(ctx, house, w, top + fieldH, houseH * 1.5); return; }
  ctx.fillStyle = night ? '#6d5a48' : '#c99a62'; ctx.fillRect(0, hy, w, houseH);
  ctx.fillStyle = night ? '#5a4838' : '#a87a45';
  for (let x = 4; x < w; x += Math.max(14, c * 0.22)) ctx.fillRect(x, hy - c * 0.12, Math.max(8, c * 0.12), houseH + c * 0.12);
  ctx.fillStyle = night ? '#4a3a2c' : '#8d5a33'; ctx.fillRect(0, hy + houseH * 0.25, w, Math.max(4, houseH * 0.14));
  const dw = Math.min(lw * 0.5, c * 0.7);
  ctx.fillStyle = night ? '#3e2716' : '#6d3b1a'; ctx.strokeStyle = '#2b2113'; ctx.lineWidth = 2.5;
  ctx.fillRect(w / 2 - dw / 2, hy - c * 0.1, dw, houseH + c * 0.1); ctx.strokeRect(w / 2 - dw / 2, hy - c * 0.1, dw, houseH + c * 0.1);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(w / 2 + dw * 0.28, hy + houseH * 0.45, Math.max(2.5, c * 0.04), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, hy - c * 0.12, w, 3);
  // 底下按钮区：以前涂一块泥土色，小程序里按钮矮，看着像篱笆下面空了一行（2026-12-09 去掉，草地铺到底，见上面）
}
export function fieldLayer(o) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(o.w * dpr)); cv.height = Math.max(1, Math.round(o.h * dpr));
  const cx = cv.getContext('2d');
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintField(cx, o);
  return cv;
}

// 做一张离屏画布当背景（窗口大小变了再重画）
export function yardLayer(o) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(o.w * dpr)); cv.height = Math.max(1, Math.round(o.h * dpr));
  const cx = cv.getContext('2d');
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintYard(cx, o);
  return cv;
}

// ---------- 粒子：击中的火花、倒下的烟、飘起来的伤害数字 ----------

// 画布特效（每日对战、冒险共用）：火花、烟、飘字，再加上震屏、飞向经验条的光点、扩散圈、全屏横幅
const FONTS = new Map();
const fontOf = (fs) => { let f = FONTS.get(fs); if (!f) { f = `900 ${fs}px "GG Kuaile", sans-serif`; FONTS.set(fs, f); } return f; };
export function makeParticles({ drop = false } = {}) { // drop：火花画成带尖尾巴的小水滴（每日对战，12-31），不写就是圆点
  const list = [];
  let shakeA = 0; let shakeT = 0; let shakeMs = 1;
  let ban = null; // { text, sub, color, life, max }
  return {
    list,
    // 震一下屏幕：a 是最大偏移（像素），ms 多久停下；画之前 ctx.translate(...fx.offset())
    shake(a, ms = 260) { a *= shakeK(); if (!a) return; if (a >= shakeA * (1 - shakeT / shakeMs)) { shakeA = a; shakeT = 0; shakeMs = ms; } },
    offset() {
      if (shakeT >= shakeMs || !shakeA) return [0, 0];
      const k = shakeA * (1 - shakeT / shakeMs);
      return [(Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k];
    },
    // 光点：从 (x, y) 弧线飞到 (tx, ty)，到了调 done（比如经验条涨一下）
    orb(x, y, tx, ty, color = '#b9f6ca', done = null, max = 650) {
      list.push({ kind: 'orb', x, y, sx: x, sy: y, tx, ty, vx: 0, vy: 0, life: -Math.random() * 120, max, color, done });
    },
    // 一圈往外扩的光环
    ring(x, y, r, color = '#fff', max = 420) { list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0, max, color, r }); },
    // 全屏横幅（Boss 来了、第几波）：画面暗一下，中间一条带子，大字从小弹大
    banner(text, sub = '', color = '#ffd23f', max = 1500) { ban = { text, sub, color, life: 0, max }; },
    // 火花：从 (x, y) 往四周炸开
    burst(x, y, color, n = 7, speed = 0.25) {
      // 12-13：同时最多约 160 个粒子（植物多、怪多时一帧要画几百个圆），满了就少炸几颗
      n = Math.min(n, 160 - list.length);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.5 + Math.random());
        list.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.1, life: 0, max: 380 + Math.random() * 200, color, r: 2 + Math.random() * 2.5 });
      }
    },
    // 烟：怪物倒下时冒出一团
    smoke(x, y, n = 6) {
      n = Math.min(n, 200 - list.length);
      for (let i = 0; i < n; i++) list.push({ kind: 'smoke', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 0.05, vy: -0.03 - Math.random() * 0.04, life: 0, max: 700 + Math.random() * 300, r: 8 + Math.random() * 10 });
    },
    // 飘起来的数字 / 文字
    text(x, y, text, color = '#fff', size = 1) {
      list.push({ kind: 'text', x, y, vx: (Math.random() - 0.5) * 0.03, vy: -0.06, life: 0, max: 750, text, color, size });
    },
    update(dt) {
      shakeT += dt;
      if (ban) { ban.life += dt; if (ban.life >= ban.max) ban = null; }
      for (const p of list) {
        p.life += dt;
        if (p.kind === 'orb') {
          const t = Math.max(0, Math.min(1, p.life / p.max)); const e = t * t * (3 - 2 * t);
          p.x = p.sx + (p.tx - p.sx) * e; p.y = p.sy + (p.ty - p.sy) * e - Math.sin(t * Math.PI) * 60;
          continue;
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'spark') p.vy += 0.0008 * dt;
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].life >= list[i].max) { const p = list[i]; list.splice(i, 1); if (p.done) p.done(); }
    },
    draw(ctx, c) {
      for (const p of list) {
        const t = p.life / p.max;
        if (p.kind === 'orb') {
          if (p.life < 0) continue;
          ctx.globalAlpha = 0.35; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - 1.2, p.y - 1.2, 1.8, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        if (p.kind === 'ring') {
          ctx.globalAlpha = Math.max(0, 1 - t); ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(2, 6 * (1 - t));
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.3 + 0.9 * t), 0, Math.PI * 2); ctx.stroke();
          continue;
        }
        if (p.kind === 'spark') {
          if (drop) { // 头圆尾尖，顺着飞的方向；越飞越小，不变透明
            const r = p.r * 0.78 * (1 - t * t); const v = Math.hypot(p.vx, p.vy) || 1; const ux = p.vx / v; const uy = p.vy / v; const L = r * (1.6 + Math.min(2.4, v * 9)); const an = Math.atan2(uy, ux);
            ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3; ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(p.x - ux * L, p.y - uy * L); ctx.arc(p.x, p.y, r, an - 1.9, an + 1.9); ctx.closePath(); ctx.fill();
          } else {
            ctx.globalAlpha = 1 - t; ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill();
          }
        } else if (p.kind === 'smoke') {
          ctx.globalAlpha = 0.45 * (1 - t); ctx.fillStyle = '#d7d2c8';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + t * 1.4), 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
          // 先从小弹到比原来大一点，再缩回去（打中的那一下更有劲）
          const fs = Math.round(c * 0.3 * p.size * (t < 0.1 ? 0.5 + t * 8 : t < 0.22 ? 1.3 - (t - 0.1) * 2.5 : 1));
          ctx.font = fontOf(fs); ctx.textAlign = 'center';
          ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs / 6); ctx.strokeStyle = 'rgba(40,20,0,.85)'; ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
        }
      }
      ctx.globalAlpha = 1;
    },
    // 横幅单独画（在所有东西最上面，不跟着震屏）：w、h 是画布的 CSS 尺寸
    drawBanner(ctx, w, h) {
      if (!ban) return;
      const t = ban.life / ban.max;
      const a = t < 0.12 ? t / 0.12 : t > 0.8 ? (1 - t) / 0.2 : 1;
      ctx.globalAlpha = 0.45 * a; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const bh = Math.min(140, h * 0.2); const y0 = h * 0.42 - bh / 2;
      ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#1b0f07'; ctx.fillRect(0, y0, w, bh);
      ctx.globalAlpha = a; ctx.fillStyle = ban.color; ctx.fillRect(0, y0, w, 3); ctx.fillRect(0, y0 + bh - 3, w, 3);
      const pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.55 : t < 0.25 ? 1.15 - ((t - 0.15) / 0.1) * 0.15 : 1;
      const fs = Math.round(Math.min(w / (ban.text.length + 1.5), bh * 0.42) * pop);
      ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ty = ban.sub ? y0 + bh * 0.42 : y0 + bh / 2;
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, fs / 7); ctx.strokeStyle = '#3e1f00'; ctx.strokeText(ban.text, w / 2, ty);
      ctx.fillStyle = ban.color; ctx.fillText(ban.text, w / 2, ty);
      if (ban.sub) { const fs2 = Math.round(bh * 0.17); ctx.font = `800 ${fs2}px sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(ban.sub, w / 2, y0 + bh * 0.78); }
      ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    },
  };
}

