// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { self } from '../../dom/globals.js';
// 花园行动的营地（12-27）：搭塔、陷阱、围栏，和冲着小树苗来的怪。「守到天亮」（raid-camp.js）和剧情任务（raid-story.js）共用
//   规矩：木头、铁皮、火药只在营地里用，不是新的钱；陷阱和围栏只拦怪，自己人走得过去；塔打倒的怪另外记（stat.tw），不算进契约的「击倒」
//   改了数值跑 node scripts/sim-camp.mjs（假人守夜，看第几夜守不住）
import { W, H } from './raid-map.js';
import { G, LINE, GOLD, RED, clamp } from './raid-ui.js';
import { sfx } from '../../web/sound.js';

const P = '/sprites/raid/'; const hyp = Math.hypot;
export const MATS = [{ k: 'w', name: '木头', img: `${P}mt_wood_v2.webp` }, { k: 'i', name: '铁皮', img: `${P}mt_iron_v2.webp` }, { k: 'p', name: '火药', img: `${P}mt_powder_v2.webp` }];
// row 按住划一笔能搭一排；wall 围栏，单独算数量，不占塔的名额；w 画多宽、r 占多大、hp 多结实、cost [木, 铁, 药]、need 守住几夜以后能搭；塔：range 打多远、rate 隔多久、dmg 一下几点
export const BUILDS = [
  { key: 'gun', name: '机枪塔', tip: '自动打最近的怪', w: 78, r: 24, hp: 70, cost: [5, 5, 0], need: 0, range: 235, rate: 330, dmg: 0.85 },
  { key: 'fence', name: '木栅栏', tip: '拦住怪，自己走得过', w: 74, r: 27, hp: 75, cost: [3, 0, 0], need: 0, row: true, wall: true },
  { key: 'spike', name: '地刺', tip: '踩上去就疼', w: 66, r: 28, hp: 60, cost: [2, 3, 0], need: 0, row: true, trap: true },
  { key: 'barrel', name: '油桶', tip: '等怪靠近，一枪打爆', w: 42, r: 17, hp: 26, cost: [0, 2, 2], need: 0 },
  { key: 'bag', name: '沙袋墙', tip: '很结实的墙', w: 80, r: 29, hp: 150, cost: [6, 1, 0], need: 1, row: true, wall: true },
  { key: 'mud', name: '泥潭', tip: '踩进去走不快', w: 92, r: 42, hp: 1, cost: [3, 0, 0], need: 1, row: true, trap: true },
  { key: 'cannon', name: '加农炮塔', tip: '一炮炸一片', w: 80, r: 26, hp: 95, cost: [5, 7, 3], need: 2, range: 270, rate: 2300, dmg: 4.2 },
  { key: 'spring', name: '弹簧板', tip: '把怪弹飞', w: 62, r: 25, hp: 1, cost: [3, 3, 0], need: 2, trap: true },
  { key: 'ice', name: '冰冻塔', tip: '周围的怪变慢、冻住', w: 74, r: 24, hp: 75, cost: [4, 6, 2], need: 3, range: 175, rate: 1000, dmg: 0.4 },
  { key: 'volt', name: '电塔', tip: '电会跳到旁边的怪', w: 74, r: 24, hp: 75, cost: [4, 8, 3], need: 4, range: 215, rate: 1250, dmg: 1.9 },
];
for (const b of BUILDS) b.img = `${P}bd_${b.key}.webp`;
export const BK = Object.fromEntries(BUILDS.map((b) => [b.key, b])); export const TREE = `${P}camp_tree.webp`; export const BENCH = `${P}camp_bench.webp`;
export const LVK = [1, 1.6, 2.4]; export const LVH = [1, 1.5, 2.1]; // 一、二、三级：伤害、结实程度乘几
export const REACH = 300; export const maxOf = (n) => Math.min(24, 12 + n); export const wallOf = (n) => Math.min(36, 20 + n * 2); // 离树苗多远以内能搭；塔和机关最多几样；栅栏和沙袋最多几块（12-27 用户定：单独算，才围得成一圈）
export const openOf = (n, more = []) => new Set(BUILDS.filter((b) => n >= b.need || more.includes(b.key)).map((b) => b.key));
export const buildImages = [...BUILDS.map((b) => b.img), ...MATS.map((m) => m.img), TREE, BENCH, '/sprites/battle/fx_el_electric_hit.webp'];
const FIRE = '/sprites/battle/fx_muzzle_flash.webp'; const ICEP = '/sprites/battle/fx_ice_patch.webp'; const VOLT = '/sprites/battle/fx_el_electric_hit.webp'; const POOF = '/sprites/battle/fx_poof.webp';

// 从 (tx, ty) 往外铺一张「往哪走」的图：怪照着它绕过房子。to(x, y) 返回下一步的方向（弧度），走不到返回 null
export function makeFlow({ solid, round }, gx, gy) {
  const C = 40; const GW = Math.ceil(W / C); const GH = Math.ceil(H / C); const wall = new Uint8Array(GW * GH); const far = new Int32Array(GW * GH).fill(-1);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = (i + 0.5) * C; const y = (j + 0.5) * C; if (x < 70 || x > W - 70 || y < 110 || y > H - 60 || solid.some((s) => x > s.x0 - 15 && x < s.x1 + 15 && y > s.y0 - 15 && y < s.y1 + 15) || round.some((c) => hyp(c.x - x, c.y - y) < c.r + 9)) wall[j * GW + i] = 1; }
  const at = (x, y) => clamp(Math.floor(y / C), 0, GH - 1) * GW + clamp(Math.floor(x / C), 0, GW - 1); const q = [at(gx, gy)]; far[q[0]] = 0; wall[q[0]] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h]; const i = c % GW; const j = (c / GW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a; const y = j + b; const n = y * GW + x; if (x < 0 || y < 0 || x >= GW || y >= GH || wall[n] || far[n] >= 0) continue; far[n] = far[c] + 1; q.push(n); } }
  const to = (x, y) => { const i = clamp(Math.floor(x / C), 0, GW - 1); const j = clamp(Math.floor(y / C), 0, GH - 1); let bv = 1e9; let r = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = i + a; const v = j + b; if (u < 0 || v < 0 || u >= GW || v >= GH) continue; const n = v * GW + u; if (far[n] < 0 || (a && b && (wall[j * GW + u] || wall[v * GW + i]))) continue; const s = far[n] + hyp(a, b) * 0.4; if (s < bv) { bv = s; r = Math.atan2((v + 0.5) * C - y, (u + 0.5) * C - x); } } return r; };
  // 离 (x, y) 最近、走得到的一格
  const near = (x, y) => { let bv = 1e9; let r = [x, y]; for (let n = 0; n < far.length; n++) if (far[n] >= 0) { const X = ((n % GW) + 0.5) * C; const Y = (((n / GW) | 0) + 0.5) * C; const d = hyp(X - x, Y - y); if (d < bv) { bv = d; r = [X, Y]; } } return r; };
  return { to, near, far: (x, y) => far[at(x, y)] };
}

// at：要守的地方 { x, y, hp, img, name }；list 上次搭好的；mats 手里的材料；open 能搭哪些；max 最多几样
export function makeBuilds(C, { at, list = [], mats = [0, 0, 0], open, max = 12, maxW = 20, fixed = false }) {
  const { st, ctx, img, ok, tx, fitTx, fit, hit, shadow, me, foes, shots, arcs, fx, push, clear, hitFoe, hurt, boom, say, text, stat, apart } = C; const T = () => C.clock();
  const tree = { ...at, r: 24, max: at.hp, hp: at.hp, hurtAt: -1e9, tree: true }; C.round.push({ x: tree.x, y: tree.y - 6, r: 20 }); const flow = makeFlow(C, tree.x, tree.y + 30);
  const mk = (k, x, y, lv = 1, p = 1) => { const b = BK[k]; const m = b.hp * LVH[lv - 1]; return { b, k, x, y, lv, r: b.r, max: m, hp: m * p, cd: 0, hurtAt: -1e9, at: -1e9, face: 1 }; };
  const all = list.filter((q) => BK[q[0]]).map(([k, x, y, lv, p]) => mk(k, x, y, lv, clamp((p ?? 100) / 100, 0.1, 1))); const have = mats.slice(); const balls = []; const trs = []; const drops = [];
  const S = { tree, all, have, drops, flow, on: false, sel: 'gun', down: false, open, max, maxW, night: false }; const maxN = (b) => (b.wall ? S.maxW : S.max); const cnt = (b) => all.reduce((n, o) => n + (!o.b.wall === !b.wall ? 1 : 0), 0);
  const costOf = (b, lv = 1) => b.cost.map((n) => Math.ceil(n * (lv === 1 ? 1 : lv * 0.8))); const can = (c) => c.every((n, i) => have[i] >= n); const pay = (c, k = 1) => c.forEach((n, i) => { have[i] += Math.round(n * k); });
  const give = (l, x = me.x, y = me.y) => { l.forEach((n, i) => { have[i] += n; }); const s = l.map((n, i) => (n ? `${MATS[i].name} +${n}` : '')).filter(Boolean).join('　'); if (s) text(x, y - 84, s, GOLD, 14); };
  const drop = (x, y, i, n = 1) => { const o = { x, y, i, n, at: T() }; push(o, 12); drops.push(o); };

  // ---------- 搭 ----------
  // 12-27 用户嫌「只能搭在人正前方」不好操作，改成：镜头拉远看全营地，手指点哪儿搭哪儿；row 的按住划一笔搭一排；点一下搭好的能升级、修、拆，选中以后拖着挪；放错了撤销全退
  const near1 = (o) => hyp(o.x - tree.x, o.y - tree.y); const gapOf = (a, b) => (a.r + b.r) * 0.86;
  // 点得不准也放得下：和旁边的叠着、压着树和房子就往外让一点，让太多就算了
  const settle = (b, p, self = null) => { const q = { x: p.x, y: p.y }; const out = (o, min) => { let dx = q.x - o.x; let dy = q.y - o.y; let d = hyp(dx, dy); if (d >= min) return; if (d < 1) { dx = 0; dy = 1; d = 1; } q.x = o.x + (dx / d) * min; q.y = o.y + (dy / d) * min; }; for (let i = 0; i < 10; i++) { for (const o of all) if (o !== self) out(o, gapOf(o, b) + 1.5); out(tree, b.r + 36); push(q, b.r * 0.7); const d = near1(q); if (d > REACH - 1 && d < REACH + 45) { const k = (REACH - 2) / d; q.x = tree.x + (q.x - tree.x) * k; q.y = tree.y + (q.y - tree.y) * k; } } q.x = Math.round(q.x); q.y = Math.round(q.y); return hyp(q.x - p.x, q.y - p.y) > 60 || why(b, q, { self, free: true }) ? { x: Math.round(p.x), y: Math.round(p.y) } : q; };
  // 不能放在这儿的原因。self：正在挪的那样自己不算；more：同一笔里前面的；free：不看材料和数量
  const why = (b, p, { self = null, more = [], free = false } = {}) => { if (!free && cnt(b) + more.length >= maxN(b)) return b.wall ? `围栏最多 ${maxN(b)} 块` : `塔和机关最多 ${maxN(b)} 样`; if (near1(p) > REACH) return '离小树苗太远了'; if (near1(p) < b.r + 34) return '别挡着小树苗'; if ([...all, ...more].some((o) => o !== self && hyp(o.x - p.x, o.y - p.y) < gapOf(o, b))) return '这里搭过了'; const q = { ...p }; push(q, b.r * 0.7); if (hyp(q.x - p.x, q.y - p.y) > 3) return '这里放不下'; if (!free && !b.cost.every((n, i) => have[i] >= n * (more.length + 1))) return '材料不够'; return ''; };
  // 一笔里每一块行不行
  const plan = (b, pts) => { const more = []; return pts.map((p) => { const bad = why(b, p, { more }); if (!bad) more.push({ x: p.x, y: p.y, r: b.r }); return { ...p, bad }; }); };
  const undos = []; // 每一步：{ add: 搭上的 } 或 { mv, x, y }
  const place = (p, k = S.sel) => lay(BK[k], [p]) > 0;
  const lay = (b, pts) => { const l = plan(b, pts); const good = l.filter((p) => !p.bad); if (!good.length) { say(l[l.length - 1].bad, '#ffb454'); sfx.wrong(); return 0; } const add = good.map((p) => { pay(b.cost, -1); const o = mk(b.key, p.x, p.y); o.at = T(); all.push(o); fx.push({ i: POOF, x: p.x, y: p.y - 10, s: 80, at: T(), ms: 320 }); return o; }); stat.built = (stat.built || 0) + add.length; undos.push({ add }); if (undos.length > 12) undos.shift(); const no = l.find((p) => /材料|最多/.test(p.bad)); if (no) say(`搭了 ${add.length} 块，${no.bad}`, '#ffb454'); sfx.confirm(); return add.length; };
  const back = (o) => all.includes(o) && o.lv === 1 && o.hp >= o.max; // 坏了的、升过级的不能撤
  const canUndo = () => { while (undos.length) { const q = undos[undos.length - 1]; if (q.mv ? all.includes(q.mv) && !why(q.mv.b, q, { self: q.mv, free: true }) : q.add.some(back)) return true; undos.pop(); } return false; };
  const undo = () => { if (!canUndo()) return; const q = undos.pop(); if (q.mv) { q.mv.x = q.x; q.mv.y = q.y; q.mv.at = T(); } else for (const o of q.add.filter(back)) { all.splice(all.indexOf(o), 1); pay(o.b.cost, 1); } pick = null; sfx.tap(); };
  let pick = null; let drag = null; let armed = false; const pan = { x: 0, y: 0 }; const pts = new Map(); // pick 点中的那样；drag 手指正在做什么；armed 刚按在下面的卡片上，拖出来也能放
  const up = (b, free = false) => { if (b.lv >= 3 || b.b.hp <= 1) return false; const c = costOf(b.b, b.lv + 1); if (!free) { if (!can(c)) { say('材料不够', '#ffb454'); sfx.wrong(); return false; } pay(c, -1); } const p = b.hp / b.max; b.lv++; b.max = b.b.hp * LVH[b.lv - 1]; b.hp = b.max * Math.max(p, 0.6); b.at = T(); text(b.x, b.y - 60, `${b.lv} 级`, G, 18); sfx.levelup(); return true; };
  const fix = (b) => { if (b.hp >= b.max) return; if (have[0] < 2) { say('要 2 根木头', '#ffb454'); sfx.wrong(); return; } have[0] -= 2; b.hp = b.max; b.at = T(); sfx.sun(); };
  const sell = (b) => { all.splice(all.indexOf(b), 1); pay(b.b.cost, 0.5); if (pick === b) pick = null; sfx.tap(); };
  const toggle = (v = !S.on) => { if (fixed) return; if (v && near1(me) > REACH + 160) { say('先回到小树苗旁边', '#ffb454'); sfx.wrong(); return; } S.on = v; pick = drag = null; armed = false; pts.clear(); pan.x = pan.y = 0; if (v) C.letGo(); sfx.tap(); };

  // ---------- 挨打 ----------
  const hitB = (b, n) => { if (S.down || b.gone) return; b.hp -= n; b.hurtAt = T(); if (b.hp > 0) return; b.hp = 0; if (b.tree) { S.down = true; S.on = false; C.fell?.(); return; } b.gone = true; all.splice(all.indexOf(b), 1); if (b.k === 'barrel') blow(b); else { fx.push({ i: POOF, x: b.x, y: b.y - 14, s: 90, at: T(), ms: 380 }); sfx.clang(); text(b.x, b.y - 50, `${b.b.name}坏了`, '#ffb454', 14); } };
  const blow = (b) => { b.gone = true; const i = all.indexOf(b); if (i >= 0) all.splice(i, 1); boom(b.x, b.y, 125, 11 * LVK[b.lv - 1], 'trap'); for (const o of all.filter((q) => q.k === 'barrel' && hyp(q.x - b.x, q.y - b.y) < 110)) blow(o); };
  const shotHit = (s) => { for (const b of [tree, ...all]) if (!b.b?.trap && Math.abs(s.x - b.x) < b.r && s.y > b.y - 46 && s.y < b.y + 8) { hitB(b, s.dmg * 0.7); return true; } return false; };
  const mineHit = (s) => { for (const b of all) if (b.k === 'barrel' && Math.abs(s.x - b.x) < 17 && s.y > b.y - 48 && s.y < b.y + 6) { blow(b); return true; } return false; };

  // ---------- 冲着树苗来的怪（z.siege） ----------
  const foe = (z, dt, slow) => {
    if (!z.siege || S.down) return false; const { f } = z;
    if (z.fling > T()) { z.x += z.fx * (dt / 1000); z.y += z.fy * (dt / 1000); push(z, 13); return true; }
    const dm = hyp(me.x - z.x, me.y - z.y); z.onMe = !C.hidden(z) && !me.tun && dm < (z.onMe ? 210 : 135) && clear(z.x, z.y - 6, me.x, me.y - 6);
    if (z.wall?.gone) z.wall = null; let to = z.onMe ? me : z.wall && hyp(z.wall.x - z.x, z.wall.y - z.y) < z.wall.r + 34 ? z.wall : tree; if (to === tree && !f.fly) for (const b of all) if (b.b.range && hyp(b.x - z.x, b.y - z.y) < b.r + 44) { to = b; break; }
    const dx = to.x - z.x; const dy = to.y - z.y; const d = hyp(dx, dy) || 1; const want = (f.range ? f.range * 0.8 : f.boss ? 42 : 28) + (to === me ? 0 : to.r * 0.7); if (Math.abs(dx) > 4) z.dir = dx > 0 ? 1 : -1;
    if (z.wind) { z.wind -= dt * slow; if (z.wind > 0) return true; z.wind = 0; z.atkAt = T() + (f.boss ? 1300 : f.range ? 1900 : 1000); if (f.range) { const a = Math.atan2(dy + 4, dx); shots.push({ x: z.x, y: z.y - 22, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, d: 0, dmg: f.dmg, mine: false, snow: !!f.snow }); } else if (to === me) { if (d < want + 22) hurt(f.dmg, z.x, z.y); } else if (d < want + 26) hitB(to, f.dmg * (f.boss ? 1.5 : 1)); return true; }
    if (d <= want + 6 && T() > z.atkAt) { z.wind = f.boss ? 620 : 430; z.windMax = z.wind; return true; }
    if (d > want) { let a = Math.atan2(dy, dx); if (d > 170 && !f.fly) a = flow.to(z.x, z.y) ?? a; if (z.dodge > 0) { z.dodge -= dt; a += z.side * 1.25; } const v = f.sp * (dt / 1000) * slow; const ox = z.x; const oy = z.y; z.x += Math.cos(a) * v; z.y += Math.sin(a) * v; if (!f.fly) push(z, 13); if (hyp(z.x - ox, z.y - oy) < v * 0.45 && !z.wall) { z.stuck += dt; if (z.stuck > 260 && !(z.dodge > 0)) { z.dodge = 600; z.side *= -1; z.stuck = 0; } } else z.stuck = 0; }
    if (!f.fly) for (const b of all) { if (b.b.trap) continue; const ex = z.x - b.x; const ey = z.y - b.y; const e = hyp(ex, ey) || 0.1; if (e < b.r + 12) { z.x = b.x + (ex / e) * (b.r + 12); z.y = b.y + (ey / e) * (b.r + 12); z.wall = b; } }
    apart(z); return true;
  };
  const slowOf = (z) => (z.mud > T() ? 0.42 : 1);
  const chill = (z, n) => { if (z.frz > T() || T() < (z.frzAt || -1e9) + 3200) return; z.cold = Math.min(1, (z.cold || 0) + n); if (z.cold >= 1) { z.cold = 0.5; z.frzAt = T(); z.frz = T() + (z.f.boss ? 600 : 1500); z.wind = 0; } };
  const O = { src: 'tower', quiet: true };
  const step = (dt) => {
    for (const b of all.slice()) { const { b: q } = b; if (b.gone) continue; b.cd -= dt; const k = LVK[b.lv - 1];
      if (q.range) {
        if (b.cd > 0) continue; let to = null; let bd = q.range + (b.lv - 1) * 15; for (const z of foes) if (!z.dead && (z.st === 'chase' || z.siege)) { const d = hyp(z.x - b.x, z.y - b.y); if (d < bd && clear(b.x, b.y - 30, z.x, z.y - 6)) { bd = d; to = z; } } if (!to) { b.cd = 120; continue; }
        b.cd = q.rate; b.shot = T(); b.face = to.x > b.x ? 1 : -1; const y0 = b.y - q.w * 0.62; const a = Math.atan2(to.y - b.y, to.x - b.x);
        if (b.k === 'gun') { trs.push({ x: b.x + b.face * 24, y: y0, z: to, x1: to.x, y1: to.y - to.f.w * 0.4, at: T() }); hitFoe(to, q.dmg * k, { ...O, a }); if (Math.random() < 0.5) sfx.pop(); }
        else if (b.k === 'cannon') { balls.push({ x: b.x, y: y0, x1: to.x, y1: to.y, at: T(), ms: 260 + bd * 1.1, k }); sfx.swing(); }
        else if (b.k === 'ice') { fx.push({ i: ICEP, x: b.x, y: b.y, s: q.range * 1.5, at: T(), ms: 520 }); for (const z of foes) if (!z.dead && hyp(z.x - b.x, z.y - b.y) < bd + 40 && hyp(z.x - b.x, z.y - b.y) < q.range + 20) { chill(z, 0.2 * k); hitFoe(z, q.dmg * k, { ...O, a: Math.atan2(z.y - b.y, z.x - b.x) }); } }
        else { let from = { x: b.x, y: y0, f: { w: 0 } }; const hitL = []; let z = to; for (let i = 0; i < 2 + b.lv && z; i++) { arcs.push({ a: from, b: z, at: T(), sd: Math.random() * 99 }); fx.push({ i: VOLT, x: z.x, y: z.y - z.f.w * 0.4, s: 46, at: T(), ms: 220 }); hitL.push(z); from = z; const l = foes.filter((o) => !o.dead && !hitL.includes(o) && hyp(o.x - z.x, o.y - z.y) < 130); hitFoe(z, q.dmg * k * 0.85 ** i, O); z = l[0]; } sfx.pop(); }
        continue;
      }
      if (!q.trap) continue;
      if (b.k === 'mud') { for (const z of foes) if (!z.f.fly && !z.f.boss && hyp(z.x - b.x, (z.y - b.y) * 1.3) < b.r) z.mud = T() + 120; continue; }
      if (b.cd > 0) continue; const l = foes.filter((z) => !z.dead && !z.f.fly && (z.siege || z.st === 'chase') && hyp(z.x - b.x, z.y - b.y) < b.r); if (!l.length) { b.cd = 60; continue; }
      if (b.k === 'spike') { b.cd = 480; for (const z of l) hitFoe(z, 1.15 * k, O); hitB(b, 1.2 * l.length); sfx.tap(); }
      else { b.cd = 4200 / k; b.shot = T(); for (const z of l) { hitFoe(z, 2 * k, O); if (z.f.boss || z.dead) continue; const a = Math.atan2(z.y - tree.y, z.x - tree.x); z.fling = T() + 420; z.fx = Math.cos(a) * 520; z.fy = Math.sin(a) * 520; z.wind = 0; } sfx.swing(); }
    }
    for (let i = balls.length - 1; i >= 0; i--) { const g = balls[i]; if (T() - g.at < g.ms) continue; balls.splice(i, 1); fx.push({ i: '/sprites/battle/fx_explosion.webp', x: g.x1, y: g.y1 - 12, s: 140, at: T(), ms: 360 }); sfx.boom(); for (const z of foes.slice()) { const d = hyp(z.x - g.x1, z.y - g.y1); if (!z.dead && d < 78) hitFoe(z, BK.cannon.dmg * g.k * (1 - (d / 78) * 0.4), { ...O, a: Math.atan2(z.y - g.y1, z.x - g.x1), push: 14 }); } }
    for (let i = drops.length - 1; i >= 0; i--) { const o = drops[i]; if (hyp(o.x - me.x, o.y - me.y) > 40 || T() - o.at < 250) continue; drops.splice(i, 1); stat.mats = (stat.mats || 0) + o.n; give([0, 1, 2].map((j) => (j === o.i ? o.n : 0)), o.x, o.y + 50); sfx.coin(); }
    if (S.on && T() - me.hurtAt < 60) { toggle(false); say('有怪打你！先应付它', '#ffb454'); } if (!S.on) { pick = drag = null; } else { if (pick?.gone) pick = null; edge(dt); }
  };

  // ---------- 画 ----------
  const pic = (b) => { const i = img(b.b ? b.b.img : tree.img || TREE); const w = b.b ? b.b.w : tree.w || 92; return ok(i) ? [i, w, (w * i.height) / i.width] : null; };
  const one = (b) => { const p = pic(b); const t = T(); const pop = clamp((t - b.at) / 240, 0, 1); const jig = t - b.hurtAt < 160 ? Math.sin(t / 14) * 2 : 0; const rec = b.shot && t - b.shot < 110 ? 1 - (t - b.shot) / 110 : 0;
    if (p) { const [i, w, h] = p; const k = b.at > 0 ? 1 + Math.sin(pop * Math.PI) * 0.18 : 1; ctx.save(); ctx.translate(b.x + jig - (b.face || 1) * rec * 3, b.y + (b.b?.trap ? h * 0.42 : 7)); ctx.scale(k * (b.face < 0 ? -1 : 1), k * (b.k === 'spring' && rec ? 1.25 : 1)); ctx.drawImage(i, -w / 2, -h, w, h); ctx.restore(); } else { ctx.fillStyle = '#6d5a3c'; ctx.fillRect(b.x - b.r, b.y - b.r * 1.4, b.r * 2, b.r * 1.4); tx(b.b?.name || tree.name, b.x, b.y - b.r * 0.7, 12, '#fff', 'center', 800, true); }
    if (rec && b.k === 'gun') { const m = img(FIRE); if (ok(m)) ctx.drawImage(m, b.x + b.face * 30 - 14, b.y - b.b.w * 0.62 - 9, 28, 18); }
    const top = b.y - (p ? p[2] * (b.b?.trap ? 0.7 : 1) : 40); if (b.lv > 1) for (let j = 0; j < b.lv; j++) { ctx.beginPath(); ctx.arc(b.x + (j - (b.lv - 1) / 2) * 11, b.y + 13, 4, 0, 6.29); ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = 'rgba(60,36,10,.9)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    if (b.b && b.hp < b.max - 0.5) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(b.x - 21, top - 7, 42, 6); ctx.fillStyle = b.hp < b.max * 0.35 ? RED : '#7fe08a'; ctx.fillRect(b.x - 20, top - 6, (40 * b.hp) / b.max, 4); } };
  const ground = (inV) => {
    const glow = ctx.createRadialGradient(tree.x, tree.y, 8, tree.x, tree.y, 150); glow.addColorStop(0, `rgba(190,255,150,${S.down ? 0 : S.night ? 0.42 : 0.2})`); glow.addColorStop(1, 'rgba(190,255,150,0)'); ctx.fillStyle = glow; ctx.fillRect(tree.x - 150, tree.y - 150, 300, 300);
    for (const b of all) if (b.b.trap && inV(b)) one(b); if (!S.on) return; ctx.beginPath(); ctx.arc(tree.x, tree.y, REACH, 0, 6.29); ctx.setLineDash?.([14, 10]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash?.([]);
  };
  const sort = (list, inV) => { if (inV(tree)) list.push([tree.y, () => { shadow(tree.x, tree.y, 34, 11); if (S.down) ctx.globalAlpha = 0.4; one(tree); ctx.globalAlpha = 1; }]); for (const b of all) if (!b.b.trap && inV(b)) list.push([b.y, () => { shadow(b.x, b.y + 2, b.r * 1.15, b.r * 0.4); one(b); }]);
    for (const o of drops) if (inV(o)) list.push([o.y, () => { const y = o.y - 3 - Math.abs(Math.sin(T() / 380 + o.x)) * 5; shadow(o.x, o.y, 13, 5); const i = img(MATS[o.i].img); if (ok(i)) { const k = 32 / Math.max(i.width, i.height); ctx.drawImage(i, o.x - (i.width * k) / 2, y - i.height * k, i.width * k, i.height * k); } else { ctx.fillStyle = ['#b98a4e', '#9fb0b8', '#3b3b3b'][o.i]; ctx.fillRect(o.x - 9, y - 16, 18, 14); } if (o.n > 1) tx(`×${o.n}`, o.x + 14, y - 5, 12, '#fff', 'left', 800, true); }]); };
  const above = () => {
    for (let i = trs.length - 1; i >= 0; i--) { const s = trs[i]; const p = (T() - s.at) / 90; if (p >= 1) { trs.splice(i, 1); continue; } ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x + (s.x1 - s.x) * p * 0.6, s.y + (s.y1 - s.y) * p * 0.6); ctx.lineTo(s.x1, s.y1); ctx.stroke(); ctx.globalAlpha = 1; }
    for (const g of balls) { const p = (T() - g.at) / g.ms; ctx.beginPath(); ctx.arc(g.x + (g.x1 - g.x) * p, g.y + (g.y1 - g.y) * p - Math.sin(p * Math.PI) * 60, 8, 0, 6.29); ctx.fillStyle = '#2b2b30'; ctx.fill(); ctx.strokeStyle = '#8b8f98'; ctx.lineWidth = 2; ctx.stroke(); }
    if (!S.on) return; const ring = (x, y, r, c, w = 3, fill = '') => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    const ghost = (b, p, bad) => { ring(p.x, p.y, b.r, bad ? RED : '#fff', 3, bad ? 'rgba(255,90,78,.32)' : 'rgba(29,242,160,.32)'); const i = img(b.img); if (!ok(i)) return; ctx.globalAlpha = bad ? 0.4 : 0.8; const h = (b.w * i.height) / i.width; ctx.drawImage(i, p.x - b.w / 2, p.y - h + (b.trap ? h * 0.42 : 7), b.w, h); ctx.globalAlpha = 1; };
    if (pick && !(drag?.t === 'move' && drag.far)) { ring(pick.x, pick.y, pick.r + 8, GOLD, 4); if (pick.b.range) ring(pick.x, pick.y, pick.b.range + (pick.lv - 1) * 15, 'rgba(255,255,255,.5)', 2); }
    if (drag?.t === 'move' && drag.far) { const { b } = drag; if (b.b.range) ring(drag.p.x, drag.p.y, b.b.range + (b.lv - 1) * 15, 'rgba(255,255,255,.5)', 2); ghost(b.b, drag.p, why(b.b, drag.p, { self: b, free: true })); }
    if (drag?.t === 'new') { const l = plan(drag.b, drag.l); if (drag.b.range) ring(l[0].x, l[0].y, drag.b.range, 'rgba(255,255,255,.5)', 2); for (const p of l.slice().sort((a, c) => a.y - c.y)) ghost(drag.b, p, p.bad); }
  };
  const mini = (px, py, r, f) => { f(tree.x, tree.y, '#b6ff8a'); for (const b of all) if (b.b.range) { ctx.fillStyle = '#ffe9a0'; ctx.fillRect(px(b.x) - 1.5, py(b.y) - 1.5, 3, 3); } for (const o of drops) { ctx.fillStyle = 'rgba(255,214,120,.8)'; ctx.fillRect(px(o.x) - 1, py(o.y) - 1, 2.4, 2.4); } };
  // 手里的材料：小地图右边竖着三行；搭建时小地图收起来，横着一排
  const drawMats = (x, y, row = false) => { const { u } = st; MATS.forEach((m, i) => { const X = x + (row ? i * 60 * u : 0); const Y = y + (row ? 0 : i * 25 * u); ctx.fillStyle = 'rgba(6,14,14,.55)'; ctx.fillRect(X, Y, 56 * u, 22 * u); fit(m.img, X + 2 * u, Y + 1 * u, 20 * u, 20 * u); tx(String(have[i]), X + 27 * u, Y + 11.5 * u, 14 * u, '#fff', 'left', 900); }); };
  const ham = () => [st.L + 200 * st.u, st.h - 58 * st.u, 27 * st.u];
  const drawBtn = () => { if (fixed || S.down) return; const { u } = st; const c = ham(); ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 6.29); ctx.fillStyle = 'rgba(10,18,18,.5)'; ctx.fill(); ctx.strokeStyle = 'rgba(235,245,240,.65)'; ctx.lineWidth = 2; ctx.stroke(); fit(BENCH, c[0] - c[2] * 0.68, c[1] - c[2] * 0.68, c[2] * 1.36, c[2] * 1.36); tx('搭建', c[0], c[1] - c[2] - 8 * u, 12.5 * u, '#fff', 'center', 900, true); };

  // ---------- 搭建时的镜头和手指 ----------
  const barY = () => st.h - 84 * st.u; const zoomOf = () => st.h / 590; // 竖着看得到大半个能搭的圈，拖到边上自己挪
  const look = () => ({ x: tree.x + pan.x, y: tree.y + pan.y + (24 * st.u) / zoomOf(), z: zoomOf() });
  const move1 = (dx, dy) => { pan.x = clamp(pan.x + dx, -170, 170); pan.y = clamp(pan.y + dy, -130, 130); };
  const world = (x, y) => { const v = C.view(); return { x: (x - v.ox) / v.Z, y: (y - v.oy) / v.Z }; };
  const at1 = (x, y) => { const p = world(x, y); const m = 20 / C.view().Z; let best = null; let bd = 1e9; for (const b of all) { const d = hyp(b.x - p.x, (b.y - (b.b.trap ? 0 : b.b.w * 0.3)) - p.y); if (d < Math.max(b.r + 6, m) && d < bd) { bd = d; best = b; } } return best; }; // 手指底下是哪一样
  const begin = (id, x, y) => { const b = BK[S.sel]; drag = { t: 'new', id, b, x, y, x0: x, y0: y, l: [settle(b, world(x, y))] }; };
  // 手指走到哪，一笔就跟到哪；往回走就收回来
  const trail = () => { const g = world(drag.x, drag.y); const { b, l } = drag; if (!b.row || drag.one) { l[0] = settle(b, g); return; } const sp = Math.ceil(b.r * 1.72) + 2; if (l.length === 1 && hyp(drag.x - drag.x0, drag.y - drag.y0) < 14) return; for (let i = 0; i < 40; i++) { const e = l[l.length - 1]; const q = l[l.length - 2]; const d = hyp(g.x - e.x, g.y - e.y); if (q && hyp(g.x - q.x, g.y - q.y) < sp * 0.7) l.pop(); else if (d >= sp && l.length < 24) l.push({ x: Math.round(e.x + ((g.x - e.x) / d) * sp), y: Math.round(e.y + ((g.y - e.y) / d) * sp) }); else break; } };
  const follow = () => { if (drag.t === 'new') trail(); else if (drag.t === 'move' && drag.far) { const g = world(drag.x, drag.y); drag.p = settle(drag.b.b, { x: g.x + drag.dx, y: g.y + drag.dy }, drag.b); } };
  const edge = (dt) => { if (!drag || drag.t === 'pan' || hyp(drag.x - drag.x0, drag.y - drag.y0) < 14) return; const m = 46 * st.u; const v = (dt / 1000) * 260; const dx = drag.x < st.L + m ? -v : drag.x > st.w - st.R - m ? v : 0; const dy = drag.y < m ? -v : drag.y > barY() - m * 0.6 ? v : 0; if (dx || dy) { move1(dx, dy); follow(); } };
  const down = (x, y, id = 0) => {
    if (!S.on) { const c = ham(); if (!fixed && !S.down && hyp(x - c[0], y - c[1]) < c[2] + 9) { toggle(); return true; } return false; }
    pts.set(id, [x, y]); if (pts.size > 1) { drag = { t: 'pan' }; return true; } // 两根手指：挪镜头
    const b = at1(x, y); const o = { id, x, y, x0: x, y0: y }; if (b && b === pick) { const g = world(x, y); drag = { ...o, t: 'move', b, dx: b.x - g.x, dy: b.y - g.y, p: { x: b.x, y: b.y } }; } else if (b || pick) drag = { ...o, t: 'tap', b }; else begin(id, x, y); return true;
  };
  const move = (id, x, y) => {
    if (!S.on) return false; const p = pts.get(id); if (drag?.t === 'pan') { if (p) { const { Z } = C.view(); move1((p[0] - x) / Z / pts.size, (p[1] - y) / Z / pts.size); pts.set(id, [x, y]); } return true; }
    if (!drag) { if (armed && y < barY() - 10) { armed = false; pick = null; pts.set(id, [x, y]); begin(id, x, y); drag.one = true; } return true; } if (drag.id !== id) return true; pts.set(id, [x, y]); drag.x = x; drag.y = y; const far = hyp(x - drag.x0, y - drag.y0) > 12;
    if (drag.t === 'tap' && far) { const { x0, y0 } = drag; pick = null; begin(id, x0, y0); drag.x = x; drag.y = y; } if (drag.t === 'move' && far) drag.far = true; follow(); return true;
  };
  const lift = (id, cancel = false) => {
    armed = false; pts.delete(id); if (!drag) return; if (drag.t === 'pan') { if (!pts.size) drag = null; return; } if (drag.id !== id) return; const d = drag; drag = null; if (!S.on || cancel) return;
    if (d.y > barY() - 4 && d.t !== 'tap') return; // 拖回下面的栏里：不放了
    if (d.t === 'tap') { pick = d.b; if (d.b) sfx.tap(); return; } if (d.t === 'new') { lay(d.b, d.l); return; }
    if (!d.far) { pick = null; sfx.tap(); return; } const no = why(d.b.b, d.p, { self: d.b, free: true }); if (no) { say(no, '#ffb454'); sfx.wrong(); return; } undos.push({ mv: d.b, x: d.b.x, y: d.b.y }); d.b.x = d.p.x; d.b.y = d.p.y; d.b.at = T(); sfx.confirm();
  };
  // 点中的那样头顶三个按钮
  const popAt = () => { const { u } = st; const v = C.view(); const a = 76 * u; const g = 7 * u; const bh = 44 * u; const all3 = a * 3 + g * 2; const sx = pick.x * v.Z + v.ox; const sy = pick.y * v.Z + v.oy; const p = pic(pick); const top = sy - (p ? p[2] : 50) * v.Z * (pick.b.trap ? 0.6 : 1) - bh - 12 * u; return { x: clamp(sx - all3 / 2, st.L, st.w - st.R - all3), y: top < 58 * u ? Math.min(sy + 40 * u, barY() - bh - 26 * u) : top, a, g, bh }; };
  const drawPop = () => { const { u } = st; const q = popAt(); const b = pick; const c = costOf(b.b, b.lv + 1); const top = b.lv >= 3 || b.b.hp <= 1; const full = b.hp >= b.max; tx(`${b.b.name} ${b.lv} 级　按住能拖走`, q.x + (q.a * 3 + q.g * 2) / 2, q.y - 10 * u, 12.5 * u, '#fff', 'center', 800, true);
    [[top ? '满级了' : '升级', top ? null : c, () => up(b), top || !can(c)], [full ? '没坏' : '修好', full ? null : [2, 0, 0], () => fix(b), full], ['拆掉', '材料退一半', () => sell(b), false]].forEach(([n, c2, fn, off], i) => { const x = q.x + i * (q.a + q.g); st.cut(x, q.y, q.a, q.bh, i || off ? 'rgba(20,34,34,.92)' : G, 'rgba(255,255,255,.4)', 8 * u); const col = i || off ? '#fff' : '#06231a'; ctx.globalAlpha = off ? 0.6 : 1; tx(n, x + q.a / 2, q.y + (c2 ? 15 : 22) * u, 14.5 * u, col, 'center', 900);
      if (typeof c2 === 'string') tx(c2, x + q.a / 2, q.y + 32 * u, 12 * u, '#dfeae5', 'center', 700); else if (c2) { const l = c2.map((m, j) => [m, j]).filter(([m]) => m); const w1 = q.a / l.length; l.forEach(([m, j], k) => { fit(MATS[j].img, x + k * w1 + w1 / 2 - 14 * u, q.y + 25 * u, 13 * u, 13 * u); tx(String(m), x + k * w1 + w1 / 2 + 1 * u, q.y + 32 * u, 12 * u, have[j] >= m ? col : '#ff8a7d', 'left', 900); }); } ctx.globalAlpha = 1; hit(x - 2, q.y - 2, q.a + 4, q.bh + 4, () => { if (off) { if (i === 0 && !top) say('材料不够', '#ffb454'); sfx.wrong(); return; } fn(); }); }); };
  // 底下一排十样；右边「撤销」「搭好了」
  const drawBar = () => {
    const { u, w, h } = st; const gx = 4 * u; const ch = 60 * u; const cw = Math.min(70 * u, (w - st.L - st.R - 9 * gx) / 10); const X = (w + st.L - st.R - 10 * cw - 9 * gx) / 2; const Y = h - 80 * u; ctx.fillStyle = 'rgba(6,14,14,.78)'; ctx.fillRect(0, barY(), w, h - barY()); hit(0, barY(), w, h - barY(), () => {}); const s = BK[S.sel];
    const line = `${s.name}：${s.tip}。${s.row ? '按住划一笔，搭一排' : '点地上就放'}`; const lw = st.wide(line, 13 * u, 800) + 20 * u; const ly = barY() - 24 * u; ctx.fillStyle = 'rgba(6,14,14,.7)'; ctx.fillRect(X, ly, lw, 21 * u); tx(line, X + 10 * u, ly + 11 * u, 13 * u, '#fff', 'left', 800); { const n = `${s.wall ? '围栏' : '塔和机关'} ${cnt(s)}/${maxN(s)}`; const nw = st.wide(n, 13 * u, 800) + 18 * u; ctx.fillStyle = 'rgba(6,14,14,.7)'; ctx.fillRect(X + lw + 5 * u, ly, nw, 21 * u); tx(n, X + lw + 5 * u + nw / 2, ly + 11 * u, 13 * u, cnt(s) >= maxN(s) ? '#ffb454' : '#fff', 'center', 800); }
    BUILDS.forEach((b, i) => { const x = X + i * (cw + gx); const lock = !S.open.has(b.key); const on = S.sel === b.key; ctx.fillStyle = on ? 'rgba(29,242,160,.25)' : 'rgba(255,255,255,.07)'; ctx.fillRect(x, Y, cw, ch); ctx.strokeStyle = on ? G : LINE; ctx.lineWidth = on ? 2 : 1; ctx.strokeRect(x + 0.5, Y + 0.5, cw - 1, ch - 1); ctx.globalAlpha = lock ? 0.3 : can(b.cost) ? 1 : 0.55; fit(b.img, x + 5 * u, Y + 3 * u, cw - 10 * u, ch - 23 * u); ctx.globalAlpha = 1;
      if (lock) tx(`守 ${b.need} 夜`, x + cw / 2, Y + ch - 10 * u, 12 * u, '#ffb454', 'center', 800); else { const l = b.cost.map((n, j) => [n, j]).filter(([n]) => n); const q = cw / l.length; l.forEach(([n, j], a) => { const m = l.length > 2 ? 10 * u : 13 * u; fit(MATS[j].img, x + a * q + q / 2 - m, Y + ch - 10.5 * u - m / 2, m, m); tx(String(n), x + a * q + q / 2 + 1 * u, Y + ch - 10 * u, 12 * u, have[j] >= n ? '#fff' : '#ff8a7d', 'left', 900); }); }
      hit(x, Y - 4 * u, cw + gx, ch + 8 * u, () => { if (lock) { say(`再守住 ${b.need} 夜就能搭${b.name}`, '#ffb454'); sfx.wrong(); return; } S.sel = b.key; pick = null; armed = true; sfx.tap(); }); });
    const bw = 88 * u; const bx = w - st.R - bw; const by = barY() - 50 * u; st.cut(bx, by, bw, 42 * u, G, null, 9 * u); tx('搭好了', bx + bw / 2, by + 21.5 * u, 16 * u, '#06231a', 'center', 900); hit(bx - 4, by - 4, bw + 8, 42 * u + 8, () => toggle(false)); if (canUndo()) { const y2 = by - 48 * u; st.cut(bx, y2, bw, 40 * u, 'rgba(20,34,34,.92)', 'rgba(255,255,255,.4)', 9 * u); tx('撤销', bx + bw / 2, y2 + 20.5 * u, 15 * u, '#fff', 'center', 900); hit(bx - 4, y2 - 4, bw + 8, 40 * u + 8, undo); }
    if (pick && !(drag?.t === 'move' && drag.far)) drawPop();
  };
  const key = (k) => { if (k === 'n') { toggle(); return true; } if (!S.on) return false; if (/^[0-9]$/.test(k)) { const b = BUILDS[(Number(k) + 9) % 10]; if (S.open.has(b.key)) { S.sel = b.key; pick = null; } return true; } if (k === 'u') { if (pick) up(pick); return true; } if (k === 'z' || k === 'backspace') { undo(); return true; } return k === ' '; };
  const save = () => all.map((b) => [b.k, b.x, b.y, b.lv, Math.round((b.hp / b.max) * 100)]);
  return Object.assign(S, { step, foe, slowOf, shotHit, mineHit, ground, sort, above, mini, drawMats, drawBtn, drawBar, tap: down, move, lift, look, keyTap: key, place, undo, canUndo, up, fix, sell, toggle, give, drop, why, settle, hitB, blow, save, ham, popAt, barY, pickOf: () => pick, dragOf: () => drag, near: (x, y) => all.filter((b) => hyp(b.x - x, b.y - y) < 60) });
}
