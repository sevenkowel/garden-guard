// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小角色的动作（2026-12-26）：坚果矿工、小鸡、滚滚雪球、辣椒和冰豆、木剑传说走地图的主角。零件由 scripts/pup-parts.py 剪，这里管怎么动。
// 用法：const m = makePup(); m.draw(K, { who, v: 's 侧 / f 正 / b 背', x, y 脚底, h 高, face: 1 / -1, act, t 毫秒, p 走了几步, key, now })；图没下好返回 false，调用的地方退回老图
// 角度：0 是自然垂着；侧面负数往前抬；正面背面负数往外抬（两边对称）。u 是脚抬多高（占身高几成），y 是跳多高，b 身子前倾，hd 头，r 整个人转
import { PUPS } from './pup-parts.js';
const { sin, cos, PI, abs, min, max } = Math; const D = PI / 180; const TAU = PI * 2; const S = (u) => { const v = min(1, max(0, u)); return v * v * (3 - 2 * v); };
// 每个角色的脾气：arm 胳膊摆多大（小鸡的翅膀往后收着，方向相反）、leg 腿摆多大、up 脚抬多高、hop 颠多高、go 胳膊短，抬起来时肩膀跟着往外往上送多少 [横, 竖]
const WAY = { nut: { arm: 1, leg: 0.8, up: 1, hop: 1, go: [0.2, 0.09] }, chick: { arm: -0.42, leg: 0.8, up: 1, hop: 1.2, fa: 0.45 }, snow_a: { arm: 1, leg: 0.8, up: 1, hop: 1, go: [0.09, 0.05] }, fire: { arm: 0.9, leg: 0.75, up: 1, hop: 1 }, ice: { arm: 0.22, leg: 0.26, up: 1.1, hop: 2 }, boy: { arm: 1, leg: 1, up: 0.8, hop: 0.8 } }; WAY.snow_b = WAY.snow_a; WAY.girl = WAY.boy;
const track = (t, ks) => { let i = 1; while (i < ks.length - 1 && t > ks[i][0]) i++; const [t0, a] = ks[i - 1]; const [t1, b] = ks[i]; const u = S((t - t0) / (t1 - t0)); const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = k === 'sx' || k === 'sy' ? 1 : 0; o[k] = (a[k] ?? d) * (1 - u) + (b[k] ?? d) * u; } return o; };
const side = {
  idle: (t) => { const q = sin(t / 480); const look = t % 5200 > 4200 ? sin(((t % 5200) - 4200) / 1000 * PI) : 0; return { sy: 1 + 0.014 * q, sx: 1 - 0.008 * q, an: 4 * q, af: -4 * q, hd: -7 * look + q, hy: 0.004 * q }; },
  run: (t, { p = 0 }) => { const a = p * TAU; const s = sin(a); const c = cos(a); return { ln: -36 * s, lf: 36 * s, un: 0.1 * max(0, c), uf: 0.1 * max(0, -c), an: 42 * s, af: -42 * s, b: 6 + 1.5 * sin(a * 2), hd: -4 + 2.5 * sin(a * 2 + 1), y: 0.035 * abs(c), hy: -0.008 * cos(a * 2) }; },
  walk: (t, { p = 0 }) => { const a = p * TAU; const s = sin(a); const c = cos(a); return { ln: -26 * s, lf: 26 * s, un: 0.05 * max(0, c), uf: 0.05 * max(0, -c), an: 28 * s, af: -28 * s, b: 2, hd: 1.5 * sin(a * 2 + 1), y: 0.016 * abs(c) }; },
  jump: (t) => ({ ln: -30, lf: 26, un: 0.07, uf: 0.02, an: -128 + 6 * sin(t / 60), af: -96, b: 4, hd: -9, sx: 0.96, sy: 1.05 }),
  fall: (t) => ({ ln: -12, lf: 16, un: 0.02, uf: 0.04, an: -96 + 22 * sin(t / 45), af: -70 - 22 * sin(t / 45), b: -3, hd: 6, sx: 0.98, sy: 1.03 }),
  fly: (t) => ({ ln: 16 + 6 * sin(t / 60), lf: 26 - 6 * sin(t / 60), an: -150 + 40 * sin(t / 34), af: -150 - 40 * sin(t / 34), b: 10, hd: -12 + 2 * sin(t / 90) }),
  land: (t) => track(t, [[0, { sx: 1.13, sy: 0.82, an: 24, af: -30, b: 5, hd: 6 }], [70, { sx: 1.13, sy: 0.82, an: 24, af: -30, b: 5, hd: 6 }], [190, { sx: 0.98, sy: 1.03 }], [260, {}]]),
  push: (t, { p = 0 }) => { const a = p * TAU; const s = sin(a); const c = cos(a); return { ln: 14 - 28 * s, lf: 14 + 28 * s, un: 0.06 * max(0, c), uf: 0.06 * max(0, -c), an: -66 + 4 * s, af: -74 - 4 * s, b: 15 + 1.5 * sin(a * 2), hd: -5, x: 0.02 * sin(a * 2) }; },
  throw: (t) => track(t, [[0, { an: 30, b: -4 }], [70, { an: 78, af: -60, b: -13, ln: -8, lf: 10, hd: -4 }], [130, { an: -128, af: 34, b: 15, ln: -16, lf: 20, x: 0.05, hd: 4 }], [190, { an: -60, af: 26, b: 12, ln: -14, lf: 18, x: 0.05 }], [300, {}]]),
  hit: (t) => track(t, [[0, { an: -20 }], [60, { an: 96, af: -40, b: -12, lf: 14, ln: -10 }], [120, { an: -100, af: 30, b: 17, lf: 22, ln: -18, x: 0.06 }], [200, { an: -70, af: 24, b: 12, lf: 18, ln: -14, x: 0.05 }], [300, {}]]),
  dig: (t) => track(t % 260, [[0, { an: -128, af: -118, b: -8, hd: -4 }], [90, { an: -26, af: -20, b: 22, hd: 8, sy: 0.95, ln: -8, lf: 14 }], [160, { an: -44, af: -36, b: 14, hd: 2, ln: -8, lf: 14 }], [260, { an: -128, af: -118, b: -8, hd: -4 }]]),
  dizzy: (t) => ({ r: 7 * sin(t / 130), b: 5 * sin(t / 130 + 1), hd: 12 * sin(t / 130 + 2), an: -24 + 14 * sin(t / 110), af: -24 - 14 * sin(t / 110), ln: -6, lf: 8, sy: 0.96 }),
  hurt: (t) => track(t, [[0, { b: -18, hd: -14, an: -70, af: -90, ln: -22, uf: 0.03, y: 0.05, x: -0.04 }], [120, { b: -18, hd: -14, an: -70, af: -90, ln: -22, y: 0.03, x: -0.06 }], [320, {}]]),
  cheer: (t) => { const u = (t % 460) / 460; const j = sin(u * PI); return { y: 0.17 * j, an: -156 + 16 * sin(t / 50), af: -146 - 16 * sin(t / 50), ln: -14 * j, lf: 16 * j, hd: -8 * j, sy: 1 - 0.1 * max(0, 1 - j * 5), sx: 1 + 0.07 * max(0, 1 - j * 5) }; },
  wave: (t) => ({ an: -142 + 22 * sin(t / 90), af: 6, hd: -5 + 3 * sin(t / 180), b: -2, sy: 1 + 0.012 * sin(t / 300) }),
  tuck: (t) => ({ an: -60, af: -70, ln: -34, lf: -20, un: 0.08, uf: 0.08, b: 14, hd: 8, sy: 0.94 }),
};
const face = {
  idle: (t) => { const q = sin(t / 480); const w = t % 6400 > 5000 ? S(((t % 6400) - 5000) / 160) * S((6400 - (t % 6400)) / 160) : 0; return { sy: 1 + 0.014 * q, sx: 1 - 0.008 * q, an: -4 + 3 * q, af: (-4 + 3 * q) * (1 - w) - (128 + 22 * sin(t / 80)) * w, hd: 4 * w + q }; },
  run: (t, { p = 0 }) => { const a = p * TAU; const s = sin(a); return { un: 0.105 * max(0, s), uf: 0.105 * max(0, -s), an: -14 - 15 * s, af: -14 + 15 * s, b: 4 * s, hd: -3 * s, y: 0.035 * abs(s), x: 0.012 * s }; },
  jump: (t) => ({ an: -122 + 6 * sin(t / 60), af: -122 - 6 * sin(t / 60), un: 0.05, uf: 0.02, ln: 8, lf: 8, sx: 0.95, sy: 1.06, hd: -3 }),
  fall: (t) => ({ an: -88 + 22 * sin(t / 45), af: -88 + 22 * sin(t / 45), un: 0.01, uf: 0.03, sy: 1.03, sx: 0.98 }),
  push: (t, { p = 0 }) => { const a = p * TAU; const s = sin(a); return { un: 0.08 * max(0, s), uf: 0.08 * max(0, -s), an: -150, af: -150, b: 3 * s, sy: 0.96, y: 0.01 }; },
  climb: (t, { p = 0 }) => { const s = sin(p * TAU); return { an: -142 - 24 * s, af: -142 + 24 * s, un: 0.07 + 0.07 * s, uf: 0.07 - 0.07 * s, b: 5 * s, hd: -4 * s, x: 0.02 * s, y: 0.03 }; },
  hang: (t, { p = 0 }) => { const s = sin(p * TAU); return { an: -160 - 14 * s, af: -160 + 14 * s, r: 7 * s, b: 3 * s, ln: 10 * s, lf: -10 * s, un: 0.03 + 0.03 * s, uf: 0.03 - 0.03 * s, y: 0.02 }; },
  dizzy: side.dizzy, hurt: (t) => track(t, [[0, { b: -12, hd: -12, an: -100, af: -100, y: 0.05, sy: 0.95 }], [320, {}]]),
  cheer: (t) => { const q = side.cheer(t); return { ...q, an: -132 + 14 * sin(t / 50), af: -132 - 14 * sin(t / 50), ln: 6, lf: 6, hd: 5 * sin(t / 230) }; },
}; face.land = (t) => ({ ...side.land(t), b: 0 }); face.walk = (t, o) => { const q = face.run(t, o); return { ...q, un: q.un * 0.7, uf: q.uf * 0.7, y: q.y * 0.6 }; }; face.wave = (t) => face.idle(5400 + (t % 700));
const ONE = { sx: 1, sy: 1 }; const KEYS = ['x', 'y', 'b', 'hd', 'hy', 'an', 'af', 'ln', 'lf', 'un', 'uf', 'r', 'sx', 'sy'];
export const pupSrc = (w) => `/sprites/hero/pup_${w}.webp`; export const pupOk = (w) => !!PUPS[w];
export function makePup() {
  let id = null; let from = null; let t0 = 0; let cur = null;
  return {
    get pose() { return cur; }, // 自测看有没有乱跳
    draw(K, o) {
      const P = PUPS[o.who]; const src = pupSrc(o.who); const img = K.img(src); if (!P || !K.ok(src)) return false; const v = P.v[o.v] ? o.v : 's'; const V = P.v[v]; const w = WAY[o.who]; const set = v === 's' ? side : face; const now = o.now || 0;
      const q = { ...(set[o.act] || side[o.act] || set.idle)(o.t || 0, o) }; const me = `${o.act}${o.key ?? ''}${v}`; if (me !== id) { from = cur && cur.v === v ? cur : null; t0 = now; id = me; } const B = o.blend ?? 90; const u = from && now - t0 < B ? S((now - t0) / B) : 1; const g = { v }; for (const k of KEYS) { const z = q[k] ?? ONE[k] ?? 0; g[k] = u < 1 ? from[k] * (1 - u) + z * u : z; } cur = g;
      const { ctx } = K; const H = P.H; const k = o.h / H; const m = P.flip ? -1 : 1; const both = v !== 's'; const rot = { an: g.an * w.arm * (both ? -1 : 1), af: g.af * w.arm * (both ? 1 : 1), ln: g.ln * w.leg * (both ? 1 : 1), lf: g.lf * w.leg * (both ? -1 : 1), h: g.hd, c: 6 * sin(now / 120) + (o.act === 'run' ? 8 : 0) }; if (both && w.fa) { rot.an = g.an * -w.fa; rot.af = g.af * w.fa; }
      const lift = { ln: g.un * w.up * H, lf: g.uf * w.up * H }; const legs = V.p.filter((a) => a[0] === 'ln' || a[0] === 'lf'); const drop = o.air ? 0 : min(...legs.map((a) => o.who === 'ice' ? lift[a[0]] : (1 - cos(rot[a[0]] * D)) * -a[8] + lift[a[0]] - abs(sin(rot[a[0]] * D)) * a[3] * 0.36)); // 总有一只脚踩着地
      ctx.save(); ctx.translate(o.x + g.x * o.h * (o.face || 1), o.y - g.y * w.hop * o.h); if (o.rot || g.r) { const up = o.mid ? o.h * 0.5 : 0; ctx.translate(0, -up); ctx.rotate((o.rot || 0) + g.r * D * (o.face || 1)); ctx.translate(0, up); } ctx.scale(k * (o.face || 1) * m * g.sx * (o.sx || 1), k * g.sy * (o.sy || 1)); ctx.translate(0, drop);
      const [hx, hy] = V.hip; const cut = (a, r, up = 0) => { ctx.save(); ctx.translate(a[7], a[8] - up); if (r) ctx.rotate(r * D); ctx.drawImage(img, a[1], a[2], a[3], a[4], -a[5], -a[6], a[3], a[4]); ctx.restore(); };
      for (const a of V.p) { const n = a[0]; const r = (rot[n] || 0) * m - a[9]; if (n === 'ln' || n === 'lf') { cut(a, r, lift[n]); continue; } ctx.save(); ctx.translate(hx, hy); if (g.b) ctx.rotate(g.b * D * m); ctx.translate(-hx, -hy); if (o.tool && n === 'an') tool(K, a, r, o.tool, k); if (w.go && (n === 'an' || n === 'af')) { const z = (rot[n] * m) * D; ctx.translate(-sin(z) * w.go[0] * H * (both ? 0.35 : 1), (cos(z) - 1) * w.go[1] * H * (both ? 1 : 0.35)); } cut(a, n === 'b' || n === 't' ? 0 : r, n === 'h' ? g.hy * H : 0); ctx.restore(); }
      ctx.restore(); return true;
    },
  };
}
// 手里的东西（铲子）：跟着近的那条胳膊转
function tool(K, a, r, o, k) { const i = K.img(o.src); if (!K.ok(o.src)) return; const { ctx } = K; const w = o.w / k; const h = (w * i.height) / i.width; ctx.save(); ctx.translate(a[7], a[8]); ctx.rotate(r * D); ctx.translate(0, (a[4] - a[6]) * 0.72); ctx.rotate((o.rot || 0) * D); ctx.drawImage(i, -w / 2, -h * (o.by ?? 0.5), w, h); ctx.restore(); }
