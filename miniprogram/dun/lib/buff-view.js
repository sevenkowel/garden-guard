// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客「狂暴双刀」、枪手「强化弹药」开着时的样子（2027-01-01，主人：「不要外面有一群光圈火」）：身上什么都不罩，全长在手里的武器上
//   剑客：两把刀一路散开细长的血丝；左手那把从手里长出来，时间到了碎成片
//   枪手：弹药亮着从枪身里一颗一颗往枪口走，枪管靠枪口那头烧热，越打越亮；时间到了慢慢凉下来，枪口冒一缕烟
//   枪身里走的东西跟着枪变：左轮、步枪是长条的子弹，手炮是大一圈的圆炮弹；弩没有枪管，光从中间沿两条弓臂流到尖上，箭槽里的亮点往箭头走
//   最后 3 秒一点点变弱，不再整个一闪一闪。格斗家的火在 fist3-view.js
//   位置问骨架要（零件串里叫 blade 的那几块，一只手一把），哪把武器都认；rig.js 的 drawList 画到武器时叫 list.buff
import { ART, bake, cvs } from './rig.js';
const { min, max, sin, cos, hypot, atan2, random, PI, floor } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const eo = (u) => 1 - (1 - cl(u)) ** 3;
export const BF = { grow: 0.32, weak: 3, wisp: 20, max: 20 }; // 几秒长出来；最后几秒变弱；一秒几根血丝、同时最多几根
const SIZE = (id) => (/cannon/.test(id) ? [1.75, 0.42, 2] : /rifle/.test(id) ? [1.2, 1.15, 3] : /bow/.test(id) ? [1, 1, 3] : [1, 1, 3]); // 亮点多粗、多长、同时几颗
const RED = [['#4a0510', '#c8102a', '#ff6a78'], ['#5c0612', '#e01a34', '#ff97a0'], ['#3a040c', '#a80c22', '#e8364c']];
export function makeBuffView({ c, sx, sy, bit, calm = () => false }) {
  let W = []; let lv = 0; let on = 0; let was = false; let heat = 0; let shot = 0; let T = 0; let run = 0; let cls = ''; let who = null; let head = null; let need = 0; let last = []; let slow = 0; const pics = new Map(); const drop = (e) => { for (const i of [e.cv, e.lit]) if (i) i.width = i.height = 1; };
  // 一把武器的握把、尖，相对脚下（画面单位，往下是正）
  const ends = (rig, wp, F) => rig.list.filter((l) => l[0] === 'blade').map(([, m, dark]) => { const q = wp ? wp.q : ART.FIG[F].blade; const X = q[6] - q[4]; const Y = q[7] - q[5]; return { dark: dark ? 1 : 0, g: [m[4], m[5]], t: [m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]] }; }).slice(0, 2);
  const wisp = (h, e, u, o = {}) => { if (W.length >= BF.max) return; const x = e.g[0] + (e.t[0] - e.g[0]) * u; const y = e.g[1] + (e.t[1] - e.g[1]) * u; const H = head; if (H && !o.gr && hypot(x - h.face * 14 - H[0], y - 10 - H[1]) < 30) return; /* 脸边上不出 */ W.push({ x: h.x + x, y: h.y, z: h.z - y, vx: -h.face * (16 + random() * 34), vz: 22 + random() * 34, t: 0, d: 0.3 + random() * 0.26, l: 10 + random() * 9, w: 1.7 + random() * 1.5, b: (random() - 0.5) * 9, c: RED[floor(random() * 3)], ...o }); };
  const shell = (h, e, v = 1) => bit('rock', h.x + e.g[0] + (e.t[0] - e.g[0]) * 0.3, h.y, h.z - e.g[1] + 4, -h.face * (40 + random() * 90) * v, (150 + random() * 110) * v, 0.5, 2.8, random() < 0.5 ? '#ffcf5a' : '#d99a2e', 900);
  const B = {
    // d 游戏里过了几秒（顿帧是 0），dt 真的过了几秒；whole：这会儿人是整张画的姿势，零件不在画面上；heavy：手里端着别的重家伙
    step(d, dt, h, rig, F, wp, { whole = false, heavy = false, fire = false } = {}) {
      if (who !== h) { who = h; W = []; lv = heat = on = 0; was = false; last = []; } cls = F; if (F !== 'sword' && F !== 'gun') return; T += dt; slow += ((dt > 1 / 34 ? 1 : 0) - slow) * min(1, dt * 2);
      const act = h.rage > 0 || (F === 'sword' && h.act === 's7' && h.t > 240); const E = whole || heavy ? [] : ends(rig, wp, F); head = rig.J().head || null;
      if (act) { on += d; lv = eo(on / BF.grow) * (h.rage > 0 && h.rage < BF.weak ? 0.38 + 0.62 * (h.rage / BF.weak) : 1); } else { on = 0; lv = max(0, lv - d * 2.6); }
      if (act && !was && F === 'gun') for (const e of E) for (let i = 0; i < 4; i++) shell(h, e, 1.15); // 换上新弹药：旧的弹壳一起蹦出来
      if (!act && was) { if (F === 'sword') { const e = last.find((q) => q.dark) || last[0]; if (e) for (let i = 0; i < 15; i++) wisp(h, e, 0.08 + (i / 14) * 0.9, { vx: (random() - 0.5) * 130, vz: 20 + random() * 110, d: 0.3 + random() * 0.24, l: 9 + random() * 11, w: 2.4 + random() * 1.8, gr: 420 }); } else for (const e of last) for (let i = 0; i < 4; i++) bit('dot', h.x + e.t[0], h.y, h.z - e.t[1] + i * 3, -h.face * 8 + (random() - 0.5) * 14, 26 + i * 12, 0.5 + i * 0.09, 2.6 + i * 0.5, 'rgba(206,198,190,.42)', -18); }
      was = act; if (E.length) last = E; shot = fire ? 0.16 : max(0, shot - d); /* 两枪中间那一会儿也算在打 */ heat += ((shot ? 1 : 0) - heat) * min(1, d * (shot ? 7 : 1.8)); run += d * (1.15 + heat * 1.9);
      if (F === 'sword') {
        if (act && d > 0 && E.length) { need += d * BF.wisp * lv * (h.act ? 0.45 : 1) /* 出招时少一点，让刀光看得清 */ * (calm() || slow > 0.6 ? 0.5 : 1); while (need > 1) { need -= 1; const e = E[E.length > 1 && random() < 0.62 ? E.findIndex((q) => q.dark) : 0] || E[0]; wisp(h, e, 0.22 + 0.78 * Math.sqrt(random())); } }
      }
      for (const w of W) { w.t += d; w.x += w.vx * d; w.z += w.vz * d; w.vx *= 1 - min(1, d * 2.2); if (w.gr) w.vz -= w.gr * d; } W = W.filter((w) => w.t < w.d);
    },
    // 人身前：刀上散开的血丝，一根一根两头尖、中间弯
    over() {
      for (const w of W) { const u = w.t / w.d; const a = cl(u * 7) * cl((1 - u) * 1.9); const an = atan2(-w.vz, w.vx); const L = w.l * (0.55 + 0.45 * eo(u * 1.6)); const X = sx(w.x); const Y = sy(w.y, w.z); c.save(); c.translate(X, Y); c.rotate(an); for (const [k, col, al] of [[1.9, w.c[0], 0.5], [1, w.c[1], 0.92], [0.34, w.c[2], 0.9]]) { const t = w.w * k * (1 - u * 0.45); const q = L * (0.62 + k * 0.2); c.globalAlpha = a * al; c.fillStyle = col; c.beginPath(); c.moveTo(-q * 0.62, 0); c.quadraticCurveTo(0, w.b - t, q * 0.38, 0); c.quadraticCurveTo(0, w.b + t, -q * 0.62, 0); c.fill(); } c.restore(); } c.globalAlpha = 1;
    },
    // drawList 画到武器时叫：左手气刃只露长出来的那一截；枪画完以后在枪身上加热光、走着的子弹
    hook: {
      cut(g, q) { const u = cl(on / BF.grow); if (was && u < 1) { const L = hypot(q[6] - q[4], q[7] - q[5]); g.rotate(atan2(q[7] - q[5], q[6] - q[4])); g.beginPath(); g.rect(-L * 0.5, -L, L * (0.5 + eo(u) * 1.04), L * 2); g.clip(); g.rotate(-atan2(q[7] - q[5], q[6] - q[4])); } },
      over(g, q, m, x, y, im, id, z, k) {
        if (cls !== 'gun' || lv < 0.03) return; const X = q[6] - q[4]; const Y = q[7] - q[5]; const L = hypot(X, Y); const P = hot(im, id, q, z); g.save(); g.transform(m[0], m[1], m[2], m[3], x + m[4], y + m[5]);
        const a0 = g.globalAlpha; const beat = 0.5 + 0.5 * sin(T * 5.2); if (P) { g.globalAlpha = a0 * lv * (0.46 + 0.1 * beat + 0.44 * heat); g.drawImage(P.cv, 0, 0, P.cv.width, P.cv.height, -q[4], -q[5], q[2], q[3]); }
        const bow = /bow/.test(id); if (bow && P) { /* 弓臂：一道光从中间往上下两头流，隔一会儿一道 */ const f = P.cv.height / q[3]; const half = max(q[5], q[3] - q[5]); for (const o of [0, 0.5]) { const u = (run * 0.62 + o) % 1; const e = cl(u * 6) * cl((1 - u) * 4); for (let i = 0; i < 5; i++) { const bw = 9; const r = u * half - i * bw; if (r < 0) break; g.globalAlpha = a0 * lv * e * (1 - i / 5) * 0.95; for (const dr of [-1, 1]) { const y0 = q[5] + dr * r - (dr < 0 ? bw : 0); const a = max(0, y0); const b = min(q[3], y0 + bw); if (b > a) g.drawImage(P.lit, 0, a * f, P.cv.width, (b - a) * f, -q[4], a - q[5], q[2], b - a); } } } }
        g.rotate(atan2(Y, X)); g.lineCap = 'round'; const s = 1 / k; const [fat, lon, num] = SIZE(id); const grow = eo(on / BF.grow); for (let i = 0; i < num; i++) { const u = (run + i / num) % 1; const p = L * (0.04 + 0.92 * u); const e = cl(u * 5) * cl((1 - u) * 6) * (was ? cl((grow * 1.1 - u) * 8) : 1); if (e < 0.02) continue; const l = (4.2 + 2.6 * u) * s * lon; for (const [w, col, al] of [[5.6, '#ff8a1e', 0.42], [3.2, '#ffc64a', 0.9], [1.3, '#fffbe6', 1]]) { g.globalAlpha = a0 * lv * e * al; g.strokeStyle = col; g.lineWidth = w * s * fat; g.beginPath(); g.moveTo(p - l, 0); g.lineTo(p, 0); g.stroke(); } }
        const r = (6.5 + 1.4 * beat + 4.5 * heat) * s * (1 + (fat - 1) * 0.7); const G = g.createRadialGradient(L, 0, 0, L, 0, r); G.addColorStop(0, 'rgba(255,246,208,.95)'); G.addColorStop(0.35, 'rgba(255,190,70,.62)'); G.addColorStop(1, 'rgba(255,130,30,0)'); g.globalAlpha = a0 * lv; g.fillStyle = G; g.beginPath(); g.arc(L, 0, r, 0, 7); g.fill(); g.restore(); g.globalAlpha = a0;
      },
    },
    // 画人之前叫：这一帧的零件串上挂好（没开的时候不挂）
    wear(list, heavy) { list.buff = lv > 0.02 && !heavy && (cls === 'sword' || cls === 'gun') ? B.hook : null; },
    reset() { who = null; pics.forEach(drop); pics.clear(); },
    get now() { return { lv, n: W.length, heat }; },
  };
  // 枪身烧热的那一层：照枪自己的外形，握把那头没有，越靠枪口越亮。一把存一份，最多留 3 份
  const hot = (im, id, q, z) => { const N = bake(im, id, z, 'n'); if (!N) return null; const key = `${id}|${q[0]}|${q[1]}|${N.z}`; let e = pics.get(key); if (e) return e; if (pics.size > 2) { const k0 = pics.keys().next().value; const o = pics.get(k0); drop(o); pics.delete(k0); } const zz = N.z; const [cv, g] = cvs(q[2] * zz, q[3] * zz); g.drawImage(N.cv, q[0] * zz, q[1] * zz, q[2] * zz, q[3] * zz, 0, 0, q[2] * zz, q[3] * zz); g.globalCompositeOperation = 'source-atop'; const G = g.createLinearGradient(q[4] * zz, q[5] * zz, q[6] * zz, q[7] * zz); G.addColorStop(0, 'rgba(255,120,20,0)'); G.addColorStop(0.25, 'rgba(255,110,20,.12)'); G.addColorStop(0.62, 'rgba(255,126,26,.55)'); G.addColorStop(0.88, 'rgba(255,184,64,.82)'); G.addColorStop(1, 'rgba(255,236,170,.95)');
    const m = g.getImageData(0, 0, cv.width, cv.height); g.clearRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; g.fillStyle = G; g.fillRect(0, 0, cv.width, cv.height); const o = g.getImageData(0, 0, cv.width, cv.height); for (let i = 3; i < o.data.length; i += 4) { const l = (m.data[i - 3] * 0.3 + m.data[i - 2] * 0.59 + m.data[i - 1] * 0.11) / 255; o.data[i] = o.data[i] * (m.data[i] / 255) * (0.35 + 0.65 * min(1, l * 1.7)); } g.putImageData(o, 0, 0); e = { cv }; if (/bow/.test(id)) { /* 弩：整个外形一份金光，流到哪儿露哪儿 */ const [c2, g2] = cvs(cv.width, cv.height); for (let i = 0; i < m.data.length; i += 4) { const l = (m.data[i] * 0.3 + m.data[i + 1] * 0.59 + m.data[i + 2] * 0.11) / 255; m.data[i] = 255; m.data[i + 1] = 150 + 95 * l; m.data[i + 2] = 40 + 130 * l; } g2.putImageData(m, 0, 0); e.lit = c2; } pics.set(key, e); return e; };
  return B;
}
