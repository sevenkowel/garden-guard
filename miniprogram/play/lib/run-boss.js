// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园突击队的 Boss（12-26 用户定：每关都有 Boss，每 5 关一个超级大 Boss，难度靠它跳一级）
//   平常的关：小头目，个头小、血少、两样招；每 5 关：超级大 Boss（十个都不一样，31～50 关是 12-26 加的四个），三四样招，打到一半发怒（换样子、出招更快、一次更多）
//   招：lob 抛一串 · saw 高低飞轮（低的跳、高的蹲）· dash 冲过来 · stomp 跳起来砸地（看地上的圈躲开，再跳过两边的浪）· rain 天上掉石头（看圈）· fan 对着人散开打 · call 叫帮手 · bolt 闪电一道一道劈过来（跟着空隙走）· boom 回旋镖，低着飞过来、高着飞回去
import { FX, W, soft } from './kit.js';
import { gdPic, gdSrc } from './gd.js'; import { drawBoss, posePics, beat, flinch } from './boss-act.js'; const { min, max, abs, round, floor, sin, cos, atan2 } = Math; const Z = (n) => `/sprites/zombies/boss_${n}.webp`; const G = 1500;
export const EVERY = 5;
// 割草战车（重画）：平时 0/1 轮着、举锯 2、扑下来 3；发怒那张：0/1 发怒、2 挨打、3 认输。k 按车身宽
const MOW = 0.57; export const mowImgs = ['rn_mower_a', 'rn_mower_b'].map(gdSrc);
export const mowDown = (K, x, y, u, big = 1) => gdPic(K, 'rn_mower_b', 3, x, y, MOW * big, { a: u > 0.7 ? (1 - u) / 0.3 : 1, sy: 1 - 0.06 * Math.exp(-u * 9) * cos(u * 30) });
function mower(B, K, x, y) {
  if (!mowImgs.every((s) => (K.img(s), K.ok(s)))) return false; const beat = { saw: B.big ? 430 : 620, lob: 260, fan: 820 }[B.st]; const mv = /in|back/.test(B.st); const on = sin(K.T / (mv ? 45 : 90)); let n = 'a'; let i = floor(K.T / (mv ? 110 : 260)) % 2; let dx = 0; let sy = 1 + on * 0.008; let sx = 1; let r = 0;
  if (B.st === 'warn') { i = 2; dx = 6 + sin(K.T / 18) * 2.5; } else if (B.st === 'dash') { if (B.rage) n = 'b'; i = B.rage ? 1 : 3; } else if (B.st === 'rage') { n = 'b'; i = B.t < 420 ? 2 : 0; dx = sin(K.T / 18) * 3; }
  else if (beat && B.st !== 'idle') { const u = B.st === 'fan' ? (B.t - 420 + 820) % 820 : B.t % beat; const hit = B.k > 0 && u < min(190, beat * 0.45); if (B.st === 'lob') { if (B.rage) { n = 'b'; i = 0; } else i = 0; const v = hit ? Math.exp(-u / 60) : 0; dx = 7 * v; sy = 1 - 0.05 * v; sx = 1 + 0.03 * v; } else { i = hit ? 3 : 2; if (hit && B.rage) { n = 'b'; i = 1; } dx = hit ? -6 : 3; } } else if (B.rage) { n = 'b'; i = 0; sy = 1 + sin(K.T / 60) * 0.014; }
  const id = n + i; if (B.pic !== id) { B.pic = id; B.pt = K.T; } const e = K.T - B.pt; const b = 0.05 * Math.exp(-e / 70) * cos(e / 34); return gdPic(K, `rn_mower_${n}`, i, x + dx + (B.hurt > 0 ? 2 : 0), y, MOW * (B.rage ? 1.07 : 1), { sx: sx * (1 + b * 0.7), sy: sy * (1 - b), r });
}
const MINI = [
  { n: '电视大王', img: ['tv', 'tv_b'], pat: ['lob', 'saw'] }, { n: '蜗牛大王', img: ['snail', 'snail_b'], pat: ['dash', 'lob'], w: 150 },
  { n: '零食大王', img: ['chips', 'chips_b'], pat: ['lob', 'rain'] }, { n: '手机大王', img: ['phone', 'phone_b'], pat: ['fan', 'saw'] }, { n: '枕头大王', img: ['pillow', 'pillow_b'], pat: ['saw', 'dash'] },
];
const MINI2 = [{ n: '火角大王', img: ['hanba', 'hanba_b'], pat: ['fan', 'dash'], w: 144 }, { n: '钳钳大王', img: ['clipper', 'clipper_b'], pat: ['boom', 'saw'], w: 144 }, { n: '睡帽大王', img: ['nightcap', 'nightcap_b'], pat: ['lob', 'bolt'] }];
const SUPER = [
  { n: '割草战车', src: 'run_boss', pat: ['lob', 'saw', 'dash'], w: 224 },
  { n: '弯角大王', img: ['curlhorn', 'curlhorn_b'], pat: ['dash', 'rain', 'stomp'], w: 238 },
  { n: '石拳大王', img: ['stonefist', 'stonefist_b'], pat: ['stomp', 'rain', 'saw'], w: 232 },
  { n: '海怪大王', img: ['kraken', 'kraken_b'], pat: ['lob', 'call', 'fan', 'call'], w: 214 },
  { n: '火山双头龙', img: ['twin_dragon_a', 'twin_dragon_b'], pat: ['fan', 'rain', 'dash', 'stomp'], w: 262, foot: 0.979 },
  { n: '星核机甲王', img: ['core_mech_a', 'core_mech_b'], pat: ['saw', 'stomp', 'fan', 'rain', 'call'], w: 262, foot: 0.979 },
  { n: '红月狼王', img: ['wolf_king_a', 'wolf_king_b'], pat: ['boom', 'dash', 'call', 'stomp'], w: 226, foot: 0.979 },
  { n: '雷公稻草王', img: ['scarecrow_king_a', 'scarecrow_king_b'], pat: ['bolt', 'fan', 'saw', 'bolt'], w: 236, foot: 0.979 },
  { n: '沙暴法老', img: ['sand_pharaoh_a', 'sand_pharaoh_b'], pat: ['boom', 'fan', 'call', 'rain'], w: 232, foot: 0.979 },
  { n: '蓝甲大王', img: ['bluemail', 'bluemail_b'], pat: ['bolt', 'dash', 'boom', 'stomp', 'fan'], w: 250 },
];
export const isSuper = (lv) => lv % EVERY === 0;
export const defOf = (lv) => (isSuper(lv) ? SUPER[(lv / EVERY - 1) % SUPER.length] : (lv > 30 ? MINI2 : MINI)[(lv - 1 - floor(lv / EVERY)) % (lv > 30 ? MINI2 : MINI).length]);
export const picsOf = (lv) => { const d = defOf(lv); return [...(d.img || []).map(Z), ...posePics(d), ...(d.src ? mowImgs : []), ...(isSuper(lv) ? ['bn_boss', 'bn_boss_rage'] : []).map(FX), FX('fx_warn_ring'), FX('fx_boulder'), FX('fx_dust'), ...(d.pat.includes('bolt') ? [FX('fx_sky_bolt')] : [])]; };
export function born(lv, easy, at) {
  const d = defOf(lv); const big = isSuper(lv); const HD = soft(lv, 10, 0.4); const hp = round((big ? 108 + HD * 7.5 : 34 + HD * 6) * (lv > 30 && big ? 0.84 : 1) * (easy ? 0.7 : 1)); const w = d.w || 132;
  return { d, big, n: d.n, hp, max: hp, x: at + 260, y: 0, vy: 0, w, h: w * (d.src ? 0.56 : 0.86), hx: at + (big ? 50 : 28), min: at - 60, t: 0, hurt: 0, st: 'in', i: -1, k: 0, rage: false, easy, HD, marks: [], safe: 0 };
}
export const inside = (B, x, y, pad = 0) => abs(x - B.x) < B.w * 0.38 + pad && y > B.y - B.h - pad && y < B.y + 6 + pad;
// 扣血；发怒那一下打不动
export const hitBoss = (B, d) => { if (B.safe > 0) return false; B.hp -= d; B.hurt = 70; return true; };
// 走回去的时候不撞人（12-26 量过：砸完地往回走最容易冤枉挨一下）。走一步。E：{ K, me, cam, bul(o), clear(), gift(), foe(k, x), hurt(), sx, sy }
export function step(B, dt, E) {
  const { K, me } = E; const q = dt / 1000; B.t += dt; B.hurt -= dt; B.safe -= dt; const fast = B.rage ? 0.75 : 1; const go = (st) => { B.st = st; B.t = 0; B.k = 0; };
  if (B.big && !B.rage && B.hp <= B.max / 2 && B.st !== 'in' && B.y === 0) { B.rage = true; B.safe = 1100; B.marks = []; go('rage'); E.clear(); E.gift(); K.shake(10); K.sfx.roar?.(); K.fx({ i: FX('bn_boss_rage'), x: W / 2, y: K.y0 + 150, s: 300, s0: 0.7, s1: 1, T: 1100 }); }
  if (B.st === 'in') { B.x -= 110 * q; if (B.x <= B.hx) { B.x = B.hx; go('idle'); } }
  else if (B.st === 'rage') { if (B.t > 1100) go('idle'); }
  else if (B.st === 'idle') { if (B.t > (B.big ? (B.easy ? 1500 : 1180) : B.easy ? 1900 : 1500) * fast) { B.i = (B.i + 1) % B.d.pat.length; go(B.d.pat[B.i]); if (B.st === 'dash') go('warn'); } }
  else if (B.st === 'lob') { const n = B.big ? (B.rage ? 6 : 5) : 3; if (B.t > 260 * (B.k + 1)) { B.k++; E.bul({ x: B.x - B.w * 0.3, y: -B.h * 0.8, vx: -(60 + B.k * (B.big ? 38 : 52)), vy: -210, g: 620, r: 9, k: 2 }); K.sfx.swing(); if (B.k >= n) go('idle'); } }
  else if (B.st === 'saw') { const n = B.big ? (B.rage ? 4 : 3) : 2; if (B.t > (B.big ? 430 : 620) * (B.k + 1)) { B.k++; E.bul({ x: B.x - B.w * 0.4, y: B.k % 2 ? -14 : -62, vx: -((B.big ? 190 : 165) + B.HD * 5) * (B.rage ? 1.15 : 1), vy: 0, r: 13, k: 3 }); K.sfx.clang?.(); if (B.k >= n) go('idle'); } }
  else if (B.st === 'fan') { const n = B.big ? (B.rage ? 3 : 2) : 1; if (B.t > 420 + 820 * B.k) { B.k++; const x = B.x - B.w * 0.36; const y = -B.h * 0.5; const a = atan2(me.y - 26 - y, me.x - x); const m = B.big && B.rage ? 2 : 1; for (let i = -m; i <= m; i++) E.bul({ x, y, vx: cos(a + i * 0.3) * 165, vy: sin(a + i * 0.3) * 165, r: 8, k: 0 }); K.sfx.shoot(); if (B.k >= n) go('idle'); } }
  else if (B.st === 'warn') { if (B.t > 850 * (B.rage ? 0.8 : 1)) go('dash'); }
  else if (B.st === 'dash') { B.x -= (B.rage ? 320 : B.big ? 270 : 230) * q; if (B.x < B.min) go('back'); }
  else if (B.st === 'back') { B.x += 140 * q; if (B.x >= B.hx) { B.x = B.hx; go('idle'); } }
  else if (B.st === 'stomp') { // 先蹲一下 → 跳到圈里 → 砸出两道贴地的浪
    if (B.k === 0) { B.k = 1; B.to = max(E.cam + 140, min(B.hx, me.x)); B.marks = [{ x: B.to, s: B.w * 0.8 }]; K.sfx.roar?.(); }
    if (B.k === 1 && B.t > 520) { B.k = 2; B.vy = -700; B.v = (B.to - B.x) / (1400 / G); }
    if (B.k === 2) { B.vy += G * q; B.y += B.vy * q; B.x += B.v * q; if (B.y >= 0 && B.vy > 0) { B.y = 0; B.x = B.to; B.marks = []; K.shake(11); K.sfx.boom(); K.fx({ i: FX('fx_dust'), x: E.sx(B.x), y: E.sy(-12), s: 150, T: 420 }); for (const s of [-1, 1]) for (let i = 0; i < (B.rage ? 2 : 1); i++) E.bul({ x: B.x + s * (B.w * 0.3 - i * 70), y: -9, vx: s * 215, vy: 0, r: 13, k: 4 }); go('back'); } }
  } else if (B.st === 'rain') { const n = B.big ? (B.rage ? 3 : 2) : 1; if (B.k < n && B.t > B.k * 1250) { B.k++; const cols = [30, 78, 126, 174, 222].map((v) => E.cam + v); const near = cols.reduce((a, c) => (abs(c - me.x) < abs(a - me.x) ? c : a)); const rest = cols.filter((c) => c !== near).sort(() => Math.random() - 0.5).slice(0, B.HD > 9 || B.rage ? 2 : 1); for (const x of [near, ...rest]) B.marks.push({ x, s: 52, t: B.easy ? 1250 : 1080 }); K.sfx.swing(); } if (B.k >= n && !B.marks.length) go('idle'); }
  else if (B.st === 'call') { if (!B.k && B.t > 500) { B.k = 1; for (let i = 0; i < (B.rage ? 3 : 2); i++) E.foe(i % 2, B.x - 30 + i * 46); K.sfx.roar?.(); } if (B.t > 1100) go('idle'); }
  else if (B.st === 'bolt') { // 五道闪电从一头劈到另一头，圈先亮，跟着劈完的那边走就没事
    if (!B.k) { B.k = 1; const cols = [28, 78, 128, 178, 228].map((v) => E.cam + v); if (me.x < E.cam + 128) cols.reverse(); cols.forEach((x, i) => B.marks.push({ x, s: 54, t: (B.easy ? 1000 : 850) + i * (B.rage ? 380 : 450), bolt: 1 })); if (B.rage) cols.slice(0, 2).forEach((x, i) => B.marks.push({ x, s: 54, t: 3400 + i * 450, bolt: 1 })); K.sfx.roar?.(); } if (B.k && !B.marks.length) go('idle'); }
  else if (B.st === 'boom') { const n = B.big ? 2 : 1; if (B.t > 300 + 1250 * B.k && B.k < n) { B.k++; E.bul({ x: B.x - B.w * 0.36, y: -15, vx: -250, vy: 0, r: 14, k: 6, to: E.cam + 20 }); K.sfx.swing(); } if (B.t > 300 + 1250 * n + 900) go('idle'); }
  for (const m of B.marks) if (m.t != null && (m.t -= dt) <= 0) { m.dead = 1; if (m.bolt) { K.fx({ i: FX('fx_sky_bolt'), x: E.sx(m.x), y: E.sy(-110), s: 110, s0: 1, s1: 1, T: 260 }); K.sfx.boom(); if (abs(me.x - m.x) < 21 && me.y > -260) E.hurt(); } else E.bul({ x: m.x, y: -430, vx: 0, vy: 620, r: 15, k: 5 }); } B.marks = B.marks.filter((m) => !m.dead);
  if (B.st !== 'back' && inside(B, me.x, me.y - 14, 2)) { E.hurt(); me.vx = -260; }
}
// 请来的大王这一刻什么样子：走路按走了多少路迈步，抛、甩、扇都是先蓄再打，冲到头砸一下，砸完地停一停再走回去
function look(B, K) {
  const { st, t } = B; if (st === 'in') return 'walk'; if (st === 'rage') return t < 260 ? 'rage' : t < 900 ? 'roar' : 'rage'; const calm = B.rage ? 'rage' : 'idle'; const gap = { lob: 260, saw: B.big ? 430 : 620 }[st];
  if (gap) { const u = t % gap; return B.k > 0 && u < min(190, gap * 0.45) ? 'slam' : 'wind'; }
  if (st === 'fan') { const u = B.k > 0 ? (t - 420) % 820 : 9999; return beat(u, 420 + 820 * B.k - t); } if (st === 'boom') { const n = B.big ? 2 : 1; const u = B.k > 0 ? t - 300 - 1250 * (B.k - 1) : 9999; const p = beat(u, B.k < n ? 300 + 1250 * B.k - t : 9999); return p === 'idle' ? calm : p; }
  if (st === 'warn') return 'wind'; if (st === 'dash') return B.x - B.min < 64 ? 'slam' : 'walk'; if (st === 'stomp') return B.k < 2 ? 'wind' : B.y < -34 ? 'roar' : B.vy > 0 ? 'slam' : 'wind'; // 在半空张嘴扑下来，快落地才换成砸地那张
  if (st === 'back') return B.lag ? (t < 190 ? 'slam' : 'rec') : 'walk'; if (st === 'rain') { const u = B.k > 0 ? t - 1250 * (B.k - 1) : 0; return u < 520 ? 'roar' : calm; } if (st === 'call') return t < 500 ? 'wind' : 'roar'; if (st === 'bolt') return t < 700 ? 'roar' : calm;
  if (st === 'idle' && B.was && t < 200) return 'rec'; return flinch(B, K.T, B.hurt > 0, 1400) ? 'hurt' : calm;
}
// 冲完、砸完地，身子先在原地停住（约 0.4 秒）再追上真的位置，脚才不拖着滑：只是画的位置，这时候本来就碰不疼人
function spot(B) { if (B.st !== B.st0) { if (B.st === 'back') B.hold = B.x; B.was = /lob|saw|fan|boom/.test(B.st0 || ''); B.st0 = B.st; } B.lag = B.st === 'back' && B.t < 420; if (B.st !== 'back' || B.t > 1000) return B.x; const u = max(0, (B.t - 420) / 580); return B.hold + (B.x - B.hold) * u * u * (3 - 2 * u); }
export function draw(B, E) {
  const { K } = E; const x = E.sx(B.x); for (const m of B.marks) K.pic(FX('fx_warn_ring'), E.sx(m.x), E.sy(-2), m.s, { sy: 0.42, a: 0.65 + 0.35 * sin(K.T / 70) });
  const wx = B.d.img ? spot(B) : B.x; K.shadow(E.sx(wx), E.sy(0), B.w * (B.y < -20 ? 0.34 : 0.42), 0.25); if (B.d.src && mower(B, K, x, E.sy(B.y + 2))) return;
  if (B.d.img && drawBoss(K, B, B.d, look(B, K), E.sx(wx) + (B.hurt > 0 ? 2 : 0), E.sy(B.y + 2), B.w * (B.rage ? 1.07 : 1), { wx, face: -1, fly: B.d.img[0] === 'batking', r: B.st === 'dash' ? -0.06 : 0 })) return;
  const act = !/idle|in|back/.test(B.st) || B.rage; const shake = B.st === 'warn' || B.st === 'rage' ? sin(K.T / 18) * 3 : B.hurt > 0 ? 2 : 0; const crouch = B.st === 'stomp' && B.k < 2 ? 0.9 : 1; const src = B.d.src ? K.src(B.d.src) : Z(B.d.img[act ? 1 : 0]); const i = K.img(src); const j = B.d.src ? i : K.img(Z(B.d.img[0]));
  const w = B.w * (act && j.width ? i.width / j.width : 1) * (B.rage ? 1.07 : 1); K.pic(src, x + shake, E.sy(B.y + 2), w, { foot: B.d.src ? 1 : B.d.foot || 0.85, sy: crouch * (1 + sin(K.T / 260) * 0.012) });
}
// 血条和名字：大 Boss 的血条中间有一道，打到那儿它会发怒
export function bar(B, K) {
  const { ctx } = K; const y = K.y0 + 46; const x = B.big ? 40 : 90; const w = W - x * 2; const h = B.big ? 16 : 12; K.rr(x, y, w, h, h / 2); ctx.fillStyle = '#4a2c10'; ctx.fill(); if (B.hp > 0) { K.rr(x + 2, y + 2, max(10, (w - 4) * (B.hp / B.max)), h - 4, h / 2 - 2); ctx.fillStyle = B.rage ? '#ff7a1a' : '#e2553a'; ctx.fill(); }
  if (B.big) { ctx.fillStyle = '#ffe9b8'; ctx.fillRect(W / 2 - 1, y + 2, 2, h - 4); } K.tx(B.n, W / 2, y + h + 13, B.big ? 18 : 15, '#fff', 'center', { line: '#4a2c10', lw: 4 }); if (B.st === 'warn') K.tx('要冲过来了，往后退！', W / 2, y + h + 44, 21, '#fff', 'center', { line: '#a8281a', lw: 5 }); else if (B.st === 'stomp' && B.k) K.tx('离开圈，再跳过浪！', W / 2, y + h + 44, 21, '#fff', 'center', { line: '#a8281a', lw: 5 });
}
