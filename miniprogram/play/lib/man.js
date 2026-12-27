// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 主角（男孩、女孩，四身衣服）：零件 + 关节，每一帧现算，不再是几张整图换来换去（方案 docs/design/2026-12-26-主角动作重做方案.md）
//   零件图和位置由 scripts/hero-parts.py 切，这里只管动。用法：const m = makeMan(); 每帧 m.draw(K, { look, wear, x, y, h, face, act, t, key, … })
//   act 动作名、t 这个动作做了几毫秒、key 换了就从现在的姿势过渡到新动作。加动作：在 ACT 里加一个「毫秒 → 关节角度」的函数
//   角度：胳膊 0 朝下、-90 朝前、-180 朝上；腿负的朝前，k 是膝盖往后弯；w 是武器的朝向（0 朝前、-90 朝上）
import { PARTS } from './man-parts.js';
const { min, max, abs, sin, cos, PI, hypot, atan2, acos, floor } = Math;
const D = PI / 180; const Z = 0.42; const TH = 0.74; const AR = 0.84; const TALL = 790; // TH 大腿画短一点（原图是大步岔开的），TALL 站直了多高
const cl = (u) => max(0, min(1, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const out = (u) => 1 - (1 - cl(u)) ** 3; const back = (u) => { u = cl(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; }; const inn = (u) => cl(u) ** 2;
const REST = { x: 0, y: 0, b: 0, h: 0, sx: 1, sy: 1, a1: 14, e1: -40, a2: -14, e2: -30, l1: 5, k1: 2, l2: -7, k2: 3, w: -18, two: 0, tw: 42, pl: 0, r: 0, c1: 0, c2: 0 }; const KEYS = Object.keys(REST);
const P = (o) => ({ ...REST, ...o });
// 几个关键姿势之间走：[[毫秒, 姿势, 缓动], …]
const track = (t, l) => { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; const a = l[i]; const b = l[min(i + 1, l.length - 1)]; const u = a === b ? 1 : (b[2] || io)((t - a[0]) / (b[0] - a[0])); const o = {}; const A = P(a[1]); const B = P(b[1]); for (const k of KEYS) o[k] = mix(A[k], B[k], u); return o; };
const blink = (t) => (t % 3100 > 1500 && t % 3100 < 1620) || (t % 7400 > 5100 && t % 7400 < 5220);
const gait = (p, leg, knee, arm, lean, run) => { const f = p * PI * 2; const L = (q) => [-sin(q) * leg - (run ? 8 : 0), max(0, sin(q + (run ? 2.3 : 2))) ** 1.2 * knee + (run ? 8 : 4)]; const [l1, k1] = L(f); const [l2, k2] = L(f + PI); return P({ l1, k1, l2, k2, a1: sin(f) * arm - (run ? 6 : 0), e1: run ? -74 - sin(f) * 14 : -26, a2: -sin(f) * arm - (run ? 6 : 0), e2: run ? -78 + sin(f) * 14 : -26, b: lean + sin(f * 2) * 1.4, h: -lean * 0.5 + sin(f * 2 + 0.9) * 2, y: run ? max(0, sin(f * 2 - 0.5)) * 20 : 0, sy: 1 + sin(f * 2 - 0.6) * (run ? 0.022 : 0.01), w: run ? -20 + sin(f) * 10 : -18 + sin(f) * 6 }); };
const breathe = (t) => { const s = sin(t / 390); return { sy: 1 + s * 0.012, sx: 1 - s * 0.007, a1: 14 + s * 3, a2: -14 - s * 3, h: s * 1.3, w: -18 + s * 2 }; };
// 站久了会自己动一动：四样轮着来
const FID = [
  (u) => ({ h: sin(u * PI * 2) * 7, b: sin(u * PI * 2) * -1.5 }),
  (u) => { const q = io(u * 5) * (1 - io((u - 0.8) * 5)); return { a1: mix(14, -96, q), e1: mix(-40, -30 + sin(u * 30) * 8, q), w: mix(-18, -78 + sin(u * 30) * 16, q), h: -5 * q, sy: 1 + 0.02 * q, f: q > 0.5 ? 'joy' : '' }; },
  (u) => { const q = io(u * 5) * (1 - io((u - 0.8) * 5)); return { l2: mix(-7, -20 - max(0, sin(u * 26)) * 10, q), k2: mix(3, 14, q), a2: mix(-14, -34, q), e2: mix(-30, -96, q), h: 3 * q }; },
  (u) => { const q = io(u * 4) * (1 - io((u - 0.75) * 4)); return { a1: mix(14, 34, q), a2: mix(-14, 36, q), e1: mix(-40, -8, q), e2: mix(-30, -6, q), b: -7 * q, h: -9 * q, sy: 1 + 0.035 * q, f: q > 0.4 ? 'wink' : '' }; },
];
// 三种挥法轮着来，最后一下跳起来从头顶劈下去。B 是快慢；120·B 打中，和规则里算伤害的那一下对齐
const READY = { b: 5, h: -3, l1: 16, k1: 6, l2: -20, k2: 12, a1: 12, e1: -64, a2: -36, e2: -56, w: -26 };
const CUT = [
  [{ b: -13, h: 7, l1: 20, k1: 4, l2: -16, k2: 10, a1: -222, e1: -22, a2: -50, e2: -40, w: -158, sy: 1.02 }, { x: 30, b: 17, h: -9, l1: 32, k1: 8, l2: -36, k2: 22, a1: -58, e1: -6, a2: 40, e2: -40, w: 34, sx: 1.03 }],
  [{ x: 20, b: 12, h: -6, l1: 26, k1: 18, l2: -30, k2: 30, a1: 34, e1: -20, a2: -60, e2: -30, w: 128, sy: 0.95 }, { x: 38, b: -9, h: 5, l1: 30, k1: 4, l2: -30, k2: 10, a1: -112, e1: -6, a2: 46, e2: -30, w: -58, sy: 1.04 }],
  [{ x: 10, b: -8, h: 5, l1: 22, k1: 10, l2: -20, k2: 20, a1: 48, e1: -92, a2: -70, e2: -20, w: -4, sx: 0.98 }, { x: 52, b: 20, h: -11, l1: 42, k1: 6, l2: -48, k2: 34, a1: -88, e1: -2, a2: 58, e2: -30, w: 2, sx: 1.05 }],
];
// 地下城、木剑传说里出手：五种打法，按手里的武器分。一下约 0.3 秒，55 毫秒打出去（子弹也是这时候飞出去的）
const HITS = {
  cut: (t, n) => { const [w, s] = CUT[n % 2]; const r = track(t, [[0, w], [45, w], [95, s, out], [190, { ...s, x: s.x + 4 }], [310, READY]]); const a = [[-150, 40], [122, -80]][n % 2]; if (t > 40 && t < 230) r.tr = { f: a[0], g: a[1], u: (t - 40) / 190 }; return r; },
  smash: (t, n) => { const w = { x: 4, b: -17, h: 9, l1: 12, k1: 6, l2: -22, k2: 12, a1: -214, e1: -26, w: -166, sy: 1.05, sx: 0.97, two: 1 }; const s = { x: 34, b: 25, h: -14, l1: 38, k1: 14, l2: -42, k2: 30, a1: -54, e1: -4, w: 46, sy: 0.93, sx: 1.05, two: 1 }; const r = track(t, [[0, w], [50, w], [100, s, inn], [205, { ...s, sy: 0.96 }], [330, READY]]); if (t > 50 && t < 240) r.tr = { f: -160, g: 46, u: (t - 50) / 190, big: 1 }; return r; },
  shoot: (t) => { const a = { x: -4, b: -5, h: 2, l1: 20, k1: 4, l2: -26, k2: 10, a1: -86, e1: -4, w: 0, two: 1, tw: -84, pl: 1 }; const s = { ...a, x: -14, b: -9, h: 5, two: 0.15, pl: 0, a2: 44, e2: -76, w: -9 }; return track(t, [[0, { ...a, pl: 0.55 }], [55, a], [82, s, out], [190, { ...s, x: -8, b: -6 }], [320, READY]]); },
  sling: (t) => { const a = { x: -4, b: -5, h: 2, l1: 20, k1: 4, l2: -26, k2: 10, a1: -88, e1: -4, w: -64, two: 1, tw: 0 }; const s = { ...a, x: -12, b: -8, h: 5, two: 0, a2: 44, e2: -76, w: -20 }; return track(t, [[0, a], [55, a], [84, s, out], [190, { ...s, x: -8 }], [320, READY]]); },
  cast: (t, n) => { const w = n % 2 ? { b: -9, h: 6, l1: 14, k1: 4, l2: -18, k2: 8, a1: 20, e1: -94, w: -112, two: 0.4 } : { b: -11, h: 6, l1: 14, k1: 4, l2: -18, k2: 8, a1: -186, e1: -20, w: -126 }; const s = { x: 26, b: 13, h: -7, l1: 30, k1: 8, l2: -32, k2: 16, a1: -92, e1: -4, a2: 34, e2: -40, w: n % 2 ? -4 : 8, sx: 1.03 }; return track(t, [[0, w], [50, w], [95, s, back], [210, s], [340, READY]]); },
  pour: (t) => { const w = { b: -8, h: 4, l1: 14, k1: 4, l2: -18, k2: 8, a1: -40, e1: -56, w: -46, two: 1, tw: 30 }; const s = { x: 20, b: 10, h: -5, l1: 28, k1: 8, l2: -30, k2: 16, a1: -82, e1: -10, w: 26, two: 1, tw: 30 }; return track(t, [[0, w], [45, w], [95, s, back], [230, { ...s, w: 32 }], [350, READY]]); },
  whip: (t, n) => { const u = n % 2; const w = { b: -14, h: 7, l1: 16, k1: 4, l2: -20, k2: 10, a1: u ? 40 : -206, e1: u ? -96 : -40, w: u ? 150 : -210 }; const s = { x: 26, b: 14, h: -7, l1: 32, k1: 8, l2: -34, k2: 20, a1: u ? -108 : -76, e1: -4, a2: 40, e2: -40, w: u ? -46 : 26 }; const r = track(t, [[0, w], [45, w], [110, s, out], [210, { ...s, w: s.w + (u ? -22 : 22) }], [340, READY]]); if (t > 45 && t < 280) r.tr = { f: u ? 150 : -190, g: u ? -66 : 44, u: (t - 45) / 235, big: 1, c: ['#8fd84a', '#c8f08a', '#f4ffd8'] }; return r; },
};
const HIT_OF = { hammer: 'smash', frost_hoe: 'smash', thunder_rake: 'smash', nut: 'smash', scare: 'smash', shovel: 'smash', bow: 'shoot', slingshot: 'sling', staff: 'cast', sun_staff: 'cast', flame: 'cast', can: 'pour', comet_can: 'pour', vine_whip: 'whip' };
const ACT = {
  atk: (t, o) => ({ ...(HITS[HIT_OF[o.gun]] || HITS.cut)(t, o.n || 0), f: 'war' }),
  // 放技能：武器举过头顶，往下一按
  skill: (t, o) => (/^(bow|slingshot)$/.test(o.gun) ? { ...track(t, [[0, READY], [90, { b: -4, h: 3, l1: 20, k1: 4, l2: -26, k2: 10, a1: -112, e1: -4, w: -30, two: 1, tw: -84, pl: 0.6 }], [(o.T || 420) - 170, { x: -6, y: 10, b: -13, h: 9, l1: 22, k1: 4, l2: -28, k2: 10, a1: -122, e1: -4, w: -38, two: 1, tw: -84, pl: 1 }], [(o.T || 420) - 140, { x: -16, b: -15, h: 10, l1: 22, k1: 4, l2: -28, k2: 10, a1: -118, e1: -4, w: -44, a2: 44, e2: -76 }, out], [o.T || 420, READY]]), f: 'war' } : { ...track(t, [[0, READY], [90, { b: 9, h: -5, sy: 0.91, sx: 1.05, l1: 8, k1: 30, l2: -28, k2: 36, a1: 30, e1: -60, w: -30 }], [230, { y: 34, b: -7, h: 7, sy: 1.05, l1: 10, k1: 14, l2: -24, k2: 26, a1: -196, e1: 4, a2: -156, e2: 6, w: -92 }, back], [(o.T || 420) - 90, { y: 30, b: -6, h: 6, sy: 1.04, l1: 8, k1: 14, l2: -22, k2: 26, a1: -198, e1: 4, a2: -160, e2: 6, w: -90 }], [o.T || 420, READY]]), f: 'war' }),
  // 冲刺：整个人往前扑，一条腿蹬直
  dash: (t) => ({ ...track(t, [[0, { b: 14, sy: 0.92, k1: 30, k2: 40 }], [50, { x: 20, y: 20, b: 40, h: -24, l1: -46, k1: 50, l2: 62, k2: 8, a1: 66, e1: -20, a2: 50, e2: -30, w: 166, sx: 1.06 }, out], [400, { x: 20, y: 26, b: 42, h: -26, l1: -40, k1: 44, l2: 66, k2: 6, a1: 74, e1: -20, a2: 56, e2: -30, w: 170, sx: 1.06 }]]), f: 'war' }),
  // 倒下：往后一仰，坐不住，躺平
  down: (t) => { const l = { r: -84, y: 128, x: 250, b: -4, h: 8, l1: -30, k1: 40, l2: -10, k2: 14, a1: 60, e1: -20, a2: -60, e2: -10, off: 1 }; return { ...track(t, [[0, READY], [110, { x: -30, b: -24, h: 16, l1: 24, l2: -30, a1: 40, a2: -90, sx: 1.04 }, out], [430, l, inn], [510, { ...l, y: 150, r: -79 }, out], [600, l, inn]]), f: 'ouch', off: t > 260 ? 1 : 0 }; },
  hop: (t, o) => { const u = cl(t / (o.T || 420)); return { ...P({ y: sin(u * PI) * 110, b: mix(-8, 6, u), h: 4, l1: -26, k1: 60, l2: 8, k2: 46, a1: -40, e1: -50, a2: -60, e2: -40, w: -60, sy: u < 0.1 || u > 0.92 ? 0.92 : 1.03 }), f: 'joy' }; },
  idle: (t) => { const q = t % 5200; const n = floor(t / 5200); const o = { ...breathe(t), f: blink(t) ? 'wink' : '' }; return P(q > 3400 ? { ...o, ...FID[n % 4]((q - 3400) / 1800) } : o); },
  tired: (t) => { const s = sin(t / 210); return P({ b: 13 + s * 1.5, h: 5 + s * 3, l1: 10, k1: 16, l2: -12, k2: 20, a1: -8 + s * 3, e1: -30, a2: -30 + s * 3, e2: -8, w: 46, sy: 0.97 + s * 0.018, f: t % 2600 > 1700 ? 'ouch' : 'say' }); },
  walk: (t, o) => ({ ...gait(o.p, 28, 26, 24, 4), f: '' }),
  run: (t, o) => ({ ...gait(o.p, 44, 66, 44, 11, true), f: '' }),
  climb: (t, o) => { const s = sin(o.p * PI * 2); return P({ v: 'b', c1: s, c2: -s, b: s * 3.4, h: -s * 3, x: s * 6 }); },
  mount: (t) => ({ ...track(t, [[0, { y: 60, l1: -20, k1: 60, l2: -62, k2: 70, a1: -60, a2: -80, b: 12, w: -30 }], [110, { sy: 0.9, sx: 1.06, l1: -14, k1: 40, l2: -34, k2: 48, b: 10, w: -36 }, inn], [230, {}, back]]), f: '' }),
  ready: (t) => ({ ...P({ ...READY, sy: 1 + sin(t / 160) * 0.012 }), f: 'war' }),
  slash: (t, o) => { const B = o.B || 1; const n = o.n || 0; const h = 120 * B; const [w, s] = CUT[n % 3]; const end = 225 * B;
    if (o.fin) { const r = track(t, [[0, READY], [h * 0.45, { x: 10, sy: 0.88, sx: 1.07, b: 12, l1: -8, k1: 40, l2: -34, k2: 48, a1: 34, e1: -50, w: -40, two: 1 }], [h * 0.92, { x: 26, y: 118, b: -16, h: 8, l1: 6, k1: 78, l2: -52, k2: 74, a1: -218, e1: -26, w: -164, sy: 1.05, two: 0.4 }, out], [h * 1.3, { x: 58, b: 27, h: -15, l1: 44, k1: 14, l2: -52, k2: 34, a1: -52, e1: -4, w: 44, sy: 0.92, sx: 1.07, two: 1 }, out], [end * 1.5, { x: 54, b: 22, h: -12, l1: 40, k1: 14, l2: -48, k2: 34, a1: -46, e1: -6, w: 50, two: 1 }], [end * 1.5 + 200, READY]]); r.f = 'war'; r.tr = t > h * 0.92 && t < h * 1.3 + 150 ? { f: -165, g: 48, u: (t - h * 0.92) / (h * 0.38 + 150), big: 1 } : null; return r; }
    const r = track(t, [[0, READY], [h * 0.72, w], [h * 1.12, s, out], [end, { ...s, x: s.x + 3 }], [end + 130, READY]]); r.f = 'war'; const arc = [[-150, 40], [122, -80], null][n % 3]; if (t > h * 0.72 && t < h * 1.12 + 130) { const u = (t - h * 0.72) / (h * 0.4 + 130); r.tr = arc ? { f: arc[0], g: arc[1], u } : { jab: 1, u }; } return r; },
  hurt: (t, o) => { const r = track(t, [[0, READY], [60, { x: -46, b: -21, h: 15, l1: 18, k1: 4, l2: -34, k2: 10, a1: 44, e1: -46, a2: -84, e2: -20, w: 20, sx: 1.05, sy: 0.95 }, out], [190, { x: -52, b: -12, h: 8, l1: 14, k1: 10, l2: -20, k2: 14, a1: 28, e1: -56, a2: -50, e2: -40, w: -6 }], [340, READY]]); return { ...r, f: t < 240 ? 'ouch' : 'war' }; },
  block: (t) => ({ ...track(t, [[0, READY], [50, { x: -14, b: -4, h: 2, l1: 24, k1: 12, l2: -26, k2: 26, a1: -72, e1: -26, a2: -66, e2: -30, w: -98, sy: 0.95 }, out], [110, { x: -30, b: -7, h: 4, l1: 26, k1: 12, l2: -26, k2: 26, a1: -66, e1: -30, a2: -60, e2: -36, w: -106, sy: 0.96 }, out], [320, READY]]), f: 'war' }),
  throw: (t) => ({ ...track(t, [[0, {}], [140, { b: -16, h: 8, l1: 22, k1: 6, l2: -26, k2: 8, a1: 30, e1: -40, a2: -118, e2: -58, w: 20 }], [220, { x: 26, b: 18, h: -9, l1: 34, k1: 10, l2: -34, k2: 20, a1: 44, e1: -30, a2: -66, e2: -4, w: 30 }, out], [330, { x: 24, b: 14, h: -7, l1: 30, k1: 10, l2: -30, k2: 18, a1: 36, e1: -30, a2: -40, e2: -8, w: 20 }], [470, {}]]), f: 'war' }),
  grab: (t) => ({ ...track(t, [[0, {}], [110, { b: 27, h: 6, sy: 0.93, l1: 4, k1: 44, l2: -34, k2: 50, a1: 34, e1: -30, a2: -46, e2: -8, w: -20 }, out], [240, { b: -5, h: -5, a2: -112, e2: -34, a1: 20, sy: 1.03, y: 24 }, out], [400, {}]]), f: t > 130 ? 'joy' : '' }),
  cheer: (t) => { const q = t % 450; const u = cl((q - 90) / 270); const y = 4 * u * (1 - u); return { ...P({ y: y * 120, sy: q < 90 ? 1 - sin((q / 90) * PI) * 0.1 : 1 + y * 0.04, sx: q < 90 ? 1 + sin((q / 90) * PI) * 0.07 : 1, a1: -232 + y * 10, e1: 4, a2: -116 - y * 10, e2: -26, w: -112 + sin(t / 70) * 9, l1: 8 + y * 12, k1: 4 + y * 60, l2: -10 - y * 26, k2: 6 + y * 56, h: sin(t / 150) * 4 }), f: 'joy' }; },
  warm: (t) => { const s = sin(t / 260); return { ...P({ b: 10, h: 2 + s, sy: 0.96 + s * 0.012, l1: 4, k1: 34, l2: -26, k2: 40, a1: -52 + s * 5, e1: -22, a2: -62 - s * 5, e2: -20, w: 200, off: 1 }), f: 'joy' }; },
  talk: (t) => { const g = (a, b) => io((t % 4200 - a) / 260) * (1 - io((t % 4200 - b) / 260)); const p = g(300, 1500); const q = g(2100, 3300); const say = p + q > 0.5; return { ...P({ ...breathe(t), a2: mix(-14, -48 + sin(t / 150) * 7, max(p, q)), e2: mix(-30, mix(-62, -96, q) + sin(t / 120) * 9, max(p, q)), h: sin(t / 330) * 3 + (say ? -2 : 4 * max(0, sin(t / 260))), b: 3 * p }), f: say && t % 260 < 140 ? 'open' : blink(t) ? 'wink' : 'say' }; },
  wave: (t) => { const u = io(t / 220); return { ...P({ ...breathe(t), a2: mix(-14, -106 + sin(t / 85) * 6, u), e2: mix(-30, -44 + sin(t / 85) * 24, u), b: -3 * u, h: -4 * u + sin(t / 170) * 2 }), f: t % 1600 < 900 ? 'joy' : '' }; },
  nope: (t) => ({ ...P({ h: sin(t / 38) * 9, b: -2, a1: 24, e1: -70, a2: -34, e2: -74 + sin(t / 60) * 8, w: -40 }), f: 'ouch' }),
};
export const ACTS = Object.keys(ACT);
const ARMS = { '': 'shovel', knight: 'knight', set_nut: 'nut', set_frost: 'frost', set_flame: 'flame', set_scarecrow: 'scare' }; const LEN = { shovel: 270, knight: 250, nut: 230, frost: 330, flame: 250, vine_whip: 300, hammer: 260, frost_hoe: 270, thunder_rake: 300, scare: 260, sword: 280 };
const skinOf = (look, wear) => look + (/^set_/.test(wear || '') ? `_${wear}` : ''); const gunOf = (wear) => ARMS[wear || ''] || (PARTS.arms.p[wear] ? wear : 'shovel'); /* wear 写套装（set_*）或武器名 */ const src = (n) => `/sprites/hero/${n}.webp`;
export const manImgs = (look, wears = ['', 'set_nut', 'set_frost', 'set_flame']) => [src('arms'), ...wears.map((w) => src(skinOf(look, w)))];
const FACE = { '': 'h', wink: 'h_wink', say: 'h_say', joy: 'h_joy', ouch: 'h_ouch', war: 'h_war', open: 'h' };
const lim = (x, y, r, l) => [x - sin(r * D) * l, y + cos(r * D) * l];
// 脚底最低的那一点离胯多远：靴子斜着时看脚尖、脚跟哪个低
const reach = (l, k, th, bt) => { const r = (l + k) * D; return th * cos(l * D) + bt * cos(r) + max(-28 * sin(r), 104 * sin(r)); };

export function makeMan() {
  let key = null; let from = null; let cur = null; let t0 = 0; let last = 0;
  function draw(K, o) {
    const { ctx } = K; const n = skinOf(o.look, o.wear); const im = K.img(src(n)); const am = K.img(src('arms')); if (!K.ok(src(n))) return false;
    const now = o.now ?? Date.now(); const gun = gunOf(o.weapon ?? o.wear); o.gun = gun; let q = (ACT[o.act] || ACT.idle)(o.t || 0, o); if (o.legs != null && !q.v) { const g = ACT.run(0, { p: o.legs }); q = { ...q, x: q.x * 0.4, y: g.y, l1: g.l1, k1: g.k1, l2: g.l2, k2: g.k2, sy: g.sy, b: q.b * 0.7 + 5 }; } /* legs：边跑边出手，腿照跑 */ const id = `${o.act}${o.key ?? ''}`; if (id !== key) { from = cur && now - last < 400 && (cur.v || '') === (q.v || '') ? cur : null; key = id; t0 = now; }
    const bl = o.blend ?? 90; if (from && now - t0 < bl) { const u = io((now - t0) / bl); const m = { ...q }; for (const k of KEYS) m[k] = mix(from[k], q[k], u); q = m; } else from = null; cur = q; last = now;
    const A = PARTS[n]; const J = A.j; const S = o.h / TALL; const part = (k, x, y, r = 0, sx = 1, sy = sx, I = im, T = A.p) => { const [ax, ay, w, h, px, py] = T[k]; ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r * D); ctx.scale(sx / Z, sy / Z); ctx.drawImage(I, ax, ay, w, h, -px, -py, w, h); ctx.restore(); };
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(S * (o.face < 0 ? -1 : 1), S); ctx.translate(q.x, -q.y); if (q.r) ctx.rotate(q.r * D);
    const ws = o.ws || 1; if (q.v === 'b') { climbView(ctx, q, J, part, K.ok(src('arms')) && !o.bare ? (x, y, a) => part(gun, x, y, a, 0.72, 0.72, am, PARTS.arms.p) : null); ctx.restore(); return true; }
    const th = J.th * TH; const hip = -max(reach(q.l1, q.k1, th, J.bt), reach(q.l2, q.k2, th, J.bt)); ctx.scale(q.sx, q.sy); const c = cos(q.b * D); const s = sin(q.b * D); const rot = (x, y) => [x * c - y * s, hip + x * s + y * c];
    const leg = (l, k, x, d) => { const [kx, ky] = lim(x, hip, l, th); part(`boot${d}`, kx, ky, l + k); ctx.save(); ctx.translate(x, hip); ctx.rotate(l * D); ctx.scale(1, TH); ctx.rotate(-J.tr * D); part(`thigh${d}`, 0, 0); ctx.restore(); };
    const ua = J.ua * AR; const fa = J.fa * AR; const far = gun === 'bow' || gun === 'slingshot'; let sh1 = rot(J.sh[0] + 6, J.sh[1] + 12); let sh2 = rot(J.sh[0] + 104, J.sh[1] + 14); if (far) [sh1, sh2] = [sh2, sh1]; /* 弓、弹弓：远的手举着，近的手拉 */ const el1 = lim(...sh1, q.a1 + q.b, ua); const r1 = q.a1 + q.e1 + q.b; const ha1 = lim(...el1, r1, fa); 
    const W = () => { if (q.off || o.bare || !K.ok(src('arms'))) return; const r = q.w * D; const gx = ha1[0] - cos(r) * 14; const gy = ha1[1] - sin(r) * 14; if (gun === 'bow') string(ctx, gx, gy, q.w, q.pl, (x, y, a) => part('arrow', x, y, a, 1, 1, am, PARTS.arms.p)); part(gun, gx, gy, q.w, ws, ws, am, PARTS.arms.p); };
    let a2 = q.a2 + q.b; let r2 = q.a2 + q.e2 + q.b; if (q.two > 0.02) { const r = q.w * D; const tx = ha1[0] + cos(r) * q.tw - sh2[0] - (gun === 'bow' ? cos(r) * 88 * q.pl : 0); const ty = ha1[1] + sin(r) * q.tw - sh2[1] - (gun === 'bow' ? sin(r) * 88 * q.pl : 0); const d = min(ua + fa - 2, max(abs(fa - ua) + 2, hypot(tx, ty))); const dir = atan2(-tx, ty) / D; const g = acos(max(-1, min(1, (ua * ua + d * d - fa * fa) / (2 * ua * d)))) / D; const na = dir + g; const [ex, ey] = lim(0, 0, na, ua); const nr = atan2(-(tx - ex), ty - ey) / D; const near = (a, b) => b + (((a - b) % 360) + 540) % 360 - 180; a2 = mix(a2, near(na, a2), q.two); r2 = mix(r2, near(nr, r2), q.two); }
    const arm = (sh, a, el, r, d) => { part(`fore${d}`, ...el, r - J.fr, AR); part(`slv${d}`, ...sh, a - J.ur, AR); }; const el2 = lim(...sh2, a2, ua);
    if (!far) arm(sh2, a2, el2, r2, 2); leg(q.l2, q.k2, 20, '2'); leg(q.l1, q.k1, -16, ''); part('body', -14, hip + 12, q.b);
    const [nx, ny] = rot(J.nk[0] - 14, J.nk[1] + 14); part(FACE[q.f || ''] || 'h', nx, ny, q.b * 0.4 + q.h); W(); if (q.tr) trail(ctx, q.tr, sh1, (LEN[gun] || 260) * ws + ua + fa * 0.7); arm(sh1, q.a1 + q.b, el1, r1, ''); if (far) arm(sh2, a2, el2, r2, ''); ctx.restore(); return true;
  }
  return { draw, get pose() { return cur; }, reset() { key = null; cur = null; } };
}
// 背着身爬梯子：左右手一上一下，对面的脚跟着抬
function climbView(ctx, q, J, part, gun) {
  const hip = -186; const up = (c) => (c + 1) / 2; const c = cos(q.b * D); const s = sin(q.b * D); const rot = (x, y) => [x * c - y * s, hip + x * s + y * c]; const side = (g, fn) => { ctx.save(); if (g < 0) ctx.scale(-1, 1); fn(); ctx.restore(); };
  for (const [g, u] of [[1, up(q.c2)], [-1, up(q.c1)]]) side(g, () => part('b_leg', -30, hip + 22 - u * 46, -20 + u * 12, 0.92, 0.94 - u * 0.12));
  for (const [g, u] of [[1, up(q.c1)], [-1, up(q.c2)]]) { const [sx, sy] = rot((J.bs + 6) * g, -126); side(g, () => part('b_arm', sx * g, sy, 4 + u * 32, 1.04, 1)); }
  part('b_body', 0, hip + 8, q.b); if (gun) { const [gx, gy] = rot(66, -18); gun(gx, gy, -128 + q.b); } const [nx, ny] = rot(0, -140); part('b_head', nx, ny, q.b + q.h);
}
// 弓弦：平时是直的，拉开时折一下，搭着一支箭
function string(ctx, x, y, a, pl, arrow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a * D); const px = -84 - 88 * pl; for (const [c, w] of [['#3c2a0c', 11], ['#8ccf38', 5.5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-39, -163); ctx.lineTo(px, -8); ctx.lineTo(-69, 140); ctx.stroke(); } if (pl > 0.3) arrow(px - 4, -4, 0); ctx.restore();
}
// 武器划过的光：一条越往后越细越淡的弯月
function trail(ctx, tr, [x, y], R0) {
  const u = cl(tr.u); ctx.save(); ctx.translate(x, y); if (tr.jab) { ctx.globalAlpha *= (1 - u) * 0.8; ctx.fillStyle = '#fff4c8'; for (const [d, w] of [[-34, 7], [0, 11], [34, 7]]) { ctx.beginPath(); ctx.moveTo(90, d); ctx.lineTo(R0 * (0.7 + 0.45 * out(u)), d - w); ctx.lineTo(R0 * (0.7 + 0.45 * out(u)), d + w); ctx.fill(); } ctx.restore(); return; }
  const R = R0 * (tr.big ? 1.06 : 0.96); const a1 = mix(tr.f, tr.g, out(u * 1.7)) * D; const a0 = mix(tr.f, tr.g, out(max(0, u - 0.35) * 1.5)) * D; const N = 16; const al = ctx.globalAlpha * (1 - u * u);
  const cs = tr.c || ['#ffd978', '#fff3bd', '#ffffff']; for (const [c, a, r1, w] of [[cs[0], 0.5, 1, 120], [cs[1], 0.6, 0.985, 78], [cs[2], 0.85, 0.97, 34]]) { ctx.globalAlpha = al * a; ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= N; i++) { const q = mix(a0, a1, i / N); ctx.lineTo(cos(q) * R * r1, sin(q) * R * r1); } for (let i = N; i >= 0; i--) { const p = i / N; const q = mix(a0, a1, p); const k = R * r1 - w * p * (1 - u * 0.5); ctx.lineTo(cos(q) * k, sin(q) * k); } ctx.closePath(); ctx.fill(); } ctx.restore();
}
