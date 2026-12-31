// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城、爬塔里怪的动作（2026-12-26）：每只怪只有两张图（平时、出招），这里把「平时」那张分成身子和腿、翅膀、尾巴，用斜切带着动
// 规则（dgrun.js）只用上半截的 gaitOf / pulse（蹦着走的怪，落地时不许往前滑）；画面（dgrun-ui.js）用 makeMobs
// 所有的图都朝左、脚踩在图高 85% 的地方；下面的数都是图上的比例
import { runBossPose } from '../../web/boss-pose.js';
const FOOT = 0.85;
// legs 迈腿：h 胯多高，cut 两条腿从哪里分开（四条腿写三个），fix 最前面那块是武器 / 钳子，不跟着迈；k 步子多大
// robe 长袍 / 披风：底下看不出腿，左右小步；fly 拍翅膀：l / r 左右翅膀根；buzz 快速抖翅膀：top 以上是翅膀
// hop 一蹦一蹦；ooze 一伸一缩地爬；worm 身子起波浪；float 上面一张一收，下面的须子慢半拍
const legs = (h, cut, o = {}) => ({ g: 'legs', h, cut, k: 0.62, ...o });
export const GAIT = {
  boss_castle: { g: 'robe', h: 0.5, k: 0.07 }, boss_mush: legs(0.74, [0.43], { k: 0.5 }), boss_cellar: legs(0.765, [0.512], { k: 0.8 }), boss_ice: legs(0.765, [0.5], { k: 0.8 }), boss_lava: legs(0.75, [0.495], { k: 0.7 }), // 12-31 新图量的
  zombie_normal: legs(0.74, [0.55]), zombie_cone: legs(0.74, [0.48]), zombie_bucket: legs(0.72, [0.4]), zombie_pole: { g: 'hop' }, zombie_bat: { g: 'fly', l: 0.3, r: 0.56 }, // 花园怪的新样子（小芽进化里走路用）
  mob_beach_crab: legs(0.68, [0.434, 0.56, 0.706, 0.812], { fix: 1, k: 0.4 }), mob_beach_gull: { g: 'fly', r: 0.46 },
  mob_castle_drummer: legs(0.72, [0.5]), mob_castle_gargoyle: legs(0.76, [0.562]), mob_castle_hound: legs(0.66, [0.284, 0.525, 0.759], { run: 1 }), mob_castle_jester: legs(0.68, [0.528]), mob_castle_knight: legs(0.72, [0.284, 0.559], { fix: 1 }), mob_castle_mage: legs(0.72, [0.469], { k: 0.45 }),
  mob_cellar_crow: { g: 'fly', l: 0.2, r: 0.5 }, mob_cellar_potato: legs(0.7, [0.534]), mob_cellar_pumpkin: legs(0.74, [0.575]), mob_cellar_rat: legs(0.7, [0.456]), mob_cellar_scarecrow: legs(0.68, [0.55]), mob_cellar_worm: { g: 'worm' },
  mob_farm_cabbage: legs(0.62, [0.609], { k: 0.45 }), mob_farm_mole: legs(0.74, [0.5]),
  mob_ice_hedgehog: legs(0.7, [0.334, 0.672]), mob_ice_penguin: { g: 'ooze', k: 0.6 }, mob_ice_snowball: { g: 'hop', roll: 1 }, mob_ice_snowman: { g: 'hop' }, mob_ice_sprite: { g: 'fly', l: 0.24, r: 0.56 }, mob_ice_walrus: legs(0.74, [0.5]),
  mob_lava_cactus: legs(0.76, [0.469], { k: 0.8 }), mob_lava_chili: legs(0.66, [0.55], { run: 1 }), mob_lava_golem: legs(0.74, [0.472]), mob_lava_lizard: legs(0.7, [0.256, 0.666]), mob_lava_moth: { g: 'fly', r: 0.5 }, mob_lava_slime: { g: 'ooze' },
  mob_meadow_squirrel: legs(0.72, [0.5], { run: 1 }), mob_meadow_stump: legs(0.7, [0.469]), mob_moon_lantern: legs(0.72, [0.5]), mob_moon_owl: legs(0.72, [0.481]),
  mob_mush_bat: { g: 'fly', l: 0.3, r: 0.56 }, mob_mush_jelly: { g: 'float', h: 0.4 }, mob_mush_shaman: legs(0.72, [0.266, 0.566], { fix: 1 }), mob_mush_snail: { g: 'ooze' }, mob_mush_spore: { g: 'hop' }, mob_mush_toad: { g: 'hop' },
  mob_orchard_hornet: { g: 'buzz', top: 0.5 }, mob_orchard_worm: { g: 'hop' }, mob_snow_husky: legs(0.68, [0.25, 0.478, 0.706], { run: 1 }), mob_snow_yeti: legs(0.72, [0.316, 0.662]), mob_volcano_ember: { g: 'hop' }, mob_volcano_turtle: legs(0.74, [0.35, 0.659]),
};
const NAME = /\/([a-z_0-9]+?)\.webp/; const DEF = { g: 'hop' };
export const gaitOf = (e) => GAIT[NAME.exec(e.img)?.[1]] || DEF;
export const airborne = (e) => /fly|buzz|float/.test(gaitOf(e).g);

const { sin, cos, PI, abs, min, max, hypot, exp } = Math; const clamp = (v, a = 0, b = 1) => max(a, min(b, v)); const out = (u) => 1 - (1 - clamp(u)) ** 3;
// 蹦：先蹲（22%）、腾空（50%）、落地压一下；只有腾空时往前走。爬：伸出去时快、收回来时慢。一圈平均下来和原来一样快
export function pulse(e, s, go) {
  const g = gaitOf(e).g; if (g !== 'hop' && g !== 'ooze') return 1; e.gp ??= Math.random(); const u = e.gp % 1; if (go || u > 0.22) e.gp += s * (g === 'hop' ? 1.75 : 1.1);
  return g === 'hop' ? (u > 0.22 && u < 0.72 ? 2 : 0) : 1 + 0.75 * sin(u * 2 * PI);
}

// ---------- 画面 ----------
export function makeMobs({ ctx, img, ok, hero, ghost = true, poses = false }) {
  const mem = new WeakMap(); const dead = [];
  const of = (e) => { let v = mem.get(e); if (!v) { v = { x: e.x, y: e.y, ph: Math.random(), amt: 0, f: e.face > 0 ? -1 : 1, st: e.st, lean: 0, lv: 0, sy: 1, sv: 0, dx: 0, dv: 0, act: 9e3, bite: 9e3, hurt: 9e3, pop: 9e3, land: 9e3, tr: [], trT: 0, wing: Math.random() * 6 }; mem.set(e, v); } return v; };
  // 图上的一块（比例），按「脚底中心」当原点画；四周多取一点点，接缝才看不见
  const piece = (i, q, x0, y0, x1, y1) => { const w = i.width; const h = i.height; const o = 1.5; const a = max(0, x0 * w - o); const b = max(0, y0 * h - o); const c = min(w, x1 * w + o); const d = min(h, y1 * h + o); if (c > a && d > b) ctx.drawImage(i, a, b, c - a, d - b, (a - w / 2) * q, (b - h * FOOT) * q, (c - a) * q, (d - b) * q); };
  const tf = (a, b, c, d, e, f, fn) => { ctx.save(); ctx.transform(a, b, c, d, e, f); fn(); ctx.restore(); };
  // 整个身子：斜一点、压扁拉长，脚不动
  const whole = (i, q, P) => tf(P.sx, 0, P.lean, P.sy, 0, 0, () => piece(i, q, 0, 0, 1, 1));
  const DRAW = {
    legs(i, q, G, P, v) {
      const H = i.height * q; const L = (FOOT - G.h) * H; const A = G.k * L * v.amt; const n = G.cut.length + 1; const xs = [0, ...G.cut, 1]; const f = v.ph * 2 * PI; const up = (n > 2 ? 0.05 : 0.1) * L * v.amt * (1 - cos(f * 2)) - (1 - P.sy) * L * 0.9;
      // 后面的腿先画。腿：胯那条线不动，脚往前往后、抬起来
      for (let j = n - 1; j >= 0; j--) { const fix = j < (G.fix || 0); const m = j - (G.fix || 0); const w = f + (m % 2 ? PI : 0) + (n > 3 && m > 1 ? 0.7 : 0); const off = fix ? 0 : -A * cos(w); const lift = fix ? 0 : max(0, -sin(w)) * 0.5 * L * v.amt; const c = off / L; tf(1, 0, c, (L + up - lift) / L, off, -lift, () => piece(i, q, xs[j], G.h, xs[j + 1], 1)); }
      tf(P.sx, n > 2 ? 0.035 * v.amt * sin(f * (G.run ? 1 : 2)) : 0, P.lean + 0.03 * v.amt * sin(f), P.sy, P.lean * L * 0.5 + 0.03 * v.amt * sin(f) * L, -L - up + L * P.sy, () => piece(i, q, 0, 0, 1, G.h + 0.012));
    },
    robe(i, q, G, P, v) { const H = i.height * q; const L = (FOOT - G.h) * H; const f = v.ph * 2 * PI; const off = -G.k * H * v.amt * cos(f); const up = 0.035 * H * v.amt * abs(sin(f)); ctx.save(); ctx.translate(0, -up); tf(P.sx, 0, off / L, P.sy, off, 0, () => piece(i, q, 0, G.h, 1, 1)); tf(P.sx, 0, P.lean, P.sy, P.lean * L, 0, () => piece(i, q, 0, 0, 1, G.h)); ctx.restore(); },
    fly(i, q, G, P, v) { // 翅膀绕着根往上往下拍：往下快、往上慢
      const W = i.width * q; const w = v.wing; const m = 0.5 * sin(w + 0.5 * sin(w)); const at = (x) => (x - 0.5) * W; const l = G.l || 0; ctx.save(); ctx.transform(P.sx, 0, P.lean, P.sy, 0, 0); ctx.translate(0, 0.045 * W * sin(w - 1.3)); const fold = 1 - 0.14 * abs(cos(w));
      const xr = at(G.r); tf(fold, -m, 0, 1, xr * (1 - fold), m * xr, () => piece(i, q, G.r, 0, 1, 1)); if (l) { const xl = at(l); tf(fold, m, 0, 1, xl * (1 - fold), -m * xl, () => piece(i, q, 0, 0, l, 1)); } piece(i, q, l, 0, G.r, 1); ctx.restore();
    },
    buzz(i, q, G, P, v) { const y = (G.top - FOOT) * i.height * q; const s = 0.82 + 0.3 * sin(v.wing * 4.5); ctx.save(); ctx.transform(P.sx, 0, P.lean, P.sy, 0, 2.5 * sin(v.wing * 0.5)); tf(1, 0, 0.12 * cos(v.wing * 4.5), s, -0.12 * cos(v.wing * 4.5) * y, y * (1 - s), () => piece(i, q, 0, 0, 1, G.top)); piece(i, q, 0, G.top, 1, 1); ctx.restore(); },
    float(i, q, G, P, v) { // 伞一张一收往上窜，须子一节一节跟着摆
      const H = i.height * q; const w = v.wing * 0.55; const s = sin(w); const y = (G.h - FOOT) * H; ctx.save(); ctx.transform(P.sx, 0, P.lean, P.sy, 0, -0.045 * H * sin(w - 0.9)); const a = 1 + 0.07 * s; const b = 1 - 0.08 * s; tf(a, 0, 0, b, 0, y * (1 - b), () => piece(i, q, 0, 0, 1, G.h)); const N = 6; const step = (1 - G.h) / N; const X = (k) => 0.07 * H * (k / N) * sin(w - k * 0.62); for (let k = 0; k < N; k++) { const y0 = (G.h + k * step - FOOT) * H; const c = (X(k + 1) - X(k)) / (step * H); tf(1, 0, c, 1, X(k) - c * y0, 0, () => piece(i, q, 0, G.h + k * step, 1, G.h + (k + 1) * step)); } ctx.restore();
    },
    worm(i, q, G, P, v) { const W = i.width * q; const N = 8; const w = v.ph * 2 * PI; const a = 0.055 * W * (0.25 + 0.75 * v.amt); const Y = (k) => -a * (1 + sin(w - k * 0.95)); ctx.save(); ctx.transform(P.sx, 0, P.lean, P.sy, 0, 0); for (let k = 0; k < N; k++) { const x0 = (k / N - 0.5) * W; const b = (Y(k + 1) - Y(k)) / (W / N); tf(1, b, 0, 1, 0, Y(k) - b * x0, () => piece(i, q, k / N, 0, (k + 1) / N, 1)); } ctx.restore(); },
    ooze(i, q, G, P, v, e) { const u = ((e.gp || 0) % 1) * 2 * PI; const s = (G.k || 1) * 0.12 * v.amt * sin(u) + 0.02 * sin(v.wing * 0.4); const W = i.width * q; tf(P.sx * (1 + s), 0, P.lean, P.sy * (1 - s * 0.8), W * 0.32 * s, 0, () => piece(i, q, 0, 0, 1, 1)); },
    hop(i, q, G, P) { whole(i, q, P); },
  };
  // 蹦到多高（像素）和身子的胖瘦
  const jump = (e, v) => { if (gaitOf(e).g !== 'hop') return [0, 0]; const u = (e.gp || 0) % 1; if (e.st !== 'walk' || e.stun > 0) return [0, 0]; if (u < 0.22) return [0, -0.2 * sin((u / 0.22) * PI) * v.amt]; if (u < 0.72) { const z = (u - 0.22) / 0.5; return [z * (1 - z) * 4 * e.size * 0.24, 0.1 * cos(z * PI) ** 2]; } return [0, -0.2 * sin(((u - 0.72) / 0.28) * PI)]; };

  // 往前推一帧：走了多远、该摆什么样。前倾 / 压扁 / 前冲都用弹簧跟过去，停下时会晃一下再稳住
  function step(e, dt, T) {
    const v = of(e); v.dt = dt; const s = dt / 1000; const G = gaitOf(e); const mx = e.x - v.x; const my = e.y - v.y; const go = hypot(mx, my); v.x = e.x; v.y = e.y; const f0 = e.face > 0 ? -1 : 1; v.f += (f0 - v.f) * (1 - exp(-dt / 45)); if (abs(f0 - v.f) < 0.03) v.f = f0;
    const walk = (e.st === 'walk' || e.st === 'rush') && !(e.stun > 0) && go < 40; const sp = walk && dt > 0 ? go / s : 0; v.amt += (clamp(sp / 26) - v.amt) * (1 - exp(-dt / 90)); if (sp > 3) v.ph += (go / (e.size * (G.g === 'robe' ? 0.75 : G.run ? 0.78 : 0.6))) * (mx * e.face < -0.6 * abs(my) - 0.01 ? -1 : 1);
    v.wing += s * (e.stun > 0 ? 3 : e.st === 'rush' ? 26 : 13 + min(9, sp * 0.09)); for (const k of ['act', 'bite', 'hurt', 'pop', 'land']) v[k] += dt;
    if (e.st !== v.st) { if (v.st === 'under') v.pop = 0; if (v.st === 'air' && e.st !== 'air') { v.land = 0; v.sv -= 5; } if (v.st === 'rush') v.sv += 1.5; v.st = e.st; }
    let lean = 0.1 * v.amt; let sy = 1; let dx = 0; let b = false; let swell = 0; let lit = 0;
    if (e.stun > 0) lean = 0.07 * sin(T / 260);
    else if (e.st === 'wind' || (e.st === 'cast' && e.t < 420)) { const u = clamp(1 - e.t / (e.wT || (e.kind === 'boss' ? 700 : 520))); const w = out(u * 1.5); lean = -0.24 * w; sy = 1 - 0.13 * w; dx = -0.1 * e.size * w; b = u > 0.45 || e.ai === 'lob'; lit = 0.32 * u; if (e.ai === 'bomb') { swell = 0.24 * u + 0.05 * u * sin(T / 45); lean = 0; sy = 1; dx = 0; } } // 往后缩，攒劲
    else if (e.st === 'rush') { lean = 0.34; sy = 0.93; b = true; } else if (e.st === 'air') { const z = clamp(e.air / e.airT); sy = 1 + 0.12 * cos(z * PI) ** 2; lean = 0.2 * cos(z * PI); b = true; } else if (e.st === 'rest') sy = 1 + 0.022 * sin(T / 210 + e.hop); else if (e.guard > 0) { sy = 0.92; lean = -0.05; } else sy = 1 + 0.014 * (1 - v.amt) * sin(T / 300 + e.hop);
    const hit = min(v.act, v.bite); if (hit < 260 && e.st !== 'rush' && e.st !== 'air') { b = true; if (hit < 110) { lean = 0.42; dx = (v.bite < 260 ? 0.24 : 0.15) * e.size; sy = 1.05; } else { lean = 0.12; dx = 0.04 * e.size; } } // 打出去那一下往前探
    const k = v.act < 110 || v.bite < 110 ? 900 : 330; const c = k > 500 ? 40 : 23; const h = min(s, 0.034); for (let i = 0; i < 2; i++) { const q = h / 2; v.lv += ((lean - v.lean) * k - v.lv * c) * q; v.lean += v.lv * q; v.sv += ((sy - v.sy) * k - v.sv * c) * q; v.sy += v.sv * q; v.dv += ((dx - v.dx) * k - v.dv * c) * q; v.dx += v.dv * q; }
    const [up, sq] = jump(e, v); v.b = b; v.up = up; v.lit = lit; const S = clamp(v.sy + sq, 0.6, 1.35); const sx = (1 + (1 - S) * 0.75) * (1 + swell); v.P = { lean: v.lean, sy: S * (1 + swell), sx };
    v.trT += dt; if (e.st === 'rush' || (e.st === 'air' && e.kind === 'boss')) { if (v.trT > 38) { v.trT = 0; v.tr.push({ x: e.x, y: e.y, t: 190, f: v.f }); } } v.tr = v.tr.filter((o) => (o.t -= dt) > 0);
    return v;
  }
  const fly = (e, T) => (airborne(e) && !(e.stun > 0) ? 13 + 3 * sin(T / 260 + e.hop) : 0);
  // 画一只：air 是跳起来 / 飞着离地多高
  function draw(e, dt, T, imgB, air) {
    const a = img(e.img); if (!ok(a)) { step(e, dt, T); return false; } const v = step(e, dt, T); const bi = v.b && imgB ? img(imgB) : null; const pu = poses && e.kind === 'boss' ? runBossPose(e.img, e, v) : null; const pi = pu && img(pu); const ps = pi && ok(pi) ? pi : null; /* 12-31 有姿势图的大王：每个动作一张画，不切腿 */ const i = ps || (bi && ok(bi) ? bi : a); const G = gaitOf(e); const q = e.size / max(a.width, a.height); const y = e.y + e.size * 0.03 - air - v.up;
    const face = (f) => (abs(f) < 0.16 ? 0.16 * (f < 0 ? -1 : 1) : f); const go = (P) => { if (ps) whole(i, q, { lean: P.lean * 0.3, sx: 1 + (P.sx - 1) * 0.5, sy: 1 + (P.sy - 1) * 0.5 }); else if (i === bi || e.st === 'air' || e.st === 'cast') whole(i, q, P); else (DRAW[G.g] || DRAW.hop)(i, q, G, P, v, e); };
    if (ghost) for (const o of v.tr) { ctx.save(); ctx.globalAlpha *= (o.t / 190) * 0.28; ctx.translate(o.x, o.y + e.size * 0.03 - air); ctx.scale(face(o.f), 1); whole(i, q, v.P); ctx.restore(); }
    ctx.save(); ctx.translate(e.x - v.f * v.dx, y); ctx.scale(face(v.f), 1); if (G.roll && e.st === 'rush') { const r = e.size * 0.36; ctx.translate(0, -r); ctx.rotate(-T / 70); ctx.translate(0, r); }
    if (v.pop < 240) { const u = v.pop / 240; const s = 0.15 + out(u) * 0.85 + 0.22 * sin(u * PI); ctx.scale(1, s); } /* 从土里钻出来 */
    go(v.P); const lit = e.flash > 0 ? 0.65 : v.lit; if (lit > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= lit; go(v.P); } ctx.restore(); return true;
  }
  // 规则那边发生的事
  const act = (e) => { const v = of(e); if (v.act > 210) { v.act = 0; v.sv += 1.2; } }; const bite = (e) => { const v = of(e); if (v.bite > 300) v.bite = 0; };
  const hurt = (e) => { const v = of(e); if (v.hurt < 90) return; v.hurt = 0; const p = hero(); const d = (e.x - p.x) * v.f > 0 ? -1 : 1; const m = e.kind === 'boss' ? 0.35 : 1; v.lv += d * 3.6 * m; v.dv += d * 75 * m; v.sv -= 1.6 * m; };
  // 倒下：往打它的反方向仰过去，弹一下，再淡掉；飞的掉下来，软的摊平
  const die = (e, air) => { if (e.pop || dead.length > 13) return; const v = of(e); const p = hero(); dead.push({ e, x: e.x, y: e.y, air: air + (v.up || 0), f: v.f, d: e.x < p.x ? -1 : 1, t: 0, T: e.kind === 'boss' ? 1300 : 620, soft: /ooze|float/.test(gaitOf(e).g) }); };
  const corpses = (dt, imgB) => { for (let n = dead.length - 1; n >= 0; n--) { const o = dead[n]; o.t += dt; if (o.t >= o.T) { dead.splice(n, 1); continue; } const e = o.e; const b = imgB(e.img); const bi = b && img(b); const pu = poses && e.kind === 'boss' ? runBossPose(e.img, e, {}, o.t / o.T) : null; const ps = pu && ok(img(pu)) ? img(pu) : null; const i = ps || (bi && ok(bi) ? bi : img(e.img)); if (!ok(i)) continue; const a0 = img(e.img); const q = e.size / max(a0.width || 1, a0.height || 1); const u = o.t / o.T; const r = clamp(u / 0.42); const bump = u > 0.42 && u < 0.66 ? sin(((u - 0.42) / 0.24) * PI) : 0; const slide = o.d * out(u * 1.6) * e.size * 0.42; ctx.save(); ctx.globalAlpha *= u > 0.6 ? (1 - u) / 0.4 : 1; ctx.translate(o.x + slide, o.y + e.size * 0.03 - o.air * (1 - r * r) - sin(r * PI) * e.size * 0.16 - bump * e.size * 0.05); if (o.soft) { ctx.scale(o.f * (1 + 0.45 * r), 1 - 0.7 * r); } else if (ps) ctx.scale(o.f * (1 + 0.07 * bump), 1 - 0.1 * bump); else { ctx.rotate(o.d * (r * r * 1.42 - bump * 0.12)); ctx.scale(o.f, 1); } piece(i, q, 0, 0, 1, 1); if (o.t < 90) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; piece(i, q, 0, 0, 1, 1); } ctx.restore(); } };
  return { draw, act, bite, hurt, die, corpses, fly, of, clear: () => { dead.length = 0; } };
}
