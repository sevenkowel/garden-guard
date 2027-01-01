// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 滚滚雪球（12-25）：扔雪把怪裹成雪球，再推一下，滚起来能撞飞一串。每 10 关一个大 Boss，五个都不一样（snow-boss.js）
import { FX, W, rng, soft } from './kit.js'; import { makePup } from './pup.js'; import { makePal, palImgs, gdPic, gdSrc, popOf } from './gd.js'; import { bossPics } from './bosses.js'; import { bornSnow, hitSnow, stepSnow, drawSnow, yetiImgs, downYeti, downSnow } from './snow-boss.js';
const { min, max, abs, floor, sin, sign } = Math; const FH = 470; const S = 20; // 场地 400 × 470，平台按 20 一格
// 平台：每层 [从第几格, 几格]，从上到下四层，地面是整条
const MAPS = [
  [[[5, 10]], [[0, 7], [13, 7]], [[4, 12]], [[0, 6], [14, 6]]],
  [[[0, 8], [12, 8]], [[5, 10]], [[0, 8], [12, 8]], [[5, 10]]],
  [[[7, 6]], [[3, 14]], [[0, 5], [15, 5]], [[4, 12]]],
  [[[0, 13]], [[7, 13]], [[0, 13]], [[7, 13]]],
  [[[2, 5], [13, 5]], [[0, 4], [7, 6], [16, 4]], [[3, 5], [12, 5]], [[0, 6], [8, 4], [14, 6]]],
  [[[4, 12]], [[0, 5], [8, 4], [15, 5]], [[2, 16]], [[0, 4], [16, 4]]],
  [[[0, 5], [15, 5]], [[3, 14]], [[0, 7], [13, 7]], [[6, 8]]],
];
// 第 21 关起换这一批
const MAPS2 = [
  [[[13, 7]], [[9, 7]], [[5, 7]], [[0, 8]]],
  [[[8, 4]], [[3, 4], [13, 4]], [[8, 4]], [[3, 4], [13, 4]]],
  [[[0, 15]], [[5, 15]], [[0, 15]], [[5, 15]]],
  [[[0, 4], [8, 4], [16, 4]], [[4, 4], [12, 4]], [[0, 4], [8, 4], [16, 4]], [[4, 4], [12, 4]]],
  [[[0, 7], [13, 7]], [[2, 6], [12, 6]], [[4, 5], [11, 5]], [[7, 6]]],
  [[[8, 4]], [[6, 8]], [[4, 12]], [[2, 16]]],
  [[[0, 9], [14, 4]], [[6, 5], [16, 4]], [[0, 5], [9, 9]], [[3, 13]]],
  [[[6, 8]], [[0, 9], [11, 9]], [[6, 8]], [[0, 9], [11, 9]]],
  [[[0, 4], [16, 4]], [[3, 4], [13, 4]], [[6, 8]], [[2, 5], [13, 5]]],
  [[[1, 5], [14, 5]], [[7, 6]], [[1, 5], [14, 5]], [[7, 6]]],
  [[[0, 8]], [[5, 7]], [[9, 7]], [[12, 8]]],
];
const BOSS2 = [[[3, 14]], [[0, 4], [16, 4]], [[5, 10]], [[0, 4], [16, 4]]];
const BOSS = [[[0, 5], [15, 5]], [[0, 4], [16, 4]], [[0, 6], [14, 6]], [[0, 4], [16, 4]]];
// 四种怪：走得多快、会什么
const FOE = [{ v: 42 }, { v: 50, fly: true }, { v: 84 }, { v: 36, fire: true }]; const OLD = ['mon_mummy', 'mon_flyfish', 'mon_armadillo', 'mon_pumpkin'];
export const IMGS = [...palImgs('snow_a'), ...palImgs('snow_b'), ...OLD.flatMap((n) => [`/sprites/zombies/${n}_a.webp`, `/sprites/zombies/${n}_b.webp`]), ...['fx_snowball_shot', 'fx_ko', 'fx_el_ice_hit', 'fx_el_fire_shot'].map(FX)];
// 四种怪重画了：0～3 走 / 飞、4 被雪盖住、5 冲下来 / 喷火 / 缩成球
const NS = ['sn_hat', 'sn_glove', 'sn_brush', 'sn_oven']; const NZ = [0.19, 0.18, 0.2, 0.21];
const mob = (K, o, x, y, air) => { const t = K.T; o.wk = (o.wk || 0) + (o.wx == null ? 0 : Math.abs(o.x - o.wx)); o.wx = o.x; const i = o.snow ? 4 : (o.k === 3 ? o.t < 420 : air) ? 5 : o.k === 1 ? Math.floor(o.t / 95) % 4 : Math.floor(o.wk / 7) % 4; const [a, b] = popOf(o, i > 3 ? i : 0, t, 0.08); return gdPic(K, NS[o.k], i, x + (o.snow > 1 ? Math.sin(t / 28) * 1.2 : 0), y - (o.k === 1 ? 20 : 0), NZ[o.k], { face: o.f > 0 ? -1 : 1, sx: a, sy: b }); };
export const need = (lv) => [...NS.map(gdSrc), ...(lv % 50 === 10 ? yetiImgs : []), ...bossPics('snow', lv), FX('fx_boulder')];
export function make(K, lv, { easy = false } = {}) {
  const R = rng(lv * 91 + 3); const boss = lv % 10 === 0; const L = soft(lv, 20); const zone = lv > 20 ? floor((lv - 1) / 10) - 1 : 0; const map = boss ? (zone % 2 ? BOSS2 : BOSS) : zone ? MAPS2[(lv - 21) % MAPS2.length] : MAPS[(lv - 1) % MAPS.length]; const plats = [{ x: 0, y: FH - 14, w: W, ground: 1 }]; map.forEach((l, i) => l.forEach(([a, n]) => plats.push({ x: a * S, y: 72 + i * 88, w: n * S })));
  const me = { x: 60, y: FH - 14, vx: 0, vy: 0, f: 1, god: 2200, cd: 0, down: 0, st: 'idle', sp: 0, far: 0, big: 0, throwT: 0 }; let lives = easy ? 5 : 3; const foes = []; let shots = []; let fires = []; const items = []; let score = 0; let endT = 0; let boost = 0; let B = null; let spawn = 0; let died = 0; const pup = makePal(makePup()); let landT = 999;
  const kinds = min(4, 1 + floor((lv + 1) / 2)); const n = boss ? 0 : min(9, 4 + floor(lv / 3)) - (easy ? 1 : 0); const tops = plats.filter((p) => !p.ground);
  const add = (k, x, y) => foes.push({ k, x, y, vx: 0, vy: 0, f: R() < 0.5 ? 1 : -1, snow: 0, melt: 0, t: R() * 2000, in: 700, roll: 0, seed: R() * 6 });
  for (let i = 0; i < n; i++) { const p = tops[(i * 3 + floor(R() * 2)) % tops.length]; add(i % 2 ? floor(R() * kinds) : zone && i % 4 === 0 ? zone : 0, p.x + 24 + R() * max(4, p.w - 48), p.y - 1); }
  if (boss) B = bornSnow(lv, easy);
  const Y0 = () => K.y0 + max(28, (K.y1 - K.y0 - FH - 150) / 2 + 22);
  // 掉下来时踩到哪块；t 是从上往下穿的那一下
  const fall = (o, dt, r = 11) => { const y0 = o.y; o.vy = min(620, o.vy + dt * 1.15); o.y += (o.vy * dt) / 1000; o.on = null; if (o.vy < 0) return; for (const p of plats) if (y0 <= p.y + 1 && o.y >= p.y && o.x > p.x - r * 0.5 && o.x < p.x + p.w + r * 0.5 && !(o.thru === p)) { o.y = p.y; o.vy = 0; o.on = p; o.thru = null; return; } };
  const poof = (o, i = 'fx_poof', s = 60) => K.fx({ i: FX(i), x: o.x, y: Y0() + o.y - 18, s, T: 340 });
  const smash = (o, vx) => { foes.splice(foes.indexOf(o), 1); boost++; score += 100 * boost; K.fx({ i: FX('fx_ko'), x: o.x, y: Y0() + o.y - 24, s: 74, T: 420 }); K.num(boost > 1 ? `连撞 ${boost}` : '100', o.x, Y0() + o.y - 44, '#ffe27a', 18 + boost * 2); K.sfx.zombieDown(); if (Math.random() < 0.4 || boost > 2) items.push({ k: floor(Math.random() * 4), x: o.x, y: o.y, vy: -240, vx: sign(vx) * 40, t: 9000 }); };
  const kick = (o) => { o.roll = me.f; o.vx = me.f * 300; o.rt = 3400; boost = 0; K.sfx.hit(); K.shake(4); };
  const burst = (o) => { if (foes.includes(o)) { foes.splice(foes.indexOf(o), 1); score += 100; } poof(o, 'fx_el_ice_hit', 90); K.sfx.freeze(); if (Math.random() < 0.5) items.push({ k: floor(Math.random() * 4), x: o.x, y: o.y, vy: -200, vx: 0, t: 9000 }); };
  const act = () => { if (me.down > 0 || endT) return; const b = foes.find((o) => o.snow >= 4 && !o.roll && abs(o.x - me.x) < 34 && abs(o.y - me.y) < 26); if (b) { me.f = b.x >= me.x ? 1 : -1; me.throwT = 220; me.push = 1; kick(b); return; } if (me.cd > 0) return; me.cd = 250; me.throwT = 200; me.push = 0; K.sfx.shoot(); shots.push({ x: me.x + me.f * 14, y: me.y - 22, vx: me.f * (230 + me.far * 90), vy: -90, t: 420 + me.far * 260, big: me.big }); };
  const jump = () => { if (me.down > 0 || endT) return; if (K.joy[1] > 0.6 && me.on && !me.on.ground) { me.thru = me.on; me.y += 3; me.vy = 60; return; } if (me.on) { me.vy = -500; me.y -= 1; me.on = null; K.sfx.pop(); } };
  const hurt = () => { if (me.god > 0 || me.down > 0 || endT) return; lives--; me.down = 1300; me.vy = -260; K.shake(8); K.sfx.wrong(); died++; if (lives <= 0) endT = -1300; };
  return {
    get right() { return `${score} 分`; }, press(id) { if (id === 'a') act(); else if (id === 'b') jump(); }, key(c) { if (c === 'arrowup' || c === 'w') jump(); }, now: () => score, dbg: { me, foes, act, jump, get B() { return B; }, get shots() { return shots; }, burst },
    step(dt) {
      if (endT) { const p = endT > 0; endT += p ? -dt : dt; if (p ? endT <= 0 : endT >= 0) K.end(p ? { win: true, score, text: boss ? `${B.D.n}被雪球撞跑了` : `${score} 分，小怪都撞飞了` } : { win: false, score, text: '先站远一点扔雪，变成大雪球再推' }); if (!p) { fall(me, dt); return; } }
      me.cd -= dt; me.god -= dt; me.throwT -= dt;
      if (me.down > 0) { me.down -= dt; if (me.down <= 0) { if (lives > 0) { me.god = 2600; } } } else { const v = abs(K.joy[0]) > 0.3 ? sign(K.joy[0]) : 0; if (v) me.f = v; const sp = 125 + me.sp * 45; let nx = max(12, min(W - 12, me.x + (v * sp * dt) / 1000)); const b = foes.find((o) => o.snow >= 4 && !o.roll && abs(o.y - me.y) < 20 && abs(o.x - nx) < 26 && sign(o.x - me.x) === v); if (b && v) { b.x = max(14, min(W - 14, b.x + (v * 46 * dt) / 1000)); nx = b.x - v * 26; me.pushing = 120; } me.x = nx; me.walk = v ? (me.walk || 0) + dt : 0; me.pushing = (me.pushing || 0) - dt; if (K.on('a')) act(); }
      fall(me, dt);
      shots = shots.filter((s) => { s.t -= dt; s.vy += dt * 0.55; s.x += (s.vx * dt) / 1000; s.y += (s.vy * dt) / 1000; if (s.t < 0 || s.x < 0 || s.x > W) { K.fx({ i: FX('fx_snowball_shot'), x: s.x, y: Y0() + s.y, s: 18, T: 160 }); return false; } const o = foes.find((q) => !q.roll && q.in <= 0 && abs(q.x - s.x) < 20 && s.y > q.y - 40 && s.y < q.y + 4); if (o) { o.snow = min(4, o.snow + (s.big ? 2 : 1)); o.melt = 2600; if (o.snow >= 4) { o.melt = 6500; K.sfx.freeze(); } else K.sfx.pop(); return false; } if (B && B.hp > 0 && abs(B.x - s.x) < 46 && s.y > B.y - 96 && s.y < B.y) { K.fx({ i: FX('fx_snowball_shot'), x: s.x, y: Y0() + s.y, s: 24, T: 200 }); return false; } return true; });
      for (const o of [...foes]) {
        o.t += dt; if (o.in > 0) o.in -= dt;
        if (o.roll) { o.rt -= dt; o.x += (o.vx * dt) / 1000; o.spin = (o.spin || 0) + (o.vx * dt) / 16000; if (o.x < 14) { o.x = 14; o.vx = abs(o.vx); } if (o.x > W - 14) { o.x = W - 14; o.vx = -abs(o.vx); } fall(o, dt, 12); for (const q of [...foes]) if (q !== o && !q.roll && abs(q.x - o.x) < 28 && abs(q.y - o.y) < 32) smash(q, o.vx); if (B && hitSnow(B, o)) { const two = B.dizzy > 0; B.hp -= two ? 2 : 1; B.hurt = 700; score += two ? 400 : 200; if (two) K.num('双倍！', B.x, Y0() + B.y - 120, '#ffe27a', 24); K.boom(B.x, Y0() + B.y - 50, 110); burst(o); if (B.hp <= 0) { K.fx({ draw: (B.D.src ? downYeti : downSnow)(B, K, B.x, Y0() + (B.D.src ? B.y : FH - 14) + 6), x: B.x, y: Y0() + B.y, s: 1, T: 1400 }); K.stop(220); K.fx({ i: FX('fx_cannon_boom'), x: B.x, y: Y0() + B.y - 50, s: 220, T: 700 }); [...foes].forEach(burst); endT = 1400; } continue; } if (o.rt <= 0 || (o.on?.ground && o.rt < 1700)) burst(o); continue; }
        if (o.snow) { o.melt -= dt; if (o.melt <= 0) { o.snow--; o.melt = 900; } o.vx = 0; fall(o, dt); continue; }
        const T = FOE[o.k]; const v = T.v * (easy ? 0.75 : 1 + L * 0.012); if (T.fly) { const dx = me.x - o.x; const dy = me.y - 20 - o.y; if (o.t % 3000 < 1700) { o.x += (sign(dx) * v * dt) / 1000; o.y += (sign(dy) * v * 0.55 * dt) / 1000; o.f = sign(dx) || 1; } else o.x += (o.f * v * dt) / 1000; o.y += sin(o.t / 230 + o.seed) * 0.5; o.x = max(16, min(W - 16, o.x)); o.y = max(40, min(FH - 18, o.y)); }
        else { fall(o, dt); if (o.on) { o.x += (o.f * v * dt) / 1000; const p = o.on; const edge = o.x < p.x + 9 || o.x > p.x + p.w - 9; if (o.x < 14 || o.x > W - 14) { o.x = max(14, min(W - 14, o.x)); o.f *= -1; } else if (edge && !p.ground) { if (me.y > o.y + 30 && Math.random() < 0.5) { o.x += o.f * 16; } else { o.f *= -1; o.x += o.f * 3; } } if (me.y < o.y - 40 && Math.random() < dt * 0.0006) { o.vy = -500; o.y--; o.on = null; } if (Math.random() < dt * 0.0003) o.f = sign(me.x - o.x) || 1; if (T.fire && abs(me.y - o.y) < 26 && o.t > 2200 && sign(me.x - o.x) === o.f) { o.t = 0; fires.push({ x: o.x + o.f * 16, y: o.y - 16, vx: o.f * 130, t: 2200 }); K.sfx.fire(); } } else if (o.vy > -100) o.x = max(14, min(W - 14, o.x + (o.f * v * 0.5 * dt) / 1000)); }
        if (o.in <= 0 && abs(o.x - me.x) < 22 && abs(o.y - me.y) < 26) hurt();
      }
      fires = fires.filter((f) => { f.t -= dt; f.x += (f.vx * dt) / 1000; if (f.y != null && f.vy) { f.vy += dt * 0.7; f.y += (f.vy * dt) / 1000; } if (abs(f.x - me.x) < 16 && f.y < me.y + 2 && f.y > me.y - 38) { hurt(); return false; } return f.t > 0 && f.x > 0 && f.x < W && f.y < FH - 14; });
      if (B && B.hp > 0) stepSnow(B, dt, { K, me, Y0, foes, add, hurt, fire: (o) => fires.push(o) });
      for (let i = items.length - 1; i >= 0; i--) { const t = items[i]; t.t -= dt; fall(t, dt); if (!t.on) t.x = max(14, min(W - 14, t.x + (t.vx * dt) / 1000)); if (t.t <= 0) items.splice(i, 1); else if (abs(t.x - me.x) < 24 && abs(t.y - me.y) < 34 && me.down <= 0) { items.splice(i, 1); K.sfx.coin(); if (t.k === 0) { me.sp = 1; K.say('跑得更快了'); } else if (t.k === 1) { me.big = 1; K.say('雪更厚，两下就成球'); } else if (t.k === 2) { me.far = 1; K.say('扔得更远了'); } else { score += 300; K.num('+300', t.x, Y0() + t.y - 30, '#ffe27a'); } } }
      if (!B && !foes.length && !endT) endT = 900;
    },
    draw() {
      const { ctx } = K; const y0 = Y0(); const cy = min(K.H - 70, K.padY(y0 + FH)); K.stickAt = [80, cy]; K.pads([{ id: 'a', x: W - 128, y: cy + 14, r: 38, ...(foes.some((o) => o.snow >= 4 && !o.roll && abs(o.x - me.x) < 36 && abs(o.y - me.y) < 26) ? { icon: 3, cell: ['snow_a', 6, 4, 2], z: 1.5 } : { icon: 2, cell: ['snow_ball', 2, 4], z: 1.25 }), c: '#3f9df5' }, { id: 'b', x: W - 48, y: cy - 18, r: 38, icon: 0, img: '/sprites/icons/eq_shoe_sneaker.webp', z: 1.4, c: '#f29a2e' }]);
      ctx.fillStyle = '#233a63'; ctx.fillRect(0, 0, W, K.H); ctx.save(); ctx.beginPath(); ctx.rect(0, K.y0 - 4, W, y0 + FH - K.y0 + 4); ctx.clip(); if (!K.has('snow_bg') || !K.cover(K.src('snow_bg'), 0, K.y0 - 4, W, y0 + FH - K.y0 + 4)) { const g = ctx.createLinearGradient(0, K.y0, 0, y0 + FH); g.addColorStop(0, '#2d4f86'); g.addColorStop(1, '#7fa8d6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, K.H); ctx.fillStyle = '#a9c8e8'; ctx.beginPath(); ctx.moveTo(0, y0 + FH); for (let i = 0; i <= 8; i++) ctx.lineTo(i * 50, y0 + FH - 90 - sin(i * 1.7) * 34); ctx.lineTo(W, y0 + FH); ctx.fill(); }
      ctx.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = (i * 67 + sin(K.T / 1500 + i) * 14) % W; const y = (i * 53 + K.T * (0.018 + (i % 3) * 0.008)) % FH; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(x, y0 + y, 1.3 + (i % 3) * 0.6, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; ctx.restore();
      const skin = floor((lv - 1) / 3) % 3; for (const p of plats) { const y = y0 + p.y; if (p.ground ? K.bar('snow_tile', [163, 40, 154, 80], 40, -8, y - 7, W + 16, 30) : K.bar('snow_tile', [[4, 40, 152, 80], [163, 40, 154, 80], [330, 44, 139, 72]][skin], 36, p.x - 2, y - 6, p.w + 4, 27)) continue; if (p.ground) { ctx.fillStyle = '#6b4a2c'; ctx.fillRect(0, y, W, 14); ctx.fillStyle = '#f4faff'; K.rr(-6, y - 4, W + 12, 11, 5); ctx.fill(); } else { K.rr(p.x, y, p.w, 15, 6); ctx.fillStyle = '#a8713c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#5b3412'; ctx.stroke(); ctx.fillStyle = '#f4faff'; K.rr(p.x - 1, y - 4, p.w + 2, 10, 5); ctx.fill(); ctx.fillStyle = '#cfe3f5'; for (let x = p.x + 14; x < p.x + p.w - 8; x += 26) { ctx.beginPath(); ctx.arc(x, y + 6, 4, 0, 3.15); ctx.fill(); } } }
      for (const t of items) { const x = t.x; const y = y0 + t.y - 13; if (t.t > 2200 || floor(K.T / 130) % 2) { ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.29); ctx.fillStyle = ['#ff7a5c', '#6fb8ff', '#ffd23f', '#fff6dc'][t.k]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5b3412'; ctx.stroke(); K.pic(['/sprites/icons/eq_shoe_boots.webp', FX('fx_snowball_shot'), FX('fx_star_bolt'), '/sprites/icons/res_sun.webp'][t.k], x, y, 19); } }
      if (B && B.hp > 0) drawSnow(B, K, y0);
      const ball = (o, n) => { const s = [0, 24, 33, 40, 46][n]; if (K.cell('snow_ball', n - 1, 4, 1, o.x, y0 + o.y - 19, 48, { rot: o.spin || 0 })) return; ctx.save(); ctx.translate(o.x, y0 + o.y - s / 2 + (n < 4 ? -4 : 1)); ctx.rotate(o.spin || 0); ctx.globalAlpha = n < 4 ? 0.86 : 1; ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 6.29); ctx.fillStyle = '#f6fbff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#6f93b8'; ctx.stroke(); ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.08, s * 0.3, 0.3, 2.2); ctx.strokeStyle = '#bcd6ee'; ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1; };
      for (const o of foes) { ctx.globalAlpha = o.in > 0 ? 0.5 : 1; if (o.snow < 4) { if (!FOE[o.k].fly) K.shadow(o.x, y0 + o.y, 14, 0.18); const air = !o.on && !FOE[o.k].fly; if (!mob(K, o, o.x, y0 + o.y + 2, air) && !K.cell('snow_foe', o.k + (air ? 4 : 0), 4, 2, o.x, y0 + o.y + 2, 46, { foot: 1, flip: o.f > 0 })) K.pic(`/sprites/zombies/${OLD[o.k]}_${o.k === 3 && o.t < 300 ? 'b' : 'a'}.webp`, o.x, y0 + o.y + 4, 44, { foot: 1, flip: o.f > 0, sy: 1 + sin(o.t / 110) * 0.04 }); } ctx.globalAlpha = 1; if (o.snow) ball(o, o.snow); if (o.snow >= 4 && o.melt < 1500 && !o.roll) { ctx.globalAlpha = 0.5; K.pic(FX('fx_dust'), o.x, y0 + o.y, 40); ctx.globalAlpha = 1; } }
      for (const s of shots) K.pic(FX('fx_snowball_shot'), s.x, y0 + s.y, s.big ? 26 : 19, { flip: s.vx < 0 }); for (const f of fires) K.pic(FX(f.rock ? 'fx_boulder' : f.ice ? 'fx_snowball_shot' : 'fx_el_fire_shot'), f.x, y0 + f.y, f.rock ? 40 : 30, { flip: f.vx < 0, rot: f.rock ? K.T / 200 : 0 });
      if (me.god <= 0 || floor(K.T / 100) % 2 || me.god > 2400) { const down = me.down > 0; K.shadow(me.x, y0 + me.y, 14, 0.2); const c = down ? 7 : me.throwT > 0 ? (me.push ? 6 : 5) : !me.on ? 4 : me.pushing > 0 ? 6 : me.walk ? 1 + (floor(me.walk / 95) % 3) : 0; const who = K.look === 'girl' ? 'girl' : 'boy'; landT = me.on ? landT + 16 : 0; if (!pup.draw(K, { who: who === 'girl' ? 'snow_b' : 'snow_a', v: 's', x: me.x, y: y0 + me.y + 1, h: 45, face: me.f < 0 ? -1 : 1, act: down ? (me.down > 1050 ? 'hurt' : 'dizzy') : endT > 0 ? 'cheer' : me.throwT > 0 ? (me.push ? 'hit' : 'throw') : !me.on ? (me.vy < 0 ? 'jump' : 'fall') : me.pushing > 0 ? 'push' : me.walk ? 'run' : landT < 200 ? 'land' : 'idle', t: down ? 1300 - me.down : me.throwT > 0 ? (me.push ? 220 - me.throwT : (200 - me.throwT) * 1.4) + 40 : me.on && landT < 200 ? landT : K.T, p: (me.walk || 0) / (360 - me.sp * 80), d: ((me.walk || 0) * (me.pushing > 0 ? 46 : 125 + me.sp * 45)) / 1000, now: K.T, blend: me.throwT > 0 ? 40 : 80, key: me.cd > 0 && me.throwT > 0 ? 1 : 0 })) if (!K.cell(who === 'girl' ? 'snow_b' : 'snow_a', c, 4, 2, me.x, y0 + me.y + 2, 50, { foot: 1, flip: me.f < 0 })) gdPic(K, `${who === 'girl' ? 'girl' : 'boy'}_${down ? 'hurt' : 'idle'}`, 0, me.x, y0 + me.y + 5, 0.24, { face: me.f < 0 ? -1 : 1 }) || K.pic(`/sprites/dungeon/hero_${who}_${down ? 'hurt' : me.throwT > 0 ? 'strike' : 'idle'}.webp`, me.x, y0 + me.y + 5 - (me.walk && me.on ? abs(sin(me.walk / 75)) * 4 : 0), 54, { foot: 1, flip: me.f < 0, rot: down ? 0.9 * me.f : 0 }); }
      K.tx(`命 ${lives}`, 14, y0 - 10, 18, '#fff', 'left', { line: '#1d2f52' }); if (!B) K.tx(`还剩 ${foes.length}`, W - 14, y0 - 10, 18, '#fff', 'right', { line: '#1d2f52' }); if (lv === 1 && K.T < 9000) K.tx('扔雪变成大雪球，再推一下', W / 2, y0 + 22, 17, '#fff', 'center', { line: '#1d2f52' });
    },
  };
}
