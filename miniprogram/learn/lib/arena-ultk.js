// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 对战：每株植物自己的觉醒大招（2026-12-22 起，一株一份；这里是第一批 6 株，其余 48 株在 arena-ultk2.js）
// 每份：{ dur 一共多久, sum 什么时候跳「大招伤害」, start(u, foes) 开始, tick(u, ms) 每一步, ground(u) 画在怪脚下, draw(u, now) 画在最上面 }，时间都是毫秒
// 特效图 /sprites/awaken/ult_<植物>.webp 是黑底发光图，用 lighter 叠；没到之前先用现成的特效图拼
import { sfx } from '../../web/sound.js';
import { sprite } from '../../web/battle.js';
import { initUltKey2 } from './arena-ultk2.js';

const TAU = Math.PI * 2;
export function initUltKey(BF, H) {
  const { ctx, posAt, booms, zones, scorches, fx, zPos, stun, chill, softGlow } = { ...pick(BF), ...H };
  const { uh, live, stop, flash } = H; // uh：大招打一下（记进总伤害、不冒小数字）；live：场上的怪；stop：顿一下；flash：全屏闪一下（设置里能关）
  const U = () => BF.unit;
  const art = (k) => sprite(`/sprites/awaken/ult_${k}.webp`);
  const pic = (k) => sprite(`/sprites/awaken/${k}.webp`) || sprite(`/sprites/plants/${k}.webp`); // 觉醒立绘还没出的先用植物图
  const pathsOf = (foes) => { const s = new Set(foes.map((z) => z.pi || 0)); return s.size ? [...s] : [0]; };
  const lenP = (pi) => BF.paths[pi].len;
  const hitArea = (u, x, y, r, dmg, on) => { for (const z of live()) { const [zx, zy] = zPos(z); if (Math.hypot(zx - x, zy - y) <= r) { uh(u, z, dmg); if (!z.dead) on?.(z); } } };
  const freeze = (z, ms) => { if (z.cold) { chill(z, 0.3, ms, BF.clock); return; } stun(z, ms); z.frozeUntil = z.stunUntil; };
  const boom = (kind, x, y, r, dur, o = {}) => booms.push({ kind, x, y, r, t: 0, dur, ...o });
  const few = (n) => Math.max(1, Math.round(n * BF.fxK)); // 手机卡的时候少画一些碎片
  // 沿着路从 d0 到 d1 取点（按 step 一个）
  const along = (pi, d0, d1, step) => { const o = []; for (let d = d0; d > d1; d -= step) o.push(posAt(d, pi)); o.push(posAt(d1, pi)); return o; };
  const line = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  const img = (im, x, y, w, o = {}) => { if (!im) return; const h = o.h || w * (im.height / im.width); ctx.save(); ctx.translate(x, y); if (o.sy) ctx.scale(1, o.sy); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(o.fx, 1); if (o.add) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = o.a ?? 1; ctx.drawImage(im, -w / 2, o.foot ? -h : -h / 2, w, h); ctx.restore(); };
  // 四角暗、中间不动的一层色（盖一点气氛，不糊住怪）
  const veil = (rgb, a) => { if (a <= 0) return; ctx.save(); const g = ctx.createRadialGradient(BF.w / 2, BF.h / 2, Math.min(BF.w, BF.h) * 0.3, BF.w / 2, BF.h / 2, Math.max(BF.w, BF.h) * 0.62); g.addColorStop(0, `rgba(${rgb},${a * 0.25})`); g.addColorStop(1, `rgba(${rgb},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); };
  const inOut = (u, dur, a = 250, b = 350) => Math.max(0, Math.min(1, u.t / a, (dur - u.t) / b));

  return {
    ...initUltKey2(BF, H, { U, art, pathsOf, lenP, hitArea, freeze, boom, few, along, line, img, veil, inOut }), // 其余 48 株
    // ---- 冰霜豆 冰封万里：冰河从家门口沿着路一直冻到路头，路上的全冻住，后来的踩上去滑回去，最后冰一起碎 ----
    ice_pea: {
      dur: 3300, sum: 2350,
      start(u, foes) { u.pis = pathsOf(foes); u.hit = new Set(); u.slid = new Map(); u.cry = []; for (const pi of u.pis) { let k = 0; for (let d = lenP(pi) * 0.98; d > U() * 0.05; d -= U() * 0.085) { const [x, y] = posAt(d, pi); const [x2, y2] = posAt(Math.max(0, d - U() * 0.03), pi); const an = Math.atan2(y2 - y, x2 - x) + Math.PI / 2; const sd = k++ % 2 ? 1 : -1; u.cry.push({ pi, d, x: x + Math.cos(an) * sd * U() * 0.062, y: y + Math.sin(an) * sd * U() * 0.045, s: 0.065 + ((k * 37) % 10) * 0.005 }); } } u.cry.sort((a, b) => a.y - b.y); sfx.freeze?.(); },
      front: (u, pi) => lenP(pi) * (1 - Math.min(1, u.t / 1000)),
      tick(u) {
        for (const z of live()) {
          const pi = z.pi || 0; if (!u.pis.includes(pi)) continue;
          if (!u.hit.has(z) && u.t < 1100 && z.dist >= this.front(u, pi)) { u.hit.add(z); uh(u, z, u.dmg * 2.2); if (!z.dead) freeze(z, 2100 - Math.max(0, u.t)); const [x, y] = zPos(z); boom('fx_el_ice_hit', x, y - U() * 0.05, U() * 0.075, 360); fx.shake(2, 80); } else if (!u.hit.has(z) && u.t >= 1100 && u.t < 2900 && !z.fly && !z.boss && BF.clock - (u.slid.get(z) ?? -1e9) > 700) { u.slid.set(z, BF.clock); z.dist = Math.max(1, z.dist - U() * 0.1); chill(z, 0.5, 900, BF.clock); const [x, y] = zPos(z); fx.text(x, y - U() * 0.12, '滑倒!', '#b3e5fc', 0.5); }
        }
        if (u.t >= 2100 && !u.brk) { u.brk = true; stop(90); fx.shake(9, 420); sfx.freeze?.(); for (const z of u.hit) { if (z.dead) continue; const [x, y] = zPos(z); uh(u, z, u.dmg * 1.4); boom('fx_el_ice_hit', x, y - U() * 0.05, U() * 0.11, 420); fx.burst(x, y - U() * 0.05, '#e1f5fe', few(8), 0.4); } }
      },
      ground(u) {
        const melt = u.t > 2300 ? Math.max(0, 1 - (u.t - 2300) / 900) : 1; const im = art('ice_pea');
        for (const pi of u.pis) {
          const pts = along(pi, lenP(pi), this.front(u, pi), U() * 0.05); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(pts);
          for (const [w, c, a] of [[0.17, '#0b6aa8', 0.45], [0.145, '#5cc3f2', 0.8], [0.1, '#b6ecff', 0.75], [0.045, '#ffffff', 0.55]]) { ctx.lineWidth = U() * w; ctx.strokeStyle = c; ctx.globalAlpha = a * melt; ctx.stroke(); }
          ctx.restore();
          if (im) for (let k = 0; k + 6 < pts.length; k += 6) { const [x1, y1] = pts[k]; const [x2, y2] = pts[k + 6]; if (Math.abs(y2 - y1) > Math.abs(x2 - x1) * 0.35) continue; img(im, (x1 + x2) / 2, (y1 + y2) / 2 - U() * 0.03, U() * 0.36, { rot: (k / 6) % 2 ? 0.47 : -0.47, fx: (k / 6) % 2 ? 1 : -1, a: melt }); }
        }
        this.spikes(u);
      },
      spikes(u) {
        const sp = sprite('fx_crystal_spike');
        for (const c of u.cry) { const f = this.front(u, c.pi); if (c.d < f || !sp) continue; const born = (1 - c.d / lenP(c.pi)) * 1000; const g = Math.min(1, (u.t - born) / 140); const out = u.t > 2100 ? Math.max(0, 1 - (u.t - 2100) / 320) : 1; if (g <= 0 || out <= 0) continue; const h = U() * c.s * 1.5 * g * (0.6 + 0.4 * out); img(sp, c.x, c.y + U() * 0.015, h * (sp.width / sp.height), { h, foot: true, a: out }); }
      },
      draw(u) {
        veil('190,232,255', 0.5 * inOut(u, this.dur));
        if (u.t < 1050) for (const pi of u.pis) { const [x, y] = posAt(this.front(u, pi), pi); softGlow(x, y - U() * 0.03, U() * 0.2, '170,230,255', 0.9); img(sprite('fx_frost'), x, y - U() * 0.03, U() * 0.26, { rot: u.t / 160, a: 0.9 }); }
      },
    },
    // ---- 火龙 龙息滔天：一条火龙从家门口沿着路游到路头，身体经过的都着火，地上留一路火 ----
    dragon_fire: {
      dur: 3000, sum: 2100, body: 0.85,
      start(u, foes) { u.pis = pathsOf(foes); u.hit = new Set(); u.fire = {}; sfx.fire?.(); fx.shake(6, 500); },
      head(u, pi) { return lenP(pi) - (lenP(pi) + U() * this.body) * Math.min(1, u.t / 1800); },
      tick(u) {
        for (const pi of u.pis) {
          const hd = this.head(u, pi);
          for (const z of live()) if ((z.pi || 0) === pi && !u.hit.has(z) && z.dist >= hd) { u.hit.add(z); uh(u, z, u.dmg * 3.6); const [x, y] = zPos(z); if (!z.dead) { z.dot = { dps: u.dmg * 0.55, until: BF.clock + 3000, p: u.p, fire: true }; } boom('fx_el_fire_hit', x, y - U() * 0.05, U() * 0.09, 380); fx.shake(3, 120); if (!u.st) { u.st = true; stop(70); } }
          const n = Math.floor((lenP(pi) - Math.max(0, hd)) / (U() * 0.2));
          while ((u.fire[pi] || 0) < n) { u.fire[pi] = (u.fire[pi] || 0) + 1; const [x, y] = posAt(lenP(pi) - u.fire[pi] * U() * 0.2, pi); zones.push({ kind: 'fire', x, y: y + U() * 0.02, r: U() * 0.08, t: 0, dur: 2200, p: u.p, tick: 0, dps: u.dmg * 0.25 }); }
        }
      },
      ground(u) { const a = inOut(u, this.dur, 200, 700); for (const pi of u.pis) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(along(pi, lenP(pi), Math.max(0, this.head(u, pi)), U() * 0.05)); for (const [w, c, k] of [[0.15, '#5d1a00', 0.4], [0.1, '#ff6a00', 0.35], [0.04, '#ffd54f', 0.35]]) { ctx.lineWidth = U() * w; ctx.strokeStyle = c; ctx.globalAlpha = a * k; ctx.stroke(); } ctx.restore(); } },
      draw(u, now) {
        veil('255,110,30', 0.42 * inOut(u, this.dur)); const L = U() * this.body; const im = art('dragon_fire'); const fi = sprite('fx_fire'); const face = pic('dragon_fire');
        for (const pi of u.pis) {
          const hd = this.head(u, pi); const N = im ? 18 : few(16); const at = (k) => { const d = hd + (k / N) * L; if (d > lenP(pi) || d < 0) return null; const [x, y] = posAt(d, pi); const [x2, y2] = posAt(Math.max(0, d - U() * 0.02), pi); const an = Math.atan2(y2 - y, x2 - x); const wv = Math.sin(now / 130 + k * 0.7) * U() * 0.022; return [x - Math.sin(an) * wv, y + Math.cos(an) * wv - U() * 0.06, an]; };
          for (let k = N; k >= 0; k--) { // 尾巴先画，头最后画
            const q = at(k); if (!q) continue; const fat = Math.sin(Math.min(1, (1 - k / N) * 1.15 + 0.12) * Math.PI * 0.5);
            softGlow(q[0], q[1], U() * 0.13 * fat, '255,130,30', 0.55);
            if (im) { const sw = im.width / N; const h = L * (im.height / im.width) * 1.25; ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(q[2]); if (Math.cos(q[2]) < 0) ctx.scale(1, -1); ctx.drawImage(im, Math.max(0, im.width - (k + 1) * sw), 0, sw, im.height, -L / N * 0.55, -h / 2, L / N * 1.15, h); ctx.restore(); } else { softGlow(q[0], q[1], U() * 0.07 * fat, '255,225,130', 0.9); img(fi, q[0], q[1] - U() * 0.01, U() * (0.08 + 0.1 * fat), { rot: Math.sin(now / 90 + k * 1.3) * 0.35, add: true, a: 0.85 }); }
          }
          const h0 = at(0); if (h0 && !im) img(face, h0[0], h0[1] - U() * 0.03, U() * 0.27, { fx: Math.cos(h0[2]) > 0 ? -1 : 1 });
        }
      },
    },
    // ---- 玉米炮台 黄油黏住你：16 颗玉米火箭砸下来，最后一大块黄油把最强的那只粘住 3 秒 ----
    corn: {
      dur: 5000, sum: 2150,
      start(u) { u.rk = []; u.n = 0; },
      tick(u) {
        while (u.n < 16 && u.t >= u.n * 75) { const f = live(); const z = f[Math.floor(Math.random() * f.length)]; const [x, y] = z ? zPos(z) : [u.x, u.y]; u.rk.push({ t0: u.t, x: x + (Math.random() - 0.5) * U() * 0.08, y: y + (Math.random() - 0.5) * U() * 0.05, z }); u.n++; if (u.n % 3 === 1) sfx.shoot?.(); }
        for (const r of u.rk) if (!r.hit) { if (r.z && !r.z.dead && u.t - r.t0 < 260) { const [x, y] = zPos(r.z); r.x += (x - r.x) * 0.2; r.y += (y - r.y) * 0.2; } if (u.t - r.t0 >= 420) { r.hit = true; hitArea(u, r.x, r.y, U() * 0.11, u.dmg * 0.75); boom('fx_explosion', r.x, r.y - U() * 0.02, U() * 0.12, 360); boom('fx_popcorn_burst', r.x, r.y - U() * 0.05, U() * 0.1, 460); scorches.push({ x: r.x, y: r.y + U() * 0.01, r: U() * 0.05, t: 0, dur: 1600 }); fx.shake(3, 100); sfx.pop?.(); } }
        if (u.t >= 1450 && !u.big) { const z = live().sort((a, b) => !!b.boss - !!a.boss || b.hp - a.hp)[0]; u.big = { z, x: z ? zPos(z)[0] : u.x, y: z ? zPos(z)[1] : u.y }; }
        if (u.big) { const b = u.big; if (b.z && !b.z.dead) [b.x, b.y] = zPos(b.z); if (u.t >= 1900 && !b.hit) { b.hit = true; stop(100); fx.shake(9, 380); sfx.boom?.(); hitArea(u, b.x, b.y, U() * 0.13, u.dmg * 1.2, (z) => chill(z, 0.5, 2500, BF.clock)); if (b.z && !b.z.dead) { uh(u, b.z, u.dmg * 3.5); stun(b.z, 3000); } boom('fx_shockwave', b.x, b.y + U() * 0.01, U() * 0.2, 460); fx.burst(b.x, b.y - U() * 0.05, '#ffe082', few(16), 0.5); } }
      },
      butter(x, y, s, sq, a = 1) { // 一块黄油：正式图 ult_butter 到之前先画圆角方块，上亮下暗加一道反光
        const im = art('butter'); if (im) { ctx.save(); ctx.translate(x, y); ctx.scale(2 - sq, sq); img(im, 0, 0, s * 1.25, { a }); ctx.restore(); return; }
        ctx.save(); ctx.translate(x, y); ctx.scale(2 - sq, sq); ctx.globalAlpha = a; const w = s; const h = s * 0.72; const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ffd84d'); g.addColorStop(1, '#f0a81c'); ctx.fillStyle = g; ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = Math.max(2, s * 0.05);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, s * 0.2); else ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-w * 0.2, -h * 0.24, w * 0.16, h * 0.09, -0.3, 0, TAU); ctx.fill(); ctx.restore();
      },
      draw(u) {
        const rs = art('corn_s2'); const ri = rs || sprite('fx_mini_rocket'); veil('255,170,40', 0.38 * inOut(u, 2300));
        for (const r of u.rk) { const k = (u.t - r.t0) / 420; if (k >= 1) continue; const x = r.x + U() * 0.22 * (1 - k); const y = r.y - U() * 0.8 * (1 - k); softGlow(x + U() * 0.03, y - U() * 0.08, U() * 0.06, '255,170,40', 0.8); if (rs) img(rs, x, y, U() * 0.2, { fx: -1, rot: -0.48 }); else img(ri, x, y, U() * 0.22, { rot: Math.atan2(0.8, -0.22) }); }
        if (!u.big) return; const b = u.big; const k = (u.t - 1450) / 450;
        if (k < 1) { const y = b.y - U() * 0.9 * (1 - k * k); ctx.save(); ctx.globalAlpha = 0.3 + 0.3 * k; ctx.fillStyle = '#5d3a00'; ctx.beginPath(); ctx.ellipse(b.x, b.y + U() * 0.02, U() * 0.11 * k, U() * 0.045 * k, 0, 0, TAU); ctx.fill(); ctx.restore(); const im = art('corn'); if (im) { const S = U() * 0.62; const q = U() * 0.9 * (1 - k * k); softGlow(b.x - q * 0.75 - S * 0.3, b.y - q - S * 0.35, S * 0.5, '255,150,40', 0.7); img(im, b.x - q * 0.75 - S * 0.33, b.y - q - S * 0.4, S); } else this.butter(b.x, y - U() * 0.05, U() * 0.34, 1); } else if (b.z && !b.z.dead && BF.clock < (b.z.stunUntil || 0)) { const sq = 1 - 0.3 * Math.exp(-(u.t - 1900) / 110) * Math.cos((u.t - 1900) / 45); this.butter(b.x, b.y - U() * 0.17 * (b.z.boss ? 1.35 : 1), U() * 0.2, sq, 0.96); }
      },
    },
    // ---- 大法师菇 大法师之怒：大法阵盖住半个场，12 根冰棱按钟点一根根落下，最后整个法阵炸开 ----
    archmage: {
      dur: 3300, sum: 2350, get R() { return Math.min(0.85, (BF.w * 0.46) / BF.unit); },
      start(u) { const R = U() * this.R; u.y = Math.max(R * 0.6, Math.min(BF.h - R * 0.6, u.y)); u.x = BF.w / 2 + Math.max(-R * 0.12, Math.min(R * 0.12, u.x - BF.w / 2)); u.n = 0; u.ic = []; },
      tick(u) {
        while (u.n < 12 && u.t >= 400 + u.n * 95) { const an = -Math.PI / 2 + (u.n / 12) * TAU; const rr = U() * this.R * (u.n % 2 ? 0.45 : 0.78); let x = u.x + Math.cos(an) * rr; let y = u.y + Math.sin(an) * rr * 0.62; const z = live().filter((o) => Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) < U() * 0.24)[0]; if (z) [x, y] = zPos(z); u.ic.push({ t0: u.t, x, y }); u.n++; } // 落点附近有怪就砸它
        for (const c of u.ic) if (!c.hit && u.t - c.t0 >= 230) { c.hit = true; hitArea(u, c.x, c.y, U() * 0.1, u.dmg * 1.0, (z) => chill(z, 0.45, 1600, BF.clock)); boom('fx_el_ice_hit', c.x, c.y - U() * 0.03, U() * 0.08, 320); fx.shake(2.5, 80); sfx.pop?.(); }
        if (u.t >= 1980 && !u.big) { u.big = true; stop(110); fx.shake(12, 520); sfx.boom?.(); flash('190,225,255', 0.55); for (const z of live()) { const [x, y] = zPos(z); if (Math.hypot(x - u.x, (y - u.y) / 0.72) > U() * this.R * 1.1) continue; uh(u, z, u.dmg * 2.2); if (!z.dead) freeze(z, 1200); } boom('fx_shockwave', u.x, u.y, U() * this.R * 1.2, 620); for (let k = 0; k < few(10); k++) { const an = Math.random() * TAU; const r = Math.random() * U() * this.R * 0.8; boom('fx_el_ice_hit', u.x + Math.cos(an) * r, u.y + Math.sin(an) * r * 0.62, U() * 0.08, 480); } }
      },
      ground(u) {
        const g = Math.min(1, u.t / 350); const out = u.t > 1980 ? Math.max(0, 1 - (u.t - 1980) / 420) : 1; if (out <= 0) return; const S = U() * this.R * 2.1 * (0.4 + 0.6 * g) * (u.t > 1980 ? 1 + 0.25 * (1 - out) : 1); const c = art('archmage') || sprite('fx_mf_rune') || sprite('fx_aw_rune');
        ctx.save(); ctx.translate(u.x, u.y); ctx.scale(1, 0.62); ctx.globalAlpha = 0.35 * g * out; ctx.fillStyle = '#101d5c'; ctx.beginPath(); ctx.arc(0, 0, S / 2, 0, TAU); ctx.fill();
        if (c) { ctx.globalCompositeOperation = 'lighter'; ctx.rotate(u.t / 2600); ctx.globalAlpha = 0.95 * g * out; ctx.drawImage(c, -S / 2, -S / 2, S, S); ctx.rotate(-u.t / 1200); ctx.globalAlpha = 0.45 * g * out; ctx.drawImage(c, -S * 0.29, -S * 0.29, S * 0.58, S * 0.58); }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.9 * out; ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = Math.max(2, U() * 0.008);
        for (let k = 0; k < 12; k++) { const an = -Math.PI / 2 + (k / 12) * TAU + u.t / 1200 - u.t / 2600; const on = u.n > k; ctx.globalAlpha = (on ? 1 : 0.35) * out * g; ctx.beginPath(); ctx.arc(Math.cos(an) * S * 0.46, Math.sin(an) * S * 0.46, U() * (on ? 0.016 : 0.01), 0, TAU); ctx.fillStyle = on ? '#fff3b0' : '#bfe6ff'; ctx.fill(); }
        ctx.restore();
      },
      draw(u) { veil('60,70,170', 0.45 * inOut(u, this.dur, 300, 900)); const ii = sprite('fx_icicle') || sprite('fx_crystal_spike'); for (const c of u.ic) { const k = (u.t - c.t0) / 230; if (k < 1) { const y = c.y - U() * 0.75 * (1 - k); softGlow(c.x, y, U() * 0.07, '140,215,255', 0.8); img(ii, c.x, y - U() * 0.05, U() * 0.11); } else if (u.t < 1980) img(sprite('fx_crystal_spike'), c.x, c.y + U() * 0.02, U() * 0.075, { foot: true }); } },
    },
    // ---- 太阳神花 神光普照：小太阳从下面升到天上，夜里也变成白天，一直晒 4 秒 ----
    sun_god: {
      dur: 5000, sum: 4000,
      start(u) { u.n = 0; sfx.sun?.(); },
      pos: (u) => { const k = Math.min(1, u.t / 550); const e = 1 - (1 - k) * (1 - k); return [BF.w * 0.5, BF.h * (0.75 - 0.55 * e)]; },
      tick(u) { while (u.n < 13 && u.t >= 550 + u.n * 270) { u.n++; for (const z of live()) { uh(u, z, u.dmg * 0.3); if (z.dead) continue; z.markUntil = BF.clock + 1500; z.markK = Math.max(z.markK || 0, 0.15); if (u.n % 3 === 1) { const [x, y] = zPos(z); boom('fx_sun_hit', x, y - U() * 0.05, U() * 0.06, 320); } } if (u.n === 1) { stop(70); fx.shake(5, 300); flash('255,240,190', 0.5); } } },
      draw(u, now) {
        const a = inOut(u, this.dur, 500, 600); const [x, y] = this.pos(u); const S = U() * 0.34;
        ctx.save(); ctx.globalAlpha = (BF.night ? 0.34 : 0.2) * a; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = BF.night ? '#d9a441' : '#e09a2a'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore();
        if (u.t > 550) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const z of live().slice(0, 14)) { const [zx, zy] = zPos(z); const w = U() * 0.045; const g = ctx.createLinearGradient(x, y, zx, zy); g.addColorStop(0, 'rgba(255,230,140,.75)'); g.addColorStop(1, 'rgba(255,200,80,.12)'); ctx.globalAlpha = a * (0.55 + 0.2 * Math.sin(now / 110 + zx)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 0.3, y); ctx.lineTo(x + w * 0.3, y); ctx.lineTo(zx + w, zy); ctx.lineTo(zx - w, zy); ctx.fill(); softGlow(zx, zy - U() * 0.03, U() * 0.07, '255,210,90', 0.5 * a); } ctx.restore(); }
        softGlow(x, y, S * 1.5, '255,200,70', 0.9 * a); const im = art('sun_god');
        if (im) img(im, x, y, S * 1.5, { rot: u.t / 2400, a }); else { img(sprite('skill_sun_rays'), x, y, S * 1.6, { rot: u.t / 1500, a }); img(sprite('skill_sun_core'), x, y, S, { a }); }
      },
    },
    // ---- 雷光凤凰 雷凤降世：乌云压场，雷凤凰从云里 5 次俯冲，每次走不同的线 ----
    thunder_phoenix: {
      dur: 3400, sum: 2500,
      start(u) { u.dv = []; u.n = 0; },
      tick(u) {
        while (u.n < 5 && u.t >= 400 + u.n * 390) { const f = live(); const z = f[(u.n * 7) % Math.max(1, f.length)]; const [tx, ty] = z ? zPos(z) : [u.x, u.y]; const an = [1.15, 1.98, 0.7, 2.45, 1.57][u.n]; const ux = Math.cos(an); const uy = Math.sin(an); const k = (ty + U() * 0.1) / uy; u.dv.push({ t0: u.t, x: tx - ux * k, y: ty - uy * k, ux, uy, L: k + U() * 0.42, hit: new Set(), ty }); u.n++; sfx.thunder?.(); }
        for (const d of u.dv) { const k = Math.min(1, (u.t - d.t0) / 420); const L = d.L * k; for (const z of live()) { if (d.hit.has(z)) continue; const [zx, zy] = zPos(z); const q = (zx - d.x) * d.ux + (zy - d.y) * d.uy; if (q > L || Math.abs((zx - d.x) * d.uy - (zy - d.y) * d.ux) > U() * 0.17) continue; d.hit.add(z); uh(u, z, u.dmg * 1.6); if (!z.dead) stun(z, 350); z.jolt = BF.clock; boom('fx_el_electric_hit', zx, zy - U() * 0.05, U() * 0.08, 340, { add: true }); scorches.push({ x: zx, y: zy + U() * 0.01, r: U() * 0.05, t: 0, dur: 1800 }); if (!d.st) { d.st = true; stop(u.n === 5 ? 90 : 45); fx.shake(5, 160); } } }
      },
      draw(u, now) {
        const a = inOut(u, this.dur, 350, 700); ctx.save(); ctx.globalAlpha = 0.42 * a; ctx.fillStyle = '#141a3a'; ctx.fillRect(0, 0, BF.w, BF.h); ctx.restore(); const cl = sprite('fx_ltn_cloud');
        for (let k = 0; k < 6; k++) img(cl, BF.w * ((k + 0.3) / 5.4) + Math.sin(now / 700 + k) * U() * 0.02, U() * (0.06 + 0.05 * (k % 2)) - (1 - a) * U() * 0.25, U() * 0.46, { a: 0.95 * a });
        const im = art('thunder_phoenix'); const bird = im || pic('thunder_phoenix');
        for (const d of u.dv) {
          const e = u.t - d.t0; if (e > 700) continue; const k = Math.min(1, e / 420); const hx = d.x + d.ux * d.L * k; const hy = d.y + d.uy * d.L * k; const fade = e < 420 ? 1 : 1 - (e - 420) / 280;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; // 身后三道折线电光
          for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(d.x, d.y); const n = 9; for (let i = 1; i <= n; i++) { const q = d.L * k * (i / n); const s = i === n ? 0 : (((i * 53 + j * 31 + Math.floor(u.t / 60) * 17) % 11) / 11 - 0.5) * U() * 0.07 + j * U() * 0.03; ctx.lineTo(d.x + d.ux * q - d.uy * s, d.y + d.uy * q + d.ux * s); } ctx.globalAlpha = 0.35 * fade; ctx.strokeStyle = '#ffc928'; ctx.lineWidth = U() * 0.026; ctx.stroke(); ctx.globalAlpha = 0.95 * fade; ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = U() * 0.007; ctx.stroke(); } ctx.restore();
          { if (fade < 1) ctx.globalAlpha = fade; softGlow(hx, hy, U() * 0.26, '255,220,80', 0.8 * fade); const right = d.ux > 0; const an = Math.atan2(d.uy, d.ux); if (im) { const S = U() * 0.62; img(im, hx - d.ux * S * 0.45, hy - d.uy * S * 0.45, S, { fx: right ? -1 : 1, rot: right ? an - Math.PI / 4 : an - Math.PI * 0.75, a: fade }); } else img(bird, hx, hy, U() * (im ? 0.6 : 0.46), { fx: right ? -1 : 1, rot: right ? 0.5 : -0.5, add: !!im, a: fade }); }
        }
      },
    },
  };
}
// BF 里不变的东西一次取好（会变的 clock / unit / w / h 都写 BF.xxx）
function pick(BF) { const { ctx, posAt, booms, zones, scorches, fx, zPos, stun, chill } = BF; return { ctx, posAt, booms, zones, scorches, fx, zPos, stun, chill }; }
