// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的规则（12-27 第二版，方案 docs/design/2026-12-26-万象进化第二版方案.md）：只算数，不碰画面，Node 里能跑（scripts/sim-evo.mjs 用假人试难度）
//   一颗小芽站在怪堆里，自己会打；打倒 50 / 100 / 500 / 1000 / 以后每 500 只进化一次；锁定以后沿着自己那条线往上变，变异时二选一
//   坐标是像素（画面宽 400 那种），y 往下；画面每帧调 step(毫秒, 摇杆 x, 摇杆 y)，有东西要选的时候（g.offer）全场停住
//   数据（九条线、怪、光环、难度、副本）在 data.js，祝福在 bless.js，局外的属性怎么来的在 meta.js
import { SECS, LINES, FREE, POW, HP0, POOL, SLOTS, BIG, ELITES, KINGS, PLAN, AURAS, AK, AR, DIFF, DUNS, DUN_KEYS, heroOf, formId } from './data.js';
import { rollBless } from './bless.js';
export * from './data.js';
const round2 = (k) => Math.round((k - 1) * 4); /* 大招时间加长的装备：多来几下 */ const { min, max, abs, floor, sin, cos, atan2, sqrt, PI } = Math; const TAU = PI * 2;

export const ITEMS = { heal: '回血果', pull: '吸铁石', ice: '雪花球', card: '多翻一张' };
const at = (tb, t) => { let i = 0; while (i < tb.length - 1 && tb[i + 1][0] <= t) i++; if (i === tb.length - 1) return tb[i][1]; const [a, x] = tb[i]; const [b, y] = tb[i + 1]; return x + ((y - x) * (t - a)) / (b - a); };
const KEEP = [[0, 8], [25, 16], [60, 28], [180, 58], [300, 88], [420, 120], [600, 150]]; // 场上最多留几只
const RATE = [[0, 2], [30, 2.6], [70, 3.6], [180, 4.4], [300, 6], [420, 7.6], [600, 9.6]]; // 一秒来几只
export const HP = [[0, 11], [60, 16], [180, 34], [300, 90], [420, 210], [600, 440]]; // 普通小怪多少血
// 每翻一张牌，三种品质的机会
export const oddsOf = (n, luck = 0) => { const o = n < 100 ? [0.8, 0.18, 0.02] : n < 500 ? [0.6, 0.32, 0.08] : n < 1000 ? [0.3, 0.5, 0.2] : n < 2000 ? [0, 0.6, 0.4] : [0, 0.4, 0.6]; const u = min(luck, o[0] || o[1]); return o[0] ? [o[0] - u, o[1], o[2] + u] : [0, o[1] - u, o[2] + u]; };
export const nextAt = (n) => (n < 50 ? 50 : n < 100 ? 100 : n < 500 ? 500 : (floor(n / 500) + 1) * 500);
const TOUGH = { blade: 0.62, fam: 0.9 }; // 贴身打的挨得轻一点
export const LOCK_BY = 2000; export const BLESS_MAX = 6;
const CELL = 44; const GN = 34; const HALF = (CELL * GN) / 2; // 分格子找邻居：主角周围 1496 见方，一格 44

// stats 局外的属性（meta.js 的 statsOf）；lines 解锁了哪几条线；sets 穿满四件的套装；lv 难度；endless 无尽；gates 赢了以后开不开传送门
export function makeRun({ seed = 1, easy = false, vw = 400, vh = 800, pack = {}, cap = 150, lv = 1, stats = {}, lines = FREE, sets = [], endless = false, gates = false } = {}) {
  let s0 = (seed * 2654435761) >>> 0 || 7; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let x = s0; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; const pick = (l) => l[floor(rnd() * l.length)];
  const some = (l, n) => { const a = [...l]; const out = []; while (out.length < n && a.length) out.push(a.splice(floor(rnd() * a.length), 1)[0]); return out; };
  const st = (k) => stats[k] || 0; const D0 = DIFF[lv] || DIFF[1]; const slow = easy ? 0.86 : 1; const has4 = (k) => sets.includes(k);

  // ---------- 这一局抽到谁 ----------
  const cast = SLOTS.map((s) => ({ ...s })); { const used = new Set(['zombie']); cast[0].k = 'zombie'; for (const s of cast.slice(1)) { const l = Object.keys(POOL).filter((k) => POOL[k].t === s.t && !used.has(k)); s.k = pick(l); used.add(s.k); } }
  const elites = some(ELITES, 5); const kings = KINGS.map(pick); const who = (c) => (c[0] === 'e' ? elites[+c[1]] : kings[+c[1]]);
  const auras = some(AK, D0[2]); if (auras.includes('regen') && auras.includes('undead')) auras[auras.indexOf('undead')] = AK.find((k) => !auras.includes(k)); // 又回血又不倒，根本打不动，不一起出

  const g = {
    t: 0, kills: st('start'), x: 0, y: 0, face: 1, mv: 0, hero: heroOf(null), locked: 0, more: 0, hpm: 1, hp: 0, safe: 0, mobs: [], shots: [], seeds: [], zones: [], birds: [], pals: [], items: [], gates: [], ev: [],
    ult: 0, need: 24, storm: 0, wall: 0, spin: 0, shot: 9, offer: null, cardUp: pack.card || 0, nx: 50, over: '', won: false, mode: 'main', boss: null, met: [], freeze: 0, back: 0, hits: 0, easy, vw, vh, best: -1, lv, endless,
    bless: {}, blessN: 0, rerolls: st('reroll'), dashT: 0, dashCd: 0, shieldUp: 0, dark: 0, kings: [], hurtN: 0, clean: 0, cast, elites, kingKeys: kings, auras, beams: null, dun: null, combo: 0,
  };
  const start0 = g.kills; let acc = 0; let cdA = 0; let cdW = 2; let cdB = 1; let cdS = 4; let cdL = 14; let pi = 0; let id = 0; let revives = st('revive'); let queue = []; let bossHurt = 0; let swings = 0; let heat = 0; let trailT = 0; let stormT = 4; let burstT = 0; let ally = 0; let shT = 0; let dunT = 0;
  const head = new Int32Array(GN * GN); const link = new Int32Array(1200); let leads = [];
  const ev = (name, o = {}) => g.ev.push({ ev: name, ...o }); const bl = (k) => g.bless[k] || 0;

  // ---------- 强弱怎么算 ----------
  // 主属性每 1 点攻击 +1%；锁定以后每打倒 100 只再涨 10 点（只算攻击，不加血和攻速）
  g.gain = () => (g.locked ? (7 + st('grow')) * floor((g.kills - g.locked) / 100) : 0);
  const mainOf = () => (g.hero.l ? st(LINES[g.hero.l].main) : max(st('str'), st('agi'), st('int')));
  const mul = () => (1 + (mainOf() + g.gain()) / 100) * (1 + 0.14 * bl('power')); g.mul = mul;
  const haste = () => (1 + min(0.3, st('agi') * 0.001)) * (1 + 0.12 * bl('rate')) * (1 + heat); const area = () => 1 + st('area'); const last = () => 1 + st('last'); const extra = () => st('num') + bl('multi'); const thru = () => st('go') + bl('pierce');
  const pw = () => { const { l, q } = g.hero; if (!l) return POW.sprout; const P = POW[l][min(3, q)]; return q < 4 ? P : { ...P, d: P.d * (q === 4 ? 1.25 : 1.6), cd: P.cd && P.cd * (q === 4 ? 0.95 : 0.88), r: P.r && P.r * (q === 4 ? 1.05 : 1.14), len: P.len && P.len * (q === 4 ? 1.06 : 1.15) }; };
  const hpMax = () => round5((HP0[g.hero.l || 'sprout'] + (g.hero.l === 'nut' && g.hero.q > 1 ? 25 : 0) + (easy ? 60 : 0)) * (1 + min(0.6, st('str') * 0.002)) * (1 + 0.2 * bl('hp')) * (pack.heart ? 1.25 : 1)); const round5 = (v) => Math.round(v);
  const heal = (v) => { g.hp = min(g.hpm, g.hp + v); };
  g.hpm = hpMax(); g.hp = g.hpm; const seenForm = (h) => { const f = h.l ? formId(h.l, h.q, h.mu) : 'sprout'; if (!g.met.includes(f)) g.met.push(f); }; seenForm(g.hero); g.nx = nextAt(g.kills);
  g.ultMax = () => g.need * (st('ult2') ? 2 : 1); g.dashNeed = () => max(1.6, (6 - st('dash')) * (1 - 0.25 * bl('dashCd')));

  // ---------- 出怪 ----------
  const rim = () => { const w = g.vw / 2 + 46; const h = g.vh / 2 + 60; const k = rnd() * (w + h) * 2; return k < w * 2 ? [k - w, rnd() < 0.5 ? -h : h] : [rnd() < 0.5 ? -w : w, k - w * 2 - h]; }; // 画面外面一圈
  const now = () => (g.mode === 'dun' ? SECS : min(SECS, g.t)); const wild = () => (endless && g.t > SECS ? 1.1 ** ((g.t - SECS) / 60) : 1); const hpK = () => at(HP, now()) * D0[0] * wild() * (g.mode === 'dun' ? 1.35 : 1);
  const mob = (k, x, y, o = {}) => { const P = POOL[k]; const S = o.slot || cast.find((s) => s.k === k) || cast[2]; const hp = hpK() * S.h * (o.lead ? 7 : 1); const m = { id: id++, k, D: P, x, y, hp, m: hp, r: o.lead ? 19 : 12, v: S.v * (0.9 + rnd() * 0.2) * slow * (1 + now() / 1500) * (o.lead ? 0.85 : 1), a: 19, f: 1, hit: 0, kx: 0, ky: 0, wob: rnd() * 9, orb: 0, au: 0, burn: 0, cold: 0, slowT: 0, ...o }; g.mobs.push(m); return m; };
  const spawn = () => { const l = cast.filter((s) => s.at <= g.t); let s = l.reduce((a, k) => a + k.p, 0) * rnd(); const S = l.find((q) => (s -= q.p) <= 0) || l[0]; const [x, y] = rim(); mob(S.k, g.x + x, g.y + y, { slot: S }); };
  const big = (k, D = BIG[k]) => { const [x, y] = rim(); const hp = hpK() * D.h * (easy ? 0.8 : 1); const m = { id: id++, k, D, big: 1, x: g.x + x, y: g.y + y, hp, m: hp, r: D.r, v: D.v * slow, a: D.a, f: 1, hit: 0, kx: 0, ky: 0, wob: 0, orb: 0, st: 'walk', st2: 0, cd: 1.6, i: 0, look: atan2(-y, -x), diz: 0, au: 0, burn: 0, cold: 0, slowT: 0 }; if (D.boss) { const l = (auras.length ? auras : D.boss === 2 ? ['atk'] : []).filter((a) => a !== 'undead'); if (l.length) m.lead = pick(l); g.boss = m; bossHurt = g.hurtN; } g.mobs.push(m); ev(D.boss ? 'boss' : 'elite', { m, n: D.n, tip: D.tip }); return m; };
  // 带光环的：隔一阵来一只，圈里的怪都沾光，先打倒它光环就没了
  const leader = () => { const free = auras.filter((a) => !g.mobs.some((m) => m.lead === a)); if (!free.length) return; const a = pick(free); const l = cast.filter((s) => s.at <= g.t); const S = pick(l); const [x, y] = rim(); const m = mob(S.k, g.x + x, g.y + y, { slot: S, lead: a }); ev('lead', { m, k: a }); };
  const lit = (m, k) => m.au & (1 << AK.indexOf(k));

  // ---------- 打到、打倒 ----------
  const buf = []; const gi = (x, y) => { const i = floor((x - g.x + HALF) / CELL); const j = floor((y - g.y + HALF) / CELL); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; };
  const grid = () => { head.fill(-1); const l = g.mobs; for (let i = 0; i < l.length && i < 1200; i++) { const c = gi(l[i].x, l[i].y); if (c < 0) { link[i] = -1; continue; } link[i] = head[c]; head[c] = i; } };
  const near = (x, y, r) => { buf.length = 0; const a = max(0, floor((x - r - g.x + HALF) / CELL)); const b = min(GN - 1, floor((x + r - g.x + HALF) / CELL)); const c = max(0, floor((y - r - g.y + HALF) / CELL)); const d = min(GN - 1, floor((y + r - g.y + HALF) / CELL)); const out = r > 60 ? [] : buf; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (let k = head[j * GN + i]; k >= 0; k = link[k]) { const m = g.mobs[k]; if (m && m.hp > 0 && !m.under) out.push(m); } return out; };
  const boom = (x, y, r, d, o = {}) => { for (const m of near(x, y, r + 40)) { const dx = m.x - x; const dy = m.y - y; if (dx * dx + dy * dy < (r + m.r) * (r + m.r)) hurt(m, d, dx, dy, o); } };
  // raw：附带的伤害（着火、闪电链、爆炸），不再触发别的，免得没完没了；near：贴身打的，会被荆棘扎
  const hurt = (m, d, dx = 0, dy = 0, { push = 60, sure = false, raw = false, near: close = false } = {}) => {
    if (m.hp <= 0 || m.under) return; if (m.fake) { m.hp = 0; ev('fake', { x: m.x, y: m.y }); return; } d *= mul(); const pier = st('pier');
    if (m.k === 'guard' && !m.diz && m.st !== 'swing' && !sure) { const a = atan2(-dy, -dx); if (cos(a - m.look) > 0.1) { d *= 0.12 + pier * 0.7; if (m.hit <= 0) ev('block', { x: m.x + cos(m.look) * 20, y: m.y + sin(m.look) * 14 }); } } if (m.diz > 0) d *= 2; if (lit(m, 'armor')) d *= 1 - 0.4 * (1 - pier); if (m.big) d *= 1 + st('boss'); if (m.nap > g.t && m.froz) d *= 1.6;
    if (!raw) {
      const c = st('crit') + 0.08 * bl('crit'); if (c && rnd() < c) { d *= 1.5 + st('critD'); if (m.big || rnd() < 0.12) ev('crit', { x: m.x, y: m.y - m.D.s * 0.7, n: d }); if (has4('wolf') && ally < 4 && rnd() < 0.3) { ally++; g.birds.push({ x: g.x, y: g.y, a: atan2(m.y - g.y, m.x - g.x), v: 420, w: 26, d: 40, t: 0, T: 0.6, got: new Set(), wolf: 1 }); } }
      if (bl('fire')) { m.burn = max(m.burn, (2 + bl('fire')) * last()); m.burnD = max(m.burnD || 0, d * 0.16); } if (bl('ice')) { m.slowT = 1.6 * last(); if (bl('ice') > 1 && !m.big && rnd() < 0.08) freeze(m, 1); }
      if (bl('thunder') && rnd() < 0.22) { let n = bl('thunder'); const pts = [[m.x, m.y - 16]]; for (const q of near(m.x, m.y, 92).slice()) { if (q === m || n-- <= 0) continue; pts.push([q.x, q.y - 16]); hurt(q, (d / mul()) * 0.55, 0, 0, { raw: true, push: 0 }); } if (pts.length > 1) ev('zap', { pts }); }
      if (bl('melt') && m.burn > 0 && m.slowT > 0 && !(m.melt > g.t)) { m.melt = g.t + 2; ev('boom', { x: m.x, y: m.y, r: 58, cold: 1 }); boom(m.x, m.y, 58, 34, { raw: true }); }
      if (close && lit(m, 'thorn') && !(m.prick > g.t)) { m.prick = g.t + 0.6; ouch(2, { small: true }); }
    }
    m.hp -= d; m.hit = 0.12; g.hits += d; if (!m.big && !m.lead) { const l = sqrt(dx * dx + dy * dy) || 1; m.kx += (dx / l) * push; m.ky += (dy / l) * push; } if (m.hp > 0) { if (m.big && (m.sum = (m.sum || 0) + d) > m.m * 0.04) { ev('num', { x: m.x, y: m.y - m.D.s * 0.8, n: m.sum }); m.sum = 0; } return; }
    if (!m.big && !m.lead && !m.rose && lit(m, 'undead')) { m.rose = 1; m.hp = m.m * 0.35; m.nap = g.t + 0.7; ev('rise', { x: m.x, y: m.y }); return; }
    g.kills++; g.ult = min(g.ultMax(), g.ult + 0.06 * (1 + st('ultP'))); ev(m.big ? 'bigdie' : m.lead ? 'leaddie' : 'die', { x: m.x, y: m.y, m }); const lee = st('leech') + 0.003 * bl('leech') + (g.hero.l === 'blade' ? 0.0022 : 0); if (lee) heal(g.hpm * lee);
    if (m.froz && m.nap > g.t) { ev('shatter', { x: m.x, y: m.y }); boom(m.x, m.y, 56 * area(), pw().d * 0.8, { raw: true }); if (g.hero.mk === 'spike') for (let i = 0; i < (g.hero.q > 4 ? 4 : 3); i++) { const a = rnd() * TAU; g.shots.push(bullet(m.x, m.y, a, pw().d * 0.7, 1, { lance: 1, raw: 1 })); } }
    if (bl('boom') && burstT < 5) { burstT++; const r = bl('boom') > 1 ? 58 : 44; ev('boom', { x: m.x, y: m.y, r }); boom(m.x, m.y, r, 12 + 10 * bl('boom'), { raw: true }); }
    if (has4('pharaoh') && (g.kills - start0) % 100 === 0) { for (let i = 0; i < 3; i++) g.birds.push({ x: g.x - g.vw / 2 - 60, y: g.y + (i - 1) * g.vh * 0.24, a: 0, v: 420, w: g.vh * 0.13, d: 70, t: 0, T: (g.vw + 200) / 420, got: new Set(), sand: 1 }); ev('sand'); }
    if (m.big) { for (const q of g.mobs) if (q.own === m) q.hp = 0; bigDown(m); } else if (g.hp < g.hpm && rnd() < 0.004) g.items.push({ k: 'heal', x: m.x, y: m.y, t: 0 });
  };
  const freeze = (m, s) => { if (m.big) { m.slowT = max(m.slowT, s); return; } m.nap = g.t + s * last(); m.froz = 1; m.kx = m.ky = 0; };
  const drop = (m) => { const l = ['pull', 'ice', 'card', 'heal']; g.items.push({ k: g.hp <= g.hpm * 0.4 || m.D.boss ? 'heal' : pick(l), x: m.x, y: m.y, t: 0 }); if (m.D.boss === 1) g.items.push({ k: pick(['card', 'pull', 'ice']), x: m.x + 40, y: m.y + 8, t: 0 }); };
  const bigDown = (m) => {
    if (!m.D.boss) { drop(m); blessing(); return; } if (m === g.boss) { g.boss = g.mobs.find((q) => q !== m && q.D.boss && q.hp > 0) || null; g.dark = 0; if (g.hurtN === bossHurt) g.clean++; } // 前一只还没打倒、后一只又来了：两只都算数
    if (m.D.boss === 3) { g.dun.win = true; g.over = 'win'; ev('win'); return; } g.kings.push(m.k); drop(m); if (m.D.boss === 1) { blessing(); return; } if (endless) return;
    g.won = true; if (!gates) { g.over = 'win'; ev('win'); return; } openGates();
  };
  const blessing = () => { if (g.blessN >= BLESS_MAX) return; g.blessN++; queue.push({ ask: 'bless' }); };
  // 挨打。small：荆棘、泥潭这种小伤，不给无敌时间
  const ouch = (v, { small = false, from = null } = {}) => {
    if (g.over || g.wall > 0 || g.dashT > 0 || g.mode === 'gate' || (!small && g.safe > 0)) return; if (!small && st('dodge') && rnd() < st('dodge')) { g.safe = 0.5; ev('dodge'); return; }
    if (!small && g.shieldUp > 0) { g.shieldUp--; g.safe = 0.9; ev('shield'); if (has4('jade')) for (let i = 0; i < 8; i++) g.birds.push({ x: g.x, y: g.y, a: (i * TAU) / 8, v: 300, w: 34, d: 60, t: 0, T: 0.8, got: new Set(), jade: 1 }); return; }
    let d = v * D0[1] * (g.mode === 'dun' ? 1.35 : 1) * (1 - st('def')) * (TOUGH[g.hero.l] || 1) * (g.hero.mk === 'giant' ? 0.7 : 1); if (from && lit(from, 'atk')) d *= 1.5; g.hp -= d; g.hurtN++; if (!small) { g.safe = 0.85; ev('ouch', { d }); for (const m of near(g.x, g.y, 110)) { const dx = m.x - g.x; const dy = m.y - g.y; const l = sqrt(dx * dx + dy * dy) || 1; if (!m.big) { m.kx += (dx / l) * 230; m.ky += (dy / l) * 230; } } if (g.hero.mk === 'quake') { const r = (g.hero.q > 4 ? 190 : 150) * area(); boom(g.x, g.y, r, pw().d * 3, { push: 300, sure: true }); ev('wave', { r }); } } else ev('sting');
    if (g.hp > 0) return; const phoenix = g.hero.key === 'phoenix' && g.hero.q > 2 && !(g.back & 1); if (phoenix || bl('life') && !(g.back & 2) || revives > 0) { if (phoenix) g.back |= 1; else if (bl('life') && !(g.back & 2)) g.back |= 2; else revives--; g.hp = g.hpm * 0.5; g.safe = 3; ev('reborn'); boom(g.x, g.y, 190, 400, { sure: true, raw: true }); return; }
    g.hp = 0; g.over = g.won ? 'win' : 'lose'; ev(g.over); // 副本里倒下：正局已经赢了，不扣东西
  };

  // ---------- 打 ----------
  let tgt = null; let seen = []; const bullet = (x, y, a, d, go, o = {}) => ({ x, y, a, vx: cos(a) * 430, vy: sin(a) * 430, d, go, t: 0, T: 1, hit: null, r: 9, bo: bl('bounce'), ...o }); const shoot = (a, d, go, o = {}) => g.shots.push(bullet(g.x + cos(a) * 16, g.y - 14 + sin(a) * 16, a, d, go + thru(), o));
  const fall = (x, y, P, r) => g.zones.push({ k: 'fall', x, y, r, d: P.d, burn: P.burn || 0, t: 0, T: 0.42 }); const aim = () => { g.shot = 0; g.aim = atan2(tgt.y - g.y, tgt.x - g.x); return g.aim; };
  const zap = (from, first, n, d, o = {}) => { const pts = [from]; const got = new Set(); let m = first; let end = null; while (m && n-- > 0) { got.add(m); pts.push([m.x, m.y - m.D.s * 0.3]); hurt(m, d, 0, 0, { push: 20, raw: o.raw }); end = m; let b = null; let bd = 1e9; for (const q of near(m.x, m.y, 118)) { if (got.has(q)) continue; const e = (q.x - m.x) ** 2 + (q.y - m.y) ** 2; if (e < bd) { bd = e; b = q; } } m = b; } ev('zap', { pts }); return end; };
  const slash = (a, r, d, wide = 1.15) => { for (const m of near(g.x, g.y, r + 46)) { const dx = m.x - g.x; const dy = m.y - g.y; const e = sqrt(dx * dx + dy * dy); if (e > r + m.r) continue; let u = atan2(dy, dx) - a; while (u > PI) u -= TAU; while (u < -PI) u += TAU; if (abs(u) < wide || e < 26) hurt(m, d, dx, dy, { push: 130, near: true }); } ev('slash', { a, r, wide }); };
  const FIGHT = {
    pea(P, q, dt) { const rage = g.hero.mk === 'rage'; heat = rage ? min(q > 4 ? 0.9 : 0.6, max(0, heat + (tgt ? dt * 0.12 : -dt * 0.4))) : 0; if (cdA > 0 || !tgt) return; cdA = P.cd / haste(); const a = aim(); const o = { q, home: g.hero.mk === 'home' ? (q > 4 ? 9 : 6) : 0 }; const n = P.n + extra(); if (q >= 2) { shoot(a, P.d, P.go, o); for (let i = 1; i < n; i++) { const m = pick(seen); shoot(atan2(m.y - g.y, m.x - g.x), P.d, P.go, o); } } else for (let i = 0; i < n; i++) shoot(a + (i - (n - 1) / 2) * 0.2, P.d, P.go, o); if (bl('back')) shoot(a + PI, P.d, P.go, o); ev('shoot'); },
    fire(P, q, dt) {
      const R = P.r * area(); if (cdA <= 0 && tgt) { cdA = P.cd / haste(); const a = aim(); const n = P.n + extra(); if (q < 1) for (let i = 0; i < n; i++) shoot(a + (i - (n - 1) / 2) * 0.3, P.d, 0, { ball: R, r: 11 }); else for (let i = 0; i < n; i++) { const m = i ? pick(seen) : tgt; fall(m.x, m.y, P, R); } ev('fire'); }
      if (P.bird && (cdB -= dt) <= 0 && tgt) { cdB = P.bird / haste(); g.birds.push({ x: g.x, y: g.y - 10, a: atan2(tgt.y - g.y, tgt.x - g.x), v: 330, w: 34, d: P.d * 0.9, t: 0, T: 1.2, got: new Set() }); ev('bird'); }
      if (g.hero.mk === 'ring') { const n = q > 4 ? 3 : 2; g.ring = { n, r: 92 * area(), a: g.t * 2.6 }; for (let i = 0; i < n; i++) { const a = g.ring.a + (i * TAU) / n; const x = g.x + cos(a) * g.ring.r; const y = g.y - 8 + sin(a) * g.ring.r * 0.86; for (const m of near(x, y, 50)) if (m.orb <= g.t && (m.x - x) ** 2 + (m.y - 8 - y) ** 2 < (m.r + 24) ** 2) { m.orb = g.t + 0.35; hurt(m, P.d * 0.9, m.x - g.x, m.y - g.y, { push: 90 }); } } }
      if (g.hero.mk === 'trail' && g.mv && (trailT -= dt) <= 0) { trailT = 0.24; g.zones.push({ k: 'burn', way: 1, x: g.x, y: g.y, r: (q > 4 ? 40 : 32) * area(), d: P.d * 0.7, t: 0, T: 2.6 * last() }); }
    },
    nut(P, q, dt) {
      const w = g.wall > 0; const sp = haste() * (w ? 2 : 1); g.spin += P.w * dt * sp; const r = P.r * area() * (w ? 1.6 : 1); const n = P.n + extra(); g.orb = { n, r };
      const bump = (x, y, k, d) => { for (const m of near(x, y, 38)) if (!(m[k] > g.t) && (m.x - x) ** 2 + (m.y - 8 - y) ** 2 < (m.r + 15) ** 2) { m[k] = g.t + 0.3; hurt(m, d, m.x - g.x, m.y - g.y, { push: 190, near: true }); ev('knock', { x, y }); } };
      for (let i = 0; i < n; i++) { const a = g.spin + (i * TAU) / n; bump(g.x + cos(a) * r, g.y - 8 + sin(a) * r * 0.86, 'orb', P.d * (w ? 2 : 1)); } if (seen.length) g.shot = 0.05 + (g.shot > 0.6 ? 0 : g.shot);
      if (P.wave && (cdW -= dt) <= 0 && tgt) { cdW = P.wave / haste(); const R = 118 * area(); boom(g.x, g.y, R, P.d * 1.6, { push: 240, near: true }); ev('wave', { r: R }); }
      if (g.hero.mk === 'throw' && cdA <= 0 && tgt) { cdA = (q > 4 ? 0.8 : 1.15) / haste(); const a0 = aim(); const k = (q > 4 ? 5 : 3); for (let i = 0; i < k; i++) g.shots.push(bullet(g.x, g.y - 10, a0 + (i - (k - 1) / 2) * 0.42, P.d * 1.5, 99, { back: 0.42, nut: 1, r: 14, T: 3, got: new Set() })); ev('throw'); }
    },
    mush(P, q) { if (cdA > 0 || !tgt) return; cdA = P.cd / haste(); aim(); if (tgt.big) hurt(tgt, P.d * 0.7, 0, 0, { raw: true, push: 0 }); const end = zap([g.x, g.y - 34], tgt, P.n + extra() * 2 + thru(), P.d); if (g.hero.mk === 'over' && end) { const r = (q > 4 ? 84 : 66) * area(); ev('boom', { x: end.x, y: end.y, r }); boom(end.x, end.y, r, P.d * 1.1); } if (g.hero.mk === 'cloud' && end && g.zones.filter((z) => z.k === 'cloud').length < (q > 4 ? 6 : 4)) g.zones.push({ k: 'cloud', x: end.x, y: end.y, r: 74 * area(), d: P.d * 0.8, t: 0, T: 2.8 * last(), tick: 0.3 }); },
    star(P, q) { if (cdA > 0 || !tgt) return; cdA = P.cd / haste(); const a = aim(); const n = P.n + extra(); for (let i = 0; i < n + bl('back'); i++) g.shots.push(bullet(g.x, g.y - 12, a + (i * TAU) / n, P.d, 99, { back: 0.44, star: 1, r: P.r * (1 + st('area')), T: 3, got: new Set(), stay: g.hero.mk === 'stay' ? (q > 4 ? 1.1 : 0.7) * last() : 0, split: g.hero.mk === 'split' ? (q > 4 ? 3 : 2) : 0 })); ev('throw'); },
    sun(P, q, dt) {
      g.spin += P.w * dt * haste() * (g.hero.mk === 'tri' ? 1.3 : 1); const n = P.n + (g.hero.mk === 'tri' ? (q > 4 ? 2 : 1) : 0) + extra(); const L = P.len * area(); g.beams = { n, len: L, a: g.spin }; if (seen.length) heal(g.hpm * P.heal * dt * (g.hp < g.hpm * 0.5 ? 1.5 : 1));
      if (cdA <= 0) { cdA = 0.13; for (const m of near(g.x, g.y, L + 40)) { const dx = m.x - g.x; const dy = m.y - 12 - g.y + 12; for (let i = 0; i < n; i++) { const a = g.spin + (i * TAU) / n; const u = dx * cos(a) + dy * sin(a); if (u < 0 || u > L + m.r) continue; if (abs(-dx * sin(a) + dy * cos(a)) < 15 + m.r + thru() * 4) { hurt(m, P.d * (m.big ? 1.6 : 1), dx, dy, { push: 26 }); break; } } } if (tgt) g.shot = 0; }
      if (g.hero.mk === 'flare' && (cdW -= dt) <= 0 && tgt) { cdW = (q > 4 ? 3 : 4) / haste(); const r = (q > 4 ? 190 : 160) * area(); boom(g.x, g.y, r, P.d * 5, { push: 150 }); heal(g.hpm * 0.02); ev('flare', { r }); }
    },
    ice(P, q, dt) { if (g.hero.mk === 'field' && (cdW -= dt) <= 0) { cdW = 0.4; const r = (q > 4 ? 170 : 140) * area(); g.field = r; for (const m of near(g.x, g.y, r)) if ((m.x - g.x) ** 2 + (m.y - g.y) ** 2 < r * r) { m.slowT = 0.8; hurt(m, P.d * 0.35, 0, 0, { push: 0 }); } } if (cdA > 0 || !tgt) return; cdA = P.cd / haste(); const a = aim(); const n = P.n + extra(); for (let i = 0; i < n; i++) shoot(a + (i - (n - 1) / 2) * 0.17, P.d, P.go, { lance: 1, chill: 1 }); if (bl('back')) shoot(a + PI, P.d, P.go, { lance: 1, chill: 1 }); ev('shoot'); },
    blade(P, q) { if (g.storm > 0 || cdA > 0 || !tgt) return; const e = sqrt((tgt.x - g.x) ** 2 + (tgt.y - g.y) ** 2); const r = P.r * area(); if (e > r + tgt.r + 20) return; cdA = P.cd / haste(); const a = aim(); swings++; for (let i = 0; i <= extra(); i++) slash(a + (i ? (i % 2 ? 1 : -1) * ceil2(i) * 1.6 : 0), r, P.d); if (g.hero.mk === 'wave') g.birds.push({ x: g.x, y: g.y - 10, a, v: 400, w: q > 4 ? 46 : 34, d: P.d * 0.8, t: 0, T: q > 4 ? 0.8 : 0.6, got: new Set(), arc: 1 }); if (g.hero.mk === 'whirl' && swings % (q > 4 ? 2 : 3) === 0) slash(a, r * 1.35, P.d * 1.2, 9); },
    fam() {},
  }; const ceil2 = (i) => floor((i + 1) / 2);
  // 小帮手：家人线自己就有，别的线拿了「好伙伴」也有。走位像真人（12-27，用户嫌飘来飘去）：
  //   有速度有惯性，起步、刹住、拐弯都要时间；没怪时在主角身后散着跟，离远了才小跑，近了走两步停下；盯上一只就打到它倒，站到它左边或右边去打；互相让开，绕着主角走
  //   伤害、够得着多远、多久出一次手和以前一样；动作在 rig.js 的 makePals 里按走了多少路现摆，这里只管人在哪、多快、朝哪边
  const lead = { x: 0, y: 0, vx: 0, vy: 0 }; const pals = (P, dt) => {
    const fam = g.hero.l === 'fam'; const n0 = min(8, (fam ? P.n + extra() : 0) + bl('team') ); const n = fam && g.storm > 0 ? min(4, n0) : n0; /* 大招时只留 4 个，个个是大个子，不挤成一团 */ while (g.pals.length < n) g.pals.push({ x: g.x + (rnd() - 0.5) * 60, y: g.y + (rnd() - 0.5) * 40, vx: 0, vy: 0, cd: rnd() * 0.5, cdT: 0.5, f: 1, ft: 9, hit: 9, n: 0, go: 0, wait: 0, i: g.pals.length }); if (g.pals.length > n) g.pals.length = n;
    if (dt <= 0) return; { const u = min(1, dt * 6); const hx = (g.x - lead.x) / dt; const hy = (g.y - lead.y) / dt; const far = abs(hx) + abs(hy) > 900; lead.vx += ((far ? 0 : hx) - lead.vx) * u; lead.vy += ((far ? 0 : hy) - lead.vy) * u; lead.x = g.x; lead.y = g.y; } if (!n) return;
    const huge = fam && g.storm > 0 ? 1 : 0; const giant = g.hero.mk === 'giant'; const gun = g.hero.mk === 'gun'; const cd = fam ? P.cd : 0.6; const d = fam ? P.d * (huge ? 2.3 : 1) : max(14, (P.d || 14) * 0.7); const R = (fam ? P.r : 32) * area() * (giant ? 1.55 : 1) * (huge ? 2 : 1); g.palS = giant ? (g.hero.q > 4 ? 58 : 50) : 36; g.gun = gun;
    const top = 210 * (g.storm > 0 ? 1.4 : 1); g.palBig = huge; const wide = (giant ? 1.8 : 1) * (huge ? 1.7 : 1); const hv = sqrt(lead.vx * lead.vx + lead.vy * lead.vy); const hx = lead.vx / 120; const hy = lead.vy / 120;
    for (const p of g.pals) {
      p.cd -= dt; p.hit += dt; p.ft += dt; let m = p.m; if (!m || m.hp <= 0 || m.under || (m.x - g.x) ** 2 + (m.y - g.y) ** 2 > 52000) { m = null; let best = 1e9; for (const q of seen) { const g2 = (q.x - g.x) ** 2 + (q.y - g.y) ** 2; if (q.hp <= 0 || (g2 > 50000 && !gun)) continue; let s = ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 + 900) * (1 + ((q.id * 7 + p.i * 5 + p.n * (gun ? 3 : 0)) % 16) * 0.6) * (gun && q.x > p.x !== p.f > 0 ? 2.2 : 1) + (g2 > 50000 ? 1e6 : 0); /* 不是都挑最近的：各有各的主意，怪也不会一下全被挡在外圈 */ for (const o of g.pals) if (o !== p && o.m === q && !q.big) s = s * 1.25 + 600; /* 分头打，不都挤一只 */ if (s < best) { best = s; m = q; } } p.m = m; }
      // 想去哪
      const far = gun ? 150 : m ? m.r + 12 : 0; let tx; let ty; let want; const fight1 = m && !gun; let e = 0; if (m) e = sqrt((m.x - p.x) ** 2 + (m.y - p.y) ** 2) || 1;
      if (fight1) { const sx = m.x - p.x; if (!p.side || abs(sx) > 10) p.side = sx > 0 ? -1 : 1; tx = m.x + p.side * far * 0.9; ty = m.y + (((p.i * 5) % 7) - 3) * 1.6; p.go = e > far + (p.go ? -2 : 4) ? 1 : 0; p.wait = 0; }
      else { const a = (p.i * TAU) / n + 0.5; let ox = cos(a) * 50 * wide; let oy = sin(a) * 36 * wide; const ah = ox * hx + oy * hy; if (ah > 0 && hv > 20) { ox -= hx * ah * 0.8; oy -= hy * ah * 0.8; } tx = g.x + ox - hx * 20; ty = g.y + oy - hy * 16; }
      let dx = tx - p.x; let dy = ty - p.y; let l = sqrt(dx * dx + dy * dy) || 1; if (!fight1) { if (p.go) p.go = l > 7 ? 1 : 0; else if (l > 24) { p.wait += dt; if (p.wait > 0.04 + (p.i % 4) * 0.05) { p.go = 1; p.wait = 0; } } else p.wait = 0; }
      want = p.go ? min(top, fight1 ? 40 + l * 7 : 16 + l * 3.4 + hv * 0.55) : 0; if (p.hit < 0.12 && fight1) want *= 0.3; dx /= l; dy /= l;
      // 主角挡在路上：从旁边绕过去
      { const rx = g.x - p.x; const ry = g.y - p.y; const al = rx * dx + ry * dy; const pe = rx * dy - ry * dx; if (al > 0 && al < min(l, 80) && abs(pe) < 30) { const k = (1 - abs(pe) / 30) * 1.6 * (pe > 0 ? -1 : 1); const nx = dx + dy * k; const ny = dy - dx * k; const q = sqrt(nx * nx + ny * ny) || 1; dx = nx / q; dy = ny / q; } }
      let vx = dx * want; let vy = dy * want; const shy = (o, r, k) => { const ax = p.x - o.x; const ay = (p.y - o.y) * 1.5; const q2 = ax * ax + ay * ay; if (q2 >= r * r) return; const q = sqrt(q2); const u = (1 - q / r) * k; if (q > 0.5) { vx += (ax / q) * u; vy += (ay / q) * u; } else vx += p.i & 1 ? u : -u; }; for (const o of g.pals) if (o !== p) shy(o, 30 * wide, 130); shy(g, (huge ? 44 : 32) * wide, huge ? 260 : 170);
      // 惯性：一下子只能改这么多速度
      { const ax = vx - p.vx; const ay = vy - p.vy; const q = sqrt(ax * ax + ay * ay) || 1; const k = min(1, ((want > 0 ? 1150 : 900) * dt) / q); p.vx += ax * k; p.vy += ay * k; const sp = p.vx * p.vx + p.vy * p.vy; if (!want && sp < 90) p.vx = p.vy = 0; p.x += p.vx * dt; p.y += p.vy * dt; p.mv = sp > 90 ? 1 : 0; }
      const look = m && (gun || e < far + 26) ? (abs(m.x - p.x) > 5 ? m.x - p.x : 0) : abs(p.vx) > 24 ? p.vx : 0; if (look && look > 0 !== p.f > 0 && p.ft > 0.24) { p.f = look > 0 ? 1 : -1; p.ft = 0; }
      if (!m || p.cd > 0) continue; e = sqrt((m.x - p.x) ** 2 + (m.y - p.y) ** 2);
      if (gun) { p.cd = p.cdT = (cd * 0.8) / haste(); p.hit = 0; p.n++; if (p.n % 3 === 0) p.m = null; /* 射几下换一只，先挑眼前这边的 */ g.shots.push(bullet(p.x, p.y - 14, atan2(m.y - p.y, m.x - p.x), d, (g.hero.q > 4 ? 2 : 1) + thru(), { pal: 1 })); } else if (e <= far + 6) { p.cd = p.cdT = cd / haste(); p.hit = 0; p.n++; boom(m.x, m.y, R, d * (giant ? 1.35 : 1), { push: giant ? 190 : 110 }); ev(huge ? 'stomp' : 'knock', { x: m.x, y: huge ? m.y : m.y - 14, r: R }); }
    }
    // 还是挤到一起了：各让一点
    const part = (p, o, r, k) => { const ax = p.x - o.x; const ay = (p.y - o.y) * 1.5; const q = sqrt(ax * ax + ay * ay); if (q >= r || q < 0.01) return; const u = ((r - q) / q) * min(1, dt * k); p.x += ax * u; p.y += (ay * u) / 1.5; }; for (const p of g.pals) { for (const o of g.pals) if (o !== p) part(p, o, 21 * wide, 5); part(p, g, 24 * wide, 14); }
  };
  // 大招「烈焰旋风」：把身边的怪往里吸，一直砍，停下来那一下再炸开
  const whirl = (P, dt) => { const R = 165 * area(); for (const m of near(g.x, g.y, R + 90)) { if (m.big || m.under) continue; const dx = m.x - g.x; const dy = m.y - g.y; const d = sqrt(dx * dx + dy * dy) || 1; if (d > 46 && d < R + 80) { m.kx = m.ky = 0; m.x -= (dx / d) * 95 * dt; m.y -= (dy / d) * 95 * dt; } } if ((cdS -= dt) <= 0) { cdS = 0.16; for (const m of near(g.x, g.y, R + 40)) { const dx = m.x - g.x; const dy = m.y - g.y; if (dx * dx + dy * dy < (R + m.r) ** 2) hurt(m, P.d * (m.big ? 1.25 : 0.7), dx, dy, { push: 0 }); } ev('whirl', { r: R }); } if (g.storm <= 0) { boom(g.x, g.y, R * 1.25, P.d * 4, { push: 420, sure: true }); ev('burst', { r: R * 1.25 }); } };
  // 大招「巨豆天降」：一颗一颗砸，专挑怪多的地方，最后一颗特别大；「满天雷」：每只怪头上轮着劈
  const beans = (P, k) => { const n = 8 + round2(k); for (let i = 0; i <= n; i++) g.zones.push({ k: 'bean', big: i === n ? 1 : 0, r: (i === n ? 150 : 88) * area(), d: P.d * (i === n ? 11 : 7.5), t: -i * 0.24 - (i === n ? 0.25 : 0), T: 0.5, x: g.x, y: g.y, i }); };
  const spot = (z) => { const l = seen.filter((m) => m.hp > 0); const B = z.i % 3 === 0 || z.big ? l.find((m) => m.big) : null; if (B) return [B.x, B.y]; if (!l.length) return [g.x + cos(z.i * 2.4) * 110, g.y + sin(z.i * 2.4) * 110]; let b = l[0]; let bs = -1; for (let i = 0; i < 7; i++) { const m = pick(l); let s = rnd() * 0.5; for (const q of l) if ((q.x - m.x) ** 2 + (q.y - m.y) ** 2 < z.r * z.r) s++; for (const q of g.zones) if (q !== z && q.k === 'bean' && q.t > 0 && (q.x - m.x) ** 2 + (q.y - m.y) ** 2 < 6400) s *= 0.4; if (s > bs) { bs = s; b = m; } } return [b.x, b.y]; };
  const thunder = (P, k) => { const n = 4 + round2(k); g.cloud = 0.62 * n + 0.9; for (let r = 0; r < n; r++) g.zones.push({ k: 'thun', d: P.d * (r === n - 1 ? 3 : 2), t: -0.15 - r * 0.62, T: 0.02, last: r === n - 1 }); };
  const strike = (z) => { for (const m of seen.filter((q) => q.hp > 0).slice(0, 26)) g.zones.push({ k: 'zapm', m, d: z.d, t: -rnd() * 0.4, T: 0.02, last: z.last }); };
  const fight = (dt) => {
    const P = pw(); const { l, q } = g.hero; g.shot += dt; cdA -= dt; burstT = max(0, burstT - dt * 20); ally = max(0, ally - dt * 3); if (l !== 'nut') g.orb = null; if (l !== 'sun') g.beams = null; g.ring = null; if (g.hero.mk !== 'field') g.field = 0; if (g.wall > 0 && l !== 'nut') g.wall -= dt;
    const c0 = cdA; (FIGHT[l] || FIGHT.pea)(P, q, dt); if (cdA > c0 && st('chase') && rnd() < st('chase')) { cdA = 0.05; ev('chase'); } if (l === 'nut' && g.wall > 0) g.wall -= dt; pals(P, dt);
    if (g.storm > 0 && l !== 'fam') { const n0 = floor(g.storm * 22); g.storm -= dt; if (l === 'blade') whirl(P, dt); else for (let i = floor(max(0, g.storm) * 22); i < n0; i++) for (let k = 0; k < 4; k++) shoot(i * 0.37 + (k * PI) / 2, max(P.d, 16) * 1.3, 2, { q: max(0, q) }); } else if (g.storm > 0) g.storm -= dt;
    if (bl('orbit')) { const n = bl('orbit') + 1; g.stars = { n, a: g.t * 3.4 }; for (let i = 0; i < n; i++) { const a = g.stars.a + (i * TAU) / n; const x = g.x + cos(a) * 60; const y = g.y - 10 + sin(a) * 52; for (const m of near(x, y, 36)) if (!(m.orb2 > g.t) && (m.x - x) ** 2 + (m.y - 8 - y) ** 2 < (m.r + 12) ** 2) { m.orb2 = g.t + 0.35; hurt(m, max(12, (P.d || 12) * 0.7), m.x - g.x, m.y - g.y, { push: 120, raw: true }); } } } else g.stars = null;
    if (bl('storm') && (stormT -= dt) <= 0 && seen.length) { stormT = 4; for (let i = 0; i < 3; i++) { const m = pick(seen); ev('bolt', { x: m.x, y: m.y, r: 40, mine: 1 }); boom(m.x, m.y, 46, 50, { raw: true }); } }
  };
  g.useUlt = () => {
    if (g.ult < g.need || g.offer || g.over || g.mode === 'gate') return false; g.ult -= g.need; if (!st('ult2')) g.ult = 0; const { l } = g.hero; const P = pw(); const k = last();
    if (l === 'nut') g.wall = 4.2; else if (l === 'fire') { for (let i = 0; i < 5; i++) g.birds.push({ x: g.x - g.vw / 2 - 90 - i * 34, y: g.y + ((i * 2) % 5 - 2) * g.vh * 0.17, a: 0, v: 480, w: g.vh * 0.1, d: P.d * 3.2, t: 0, T: (g.vw + 300) / 480, got: new Set(), big: 1 }); g.safe = max(g.safe, 1.4); }
    else if (l === 'mush') { thunder(P, k); g.safe = max(g.safe, 1.2); } else if (l === 'pea') { beans(P, k); g.safe = max(g.safe, 1.2); } else if (l === 'star') { for (let i = 0; i < 26; i++) g.shots.push(bullet(g.x, g.y - 12, (i * TAU) / 26, P.d * 2.2, 99, { back: 0.7, star: 1, r: P.r * 1.3, T: 4, got: new Set() })); }
    else if (l === 'sun') { boom(g.x, g.y, 330, P.d * 16, { push: 260, sure: true }); heal(g.hpm * 0.25); g.safe = max(g.safe, 1.4); ev('flare', { r: 330 }); } else if (l === 'ice') { for (const m of seen.slice()) { freeze(m, 2.8); hurt(m, P.d * 3, 0, 0, { push: 0, sure: true }); } g.freeze = max(g.freeze, 2.2); } else if (l === 'blade') { g.storm = 3 * k; cdS = 0; /* 一放就砍；不清零的话第一次放一刀都砍不出来 */ g.safe = max(g.safe, g.storm + 0.3); } else if (l === 'fam') { g.storm = 6 * k; ev('grow'); } else g.storm = l ? 2.4 : 1.2;
    if (has4('captain')) { for (let i = 0; i < 7; i++) g.zones.push({ k: 'fall', x: g.x - g.vw * 0.42 + i * g.vw * 0.14, y: g.y + (i % 2 ? 1 : -1) * g.vh * 0.14, r: 74, d: 70, burn: 0, t: -i * 0.16, T: 0.42 }); g.birds.push({ x: g.x - g.vw / 2 - 90, y: g.y, a: 0, v: 300, w: 50, d: 60, t: 0, T: (g.vw + 220) / 300, got: new Set(), ship: 1 }); } ev('ult', { l }); return true;
  };
  // 闪避：冲一小段，冲的时候不挨打
  g.dash = (jx = 0, jy = 0) => { if (g.dashCd > 0 || g.dashT > 0 || g.offer || g.over) return false; const l = sqrt(jx * jx + jy * jy); g.dashA = l > 0.12 ? atan2(jy, jx) : g.face > 0 ? 0 : PI; g.dashT = 0.24; g.dashCd = g.dashNeed(); g.dashGot = new Set(); ev('dash'); return true; };

  // ---------- 进化、祝福 ----------
  const shove = (r, v) => { for (const m of near(g.x, g.y, r)) { const dx = m.x - g.x; const dy = m.y - g.y; const d = sqrt(dx * dx + dy * dy) || 1; if (!m.big) { m.kx += (dx / d) * v; m.ky += (dy / d) * v; } } };
  const become = (l, q, mu = 0) => { const old = g.hero; const h0 = g.hpm; g.hero = heroOf(l, q, mu); g.best = max(g.best, q); g.hpm = hpMax(); g.hp = min(g.hpm, g.hp + g.hpm * 0.3 + max(0, g.hpm - h0) * 0.5); seenForm(g.hero); g.safe = max(g.safe, 1.8); g.need = needOf(); cdA = 0; heat = 0; if (l !== 'fam' && !bl('team')) g.pals.length = 0; shove(170, 300); if (has4('beacon')) for (const m of seen) if (!m.big) { m.nap = g.t + 3; m.froz = 0; } ev('evolve', { old, hero: g.hero }); };
  const needOf = () => max(9, (24 - 3 * g.more) / ((1 + min(0.3, st('int') * 0.001) + st('ultP')) * (1 + 0.2 * bl('ult'))));
  g.need = needOf();
  const deal = (n) => { const o = oddsOf(n, st('luck')); const out = []; const count = 3 + (g.cardUp > 0 ? 1 : 0); if (g.cardUp > 0) g.cardUp--; for (let i = 0, k = 0; i < count && k < 60; k++) { let r = rnd(); let q = 0; while (q < 2 && (r -= o[q]) > 0) q++; const free = lines.filter((l) => !(g.hero.l === l && g.hero.q === q) && !out.some((c) => c.l === l && c.q === q)); if (!free.length) continue; const l = pick(free); out.push({ l, q, hero: heroOf(l, q) }); i++; } return out.sort((a, b) => a.q - b.q); };
  const ask = (o) => { if (o.ask === 'card') o.cards = deal(o.n); else if (o.ask === 'bless') { o.list = rollBless(g.bless, { l: g.hero.l, good: g.blessN / 2 + (g.boss ? 1 : 0), rnd }); if (!o.list.length) return; } g.offer = o; ev('offer', { ask: o.ask }); };
  const evolve = () => { const n = g.nx; g.nx = nextAt(n); if (!g.locked) { queue.push({ ask: 'card', n }); return; } const { l, q, mu } = g.hero; if (q < 3) become(l, q + 1); else if (q === 3) queue.push({ ask: 'mut', n }); else if (q === 4) become(l, 5, mu); else { g.more++; g.need = needOf(); heal(g.hpm * 0.3); ev('more'); } };
  g.pick = (i) => {
    const o = g.offer; if (!o) return;
    if (o.ask === 'bless') { const k = o.list[i]; if (!k) return; g.bless[k] = bl(k) + 1; g.offer = null; const h0 = g.hpm; g.hpm = hpMax(); if (g.hpm > h0) heal(g.hpm - h0 + g.hpm * 0.2); g.need = needOf(); if (k === 'shield') g.shieldUp = max(g.shieldUp, 1); ev('bless', { k, n: g.bless[k] }); return; }
    if (o.ask === 'mut') { if (i !== 0 && i !== 1) return; g.offer = null; become(g.hero.l, 4, i); return; } if (o.ask !== 'card') return;
    const c = o.cards[i]; if (!c && o.n >= LOCK_BY && !g.hero.l) return; if (c) become(c.l, c.q); else ev('skip'); if (o.n >= LOCK_BY) { g.offer = null; g.locked = g.kills; ev('lock', { must: 1 }); } else if (o.n >= 100 && g.hero.l) g.offer = { n: o.n, ask: 'lock' }; else g.offer = null;
  };
  g.lock = (yes) => { if (g.offer?.ask !== 'lock') return; g.offer = null; if (yes) { g.locked = g.kills; ev('lock', {}); } };
  g.reroll = () => { const o = g.offer; if (!o || g.rerolls < 1 || (o.ask !== 'card' && o.ask !== 'bless')) return false; g.rerolls--; if (o.ask === 'card') { if (o.cards.length > 3) g.cardUp++; ask({ ask: 'card', n: o.n }); } else ask({ ask: 'bless' }); return true; };

  // ---------- 强力怪、大王的招 ----------
  const warn = (o) => g.zones.push({ k: 'warn', r: 46, t: 0, T: 0.9, d: 22, ...o });
  const MV = {
    dash: (m) => { const a = atan2(g.y - m.y, g.x - m.x); m.st = 'aim'; m.st2 = 0.95; m.da = a; g.zones.push({ k: 'line', x: m.x, y: m.y, a, len: 330, w: m.r * 1.5, t: 0, T: 0.95 }); },
    charge: (m) => { MV.dash(m); m.fire = 1; },
    swing: (m) => { m.st = 'swing'; m.st2 = 1.9; const R = m.D.boss ? 78 : 50; warn({ x: m.x + cos(m.look) * (m.D.boss ? 56 : 38), y: m.y + sin(m.look) * (m.D.boss ? 44 : 30), r: R, T: m.D.boss ? 1 : 0.8, d: 28, then: 'slam' }); },
    call: (m) => { m.st = 'cast'; m.st2 = 0.8; m.then = () => { const n = m.D.boss ? 8 : 5; const l = g.mode === 'dun' ? DUNS[g.dun.k].mobs : [g.t > 200 ? cast[2].k : 'zombie']; for (let i = 0; i < n && g.mobs.length < cap + 20; i++) { const a = (i * TAU) / n; mob(l[i % l.length], m.x + cos(a) * 60, m.y + sin(a) * 46); } ev('call', { x: m.x, y: m.y }); }; },
    pack: (m) => { if (g.mobs.some((q) => q.lead && !q.big)) { MV.dash(m); return; } m.st = 'cast'; m.st2 = 0.7; m.then = () => { for (let i = 0; i < 9 && g.mobs.length < cap + 20; i++) { const a = (i * TAU) / 9; mob('hound', m.x + cos(a) * 70, m.y + sin(a) * 54, i ? {} : { lead: 'run' }); } ev('call', { x: m.x, y: m.y }); }; },
    goo: (m) => { m.st = 'cast'; m.st2 = 0.5; const n = m.D.boss ? 3 : 2; for (let i = 0; i < n; i++) warn({ x: g.x + (i ? (rnd() - 0.5) * 190 : 0), y: g.y + (i ? (rnd() - 0.5) * 170 : 0), t: -i * 0.18, T: 1, d: 16, then: 'goo' }); },
    split: (m) => { m.st = 'cast'; m.st2 = 0.3; m.then = () => { for (let i = 1; i < 4; i++) { const a = (i * PI) / 2 + rnd(); g.mobs.push({ ...m, id: id++, own: m, fake: 1, hp: 1, m: 1, x: m.x + cos(a) * 90, y: m.y + sin(a) * 80, cd: 99, st: 'walk', then: null, kx: 0, ky: 0, lead: null }); } ev('split', { x: m.x, y: m.y }); }; },
    bolt: (m) => { m.st = 'cast'; m.st2 = 0.7; const n = !m.D.boss ? 2 : m.hp < m.m / 2 ? 5 : 3; for (let i = 0; i < n; i++) warn({ aim: 1, x: g.x, y: g.y, r: 44, t: -i * 0.34, T: 0.85, d: 24, then: 'bolt' }); },
    ring: (m) => { m.st = 'cast'; m.st2 = 0.9; m.then = () => { const rage = m.D.boss && m.hp < m.m / 2; const n = m.D.boss ? 12 : 9; for (let k = 0; k < (rage ? 2 : 1); k++) for (let i = 0; i < n; i++) { const a = (i * TAU) / n + k * 0.26 + m.i; g.seeds.push({ x: m.x, y: m.y - 20, vx: cos(a) * (96 - k * 22) * slow, vy: sin(a) * (96 - k * 22) * slow, t: 0 }); } ev('seeds'); }; },
    // 潜下去：地上只剩一个影子跟着你，亮红圈的时候赶紧走
    dive: (m) => { m.st = 'under'; m.st2 = 1.5; m.under = 1; ev('dive', { x: m.x, y: m.y }); },
    // 流沙：往中间吸，中间会疼
    pull: (m) => { m.st = 'cast'; m.st2 = 0.8; g.zones.push({ k: 'pull', x: g.x + (rnd() - 0.5) * 90, y: g.y + (rnd() - 0.5) * 90, r: 150, t: -0.7, T: 3.6 }); },
    // 围成一圈，留一个缺口；时间到了圈里砸下来
    coil: (m) => { m.st = 'cast'; m.st2 = 2.6; g.zones.push({ k: 'coil', x: g.x, y: g.y, r: 118, gap: rnd() * TAU, t: 0, T: easy ? 2.8 : 2.3, d: 30 }); ev('coil'); },
    dark: (m) => { m.st = 'cast'; m.st2 = 0.6; m.then = () => { g.dark = 4.5; ev('dark'); }; },
  };
  const bigStep = (m, dt, dx, dy, d) => {
    if (m.diz > 0) { m.diz -= dt; return; } const want = atan2(-dy, -dx); let da = want - m.look; while (da > PI) da -= TAU; while (da < -PI) da += TAU; m.look += max(-0.75 * dt, min(0.75 * dt, da)); const quick = lit(m, 'haste') ? 1.3 : 1;
    if (m.st === 'walk') { const far = m.D.far || 0; const s = (far && d < far ? -0.7 : far && d < far + 40 ? 0 : 1) * (lit(m, 'run') ? 1.3 : 1) * (m.slowT > 0 ? 0.8 : 1); m.x -= (dx / d) * m.v * s * dt; m.y -= (dy / d) * m.v * s * dt; if (!m.fake && (m.cd -= dt * quick) <= 0 && d < 330) { const l = m.D.mv; MV[l[m.i++ % l.length]](m); m.cd = m.D.cd * (m.D.boss && m.hp < m.m / 2 ? 0.7 : 1) * (easy ? 1.2 : 1); } return; }
    m.st2 -= dt; if (m.st === 'dash') { m.x += cos(m.da) * 400 * dt; m.y += sin(m.da) * 400 * dt; if (m.fire && (m.ft = (m.ft || 0) - dt) <= 0) { m.ft = 0.12; g.zones.push({ k: 'hot', x: m.x, y: m.y, r: 30, t: 0, T: 2.6, d: 10 }); } if (m.st2 <= 0) { m.st = 'walk'; m.diz = m.D.boss ? (m.fire ? 0.9 : 1.6) : 2.2; m.fire = 0; ev('crash', { x: m.x, y: m.y }); } return; }
    if (m.st === 'under') { if (m.st2 > 0.75) { m.x -= (dx / d) * min(d, 260 * dt); m.y -= (dy / d) * min(d, 260 * dt); } else if (!m.mark) { m.mark = 1; warn({ x: m.x, y: m.y, r: m.r * 1.9, T: 0.75, d: 28, then: 'slam' }); } if (m.st2 <= 0) { m.under = 0; m.mark = 0; m.st = 'walk'; m.diz = 0.8; ev('crash', { x: m.x, y: m.y }); } return; }
    if (m.st2 > 0) return; if (m.st === 'aim') { m.st = 'dash'; m.st2 = 0.8; ev('rush'); return; } m.then?.(); m.then = null; m.st = 'walk';
  };

  // ---------- 传送门、副本 ----------
  const sweep = () => { for (const p of g.pals) p.m = null; g.mobs = []; g.shots = []; g.seeds = []; g.zones = []; g.birds = []; g.boss = null; g.dark = 0; };
  const openGates = () => { queue = []; sweep(); g.mode = 'gate'; g.items = []; const l = some(DUN_KEYS, 3); g.gates = l.map((k, i) => ({ k, x: g.x + (i - 1) * min(120, g.vw * 0.3), y: g.y - 178 + abs(i - 1) * 26 })); heal(g.hpm); ev('gates'); };
  g.enter = (k) => { if (g.mode !== 'gate') return; g.mode = 'dun'; g.dun = { k, t: 0, win: false, met: 0 }; g.gates = []; for (const p of g.pals) { p.x -= g.x; p.y -= g.y; } g.x = 0; g.y = 0; heal(g.hpm); g.safe = 2; dunT = 0; sweep(); ev('enter', { k }); };
  g.home = () => { if (g.mode !== 'gate') return; g.gates = []; g.over = 'win'; ev('win'); };
  const dunStep = (dt) => { const d = g.dun; d.t += dt; const D = DUNS[d.k]; if (d.t < 28) { dunT += dt * 5.4; while (dunT >= 1) { dunT--; if (g.mobs.length < min(cap, 64)) { const [x, y] = rim(); mob(pick(D.mobs), g.x + x, g.y + y); } } } else if (!d.met) { d.met = 1; big(d.k, D.big); } else if ((dunT += dt * 1.6) >= 1) { dunT--; if (g.mobs.length < 26) { const [x, y] = rim(); mob(pick(D.mobs), g.x + x, g.y + y); } } if (g.boss && d.t > 130) g.boss.hp = max(1, g.boss.hp - g.boss.m * 0.012 * dt); };
  g.big = big; /* 自测、试玩屋用：马上来一只，平常不走这里 */  g.lite = (n) => { cap = min(cap, n); }; // 手机跟不上时少来几只

  // ---------- 一步 ----------
  g.step = (ms, jx = 0, jy = 0) => {
    if (g.offer || g.over) return; if (queue.length) { ask(queue.shift()); if (g.offer) return; }
    const dt = min(50, ms) / 1000; if (g.mode !== 'dun') g.t += g.mode === 'gate' ? 0 : dt; g.ult = min(g.ultMax(), g.ult + dt); if (g.safe > 0) g.safe -= dt; if (g.freeze > 0) g.freeze -= dt; if (g.cloud > 0) g.cloud -= dt; if (g.dashCd > 0) g.dashCd -= dt; if (g.dark > 0) g.dark -= dt;
    { const T = st('shield') || bl('shield') ? min(st('shield') ? 30 - st('shieldT') : 99, bl('shield') ? 28 - 6 * bl('shield') : 99) : 0; if (T && g.shieldUp < 1 && (shT += dt) >= T) { shT = 0; g.shieldUp = 1; ev('shieldup'); } }
    const jl = sqrt(jx * jx + jy * jy); g.mv = jl > 0.12 ? 1 : 0; const inPull = g.zones.find((z) => z.k === 'pull' && z.t > 0 && (z.x - g.x) ** 2 + (z.y - g.y) ** 2 < z.r * z.r); if (inPull) { const dx = inPull.x - g.x; const dy = inPull.y - g.y; const l = sqrt(dx * dx + dy * dy) || 1; const v = min(l / dt, 62); g.x += (dx / l) * v * dt; g.y += (dy / l) * v * dt; if (l < 34) ouch(5 * dt * 4, { small: true }); }
    if (g.dashT > 0) { g.dashT -= dt; g.x += cos(g.dashA) * 520 * dt; g.y += sin(g.dashA) * 520 * dt; if (abs(cos(g.dashA)) > 0.2) g.face = cos(g.dashA) > 0 ? 1 : -1; if (bl('dashHit')) for (const m of near(g.x, g.y, 44)) if (!g.dashGot.has(m.id)) { g.dashGot.add(m.id); hurt(m, max(30, pw().d * 2) * bl('dashHit'), m.x - g.x, m.y - g.y, { push: 280, raw: true }); } if (has4('night') && (trailT -= dt) <= 0) { trailT = 0.05; g.zones.push({ k: 'burn', way: 1, x: g.x, y: g.y, r: 34, d: 40, t: 0, T: 2.6 * last() }); } }
    else if (g.mv) { const cold = leads.some((m) => m.lead === 'chill' && (m.x - g.x) ** 2 + (m.y - g.y) ** 2 < AR * AR); const v = ((g.hero.l === 'nut' ? 112 : 120) * (1 + st('spd')) * (cold ? 0.7 : 1) * min(1, jl)) / jl; g.x += jx * v * dt; g.y += jy * v * dt; if (abs(jx) > 0.15) g.face = jx > 0 ? 1 : -1; }
    if (g.mode === 'gate') { for (const q of g.gates) if ((q.x - g.x) ** 2 + (q.y - g.y) ** 2 < 1500) { g.enter(q.k); break; } for (const b of g.birds) b.t += dt; seen = []; pals(pw(), dt); return; }
    // 来怪
    if (g.mode === 'dun') dunStep(dt); else {
      while (pi < PLAN.length && PLAN[pi][0] <= g.t) { PLAN[pi].slice(1).forEach((c) => big(who(c))); pi++; } if (endless && pi >= PLAN.length && g.t > SECS + 60 * (pi - PLAN.length + 1)) { pi++; big(pi % 3 ? pick(ELITES) : pick(KINGS.flat())); }
      const keep = min(cap, at(KEEP, g.t)) * (g.boss ? 0.5 : 1); acc = min(3, acc + at(RATE, g.t) * (easy ? 0.92 : 1) * dt); while (acc >= 1) { acc--; if (g.mobs.length < keep) spawn(); }
      if (auras.length && g.t > 40 && !g.boss && (cdL -= dt) <= 0) { cdL = 26 - 4 * auras.length; leader(); }
    }
    grid(); leads = g.mobs.filter((m) => m.lead && m.hp > 0 && !m.under); g.leads = leads; tgt = null; seen = []; let bd = 1e9; const fx = g.vw / 2 + 180; const fy = g.vh / 2 + 200; const sx = g.vw / 2 + 6; const sy = g.vh / 2 + 6; const L = g.mobs; const turn = floor(g.t * 30) & 1;
    for (let i = 0; i < L.length; i++) {
      const m = L[i]; if (m.hp <= 0) continue; let dx = m.x - g.x; let dy = m.y - g.y; if (!m.big && (abs(dx) > fx || abs(dy) > fy)) { const [x, y] = rim(); m.x = g.x + x; m.y = g.y + y; dx = x; dy = y; } const d2 = dx * dx + dy * dy; const d = sqrt(d2) || 1; if (m.hit > 0) m.hit -= dt; if (m.slowT > 0) m.slowT -= dt; if (abs(dx) < sx && abs(dy) < sy && !m.fake && !m.under) { if (seen.length < 40) seen.push(m); const w2 = m.big || m.lead ? d2 * 0.3 : d2; if (w2 < bd) { bd = w2; tgt = m; } }
      m.au = 0; for (const q of leads) { const ex = q.x - m.x; const ey = q.y - m.y; if (ex * ex + ey * ey < AR * AR) m.au |= 1 << AK.indexOf(q.lead); } if (lit(m, 'regen') && m.hp < m.m) m.hp = min(m.m, m.hp + m.m * (m.big ? 0.002 : 0.02) * dt);
      if (m.burn > 0) { m.burn -= dt; if ((m.bt = (m.bt || 0) - dt) <= 0) { m.bt = 0.5; hurt(m, (m.burnD / mul()) * 0.5, 0, 0, { raw: true, push: 0 }); if (m.hp <= 0) continue; } }
      const nap = m.nap > g.t; if (!nap && m.froz) { m.froz = 0; m.cold = 0; } const ice = g.freeze > 0 && !(m.D.boss && g.freeze < 2.4); if (!ice) { if (m.big) bigStep(m, dt, dx, dy, d); else if (!nap) { const v = m.v * (lit(m, 'run') ? 1.3 : 1) * (m.slowT > 0 ? (bl('ice') > 1 ? 0.5 : 0.65) : 1); m.x -= (dx / d) * v * dt; m.y -= (dy / d) * v * dt; m.wob += dt * v * 0.16; } if (abs(dx) > 4 && m.st !== 'dash') m.f = dx > 0 ? 1 : -1; if (m.big) m.wob += dt * m.v * 0.16; }
      if (m.kx || m.ky) { m.x += m.kx * dt; m.y += m.ky * dt; const q = max(0, 1 - dt * 7); m.kx *= q; m.ky *= q; if (abs(m.kx) + abs(m.ky) < 4) m.kx = m.ky = 0; }
      if ((i & 1) === turn && !m.big) { const c = gi(m.x, m.y); if (c >= 0) for (let k = head[c], n = 0; k >= 0 && n < 6; k = link[k], n++) if (k !== i) { const o = L[k]; if (!o) continue; const ax = m.x - o.x; const ay = m.y - o.y; const e = ax * ax + ay * ay; const R = 19 + (o.big || o.lead ? o.r : 0); if (e < R * R && e > 0.01) { const l = sqrt(e); const p = ((R - l) / l) * 0.32; m.x += ax * p; m.y += ay * p; } } }
      const rr = m.r + 9; if (d2 < rr * rr && !ice && !(m.diz > 0) && !nap && !m.under && !(m.bite > g.t)) { m.bite = g.t + (lit(m, 'haste') ? 0.4 : 0.6); ouch(m.st === 'dash' ? m.a * 1.4 : m.a, { from: m }); }
    }
    if (g.over) return; fight(dt); if (g.over || g.mode === 'gate') return;
    flyStep(dt); if (g.over || g.mode === 'gate') return; zoneStep(dt); if (g.over || g.mode === 'gate') return;
    const reach = 1100 * (1 + st('pick')) ** 2; for (const it of g.items) { it.t += dt; const dx = it.x - g.x; const dy = it.y - g.y; const d2 = dx * dx + dy * dy; if (st('pick') && d2 < 12000 * (1 + st('pick')) && it.t > 0.4) { const l = sqrt(d2) || 1; it.x -= (dx / l) * 200 * dt; it.y -= (dy / l) * 200 * dt; } if (it.t > 0.4 && d2 < min(2600, reach)) { it.t = 99; if (it.k === 'heal') heal(g.hpm * 0.3); else if (it.k === 'card') g.cardUp++; else if (it.k === 'ice') g.freeze = 4 * last(); else for (const m of g.mobs) if (!m.big && !m.lead && abs(m.x - g.x) < sx && abs(m.y - g.y) < sy) { const a = m.id * 2.4; m.x = g.x + g.face * 105 + cos(a) * 24; m.y = g.y + sin(a) * 24; m.nap = g.t + 2.4; m.kx = m.ky = 0; } ev('item', { k: it.k, x: it.x, y: it.y }); } } g.items = g.items.filter((it) => it.t < 25);
    let dead = 0; for (const m of g.mobs) if (m.hp <= 0) dead++; if (dead) g.mobs = g.mobs.filter((m) => m.hp > 0); if (g.kills >= g.nx && !g.over && g.mode === 'main') evolve();
    if (g.boss && g.mode === 'main' && !endless && g.t > SECS + 90) g.boss.hp = max(1, g.boss.hp - g.boss.m * 0.012 * dt); // 最后的大王拖太久就自己越来越没劲，不会没完没了
  };
  // 飞着的：子弹、火鸟这类一路穿过去的、怪吐的球
  const flyStep = (dt) => {
    const add = []; for (const b of g.shots) {
      b.t += dt; if (b.home) { let m = b.m; if (!m || m.hp <= 0) { m = b.m = seen.length ? seen[(b.x * 7 + b.y * 3 & 1023) % seen.length] : null; } if (m) { let u = atan2(m.y - m.D.s * 0.26 - b.y, m.x - b.x) - b.a; while (u > PI) u -= TAU; while (u < -PI) u += TAU; b.a += max(-b.home * dt, min(b.home * dt, u)); b.vx = cos(b.a) * 430; b.vy = sin(b.a) * 430; } }
      if (b.back) { // 飞出去、（停一会儿）、再飞回来；去和回各打一次
        if (b.t > b.back && !b.ret) { if (b.stay > 0) { b.stay -= dt; b.t -= dt; b.vx = b.vy = 0; if ((b.st2 = (b.st2 || 0) - dt) <= 0) { b.st2 = 0.3; b.got.clear(); } } else { b.ret = 1; b.got.clear(); if (b.split) for (let i = 0; i < b.split; i++) add.push(bullet(b.x, b.y, b.a + PI + (i - (b.split - 1) / 2) * 1.1, b.d * 0.6, 2, { star: 1, r: 8, T: 0.6 })); } } if (b.ret) { const dx = g.x - b.x; const dy = g.y - 12 - b.y; const l = sqrt(dx * dx + dy * dy) || 1; b.vx = (dx / l) * 460; b.vy = (dy / l) * 460; if (l < 20) b.t = 99; }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      for (const m of near(b.x, b.y, 44)) { const dx = m.x - b.x; const dy = m.y - m.D.s * 0.26 - b.y; const r = m.r + b.r + (m.big ? m.r * 0.5 : 0); if (dx * dx + dy * dy >= r * r || m === b.hit || b.got?.has(m.id)) continue;
        if (b.got) { b.got.add(m.id); hurt(m, b.d, b.vx, b.vy, { push: b.nut ? 160 : 60 }); ev('hit', { x: b.x, y: b.y }); if (b.nut || b.star) continue; } b.hit = m; if (b.ball) { boom(b.x, b.y, b.ball, b.d); ev('boom', { x: b.x, y: b.y, r: b.ball }); b.t = 99; break; }
        if (b.got) break; if (b.chill) { m.slowT = 1.5 * last(); if (++m.cold >= 3) { m.cold = 0; freeze(m, 1.3); } } hurt(m, b.d, b.vx, b.vy, { raw: !!b.raw }); ev('hit', { x: b.x, y: b.y }); if (b.go-- <= 0) { if (b.bo > 0) { b.bo--; b.go = 0; const q = near(b.x, b.y, 130).find((o) => o !== m); if (q) { b.a = atan2(q.y - 12 - b.y, q.x - b.x); b.vx = cos(b.a) * 430; b.vy = sin(b.a) * 430; b.t = 0.4; } else b.t = 99; } else b.t = 99; } break; }
    } g.shots = g.shots.filter((b) => b.t < b.T); if (g.shots.length < 260) g.shots.push(...add);
    for (const b of g.birds) { b.t += dt; b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt; for (const m of near(b.x, b.y, b.w + 30)) if (!b.got.has(m.id)) { const dx = m.x - b.x; const dy = m.y - b.y; if (abs(dx) < 46 + m.r && dx * dx + dy * dy < (b.w + m.r) * (b.w + m.r) + 900) { b.got.add(m.id); hurt(m, b.d, cos(b.a), sin(b.a), { push: 120, sure: true, raw: !!(b.wolf || b.sand || b.jade || b.ship) }); } } } g.birds = g.birds.filter((b) => b.t < b.T);
    for (const b of g.seeds) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const dx = b.x - g.x; const dy = b.y - (g.y - 14); if (dx * dx + dy * dy < 225 && !(g.dashT > 0)) { b.t = 99; ouch(15); } } g.seeds = g.seeds.filter((b) => b.t < 6);
  };
  // 地上的：红圈、泥潭、火、雷云、流沙、玉龙圈
  const zoneStep = (dt) => {
    for (const z of g.zones) {
      const t0 = z.t; z.t += dt; if (z.t < 0) continue; if (z.aim && t0 < 0) { z.x = g.x; z.y = g.y; } if (z.k === 'bean' && t0 < 0) [z.x, z.y] = spot(z); if (z.k === 'pull') continue; const ell = (r) => { const dx = (g.x - z.x) / r; const dy = (g.y - z.y) / (r * 0.62); return dx * dx + dy * dy; };
      if (z.k === 'burn') { if ((z.tick = (z.tick || 0) - dt) <= 0) { z.tick = 0.4; boom(z.x, z.y, z.r, z.d * 0.4, { push: 0, raw: true }); } continue; } if (z.k === 'cloud') { if ((z.tick -= dt) <= 0) { z.tick = 0.55; const l = near(z.x, z.y, z.r); const m = l.length ? pick(l) : null; if (m) { ev('bolt', { x: m.x, y: m.y, r: 30, mine: 1 }); boom(m.x, m.y, 34, z.d, { raw: true, push: 20 }); } } continue; }
      if (z.k === 'goo' || z.k === 'hot') { if (z.t > 0.25 && ell(z.r) < 0.8) ouch(z.k === 'hot' ? 10 : 9); continue; }
      if (z.k === 'coil') { const dx = g.x - z.x; const dy = g.y - z.y; const d = sqrt(dx * dx + dy * dy); let u = atan2(dy, dx) - z.gap; while (u > PI) u -= TAU; while (u < -PI) u += TAU; if (z.t > 0.45 && abs(d - z.r) < 17 && abs(u) > 0.5) { ouch(12); const k = d < z.r ? -1 : 1; g.x = z.x + (dx / d) * (z.r + k * 19); g.y = z.y + (dy / d) * (z.r + k * 19); } if (z.t >= z.T && !z.done) { z.done = true; if (d < z.r) ouch(z.d); ev('slam', { x: z.x, y: z.y, r: z.r }); } continue; }
      if (z.t < z.T || z.done) continue; z.done = true;
      if (z.k === 'bean') { boom(z.x, z.y, z.r, z.d, { push: 150, sure: true }); ev('bean', { x: z.x, y: z.y, r: z.r, big: z.big }); } else if (z.k === 'thun') strike(z); else if (z.k === 'zapm') { if (z.m.hp > 0) { ev('bolt', { x: z.m.x, y: z.m.y, r: 40, mine: 1, big: z.last }); hurt(z.m, z.d, 0, 0, { push: 0, sure: true }); } } else if (z.k === 'fall') { boom(z.x, z.y, z.r, z.d); ev('boom', { x: z.x, y: z.y, r: z.r }); if (z.burn) g.zones.push({ k: 'burn', x: z.x, y: z.y, r: z.r * 0.72, d: z.burn, t: 0, T: 2.2 * last() }); } else if (z.k === 'warn') { const dx = (g.x - z.x) / (z.r + 5); const dy = (g.y - z.y) / (z.r * 0.62 + 5); if (dx * dx + dy * dy < 1) ouch(z.d); ev(z.then, { x: z.x, y: z.y, r: z.r }); if (z.then === 'goo') g.zones.push({ k: 'goo', x: z.x, y: z.y, r: z.r, t: 0, T: 4.5 }); }
    } if (g.zones.length) g.zones = g.zones.filter((z) => z.t < z.T && !z.done);
  };
  return g;
}
