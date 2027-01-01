// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 两样大的：格斗家的武神、枪手背后的大炮（2027-01-02，TAI-113；什么时候出来、多疼在 pas-rule.js）。都画在人和怪后面、地上的红圈下面，不挡脸、不挡大王的提示
//   武神是整张画的姿势（fxp_god，每格在哪儿看 pas-art.js），大炮是零件加关节、每一帧现摆（fxp_guns）。两张图和位置由 scripts/ship-dunpas2.py 出
import { GODA, GUNA, FAR } from './pas-art.js';
const { min, max, sin, cos, PI, exp, floor, random, sqrt } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const eo = (u) => 1 - (1 - cl(u)) ** 3; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const over = (u) => { u = cl(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
// ---- 武神：站在主角身后 BACK，比主角慢 LAG 毫秒打出去。一招两格：先蓄，主角真打中的那一刻再过 LAG 换成出手，停住、收回
const HT = 314; const AX = 450 / 1024; const AY = 904 / 960; const BACK = 74; const LAG = 46; const IN = 380; const OUT = 620;
const TL = { p1: [-6, 30, 190, 70, 260], p2: [-6, 32, 190, 70, 260], kick: [-4, 26, 220, 90, 300], up: [-4, 22, 260, 60, 300], slam: [-8, 34, 330, 0, 400] }; // [往后收多少, 往前送多少, 出手停几毫秒, 收回几毫秒, 没打到时最晚第几毫秒也出手]
const MAP = { a1: 'p1', a2: 'p2', a3: 'slam', a4: 'slam', up: 'up', thrust: 'p2', s1: 'up', s2: 'kick', s4: 'slam', s0: 'slam', s5: 'p2', s6: 'p2', s8: 'p1', cradle: 'kick', flash: 'kick' };
export function makeGod({ c, sx, sy, img, ok, H, slam }) {
  let on = 0; let t = 0; let P = null; let x = 0; let y = 0; let vx = 0; let face = 1; let last = ''; let lt = 0; let act = null; let at = 0; let go = 0; let hit = null; let push = 0; let old = []; let T = 0; let n = 0;
  const pic = (k, f, X, Y, a, o = {}) => { const im = img('fxp_god'); const b = GODA[k][f]; if (!ok(im) || a < 0.01) return; const s = HT / 540; c.save(); c.globalAlpha = a; c.translate(X, Y); c.scale(face * (o.sx || 1), o.sy || 1); if (o.sk) c.transform(1, 0, o.sk, 1, 0, 0); c.drawImage(im, b[0], b[1], b[2], b[3], (b[4] - AX * 576) * s, (b[5] - AY * 540) * s, b[2] * s, b[3] * s); c.restore(); };
  const set = (k, f, p) => { if (!P || P[0] !== k || P[1] !== f) { if (P) old.push({ n: P[0], f: P[1], x, t: 0 }); P = [k, f, 0]; if (k === 'slam' && f) slam(x + face * 120, y); } push = p; };
  const start = (k) => { act = k; at = 0; go = 0; hit = null; };
  return {
    get on() { return on > 0; }, reset() { on = 0; P = act = null; old = []; },
    punch() { if (on !== 1 || t * 1000 < 300) return; if (!act || (go && at - go > 90)) start(MAP[H().act] || (n++ % 2 ? 'p2' : 'p1')); if (hit == null) hit = at; }, // 主角真的打中了
    step(dt, live) { T += dt; if (live && !on) { const h = H(); on = 1; t = 0; face = h.face; x = h.x - face * BACK; y = h.y; vx = 0; P = act = null; old = []; last = h.act; } if (!on) return; if (!live && on === 1) { on = 2; t = 0; act = null; }
      t += dt; const h = H(); const ms = t * 1000; for (const k of old) k.t += dt; old = old.filter((k) => k.t < 0.13); if (P) P[2] += dt; if (h.act !== last || (h.act && h.t < lt)) { last = h.act; if (on === 1 && ms > 300 && MAP[h.act]) start(MAP[h.act]); } lt = h.t || 0;
      if (on === 2) { const u = ms / OUT; if (u >= 1) { on = 0; return; } set('out', u < 0.34 ? 0 : u < 0.66 ? 1 : 2, 0); } else if (ms < IN) set('in', ms < 110 ? 0 : ms < 240 ? 1 : 2, 0);
      else if (act) { at += dt * 1000; const L = TL[act]; if (!go && at >= (hit != null ? hit + LAG : L[4])) go = at; const v = go ? at - go : -1; if (v < 0) set(act, 0, L[0]); else if (v < L[2]) set(act, 1, L[1]); else if (v < L[2] + L[3]) set(act, 0, 6); else { act = null; set('idle', 1, 0); } } else set('idle', sin(T * 3.1) > 0 ? 0 : 1, 0);
      if (!act && face !== h.face) face = h.face; const to = h.x - face * BACK + face * push; const K = act ? 420 : 120; const d = min(dt, 0.03); vx += ((to - x) * K - vx * 2 * sqrt(K) * 0.82) * d; x += vx * d; y += (h.y - y) * min(1, dt * 10); },
    draw() { if (!on || !P) return; const A = 0.84; const u = t * 1000; const a = on === 2 ? A * (1 - cl((u - 420) / 200)) : A * eo(u / 120); for (const k of old) pic(k.n, k.f, sx(k.x), sy(y), a * 0.42 * (1 - k.t / 0.13)); const q = P[2] < 0.05 && push > 15 ? 1 - P[2] / 0.05 : 0; const br = P[0] === 'idle' ? sin(T * 3.1) * 0.006 : 0; pic(P[0], P[1], sx(x), sy(y), a, { sx: 1 + q * 0.06, sy: 1 + br - q * 0.02, sk: -q * 0.05 }); },
  };
}
// ---- 大炮：背包落到背上 → 四条手臂一条接一条甩上来 → 炮口「咔」地翻平（过一点再弹回来）→ 开火。角度 0 朝前、90 朝上，[收着, 张开]；t 哪一条先动（毫秒）
const K = 0.37; const PK = [-22, 82]; // 零件图 1 像素画多大；背包在人身后多远、多高
// 四样张在四个角：导弹一前一后在头顶上方，一挺机枪在头前上方、一挺在腰前；脸和手里的枪那一块空着
const SET = { podB: { far: 1, arm: 'arm', from: 0, l: 0.95, dx: -8, dz: 0, a: [268, 168], w: [96, 14], t: 50 }, gatB: { far: 1, arm: 'arm', from: 0, l: 1.02, dx: 2, dz: 2, a: [258, 66], w: [110, 0], t: 90 }, podA: { arm: 'arm', from: 0, l: 1.1, dx: 0, dz: 0, a: [256, 112], w: [100, 12], t: 130 }, gatA: { arm: 'arm2', from: 1, l: 0.85, dx: 0, dz: 30, a: [190, 348], w: [86, 0], t: 180 } };
export function makeGuns({ c, sx, sy, img, ok, H, bit, cell }) {
  let S = null; let T = 0; const im = () => img('fxp_guns');
  const part = (p, far, X, Y, a, s, j0) => { const r = (-a * PI) / 180; const k = K * s; c.save(); c.translate(X, Y); c.rotate(r); c.scale(k, k); c.drawImage(im(), p.r[0], p.r[1] + (far ? FAR : 0), p.r[2], p.r[3], -p.j[j0][0], -p.j[j0][1], p.r[2], p.r[3]); c.restore(); const e = p.j[1 - j0]; const dx = (e[0] - p.j[j0][0]) * k; const dy = (e[1] - p.j[j0][1]) * k; return [X + dx * cos(r) - dy * sin(r), Y + dx * sin(r) + dy * cos(r)]; };
  const one = (id, ox, oy) => { const q = SET[id]; const G = S.g[id]; const gat = id[0] === 'g'; const ms = S.on === 1 ? S.t * 1000 : 480 - S.t * 1500; const u = io((ms - q.t) / 210); const v = (S.on === 1 ? over : io)((ms - q.t - 120) / 190); const sw = S.sw * (q.from ? 0.5 : 1); const a = q.a[0] + (q.a[1] - q.a[0]) * u + sw * 9 + sin(T * 2.4 + (q.far ? 1 : 0)) * 1.2 * u; const sc = 0.72 + 0.28 * u; const P = GUNA.pack; const J = P.j[q.from]; const e = part(GUNA[q.arm], q.far, ox + (J[0] - P.r[2] / 2) * K + q.dx, oy + (J[1] - P.r[3] / 2) * K - q.dz, a, sc * q.l, 0); const wa = q.w[0] + (q.w[1] - q.w[0]) * v + sw * 5 + G.r * (gat ? 1.5 : 9); G.m = part(GUNA[gat ? (floor(S.spin) % 2 ? 'gat2' : 'gat') : G.n > 0 ? 'pod' : 'pod0'], q.far, e[0] - G.r * (gat ? 5 : 7), e[1], wa, sc * (gat ? 0.88 : 0.92), 0); G.ok = v > 0.98 && S.on === 1; return G.m; };
  const at = (k) => { const h = H(); const m = S?.g[k].m; return m ? [h.x + m[0] * S.fc, h.z - m[1]] : null; };
  return {
    get on() { return !!S; }, reset() { S = null; },
    mouth() { return S ? at(S.tog ? 'gatA' : 'gatB') : null; }, // 刚开火的那挺机枪口在哪儿
    shot() { if (S) S.hot = 0.16; }, launch() { if (!S) return null; S.pt = !S.pt; const k = S.pt ? 'podA' : 'podB'; S.g[k].r = 1; return at(k); }, // 有怪打才转起来开火；导弹从导弹巢口出去
    step(dt, d, live) { T += dt; if (live && !S) S = { on: 1, t: 0, g: { podA: { n: 2, r: 0 }, podB: { n: 2, r: 0 }, gatA: { r: 0 }, gatB: { r: 0 } }, spin: 0, sw: 0, vs: 0, hx: H().x, sh: 0, hot: 0, f: {}, fc: H().face }; if (!S) return; if (!live && S.on === 1) { S.on = 2; S.t = 0; }
      const h = H(); S.t += dt; const v = dt > 0 ? (h.x - S.hx) / dt : 0; S.hx = h.x; const e = min(dt, 0.03); S.vs += (((-v * S.fc) / 260 - S.sw) * 190 - S.vs * 15) * e; S.sw = cl(S.sw + S.vs * e, -1.2, 1.2); S.fc = h.face; for (const k in S.g) S.g[k].r *= exp(-dt * (k[0] === 'g' ? 26 : 12)); for (const k in S.f) { S.f[k].t += dt; if (S.f[k].t > 0.055) delete S.f[k]; } if (S.on === 2) { if (S.t > 0.36) S = null; return; }
      S.hot -= d; if (!S.g.gatA.ok || S.hot <= 0) return; S.spin += d * 26; S.sh -= d; if (S.sh > 0) return; S.sh = 0.062; S.tog = !S.tog; const k = S.tog ? 'gatA' : 'gatB'; S.g[k].r = 1; S.f[k] = { t: 0, c: floor(random() * 3) }; const m = S.g[k].m; bit('spark', h.x + (m[0] - 40) * S.fc, h.y + 2, h.z - m[1] + 8, -S.fc * (60 + random() * 120), 140 + random() * 120, 0.4, 2.4, '#ffcf70', 700); },
    draw() { if (!S || !ok(im())) return; const h = H(); const ms = S.t * 1000; const u = S.on === 1 ? over(ms / 130) : 1; c.save(); c.translate(sx(h.x), sy(h.y, h.z)); c.scale(S.fc, 1); const a = S.on === 1 ? cl(ms / 70) : 1 - cl((S.t - 0.26) / 0.1); c.globalAlpha = a; const ox = PK[0]; const oy = -PK[1] - (1 - u) * 26; one('podB', ox, oy); const mb = one('gatB', ox, oy); const P = GUNA.pack; c.drawImage(im(), ...P.r, ox - (P.r[2] * K) / 2, oy - (P.r[3] * K) / 2, P.r[2] * K, P.r[3] * K); one('podA', ox, oy); const ma = one('gatA', ox, oy); for (const [k, m, w] of [['gatB', mb, 62], ['gatA', ma, 78]]) if (S.f[k]) cell('gunsfire', S.f[k].c, m[0] - 3, m[1], w, a); c.restore(); },
  };
}
