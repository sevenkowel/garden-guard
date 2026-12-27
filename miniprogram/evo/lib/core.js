// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小芽大进化的规则（12-26，方案 docs/design/2026-12-26-小芽大进化方案.md）：只算数，不碰画面，Node 里能跑（scripts/sim-evo.mjs 用假人试难度）
//   一颗小芽站在怪堆里，自己会打；打倒 50 / 100 / 500 / 1000 / 以后每 1000 只翻三张牌挑一个英雄；锁定以后沿着自己那条线一级一级变
//   坐标是像素（画面宽 400 那种），y 往下；画面每帧调 step(毫秒, 摇杆 x, 摇杆 y)，翻牌的时候（g.offer）全场停住
const { min, max, abs, floor, sin, cos, atan2, sqrt, PI } = Math;

export const SECS = 600; export const EL = ['普通', '史诗', '传说', '觉醒'];
// 三条线，一条四级；换英雄就是换打法。img：平时，加 _b 是出手；觉醒的是 _a / _b
export const LINES = {
  pea: { n: '豆豆', say: '朝最近的扫射', h: [['pea', '豆豆炮手'], ['triple_pea', '三发豆'], ['cosmic_gatling', '宇宙机枪豆']], ult: '豆子风暴' },
  nut: { n: '坚果', say: '坚果围着转', h: [['nut', '坚果卫士'], ['wall_nut', '城墙坚果'], ['guardian', '守护者']], ult: '铁壁大转' },
  fire: { n: '火焰', say: '火球炸一片', h: [['fire_pea', '火焰豆'], ['meteor_nut', '流星番茄'], ['phoenix', '凤凰果']], ult: '火鸟过境' },
};
export const heroOf = (l, q) => { if (!l) return { l: null, q: -1, n: '小芽', key: 'sprout', img: 'plants/sprout', b: 'plants/sprout_b' }; const [key, n] = LINES[l].h[min(2, q)]; return q > 2 ? { l, q, n: `觉醒·${n}`, key, img: `awaken/${key}_a`, b: `awaken/${key}_b` } : { l, q, n, key, img: `plants/${key}`, b: `plants/${key}_b` }; };
export const HEARTS = { sprout: 3, pea: 3, fire: 3, nut: 5 };
// 每一级打多疼、多快。豆：cd 间隔、n 一次几颗、d 每颗、go 能穿几只；坚果：n 几颗、r 转多大、d 撞一下、w 转多快、wave 隔几秒震一圈；火：cd、n、d、r 炸多大、bird 隔几秒飞一只火鸟
export const POW = {
  sprout: { cd: 0.42, n: 1, d: 11, go: 0 },
  pea: [{ cd: 0.3, n: 1, d: 15, go: 0 }, { cd: 0.32, n: 3, d: 17, go: 0 }, { cd: 0.14, n: 2, d: 20, go: 1 }, { cd: 0.11, n: 3, d: 27, go: 2 }],
  nut: [{ n: 3, r: 54, d: 19, w: 3.6 }, { n: 4, r: 64, d: 30, w: 3.9, wave: 4 }, { n: 6, r: 78, d: 46, w: 4.2, wave: 3 }, { n: 8, r: 92, d: 66, w: 4.5, wave: 2.2 }],
  fire: [{ cd: 0.72, n: 1, d: 20, r: 46 }, { cd: 0.95, n: 2, d: 36, r: 60, burn: 10 }, { cd: 0.85, n: 3, d: 46, r: 64, burn: 16, bird: 3.2 }, { cd: 0.7, n: 4, d: 60, r: 70, burn: 24, bird: 2.1 }],
};
// 小怪：h 血几倍、v 走多快、s 画多大、r 身子半径；从第几秒开始出、多常见
export const MOBS = {
  zombie: { h: 1, v: 33, s: 50, r: 12, at: 0, p: 10, img: 'raid/walk_zombie_normal' }, squirrel: { h: 0.7, v: 60, s: 38, r: 11, at: 45, p: 5, img: 'raid/walk_mob_meadow_squirrel' }, cone: { h: 1.7, v: 34, s: 52, r: 12, at: 80, p: 7, img: 'raid/walk_zombie_cone' },
  bat: { h: 0.9, v: 54, s: 50, r: 12, at: 190, p: 5, img: 'raid/walk_zombie_bat', fly: 1 }, pole: { h: 1.5, v: 46, s: 54, r: 12, at: 250, p: 5, img: 'raid/walk_zombie_pole' }, bucket: { h: 3, v: 31, s: 54, r: 13, at: 310, p: 6, img: 'raid/walk_zombie_bucket' },
};
// 强力怪五种，各有对付的办法；大 Boss 三只。mv：会哪几样
export const BIG = {
  dash: { n: '割草机僵尸', tip: '躲开它，它会撞晕', h: 26, v: 46, s: 84, r: 24, img: 'zombies/mon_mower_a', b: 'zombies/mon_mower_b', mv: ['dash'], cd: 2.6 },
  guard: { n: '盾牌骑士', tip: '盾挡得住，绕到背后打', h: 24, v: 36, s: 84, r: 22, walk: 'raid/walk_mob_castle_knight', mv: ['swing'], cd: 3.2 },
  caller: { n: '守夜灯笼僵尸', tip: '它会叫帮手，先打它', h: 20, v: 30, s: 80, r: 20, img: 'zombies/mon_lantern_a', b: 'zombies/mon_lantern_b', mv: ['call'], cd: 4.6, far: 150 },
  goo: { n: '泥巴大蜗牛', tip: '红圈会变成泥潭，别站着不动', h: 28, v: 24, s: 88, r: 24, img: 'zombies/mon_mudsnail_a', b: 'zombies/mon_mudsnail_b', mv: ['goo'], cd: 2.2, far: 120 },
  twin: { n: '钳子星人', tip: '有影子的那只才是真的', h: 24, v: 48, s: 78, r: 21, img: 'zombies/zombie_clone', b: 'zombies/zombie_clone_b', mv: ['split'], cd: 7 },
  king1: { n: '雷公稻草王', tip: '雷要劈下来的地方先亮红圈', h: 135, v: 34, s: 128, r: 34, boss: 1, img: 'zombies/boss_scarecrow_king_a', b: 'zombies/boss_scarecrow_king_b', mv: ['bolt', 'call', 'bolt'], cd: 2.1 },
  king2: { n: '荆棘女王', tip: '种子一圈一圈飞，从缝里钻过去', h: 215, v: 34, s: 136, r: 36, boss: 1, img: 'zombies/boss_thorn_queen_a', b: 'zombies/boss_thorn_queen_b', mv: ['ring', 'goo', 'ring', 'call'], cd: 2 },
  king3: { n: '钻头大王', tip: '最后一个！冲完会晕，快打', h: 330, v: 42, s: 150, r: 40, boss: 2, img: 'zombies/boss_mech', b: 'zombies/boss_mech_b', mv: ['dash', 'ring', 'bolt', 'dash', 'call'], cd: 1.8 },
};
// 第几秒来谁
export const PLAN = [[60, 'dash'], [120, 'guard'], [180, 'king1'], [240, 'caller'], [300, 'goo'], [360, 'king2'], [420, 'twin'], [480, 'dash', 'guard'], [540, 'caller', 'goo'], [600, 'king3']];
export const ITEMS = { heal: '回血果', pull: '吸铁石', ice: '雪花球', card: '多翻一张' };
const at = (tb, t) => { let i = 0; while (i < tb.length - 1 && tb[i + 1][0] <= t) i++; if (i === tb.length - 1) return tb[i][1]; const [a, x] = tb[i]; const [b, y] = tb[i + 1]; return x + ((y - x) * (t - a)) / (b - a); };
const KEEP = [[0, 8], [25, 16], [60, 28], [180, 58], [300, 88], [420, 120], [600, 150]]; /* 场上最多留几只 */ const RATE = [[0, 2], [30, 2.6], [70, 3.6], [180, 4.4], [300, 6], [420, 7.6], [600, 9.6]]; /* 一秒来几只 */ const HP = [[0, 11], [60, 15], [180, 30], [300, 52], [420, 84], [600, 150]];
// 每翻一张牌，三种品质的机会
export const oddsOf = (n) => (n < 100 ? [0.8, 0.18, 0.02] : n < 500 ? [0.6, 0.32, 0.08] : n < 1000 ? [0.3, 0.5, 0.2] : n < 2000 ? [0, 0.6, 0.4] : [0, 0.4, 0.6]);
export const nextAt = (n) => (n < 50 ? 50 : n < 100 ? 100 : n < 500 ? 500 : (floor(n / 1000) + 1) * 1000);
const CELL = 44; const GN = 34; const HALF = (CELL * GN) / 2; // 分格子找邻居：主角周围 1496 见方，一格 44

export function makeRun({ seed = 1, easy = false, vw = 400, vh = 800, pack = {}, cap = 150 } = {}) {
  let s0 = (seed * 2654435761) >>> 0 || 7; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let x = s0; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; const pick = (l) => l[floor(rnd() * l.length)];
  const g = { t: 0, kills: 0, x: 0, y: 0, face: 1, mv: 0, hero: heroOf(null, -1), locked: 0, more: 0, hpm: HEARTS.sprout + (easy ? 2 : 0) + (pack.heart || 0), hp: 0, safe: 0, mobs: [], shots: [], seeds: [], zones: [], birds: [], items: [], ev: [], ult: 0, need: 24, storm: 0, wall: 0, spin: 0, shot: 9, offer: null, cardUp: pack.card || 0, nx: 50, over: '', boss: null, met: ['sprout'], freeze: 0, back: false, hits: 0, easy, vw, vh, best: -1 };
  g.hp = g.hpm; let acc = 0; let cdA = 0; let cdW = 2; let cdB = 1; let pi = 0; let id = 0; const head = new Int32Array(GN * GN); const link = new Int32Array(1200); const slow = easy ? 0.86 : 1;
  const ev = (ev2, o = {}) => g.ev.push({ ev: ev2, ...o }); const mul = () => (g.locked ? 1 + 0.1 * floor((g.kills - g.locked) / 100) : 1); const pw = () => (g.hero.l ? POW[g.hero.l][min(3, g.hero.q)] : POW.sprout); g.mul = mul;
  // ---------- 出怪 ----------
  const rim = () => { const w = g.vw / 2 + 46; const h = g.vh / 2 + 60; const k = rnd() * (w + h) * 2; return k < w * 2 ? [k - w, rnd() < 0.5 ? -h : h] : [rnd() < 0.5 ? -w : w, k - w * 2 - h]; }; // 画面外面一圈
  const mob = (k, x, y, o = {}) => { const D = MOBS[k]; const hp = at(HP, min(SECS, g.t)) * D.h; const m = { id: id++, k, D, x, y, hp, m: hp, r: D.r, v: D.v * (0.9 + rnd() * 0.2) * slow * (1 + min(SECS, g.t) / 1500), f: 1, hit: 0, kx: 0, ky: 0, wob: rnd() * 9, orb: 0, ...o }; g.mobs.push(m); return m; };
  const spawn = () => { const l = Object.keys(MOBS).filter((k) => MOBS[k].at <= g.t); let s = l.reduce((a, k) => a + MOBS[k].p, 0) * rnd(); const k = l.find((q) => (s -= MOBS[q].p) <= 0) || 'zombie'; const [x, y] = rim(); mob(k, g.x + x, g.y + y); };
  const big = (k) => { const D = BIG[k]; const [x, y] = rim(); const hp = at(HP, min(SECS, g.t)) * D.h * (easy ? 0.8 : 1); const m = { id: id++, k, D, big: 1, x: g.x + x, y: g.y + y, hp, m: hp, r: D.r, v: D.v * slow, f: 1, hit: 0, kx: 0, ky: 0, wob: 0, orb: 0, st: 'walk', st2: 0, cd: 1.6, i: 0, look: atan2(-y, -x), diz: 0 }; g.mobs.push(m); if (D.boss) g.boss = m; ev(D.boss ? 'boss' : 'elite', { m, n: D.n, tip: D.tip }); return m; };
  // ---------- 打到、打倒 ----------
  const boom = (x, y, r, d, o = {}) => { for (const m of near(x, y, r + 40)) { const dx = m.x - x; const dy = m.y - y; if (dx * dx + dy * dy < (r + m.r) * (r + m.r)) hurt(m, d, dx, dy, o); } };
  const hurt = (m, d, dx = 0, dy = 0, { push = 60, sure = false } = {}) => {
    if (m.hp <= 0) return; if (m.fake) { m.hp = 0; ev('fake', { x: m.x, y: m.y }); return; } d *= mul();
    if (m.k === 'guard' && !m.diz && m.st !== 'swing' && !sure) { const a = atan2(-dy, -dx); if (cos(a - m.look) > 0.1) { d *= 0.12; if (m.hit <= 0) ev('block', { x: m.x + cos(m.look) * 20, y: m.y + sin(m.look) * 14 }); } } if (m.diz > 0) d *= 2;
    m.hp -= d; m.hit = 0.12; g.hits += d; if (!m.big) { const l = sqrt(dx * dx + dy * dy) || 1; m.kx += (dx / l) * push; m.ky += (dy / l) * push; } if (m.hp > 0) { if (m.big && (m.sum = (m.sum || 0) + d) > m.m * 0.04) { ev('num', { x: m.x, y: m.y - m.D.s * 0.8, n: m.sum }); m.sum = 0; } return; }
    g.kills++; g.ult = min(g.need, g.ult + 0.06); ev(m.big ? 'bigdie' : 'die', { x: m.x, y: m.y, m }); if (m.big) { if (m === g.boss) g.boss = null; for (const q of g.mobs) if (q.own === m) q.hp = 0; drop(m); if (m.D.boss === 2) { g.over = 'win'; ev('win'); } } else if (g.hp < g.hpm && rnd() < 0.004) g.items.push({ k: 'heal', x: m.x, y: m.y, t: 0 });
  };
  const drop = (m) => { const l = ['pull', 'ice', 'card', 'heal']; g.items.push({ k: g.hp <= 1 || m.D.boss ? 'heal' : pick(l), x: m.x, y: m.y, t: 0 }); if (m.D.boss) g.items.push({ k: pick(['card', 'pull', 'ice']), x: m.x + 40, y: m.y + 8, t: 0 }); };
  const ouch = () => { if (g.safe > 0 || g.wall > 0 || g.over) return; g.hp--; g.safe = 1.6; ev('ouch'); for (const m of g.mobs) { const dx = m.x - g.x; const dy = m.y - g.y; const l = sqrt(dx * dx + dy * dy) || 1; if (l < 120 && !m.big) { m.kx += (dx / l) * 260; m.ky += (dy / l) * 260; } } if (g.hp > 0) return; if (g.hero.key === 'phoenix' && g.hero.q > 2 && !g.back) { g.back = true; g.hp = 3; g.safe = 3; ev('reborn'); boom(g.x, g.y, 190, 400, { sure: true }); return; } g.over = 'lose'; ev('lose'); };
  // ---------- 格子 ----------
  const gi = (x, y) => { const i = floor((x - g.x + HALF) / CELL); const j = floor((y - g.y + HALF) / CELL); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; }; const grid = () => { head.fill(-1); const l = g.mobs; for (let i = 0; i < l.length && i < 1200; i++) { const c = gi(l[i].x, l[i].y); if (c < 0) { link[i] = -1; continue; } link[i] = head[c]; head[c] = i; } };
  const buf = []; const near = (x, y, r) => { buf.length = 0; const a = max(0, floor((x - r - g.x + HALF) / CELL)); const b = min(GN - 1, floor((x + r - g.x + HALF) / CELL)); const c = max(0, floor((y - r - g.y + HALF) / CELL)); const d = min(GN - 1, floor((y + r - g.y + HALF) / CELL)); const out = r > 60 ? [] : buf; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (let k = head[j * GN + i]; k >= 0; k = link[k]) { const m = g.mobs[k]; if (m && m.hp > 0) out.push(m); } return out; };
  // ---------- 打 ----------
  let tgt = null; let seen = []; const shoot = (a, d, go, o = {}) => g.shots.push({ x: g.x + cos(a) * 16, y: g.y - 14 + sin(a) * 16, a, vx: cos(a) * 430, vy: sin(a) * 430, d, go, t: 0, hit: null, r: 9, ...o });
  const fall = (x, y, P) => g.zones.push({ k: 'fall', x, y, r: P.r, d: P.d, burn: P.burn || 0, t: 0, T: 0.42 });
  const fight = (dt) => {
    const P = pw(); const { l, q } = g.hero; g.shot += dt; cdA -= dt;
    if (!l || l === 'pea') { if (cdA <= 0 && tgt) { cdA = P.cd; g.shot = 0; g.aim = atan2(tgt.y - g.y, tgt.x - g.x); if (q >= 2) { shoot(g.aim, P.d, P.go, { q }); for (let i = 1; i < P.n; i++) { const m = pick(seen); shoot(atan2(m.y - g.y, m.x - g.x), P.d, P.go, { q }); } } else for (let i = 0; i < P.n; i++) shoot(g.aim + (i - (P.n - 1) / 2) * 0.2, P.d, P.go, { q }); ev('shoot'); } }
    if (l === 'fire' && cdA <= 0 && tgt) { cdA = P.cd; g.shot = 0; g.aim = atan2(tgt.y - g.y, tgt.x - g.x); if (q < 1) shoot(g.aim, P.d, 0, { ball: P.r, r: 11 }); else for (let i = 0; i < P.n; i++) { const m = i ? pick(seen) : tgt; fall(m.x, m.y, P); } ev('fire'); }
    if (l === 'fire' && P.bird && (cdB -= dt) <= 0 && tgt) { cdB = P.bird; const a = atan2(tgt.y - g.y, tgt.x - g.x); g.birds.push({ x: g.x, y: g.y - 10, a, v: 330, w: 34, d: P.d * 0.9, t: 0, T: 1.2, got: new Set() }); ev('bird'); }
    if (l === 'nut') { const w = g.wall > 0; g.spin += P.w * dt * (w ? 2 : 1); const r = P.r * (w ? 1.7 : 1); g.orb = { n: P.n, r }; for (let i = 0; i < P.n; i++) { const a = g.spin + (i * 2 * PI) / P.n; const x = g.x + cos(a) * r; const y = g.y - 8 + sin(a) * r * 0.86; for (const m of near(x, y, 36)) if (m.orb <= g.t && (m.x - x) * (m.x - x) + (m.y - 8 - y) * (m.y - 8 - y) < (m.r + 15) * (m.r + 15)) { m.orb = g.t + 0.3; hurt(m, P.d * (w ? 2 : 1), m.x - g.x, m.y - g.y, { push: 190 }); ev('knock', { x, y }); } } if (P.wave && (cdW -= dt) <= 0 && tgt) { cdW = P.wave; boom(g.x, g.y, 118, P.d * 1.6, { push: 240 }); ev('wave', { r: 118 }); } } else g.orb = null;
    if (g.storm > 0) { const n0 = floor(g.storm * 22); g.storm -= dt; for (let i = floor(max(0, g.storm) * 22); i < n0; i++) for (let k = 0; k < 4; k++) shoot(i * 0.37 + (k * PI) / 2, max(P.d, 16) * 1.3, 2, { q: max(0, q) }); } if (g.wall > 0) g.wall -= dt;
  };
  g.useUlt = () => { if (g.ult < g.need || g.offer || g.over) return false; g.ult = 0; const { l } = g.hero; const P = pw(); if (l === 'nut') g.wall = 4.2; else if (l === 'fire') { for (let i = 0; i < 5; i++) g.birds.push({ x: g.x - g.vw / 2 - 90 - i * 34, y: g.y + ((i * 2) % 5 - 2) * g.vh * 0.17, a: 0, v: 480, w: g.vh * 0.1, d: P.d * 3.2, t: 0, T: (g.vw + 300) / 480, got: new Set(), big: 1 }); g.safe = max(g.safe, 1.4); } else g.storm = l ? 2.4 : 1.2; ev('ult', { l }); return true; };
  // ---------- 进化 ----------
  const become = (l, q) => { const old = g.hero; g.hero = heroOf(l, q); g.best = max(g.best, min(3, q)); const hm = HEARTS[l] + (easy ? 2 : 0) + (pack.heart || 0) + (l === 'nut' && q > 1 ? 1 : 0); g.hp = min(hm, g.hp + 1 + max(0, hm - g.hpm)); g.hpm = hm; const nm = q > 2 ? `${g.hero.key}_a` : g.hero.key; if (!g.met.includes(nm)) g.met.push(nm); g.safe = max(g.safe, 1.8); g.need = max(12, 24 - 3 * g.more); cdA = 0; for (const m of g.mobs) { const dx = m.x - g.x; const dy = m.y - g.y; const d = sqrt(dx * dx + dy * dy) || 1; if (d < 170 && !m.big) { m.kx += (dx / d) * 300; m.ky += (dy / d) * 300; } } ev('evolve', { old, hero: g.hero }); };
  const deal = (n) => { const o = oddsOf(n); const all = Object.keys(LINES); const out = []; const num = 3 + (g.cardUp > 0 ? 1 : 0); if (g.cardUp > 0) g.cardUp--; for (let i = 0, k = 0; i < num && k < 60; k++) { let r = rnd(); let q = 0; while (q < 2 && (r -= o[q]) > 0) q++; const free = all.filter((l) => !(g.hero.l === l && g.hero.q === q) && !out.some((c) => c.l === l && c.q === q)); if (!free.length) continue; const l = pick(free); out.push({ l, q, hero: heroOf(l, q) }); i++; } return out.sort((a, b) => a.q - b.q); };
  const evolve = () => { const n = g.nx; g.nx = nextAt(n); if (g.locked) { if (g.hero.q < 3) become(g.hero.l, g.hero.q + 1); else { g.more++; g.need = max(12, 24 - 3 * g.more); g.hp = min(g.hpm, g.hp + 1); ev('more'); } return; } g.offer = { n, ask: 'card', cards: deal(n) }; ev('offer'); };
  g.pick = (i) => { const o = g.offer; if (!o || o.ask !== 'card') return; const c = o.cards[i]; if (c) become(c.l, c.q); else ev('skip'); if (o.n >= 100 && g.hero.l) g.offer = { n: o.n, ask: 'lock' }; else g.offer = null; }; g.lock = (yes) => { if (g.offer?.ask !== 'lock') return; g.offer = null; if (yes) { g.locked = g.kills; ev('lock'); } };
  // ---------- 强力怪、Boss 的招 ----------
  const MV = {
    dash: (m) => { const a = atan2(g.y - m.y, g.x - m.x); m.st = 'aim'; m.st2 = 0.95; m.a = a; g.zones.push({ k: 'line', x: m.x, y: m.y, a, len: 330, w: m.r * 1.5, t: 0, T: 0.95 }); },
    swing: (m) => { m.st = 'swing'; m.st2 = 1.9; g.zones.push({ k: 'warn', x: m.x + cos(m.look) * 38, y: m.y + sin(m.look) * 30, r: 50, t: 0, T: 0.8, then: 'slam' }); },
    call: (m) => { m.st = 'cast'; m.st2 = 0.8; m.then = () => { const n = m.D.boss ? 8 : 5; for (let i = 0; i < n && g.mobs.length < cap + 20; i++) { const a = (i * 2 * PI) / n; mob(g.t > 200 ? 'cone' : 'zombie', m.x + cos(a) * 60, m.y + sin(a) * 46); } ev('call', { x: m.x, y: m.y }); }; },
    goo: (m) => { m.st = 'cast'; m.st2 = 0.5; const n = m.D.boss ? 3 : 2; for (let i = 0; i < n; i++) g.zones.push({ k: 'warn', x: g.x + (i ? (rnd() - 0.5) * 190 : 0), y: g.y + (i ? (rnd() - 0.5) * 170 : 0), r: 46, t: -i * 0.18, T: 1, then: 'goo' }); },
    split: (m) => { m.st = 'cast'; m.st2 = 0.3; m.then = () => { for (let i = 1; i < 4; i++) { const a = (i * PI) / 2 + rnd(); g.mobs.push({ ...m, id: id++, own: m, fake: 1, hp: 1, m: 1, x: m.x + cos(a) * 90, y: m.y + sin(a) * 80, cd: 99, st: 'walk', then: null, kx: 0, ky: 0 }); } ev('split', { x: m.x, y: m.y }); }; },
    bolt: (m) => { m.st = 'cast'; m.st2 = 0.7; const n = m.hp < m.m / 2 ? 5 : 3; for (let i = 0; i < n; i++) g.zones.push({ k: 'warn', aim: 1, x: g.x, y: g.y, r: 44, t: -i * 0.34, T: 0.85, then: 'bolt' }); },
    ring: (m) => { m.st = 'cast'; m.st2 = 0.9; m.then = () => { const rage = m.hp < m.m / 2; for (let k = 0; k < (rage ? 2 : 1); k++) for (let i = 0; i < 12; i++) { const a = (i * 2 * PI) / 12 + k * 0.26 + m.i; g.seeds.push({ x: m.x, y: m.y - 20, vx: cos(a) * (96 - k * 22) * slow, vy: sin(a) * (96 - k * 22) * slow, t: 0 }); } ev('seeds'); }; },
  };
  const bigStep = (m, dt, dx, dy, d) => {
    if (m.diz > 0) { m.diz -= dt; return; } const want = atan2(-dy, -dx); let da = want - m.look; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; m.look += max(-0.75 * dt, min(0.75 * dt, da));
    if (m.st === 'walk') { const far = m.D.far || 0; const s = far && d < far ? -0.7 : far && d < far + 40 ? 0 : 1; m.x -= (dx / d) * m.v * s * dt; m.y -= (dy / d) * m.v * s * dt; if (!m.fake && (m.cd -= dt) <= 0 && d < 330) { const l = m.D.mv; MV[l[m.i++ % l.length]](m); m.cd = m.D.cd * (m.D.boss && m.hp < m.m / 2 ? 0.7 : 1) * (easy ? 1.2 : 1); } return; }
    m.st2 -= dt; if (m.st === 'dash') { m.x += cos(m.a) * 400 * dt; m.y += sin(m.a) * 400 * dt; if (m.st2 <= 0) { m.st = 'walk'; m.diz = m.D.boss ? 1.6 : 2.2; ev('crash', { x: m.x, y: m.y }); } return; }
    if (m.st2 > 0) return; if (m.st === 'aim') { m.st = 'dash'; m.st2 = 0.8; ev('rush'); return; } m.then?.(); m.then = null; m.st = 'walk';
  };
  g.lite = (n) => { cap = min(cap, n); }; // 手机跟不上时少来几只
  // ---------- 一步 ----------
  g.step = (ms, jx = 0, jy = 0) => {
    if (g.offer || g.over) return; const dt = min(50, ms) / 1000; g.t += dt; g.ult = min(g.need, g.ult + dt); if (g.safe > 0) g.safe -= dt; if (g.freeze > 0) g.freeze -= dt;
    const jl = sqrt(jx * jx + jy * jy); g.mv = jl > 0.12 ? 1 : 0; if (g.mv) { const v = (g.hero.l === 'nut' ? 112 : 120) * min(1, jl) / jl; g.x += jx * v * dt; g.y += jy * v * dt; if (abs(jx) > 0.15) g.face = jx > 0 ? 1 : -1; }
    // 来怪
    while (pi < PLAN.length && PLAN[pi][0] <= g.t) { PLAN[pi].slice(1).forEach(big); pi++; } const keep = min(cap, at(KEEP, g.t)) * (g.boss ? 0.5 : 1); acc = min(3, acc + at(RATE, g.t) * (easy ? 0.92 : 1) * dt); while (acc >= 1) { acc--; if (g.mobs.length < keep) spawn(); }
    grid(); tgt = null; seen = []; let bd = 1e9; const fx = g.vw / 2 + 180; const fy = g.vh / 2 + 200; const sx = g.vw / 2 + 6; const sy = g.vh / 2 + 6; const L = g.mobs; const turn = floor(g.t * 30) & 1;
    for (let i = 0; i < L.length; i++) {
      const m = L[i]; let dx = m.x - g.x; let dy = m.y - g.y; if (!m.big && (abs(dx) > fx || abs(dy) > fy)) { const [x, y] = rim(); m.x = g.x + x; m.y = g.y + y; dx = x; dy = y; } const d2 = dx * dx + dy * dy; const d = sqrt(d2) || 1; if (m.hit > 0) m.hit -= dt; if (abs(dx) < sx && abs(dy) < sy && !m.fake) { if (seen.length < 40) seen.push(m); const w2 = m.big ? d2 * 0.3 : d2; if (w2 < bd) { bd = w2; tgt = m; } }
      const ice = g.freeze > 0 && !(m.D.boss && g.freeze < 2.4); if (!ice) { if (m.big) bigStep(m, dt, dx, dy, d); else if (!(m.nap > g.t)) { m.x -= (dx / d) * m.v * dt; m.y -= (dy / d) * m.v * dt; } if (abs(dx) > 4 && m.st !== 'dash') m.f = dx > 0 ? 1 : -1; m.wob += dt * m.v * 0.16; }
      if (m.kx || m.ky) { m.x += m.kx * dt; m.y += m.ky * dt; const q = max(0, 1 - dt * 7); m.kx *= q; m.ky *= q; if (abs(m.kx) + abs(m.ky) < 4) m.kx = m.ky = 0; }
      if ((i & 1) === turn && !m.big) { const c = gi(m.x, m.y); if (c >= 0) for (let k = head[c], n = 0; k >= 0 && n < 6; k = link[k], n++) if (k !== i) { const o = L[k]; if (!o) continue; const ax = m.x - o.x; const ay = m.y - o.y; const e = ax * ax + ay * ay; const R = 19 + (o.big ? o.r : 0); if (e < R * R && e > 0.01) { const l = sqrt(e); const p = ((R - l) / l) * 0.32; m.x += ax * p; m.y += ay * p; } } }
      const rr = m.r + 9; if (d2 < rr * rr && !ice && !(m.diz > 0) && !(m.nap > g.t)) ouch();
    }
    if (g.over) return; fight(dt); if (g.over) return;
    for (const b of g.shots) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; for (const m of near(b.x, b.y, 44)) { const dx = m.x - b.x; const dy = m.y - m.D.s * 0.26 - b.y; const r = m.r + b.r + (m.big ? m.r * 0.5 : 0); if (dx * dx + dy * dy < r * r && m !== b.hit) { b.hit = m; if (b.ball) { boom(b.x, b.y, b.ball, b.d); ev('boom', { x: b.x, y: b.y, r: b.ball }); b.t = 9; } else { hurt(m, b.d, b.vx, b.vy); ev('hit', { x: b.x, y: b.y }); if (b.go-- <= 0) b.t = 9; } break; } } } g.shots = g.shots.filter((b) => b.t < 1);
    for (const b of g.birds) { b.t += dt; b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt; for (const m of near(b.x, b.y, b.w + 30)) if (!b.got.has(m.id)) { const dx = m.x - b.x; const dy = m.y - b.y; if (abs(dx) < 46 + m.r && dx * dx + dy * dy < (b.w + m.r) * (b.w + m.r) + 900) { b.got.add(m.id); hurt(m, b.d, cos(b.a), sin(b.a), { push: 120, sure: true }); } } } g.birds = g.birds.filter((b) => b.t < b.T);
    for (const b of g.seeds) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const dx = b.x - g.x; const dy = b.y - (g.y - 14); if (dx * dx + dy * dy < 225) { b.t = 99; ouch(); } } g.seeds = g.seeds.filter((b) => b.t < 6);
    for (const z of g.zones) {
      const t0 = z.t; z.t += dt; if (z.t < 0) continue; if (z.aim && t0 < 0) { z.x = g.x; z.y = g.y; }
      if (z.k === 'burn') { if ((z.tick = (z.tick || 0) - dt) <= 0) { z.tick = 0.4; boom(z.x, z.y, z.r, z.d * 0.4, { push: 0 }); } continue; } if (z.k === 'goo') { const dx = (g.x - z.x) / z.r; const dy = (g.y - z.y) / (z.r * 0.6); if (z.t > 0.25 && dx * dx + dy * dy < 0.8) ouch(); continue; } if (z.t < z.T || z.done) continue; z.done = true;
      if (z.k === 'fall') { boom(z.x, z.y, z.r, z.d); ev('boom', { x: z.x, y: z.y, r: z.r }); if (z.burn) g.zones.push({ k: 'burn', x: z.x, y: z.y, r: z.r * 0.72, d: z.burn, t: 0, T: 2.2 }); } else if (z.k === 'warn') { const dx = (g.x - z.x) / (z.r + 5); const dy = (g.y - z.y) / (z.r * 0.62 + 5); if (dx * dx + dy * dy < 1) ouch(); ev(z.then, { x: z.x, y: z.y, r: z.r }); if (z.then === 'goo') g.zones.push({ k: 'goo', x: z.x, y: z.y, r: z.r, t: 0, T: 4.5 }); }
    } g.zones = g.zones.filter((z) => z.t < z.T && !z.done);
    for (const it of g.items) { it.t += dt; const dx = it.x - g.x; const dy = it.y - g.y; if (it.t > 0.4 && dx * dx + dy * dy < 1100) { it.t = 99; if (it.k === 'heal') g.hp = min(g.hpm, g.hp + 1); else if (it.k === 'card') g.cardUp++; else if (it.k === 'ice') g.freeze = 4; else for (const m of g.mobs) if (!m.big && abs(m.x - g.x) < sx && abs(m.y - g.y) < sy) { const a = m.id * 2.4; m.x = g.x + g.face * 105 + cos(a) * 24; m.y = g.y + sin(a) * 24; m.nap = g.t + 2.4; m.kx = m.ky = 0; } ev('item', { k: it.k, x: it.x, y: it.y }); } } g.items = g.items.filter((it) => it.t < 25);
    let dead = 0; for (const m of L) if (m.hp <= 0) dead++; if (dead) g.mobs = L.filter((m) => m.hp > 0); if (g.kills >= g.nx && !g.over) evolve();
    if (g.boss && g.t > SECS + 90) g.boss.hp = max(1, g.boss.hp - g.boss.m * 0.012 * dt); // 最后的大王拖太久就自己越来越没劲，不会没完没了
  };
  return g;
}
