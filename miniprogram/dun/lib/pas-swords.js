// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 「万剑归宗」放出去的整段画面、大剑气（2027-01-02，TAI-115）。画和时间表是 arena-fx 定稿的，主人看过合成片：别只改一处，几样是对着拍子的
//   毫秒，从按下去算（打中时停顿不算）：0 举剑、六把升起 → 110～250 剑尖转向怪 → 170～330 光跑到剑尖 → 320 起一把接一把（隔 85、飞 70，前五把扎怪，第六把鲨齿巨剑冲上天）→ 790 大剑落下 → 920 砸地
//   什么时候掉血在 pas-rule.js（PR9.sw，和这里的 TM 同一份时间），主角的姿势在 acts.js 的 sw9
//   大小、位置都是照「人高 132」画的，一律乘 HK：以后改人物画多高，只改 HK。「打得到多远」归规则，不归它
import { PR9 } from './pas-rule.js';
const { min, max, sin, cos, PI, abs, floor, random, atan2 } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u; const eo = (u) => 1 - (1 - cl(u)) ** 3; const ei = (u) => cl(u) ** 2.4; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
export const HK = 1; // 人物现在画出来的高 ÷ 132
const Q = PR9.sw; export const TM = { rise: 200, aim: [110, 250], light: [170, 330], go: Q.wait * 1000, gap: Q.gap * 1000, fly: Q.fly * 1000, up: 150, fall: Q.land * 1000 - 130, hit: Q.land * 1000 };
// n 几格、w 画多宽、ms 每格几毫秒、ax ay 对准格子的哪一点
const DEF = {
  hitkat: { n: 5, w: 220, ms: [60, 60, 60, 70, 70] }, hitgrt: { n: 5, w: 206, ms: [70, 70, 80, 90, 90] }, hitlit: { n: 5, w: 244, ms: [60, 60, 60, 70, 70] }, hitmac: { n: 5, w: 200, ms: [50, 70, 80, 70, 70] },
  bigslam: { n: 4, w: 560, ms: [90, 120, 140, 190], ay: 0.94 }, bigring: { n: 4, w: 820, ms: [60, 90, 120, 150] }, bigcrack: { n: 3, w: 560, ms: [150, 450, 700] }, bigtrail: { n: 3, w: 201, ay: 0.94 },
  bigsword: { n: 3, w: 190, ay: 0.97 }, swlight: { n: 5, w: 145 }, swtrail: { n: 3, w: 250, ax: 0.96 }, wavea: { n: 3, w: 150 }, waveb: { n: 2, w: 186, ms: [70, 110] },
};
// 六把：真剑的图、扎中的光、画多大（第几把是哪种，和 pas.js 的 BLADES 一样；第六把不扎，变成天上那把）
const SW = [['z_katana', 'hitkat', 1], ['i_great', 'hitgrt', 1.1], ['s_beam', 'hitlit', 1.05], ['w_mace', 'hitmac', 0.92], ['s_katana', 'hitkat', 1], ['w_great', '', 1.1]];
const HIT = { hitkat: ['clang', 1.5, 3], hitgrt: ['crash', 1, 6], hitlit: ['clang', 2, 2], hitmac: ['palm', 0.75, 6] }; // 扎中的声音、快慢、手机震多重
export const swImgs = ['fxp_blades', 'fxp_rocks', 'sk_swords', 'fxp_swfull', ...Object.keys(DEF).filter((n) => !/^wave/.test(n)).map((n) => `fxp_${n}`), ...SW.map((q) => `wd_${q[0]}`)]; export const waveImgs = ['fxp_wavea', 'fxp_waveb'];
export function makeSwords(V, slot) { const { c, img, ok, sx, sy, kick, rumble, snd, quake, dust } = V; let T = 0; let fx = []; let rk = []; const H = () => V.g.h; const few = (n) => (V.lite?.() ? Math.ceil(n / 2) : n);
  const cell = (n, f, X, Y, w, a = 1, o = {}) => { const m = DEF[n]; const im = img(`fxp_${n}`); if (!ok(im) || a <= 0.01) return; w *= HK; const cw = im.width / m.n; const h = (w * im.height) / cw; const low = 1 - (o.low || 0); c.save(); c.translate(X, Y); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -1 : 1, o.ky || 1); c.globalAlpha = min(1, a); c.drawImage(im, f * cw, 0, cw, im.height * low, -w * (m.ax ?? 0.5), -h * (m.ay ?? 0.5), w, h * low); c.restore(); }; // low：最底下这一截埋在地里，不画
  const add = (n, x, y, z, o = {}) => { fx.push({ n, x, y, z, t: 0, ...o }); if (fx.length > 16) fx.shift(); };
  const draw = (q) => { const m = DEF[q.n]; let t = q.t * 1000; let f = 0; while (f < m.n && t >= m.ms[f]) t -= m.ms[f++]; if (f >= m.n) return; cell(q.n, f, sx(q.f && !q.f.dead ? q.f.x + (q.dx || 0) : q.x), sy(q.y, q.z), m.w * (q.q || 1), f === m.n - 1 ? 1 - 0.8 * (t / m.ms[f]) ** 2 : 1, { flip: q.flip, rot: q.rot }); };
  // 一把剑：背后浮着的虚影在 190 毫秒里换成实心的真剑。cut 是扎进去、看不见的那一截
  const blade = (i, x, y, z, rot, fc, a = 1, cut = 0, ghost = 0) => { const q = SW[i]; const im = img(`wd_${q[0]}`); const b = img('fxp_blades'); const real = ok(im); c.save(); c.translate(sx(x), sy(y, z)); c.scale(fc, 1); c.rotate(rot); if ((ghost > 0.01 || !real) && ok(b)) { const w = 172 * HK; const bw = b.width / 3; const bh = b.height / 6; c.globalAlpha = a * (real ? ghost : 1); c.drawImage(b, bw, i * bh, bw, bh, -w / 2, (-w / 2) * (bh / bw), w, w * (bh / bw)); } if (real && ghost < 0.99) { const w = 124 * q[2] * HK; const h = (w * im.height) / im.width; c.globalAlpha = a * (1 - ghost); c.drawImage(im, 0, 0, im.width * (1 - cut), im.height, -w / 2, -h / 2, w * (1 - cut), h); } c.restore(); };
  const boss = (f) => f?.k === 'boss'; const at = (f, fc) => [f.x - (boss(f) ? fc * 14 : 0), f.y, f.z + (boss(f) ? max(84, f.h * 0.46) : min(84, f.h * 0.5))];
  const high = (i, v) => [v.hx + v.face * [-176, -128, -156, -76, -96, -14][i] * HK, [132, 158, 196, 186, 228, 214][i] * HK]; // 升起来以后排成斜斜一道，在人身后上方，离脸远
  const pose = (v, i, t) => { const fc = v.face; const g0 = TM.go + i * TM.gap; const u = eo(t / TM.rise); const [x1, z1] = high(i, v); const s = (v.from ||= {})[i] ||= slot(i, fc); const x = mix(s[0], x1, u); const z = mix(s[1], z1, u); const q = i === 5 || !v.l[i] ? [v.hx - fc * 14, v.y, 900] : at(v.l[i], fc); const to = i === 5 ? -PI / 2 : atan2(-(q[2] - z), (q[0] - x) * fc); const r = mix(s[2], to, io((t - TM.aim[0]) / (TM.aim[1] - TM.aim[0]))); const back = 15 * io((t - g0 + 60) / 60); return { x: x - fc * cos(r) * back, z: z + sin(r) * back, r, q, g0 }; }; // back：飞出去以前往后一拉
  // 升起、转向、扎：过了人前面 50 才画到人前面（front）
  const one = (v, i, front) => { const t = v.t * 1000; const y = v.hy; const fc = v.face; const p = pose(v, i, min(t, TM.go + i * TM.gap));
    if (t < p.g0) { if (front) return; blade(i, p.x, y, p.z, p.r, fc, 1, 0, 1 - io((t - 40) / 150)); const l = (t - TM.light[0] - i * 8) / (TM.light[1] - TM.light[0]); if (l > 0 && l < 1) { c.save(); c.translate(sx(p.x), sy(y, p.z)); c.scale(fc, 1); c.rotate(p.r); cell('swlight', min(4, floor(l * 5)), 2, 0, DEF.swlight.w * SW[i][2]); c.restore(); } return; }
    if (i === 5) { const u = (t - p.g0) / TM.up; if (front || u > 1) return; const z = p.z + 420 * ei(u); cell('swtrail', floor(t / 40) % 3, sx(p.x), sy(y, z + 30), DEF.swtrail.w, 1, { rot: -PI / 2 }); blade(i, p.x, y, z, -PI / 2, fc); return; }
    const u = (t - p.g0) / TM.fly; const [X1, Y1, Z1] = [p.q[0] - fc * 6, p.q[1], p.q[2]]; if (u < 1) { const x = mix(p.x, X1, u); if (front !== (x - v.hx) * fc > 50) return; const y9 = mix(y, Y1, u); const z = mix(p.z, Z1, u); c.save(); c.translate(sx(x), sy(y9, z)); c.scale(fc, 1); c.rotate(p.r); cell('swtrail', floor(t / 30) % 3, (46 * SW[i][2] + 12) * HK, 0, DEF.swtrail.w); c.restore(); blade(i, x, y9, z, p.r, fc); return; }
    const w = (t - p.g0 - TM.fly) / 110; if (front && w < 1) blade(i, X1 - fc * cos(p.r) * 20, Y1, Z1 + sin(p.r) * 20, p.r + 0.05 * sin(w * 24) * (1 - w), fc, w < 0.6 ? 1 : 1 - (w - 0.6) / 0.4, 0.34); }; // 扎进去那一截不画，抖一下就没，怪抬手看得清
  const bx = (v) => v.x + (boss(v.f) ? v.face * 46 * HK : 0); // 打大王插在它身后那一侧，不挡脸和前手
  const down = (t) => mix(560 * HK, -4, ei((t - TM.fall) / (TM.hit - TM.fall)));
  const tail = (v) => { const t = v.t * 1000; if (t >= TM.fall && t < TM.hit) cell('bigtrail', floor(t / 40) % 3, sx(bx(v)), sy(v.y, down(t) + 30), DEF.bigtrail.w, 1, { ky: 1.15 }); };
  const big = (v) => { const t = v.t * 1000; if (t < TM.fall) return; const X = sx(bx(v)); if (t < TM.hit) { cell('bigsword', 0, X, sy(v.y, down(t)), DEF.bigsword.w); return; } const w = t - TM.hit; const [k1, k2] = boss(v.f) ? [110, 210] : [170, 320]; const f = w < k1 ? 0 : w < k2 ? 1 : 2; cell('bigsword', f, X + (w < 120 ? sin(w * 0.16) * 3 * (1 - w / 120) : 0), sy(v.y, -26 * HK + (f === 2 ? (w - k2) * 0.08 : 0)), DEF.bigsword.w, f < 2 ? 1 : 1 - cl((w - k2) / 220), { low: f < 2 ? 0.085 : 0 }); }; // 立一会儿 → 裂出金光 → 碎成光
  const rocks = (x, y, n, v) => { for (let i = 0; i < few(n); i++) { const s = i % 2 ? 1 : -1; rk.push({ k: i % 8, x: x + s * random() * 60, y: y + (random() - 0.4) * 40, z: 6, vx: s * (60 + random() * v), vz: 260 + random() * v * 1.1, r: random() * 6, w: (random() - 0.5) * 14, s: [46, 44, 42, 30, 30, 28, 18, 16][i % 8] * (0.8 + random() * 0.4) * HK, t: 0 }); } };
  const rock = (q) => { const im = img('fxp_rocks'); if (!ok(im)) return; const w = im.width / 8; c.save(); c.translate(sx(q.x), sy(q.y, q.z)); c.rotate(q.r); c.globalAlpha = cl((0.75 - q.t) / 0.25); c.drawImage(im, q.k * w, 0, w, im.height, -q.s / 2, -q.s / 2, q.s, q.s); c.restore(); };
  const vol = () => V.g.way?.vol;
  return {
    reset() { fx = []; rk = []; },
    hit(e) { const v = vol(); const fc = v?.face || H().face; const n = SW[e.i][1]; const [x, y, z] = at(e.f, fc); const r = v ? pose(v, e.i, TM.go + e.i * TM.gap).r : 0; add(n, x, y + 0.5, z, { f: e.f, dx: x - e.f.x, flip: fc < 0, rot: n === 'hitlit' ? r * fc : e.i === 4 ? -1.2 * fc : 0 }); /* 光剑顺着剑的方向穿出去；第二把太刀换个方向，两下不一样 */ const [s, rate, k] = HIT[n]; snd(s, { rate, vol: 0.55 }); rumble(k); kick(fc, 0.1, k > 4 ? 0.9 : 0.5); quake([[24, 0]]); if (n === 'hitgrt') rocks(x, y, 5, 170); },
    slam(e) { const v = vol(); const fc = v?.face || 1; const x = v ? bx(v) : e.x0; const y = e.y0 + 0.8; add('bigcrack', x, y, 0, { g: 1 }); add('bigring', x, y, 0, { g: 1 }); add('bigslam', x, y, 0, { mid: 1 }); rocks(x, y, 18, 330); kick(0.2 * fc, 1, 2.4); rumble(11); quake([[150, 60], [70, 0]]); V.flash(0.3); V.punch(0.05); snd('gndb', { rate: 0.75 }); snd('crash', { rate: 0.8 }); dust(x - 120, y, 130, 7); dust(x + 120, y, 130, 7); },
    waveHit(e) { add('waveb', e.x0, e.y0 + 0.5, 66 * HK, { flip: e.d < 0 }); },
    step(d, rdt) { T += rdt; const go = max(d, rdt * 0.4); for (const q of fx) q.t += go; fx = fx.filter((q) => q.t * 1000 < DEF[q.n].ms.reduce((a, b) => a + b, 0)); for (const q of rk) { q.t += d; q.vz -= 1750 * d; q.x += q.vx * d; q.z += q.vz * d; q.r += q.w * d; if (q.z < 5 && q.vz < 0) { q.z = 5; q.vz *= -0.3; q.vx *= 0.4; q.w *= 0.3; } } rk = rk.filter((q) => q.t < 0.75); },
    behind() { const v = vol(); if (v) for (let i = 0; i < SW.length; i++) one(v, i, false); },
    ground() { const v = vol(); if (v) { const u = (v.t * 1000 - TM.fall + 140) / 270; if (u > 0 && u < 1) { c.save(); c.globalAlpha = 0.42 * u; c.fillStyle = '#0a1430'; c.beginPath(); c.ellipse(sx(bx(v)), sy(v.y), (90 - 26 * u) * HK, (15 - 4 * u) * HK, 0, 0, 7); c.fill(); c.restore(); } } for (const q of fx) if (q.g) draw(q); }, // 大剑的影子越落越小越深
    // 先后：主角后面的爆开、尾巴、飞石 → 怪 → 扎中的光 → 大剑；大王身上的光画在它前面
    items() { const h = H(); const l = []; for (const q of fx) if (!q.g) l.push([q.mid ? min(h.y, q.y) - 0.3 : q.y + (boss(q.f) ? 40 : 0), () => draw(q)]); for (const q of rk) l.push([abs(q.x - h.x) > 90 && q.y > h.y ? q.y : h.y - 0.3, () => rock(q)]); const v = vol(); if (v) { for (let i = 0; i < 5; i++) if (v.l[i]) l.push([max(h.y, v.l[i].y) + (boss(v.l[i]) ? 41 : 0.4), () => one(v, i, true)]); const b = boss(v.f); l.push([b ? v.y + 41.5 : min(h.y - 0.3, v.y), () => tail(v)], [v.y + (b ? 42 : 0), () => big(v)]); }
      for (const w of V.g.way?.waves || []) if (w.t > 0) { const W = DEF.wavea.w * w.sz; const new1 = w.t < 0.05; l.push([max(h.y, w.y) + 0.5, () => cell('wavea', new1 ? 0 : 1 + (floor(w.t * 16) % 2), sx(w.x), sy(w.y0, max(66 * HK, (W * HK) / 2 - 8)), W * (new1 ? 0.9 : 0.94 + 0.1 * eo(w.t * 5)), cl((w.life - w.t) / 0.1), { flip: w.dir < 0 })]); } return l; }, // 大剑气：底边正好不低过脚
    // 「万剑」按钮攒满的亮边：垫在按钮底下，洞正好套住按钮，轻轻一呼一吸
    full(x, y, r, t) { const im = img('fxp_swfull'); if (!ok(im)) return; const cw = im.width / 4; const w = ((r * 0.9) / 0.301) * (1 + 0.035 * sin(t * 4)); c.drawImage(im, [2, 0, 1, 3][floor(t / 0.13) % 4] * cw, 0, cw, im.height, x - w / 2, y - w / 2, w, w); },
  };
}
