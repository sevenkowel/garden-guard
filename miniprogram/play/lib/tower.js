// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 用心闯塔（12-26，方案 docs/design/2026-12-26-用心闯塔方案.md）：一座塔 10 层，怪头上几颗心，打它就掉几颗；先打谁、先拿什么自己定
//   规则在 tower-core.js（只算数），15 座塔在 tower-lv.js（scripts/gen-tower.mjs 摆的），这里只管画面和手指。图先用现成的（scripts/tower-art.py）
//   opt：fair 抢占领（大家碰到的奇遇一样）、easy 低年级（篝火补到 8 颗、每段送一个护身符）、keep 上次爬到一半的、save(东西) 每上一个平台存一次
import * as C from './tower-core.js';
import { TOWERS } from './tower-lv.js';
import { W } from './kit.js';
import { makeMan } from './man.js'; import { makeHero, heroImgs } from './gd.js';
import { shakeK } from '../../web/sound.js';
const { min, max, abs, sin, cos, PI, ceil, round, floor, hypot } = Math;
const SP = (n) => `/sprites/${n}.webp`; const HEART = SP('battle/ui_heart'); const SWORD = SP('icons/eq_weapon_knight'); const SHIELD = SP('icons/perk_shield'); const KEY = SP('icons/ui_dungeon_key_v2'); const AMU = SP('icons/set_seedheart_neck_v2'); const BOMB = SP('play/p_bomb'); const FOUNT = SP('base/b_fountain'); const STAR = SP('icons/ui_star_gold');
// 每个地方：住着哪些怪（从弱到强）、两个看门的、大王、三座塔里关着谁
export const PLACE = [
  { bg: 'cellar', mobs: ['mob_cellar_rat', 'mob_cellar_worm', 'mob_farm_mole', 'mob_cellar_potato', 'mob_cellar_crow'], gate: ['mob_cellar_pumpkin', 'mob_cellar_scarecrow'], king: 'boss_cellar', save: ['sprout', 'pea', 'dandelion'] },
  { bg: 'mushroom', mobs: ['mob_mush_spore', 'mob_mush_jelly', 'mob_mush_bat', 'mob_mush_snail'], gate: ['mob_mush_shaman', 'mob_mush_toad'], king: 'boss_mush', save: ['nut', 'cherry', 'lantern'] },
  { bg: 'ice', mobs: ['mob_ice_penguin', 'mob_ice_snowball', 'mob_ice_sprite', 'mob_ice_hedgehog', 'mob_ice_snowman'], gate: ['mob_ice_walrus', 'mob_snow_yeti'], king: 'boss_ice', save: ['ice_pea', 'moon_rabbit', 'broom'] },
  { bg: 'lava', mobs: ['mob_lava_chili', 'mob_lava_slime', 'mob_lava_moth', 'mob_lava_lizard', 'mob_volcano_ember'], gate: ['mob_lava_cactus', 'mob_lava_golem'], king: 'boss_lava', save: ['fire_pea', 'corn', 'rainbow_flower'] },
  { bg: 'castle', mobs: ['mob_castle_jester', 'mob_castle_hound', 'mob_castle_drummer', 'mob_moon_owl'], gate: ['mob_castle_gargoyle', 'mob_castle_knight'], king: 'boss_castle', save: ['star', 'wizard', 'guardian'], mage: 'mob_castle_mage' },
];
const TIP = { 1: '怪头上几颗心，打它就掉几颗', 2: '拿到剑和盾，全塔的怪都好打', 3: '顺路的心先留着，缺了再喝', 4: '钥匙不够开每扇门，挑一扇', 7: '樱桃响炮，能炸掉一个小怪', 10: '许愿井：给 3 颗心，换一样装备', 13: '法师用魔法打人，盾挡不住' };
const NPC = { shop: ['hall1/b_shop', 104], smith: ['base/b_workshop', 104], box: ['icons/chest_gold_closed', 78], spring: ['base/b_fountain', 92], hurt: ['plants/dandelion', 66], seed: ['plants/guardian', 80], gate: ['', 0], grind: ['icons/ui_enhance_stone', 82], cherry: ['plants/cherry', 84], wish: ['base/b_fountain', 92], envoy: ['zombies/boss_bat', 84], snail: ['zombies/mon_mudsnail_a', 96] };
const NO = { shop: '不买', smith: '不打了', hurt: '先走了', grind: '不磨', wish: '不许愿', snail: '不用了' };
const hero = (look, w, p) => SP(w ? `dungeon/hero/hero_${look}_${w}_${p}` : `dungeon/hero_${look}_${p}`); const mobSrc = (m, b) => SP(`dungeon/${m}${b ? '_b' : ''}`); const place = (lv) => PLACE[floor((lv - 1) / 3)];
export const segsOf = (lv) => TOWERS[lv - 1].map((l, p) => l.map((v) => ({ put: C.parse(v), last: p === 2 })));
export const need = (lv, opt) => { const p = place(lv); const o = heroImgs(opt?.look || 'boy'); for (const m of [...p.mobs, ...p.gate, p.king, ...(p.mage ? [p.mage] : [])]) o.push(mobSrc(m), mobSrc(m, 1)); o.push(SP(`plants/${p.save[(lv - 1) % 3]}`)); return o; };
export const IMGS = [HEART, SWORD, SHIELD, KEY, AMU, BOMB, STAR, ...Object.values(NPC).filter((n) => n[0]).map((n) => SP(n[0])), ...[1, 2, 3, 4].map((i) => SP(`dungeon/loot_${i}`)), SP('ui/topwood'), SP('ui/panel9'), SP('adventure/lvpad_glow'), SP('battle/fx_dust'), '/sprites/icons/ui_star_gold.webp', SP('battle/emo_sweat'), SP('battle/emo_dizzy'), SP('plants/meteor_nut'), SP('plants/sprout'), SP('plants/rainbow_flower'), ...[0, 1, 2, 3].flatMap((i) => [SP(`battle/fx_impact_f${i}`), SP(`battle/fx_impact_crit_f${i}`), SP(`battle/fx_explosion_f${i}`)])];

export function make(K, lv, opt = {}) {
  const { ctx } = K; const pl = place(lv); const P = segsOf(lv); const king = P[2][0].put[C.BOSS]; const save = SP(`plants/${pl.save[(lv - 1) % 3]}`); const easy = opt.easy && !opt.fair;
  const keep = opt.keep?.lv === lv && !!opt.keep.fair === !!opt.fair ? opt.keep : null; opt.keep = null; const seed = keep?.seed ?? (opt.fair ? lv : floor(Math.random() * 1e9)); const R = C.rng(seed * 7 + 1); const ways = [0, floor(R() * 2), floor(R() * 2)];
  let time = keep?.time || 0; let seen = keep?.seen || []; let v = null; let old = null; let slide = 0; let fx = []; let lit = false; let bits = []; let say = null; let T = 0; let shake = 0; let ev = null; let end = null; let armed = false; let no = null; let low = {}; let nudge = false; let kc = null; const warm = {}; let top = (keep?.part || 0) * 3;

  // ---------- 摆位置：一段一屏看全，上面是平台，下面三层；高矮屏自己缩 ----------
  const BAR = 38; const FOOT = 62; const SLAB = 15; const TOP = () => K.y0 + BAR - 4;
  const geo = () => { const a = K.H - TOP() - FOOT; const roof = max(122, a * 0.23); return { a, roof, fh: (a - roof) / 3 }; }; const zoom = () => min(1.18, geo().fh / 136);
  const floorY = (f) => { const { roof, fh } = geo(); return f > 2 ? TOP() + roof : TOP() + roof + (3 - f) * fh - SLAB; }; const slotX = (x) => 32 + x * 56;
  const at = (i) => { if (i === C.BOSS) return [200, floorY(3)]; const [f, x] = C.cellOf(i); return [slotX(x), floorY(f)]; }; const cellXY = ([f, x]) => [slotX(x), floorY(f)];
  const wearOf = (s) => (s.sw + s.sh > 4 ? 'set_flame' : s.sw && s.sh ? 'set_frost' : s.sh ? 'set_nut' : s.sw ? 'knight' : ''); // 装备越多，换一身
  // 谁站哪一格：弱的怪用小个子，一层里不重样
  const skin = (seg, part) => { const r = C.rng(lv * 40 + part * 9 + seg.put[C.BOSS].h); const n = pl.mobs.length; seg.put.forEach((t, i) => { if (t.k === 'boss') t.m = part < 2 ? pl.gate[part] : pl.king; else if (t.k === 'mob') { if (t.mage) { t.m = pl.mage || pl.mobs[0]; return; } const hard = min(n - 1, floor(((t.h - 1) * t.a * n) / (12 + part * 22))); const same = seg.put.slice(floor(i / 5) * 5, i).map((q) => q.m); let k = hard; for (let j = 0; j < n; j++) { k = (hard + (r() < 0.5 ? j : n - j)) % n; if (!same.includes(pl.mobs[k])) break; } t.m = pl.mobs[k]; } }); return seg; };
  P.forEach((l, p) => l.forEach((s) => skin(s, p)));
  const enter = (part, way, c) => { const s = C.start(easy ? { ...c, hp: max(8, c.hp || 10), free: 1 } : c); return { part, way, c, seg: P[part][way], s, back: [], act: null, pos: cellXY([0, 2]), face: 1, m: makeHero(makeMan()), do: { act: 'idle', t: 0 }, still: 0, run: 0, up: 0, hp: s.hp, w: wearOf(s), plan: C.midPlan(seed, part) }; };
  const talk = (t, ms = 2200) => { say = { t, ms }; }; const put = (i) => v.seg.put[i]; const cost = (i, s = v.s) => C.price(v.seg, s, i); const floorName = (i) => v.part * 3 + (i === C.BOSS ? 4 : floor(i / 5) + 1);
  const pack = (o = {}) => ({ lv, fair: !!opt.fair, seed, part: v.part, way: v.way, c: v.c, seen, time: round(time), ...o });
  if (keep) { v = enter(keep.part, keep.way, keep.c); if (keep.ev) { v.s = { ...v.s, ...keep.b, left: 0, win: true, at: C.BOSS }; v.hp = v.s.hp; v.w = wearOf(v.s); v.camp = keep.b; v.pos = [70, 0]; ev = { e: keep.ev, t: 0 }; } talk(`接着爬，第 ${v.part * 3 + (keep.ev ? 4 : 1)} 层`, 2600); } else { v = enter(0, 0, {}); talk(TIP[lv] || '一共 10 层，三层一段', 5200); }
  const boom = (src, x, y, s = 90, T0 = 380) => fx.push({ src, x, y, s, t: 0, T: T0 }); const bit = (src, x, y, vx, vy, s = 16) => { if (bits.length < 60) bits.push({ src, x, y, vx, vy, s, t: 0 }); };

  // ---------- 点一下 ----------
  const why = { key: '要一把钥匙才能开', full: '心是满的，先留着，缺了再喝', well: '许愿要 3 颗心，自己还得留 1 颗', bomb: '炸弹只能炸小怪' };
  function pick(x, y) {
    if (v.act || end || ev || slide || y < TOP()) return; let best = -1; let d = 42; for (let i = 0; i < 16; i++) { if (!C.has(v.s, i)) continue; const [px, py] = at(i); const e = i === C.BOSS ? (y < floorY(3) + 4 ? abs(x - px) * 0.3 : 99) : y > py - geo().fh + SLAB && y < py + SLAB ? abs(x - px) : 99; if (e < d) { d = e; best = i; } }
    if (best < 0) { armed = false; return; } const t = put(best); const refuse = (m) => { K.sfx.wrong(); no = { i: best, t: 420 }; talk(m); };
    if (!C.canReach(v.s, best)) { refuse('前面有东西挡着，还走不到'); return; }
    const y0 = C.why(v.seg, v.s, best, armed); if (y0) { refuse(y0 === 'hp' ? (cost(best) === v.s.hp ? '自己得留 1 颗心，还差 1 颗' : `打它要 ${cost(best)} 颗心，你只有 ${v.s.hp} 颗`) : why[y0]); armed = false; return; }
    if (armed) { armed = false; const [a, b] = at(best); v.face = a > v.pos[0] ? 1 : -1; v.act = { k: 'bomb', i: best, t: 0, from: [v.pos[0], v.pos[1] - 40], to: [a, b - 30] }; K.sfx.throw(); return; }
    const pts = [[...v.pos], ...C.path(v.s, best).map(cellXY)]; if (C.isFoe(t) || t.k === 'door') { const e = pts[pts.length - 1]; const p = pts[pts.length - 2]; const side = best === C.BOSS || p[0] > e[0] ? 1 : -1; if (best !== C.BOSS) e[0] += side * 36; v.meet = -side; } v.act = { k: 'walk', i: best, pts, n: 0, t: 0 }; K.sfx.tap();
  }
  // 走到跟前了
  function meet(i) {
    const t = put(i); const o = C.act(v.seg, v.s, i); const [x, y] = at(i); if (C.isFoe(t)) { const r = ceil(t.h / (1 + v.s.sw)); const c = cost(i); const hurt = r - 1 ? ceil(c / (r - 1)) : 0; v.face = v.meet; v.act = { k: 'fight', i, o, r, c, hurt, n: 0, t: 0, ph: 0, beat: r > 4 ? 0.72 : 1 }; return; }
    if (t.k === 'door') { K.sfx.door(); boom(SP('battle/fx_dust'), x, y - 30); } else if (t.k === 'key' || t.k === 'bomb') { K.sfx.coin(); K.glad(x, y - 30, 72, 520); if (t.k === 'bomb') talk('先点炸弹，再点一个小怪', 4200); } else if (t.k === 'heart') { K.sfx.heal(); K.glad(x, y - 30, 72, 520); { const c = t.n + v.s.rain; for (let j = 0; j < c; j++) bit(HEART, x + (j - (c - 1) / 2) * 15, y - 72, (Math.random() - 0.5) * 0.06, -0.17, 20); /* 从头顶上冒出来，不挡脸 */ } } else gear(t.k === 'well' ? t.give : t.k, o, x, y);
    v.back.push(v.s); v.s = o; v.act = { k: 'cheer', t: 0, T: /sword|shield|well/.test(t.k) ? 900 : 380 };
  }
  // 拿到剑、盾：全塔的怪一个一个变好打，看得见
  function gear(k, o, x, y) {
    K.sfx.levelup(); K.glad(x, y - 34, 112, 900); shake = 5; v.w = wearOf(o); let j = 0; const l = []; for (let i = 0; i < 16; i++) if (C.has(o, i) && C.isFoe(put(i))) l.push(i); for (const i of l) { const was = cost(i); const d = was - C.price(v.seg, o, i); if (d > 0) { low[i] = { was, d, t: -260 - j * 70 }; j++; } } talk(k === 'sword' ? '有剑了！全塔的怪都好打了' : '有盾了！全塔的怪都好打了', 2600);
  }
  // 爬到一半突然发生的事：只有好事
  function mids() {
    if (v.s.mid || v.back.length !== v.plan.at || v.s.win) return false; for (const e of v.plan.k) {
      const r = C.midDo(e, v.seg, v.s); if (!r) continue; const n = r.at != null ? floorName(r.at) : 0; const hit = (i, f = 'crit') => { const [x, y] = at(i); boom(f, x, y - 32, 80); shake = 9; };
      const [t, go] = { fly: ['小爱心飞过来，送你 2 颗心', () => { K.sfx.heal(); for (let j = 0; j < 2; j++) bit(HEART, v.pos[0] - 8 + j * 16, v.pos[1] - 70, 0, -0.12, 22); }], quake: ['地震了！有一扇门震开了', () => { K.sfx.boom(); hit(r.at, SP('battle/fx_dust')); shake = 16; }], fight: [`第 ${n} 层的怪吵架，自己倒了一个`, () => { K.sfx.hit(); hit(r.at); }], nap: [`第 ${n} 层有个怪睡着了，打它不掉心`, () => { K.sfx.event(); const [x, y] = at(r.at); boom(SP('battle/emo_dizzy'), x, y - 50, 60, 700); }], meteor: [`流星砸中了${v.part < 2 ? '看门的' : '大王'}，它变弱了`, () => { K.sfx.boom(); hit(C.BOSS, 'boom'); }], wall: ['墙塌了一块，多出一把梯子', () => { K.sfx.boom(); boom(SP('battle/fx_dust'), slotX(r.link === 1 ? 2 : 4), floorY(r.link - 1) - geo().fh / 2, 120, 600); shake = 12; }], rain: ['出彩虹了！捡到的心都多 1 颗', () => { K.sfx.event(); }], pal: ['小伙伴跑来，送你一个护身符', () => { K.sfx.coin(); K.glad(v.pos[0], v.pos[1] - 34, 80, 600); }] }[e];
      talk(t, 3600); v.act = { k: 'mid', e, r, t: 0, go }; if (e === 'quake') shake = 14; return true; } return false;
  }
  const settle = () => { if (mids()) return; const l = C.hits(v.s); nudge = !l.some((i) => !C.why(v.seg, v.s, i) || (v.s.bomb && put(i).k === 'mob')); if (nudge) talk('心不够用了，退一步想想', 6000); };
  const free = () => !v.act && !end && !ev && !slide;
  function undo() { if (!free()) return; const b = v.back.pop(); if (!b) return; K.sfx.tap(); v.s = b; v.pos = b.at < 0 ? cellXY([0, 2]) : at(b.at); v.w = wearOf(b); nudge = armed = false; low = {}; say = null; }
  const again = () => { if (!free()) return; K.sfx.tap(); v = enter(v.part, v.way, v.c); nudge = armed = false; low = {}; say = null; };
  // 平台上选好了：新的一段从上面滑下来
  function choose(j) {
    if (!ev || ev.t < 420 || slide) return; const o = C.EVS[ev.e].o[j]; const c = v.camp; if (!C.afford(c.hp, o)) { K.sfx.wrong(); talk(`换完得留 ${C.KEEP} 颗心，先不换了`); return; } if (o.sw || o.sh > 0 || o.free || o.king || o.weak) K.sfx.levelup(); else if (o.hp) K.sfx.heal(); else if (o.bomb || o.keys) K.sfx.coin(); else K.sfx.tap();
    old = v; old.ev = null; const n = v.part + 1; ev = null; v = enter(n, o.way ?? ways[n], C.after(c, o)); slide = 1; opt.save?.(pack()); talk(`上到第 ${n * 3 + 1} 层了`, 1800);
  }

  // ---------- 一帧 ----------
  function step(dt) {
    T += dt; if (!end && !ev) time += dt; shake *= 0.88 ** (dt / 16); if (say && (say.ms -= dt) <= 0) say = null; if (no && (no.t -= dt) <= 0) no = null; if (ev) ev.t += dt; if (slide && (slide += dt) > 1000) { slide = 0; old = null; } if (kc) kc.t = max(0, kc.t - dt);
    if (T > 2500) for (const w of T > 9000 ? ['set_nut', 'set_frost', 'set_flame'] : ['set_nut']) if (!warm[w]) { warm[w] = 1; heroImgs(K.look, [w]).forEach((s) => K.img(s)); } // 后面才换的几身，玩着的时候悄悄下
    fx = fx.filter((f) => (f.t += dt) < f.T); bits = bits.filter((b) => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 0.0007 * dt; return b.t < 700; });
    for (const [i, l] of Object.entries(low)) { const was = l.t; l.t += dt; if (was < 0 && l.t >= 0) { const [x, y] = labAt(+i); for (let j = 0; j < min(4, l.d); j++) bit(HEART, x + (j - 1) * 9, y, (Math.random() - 0.5) * 0.16, -0.14, 15); K.sfx.pop(); } if (l.t > 420) delete low[i]; }
    if (end) { end.t += dt; v.do = { act: 'cheer', t: end.t, key: 'end' }; if (end.t > 1300 && !end.done) { end.done = true; finish(); } return; }
    if (v.act?.k !== 'fight') v.hp += (v.s.hp - v.hp) * min(1, dt / 110); const a = v.act; if (!a) { v.still += dt; if (ev) { v.pos = [70, floorY(3)]; v.face = 1; v.do = ev.t < 900 ? { act: 'wave', t: ev.t } : { act: 'talk', t: ev.t - 900 }; } else if (no) v.do = { act: 'nope', t: 420 - no.t }; else v.do = v.s.hp < 3 ? { act: 'tired', t: v.still } : { act: 'idle', t: v.still }; return; } a.t += dt; v.still = 0;
    if (a.k === 'walk') { const p = a.pts[a.n]; const q = a.pts[a.n + 1]; const d = max(1, hypot(q[0] - p[0], q[1] - p[1])); const up = abs(q[1] - p[1]) > 20; const u = min(1, a.t / (d * (up ? 3.7 : 2.6))); const was = v.pos; v.pos = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; const go = hypot(v.pos[0] - was[0], v.pos[1] - was[1]); if (abs(q[0] - p[0]) > 4) v.face = q[0] > p[0] ? 1 : -1;
      if (up) { v.up += go; v.do = q[1] < p[1] && u > 0.86 ? { act: 'mount', t: ((u - 0.86) / 0.14) * 110 } : { act: 'climb', t: a.t, p: v.up / 58, d: v.up }; } else { v.run += go; v.do = { act: 'run', t: a.t, p: v.run / 68, d: v.run, L: 430, bob: 0.6 }; } if (u >= 1) { a.n++; a.t = 0; top = max(top, v.part * 3 + (a.i === C.BOSS && a.n >= a.pts.length - 1 ? 4 : floor(max(0, a.i === C.BOSS ? 2 : C.cellOf(a.i)[0]))) ); if (a.n >= a.pts.length - 1) { v.do = { act: 'run', t: 0, p: v.run / 68, d: v.run, L: 430, bob: 0.6 }; meet(a.i); } } return; }
    if (a.k === 'cheer') { v.do = { act: a.T > 400 ? 'cheer' : 'grab', t: a.t }; if (a.t > a.T) { v.act = null; settle(); } return; }
    if (a.k === 'bomb') { v.do = { act: 'throw', t: a.t }; if (a.t > 420) { const [x, y] = at(a.i); K.sfx.boom(); boom('boom', x, y - 32, 120, 420); shake = 12; v.back.push(v.s); v.s = C.act(v.seg, v.s, a.i, true); v.act = { k: 'cheer', t: 0, T: 420 }; } return; }
    if (a.k === 'mid') { v.do = a.done && a.t > 640 ? { act: 'cheer', t: a.t - 640 } : { act: 'talk', t: 0 }; if (!a.done && a.t > 560) { a.done = 1; v.s = a.r.s; a.go(); } if (a.t > 1400) { v.act = null; settle(); } return; }
    if (a.k === 'camp') { const gap = 70 - v.pos[0]; const dx = Math.sign(gap) * min(abs(gap) * min(1, dt / 90), dt / 2.2); /* 匀速跑回来，快到了才慢 */ v.pos[0] += dx; v.run += abs(dx); const far = abs(70 - v.pos[0]) > 5; v.face = far && dx < 0 ? -1 : 1; v.do = far ? { act: 'run', t: a.t, p: v.run / 68, d: v.run, L: 430, bob: 0.6 } : { act: 'warm', t: a.t }; if (!a.done && a.t > 420) { a.done = 1; const r = C.rest(v.seg, v.s); if (easy) r.hp = max(8, r.hp); if (r.miss) { K.glad(v.pos[0], floorY(3) - 34, 104, 900); K.sfx.levelup(); talk('漏拿的装备滚过来了'); } const d = r.hp - v.s.hp; if (d > 0) { for (let j = 0; j < d; j++) bit(HEART, 60 + j * 14, floorY(3) - 60, 0, -0.16, 20); K.sfx.heal(); if (!r.miss) talk(`篝火暖一暖，心补到 ${r.hp} 颗`); } v.camp = r; v.s = { ...v.s, hp: r.hp, sw: r.sw, sh: r.sh, keys: 0 }; v.w = wearOf(v.s); }
      if (a.t > 1300) { v.act = null; const e = opt.ev || C.pickEvent(seed, v.part, v.camp, P[v.part + 1], seen); seen = [...seen, e]; ev = { e, t: 0 }; K.sfx.event(); opt.save?.(pack({ ev: e, b: v.camp })); } return; }
    // 打架：我一刀，它还一下，一颗一颗掉给孩子看
    const [x, y] = at(a.i); const B = a.beat; const big = a.i === C.BOSS; if (a.hold > 0) { a.hold -= dt; a.t -= dt; } if (a.ph === 0) { v.do = { act: 'slash', t: a.t, B, n: a.n - (a.hit ? 1 : 0), key: a.n - (a.hit ? 1 : 0), fin: a.n - (a.hit ? 1 : 0) >= a.r - 1 }; if (!a.hit && a.t > 120 * B) { a.hit = 1; a.n++; a.hold = 45 * B; const fin = a.n >= a.r; (fin ? K.sfx.crit : K.sfx.hit)(); shake = fin ? 9 : 4; boom(fin ? 'crit' : 'imp', x + v.face * (fin ? 14 : 9) * (big ? 1.5 : 1), y - 36, (big ? 1.5 : 1) * (fin ? 76 : 54)); } if (a.t > 225 * B) { a.hit = 0; a.t = 0; a.ph = a.n >= a.r ? 2 : 1; } return; }
    if (a.ph === 1) { if (a.hit) v.do = { act: a.took ? 'hurt' : 'block', t: a.t - 90 * B, key: a.n }; else v.do = { act: 'slash', t: 225 * B + a.t, B, n: a.n - 1, key: a.n - 1 }; if (!a.hit && a.t > 90 * B) { a.hit = 1; const [hx, hy] = v.pos; const n = min(a.hurt, max(0, round(v.hp) - a.o.hp)); a.took = n; if (n) { v.hp = round(v.hp) - n; K.sfx.hurt(); for (let i = 0; i < n; i++) bit(HEART, hx + (i - (n - 1) / 2) * 13, hy - 70, -v.face * 0.05 + (i - 1) * 0.03, -0.2, 21); } else { K.sfx.clang(); boom(SHIELD, hx + v.face * 14, hy - 32, 40, 300); } } if (a.t > 330 * B) { a.hit = 0; a.t = 0; a.ph = 0; } return; }
    v.do = { act: 'slash', t: 225 * B + a.t, B, n: a.r - 1, key: a.r - 1, fin: true }; if (a.t > (big ? 700 : 330)) { v.back.push(v.s); v.s = a.o; v.hp = v.s.hp; v.pos = at(a.i); v.act = null; if (!big) { settle(); return; } v.pos[0] -= 20; if (v.part < 2) v.act = { k: 'camp', t: 0 }; else { end = { t: 0 }; K.sfx.levelup(); K.glad(296, floorY(3) - 32, 130, 1200); } }
  }
  const score = () => 200 + v.s.hp * 100 + max(0, min(99, floor((300 - time / 1000) / 3)));
  function finish() {
    opt.save?.(null); const n = C.starOf(v.s.hp); K.end({ win: true, score: score(), title: '救出来了！', text: n === 3 ? `还剩 ${v.s.hp} 颗心，三颗星！` : `还剩 ${v.s.hp} 颗心，剩 ${n === 2 ? 4 : 2} 颗就有${n === 2 ? '三' : '两'}颗星`,
      art: (x, y) => { for (let j = 0; j < 3; j++) K.pic(STAR, x - 44 + j * 44, y - 26 - (j === 1 ? 5 : 0), j === 1 ? 42 : 36, { a: j < n ? 1 : 0.22 }); v.m.draw(K, { look: K.look, wear: v.w, x: x - 32, y: y + 44, h: 58, face: 1, act: 'cheer', t: T % 1800 < 900 ? T % 900 : 0, now: T, key: 'art' }); K.pic(save, x + 34, y + 42 - abs(cos(T / 200)) * 4, 46, { foot: 1 }); } });
  }

  // ---------- 画 ----------
  const tile = (src, x, y, w, h, s) => { const i = K.img(src); if (!K.ok(src)) return; const tw = (s * i.width) / i.height; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); for (let a = x; a < x + w; a += tw) for (let b = y; b < y + h; b += s) ctx.drawImage(i, a, b, tw + 0.4, s + 0.4); ctx.restore(); };
  const cover = (src, x, y, w, h, ay = 1) => { const i = K.img(src); if (!K.ok(src)) return; const q = max(w / i.width, h / i.height); const sw = w / q; const sh = h / q; ctx.drawImage(i, (i.width - sw) / 2, (i.height - sh) * ay, sw, sh, x, y, w, h); };
  const ladder = (x, y0, y1) => { const src = SP('play/tower_ladder'); const i = K.img(src); if (!K.ok(src)) return; const w = 34; const h = (w * i.height) / i.width; ctx.save(); ctx.beginPath(); ctx.rect(x - w, y1, w * 2, y0 - y1); ctx.clip(); for (let y = y0; y > y1; y -= h) ctx.drawImage(i, x - w / 2, y - h, w, h + 0.5); ctx.restore(); };
  const hearts = (n, x, y, s, row) => { const r = ceil(n / row); for (let j = 0; j < r; j++) { const c = min(row, n - j * row); for (let i = 0; i < c; i++) K.pic(HEART, x + (i - (c - 1) / 2) * s * 0.92, y + j * s * 0.92, s); } };
  const chip = (x, y, w, h, c = '#8a5a2b', r = 10) => { K.rr(x, y, w, h, r); ctx.fillStyle = 'rgba(255,250,236,.96)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c; ctx.stroke(); };
  const mobW = (i) => (i === C.BOSS ? (v.part === 2 ? 116 : 96) : [50, 54, 58][min(2, floor((put(i).h * put(i).a) / 8))]) * zoom(); const labAt = (i) => { const [x, y] = at(i); return [x, y - mobW(i) * (i === C.BOSS ? 0.97 : 0.9) - 13]; };
  const nod = (i) => (no?.i === i ? sin(no.t / 22) * 4 : 0);
  function thing(i, can) {
    const t = put(i); const [x, y] = at(i); const z = zoom(); const a = v.act?.i === i ? v.act : null; if (can && !v.act && !end && !slide) K.pic(SP('adventure/lvpad_glow'), x, y + 1, (i === C.BOSS ? 110 : 56) * z * (1 + sin(T / 220) * 0.05), { a: 0.85 });
    if (C.isFoe(t)) { const w = mobW(i); let ox = 0; let oy = 0; let rot = 0; let al = 1; const f = a?.k === 'fight'; if (f && a.ph === 1) ox = -v.face * sin(min(1, a.t / 180) * PI) * 13; if (f && a.ph === 0 && a.hit) { const q = sin(min(1, 0.35 + (a.t - 120 * a.beat) / (150 * a.beat)) * PI); ox = v.face * 9 * q; rot = v.face * 0.2 * q; } if (f && a.ph === 2) { const u = min(1, a.t / (i === C.BOSS ? 700 : 330)); ox = v.face * u * 70; oy = -sin(u * PI) * 46; rot = v.face * u * 2.2; al = 1 - max(0, u - 0.55) / 0.45; } K.shadow(x, y + 1, w * 0.3); K.pic(mobSrc(t.m, f && a.ph === 1), x + ox + nod(i), y + oy + w * (i === C.BOSS ? 0.11 : 0.05), w, { foot: 1, rot, a: al, sy: 1 + sin(T / 300 + x) * 0.015 }); if (v.s.nap === i) K.pic(SP('battle/emo_dizzy'), x + w * 0.3, y - w * 0.8, 24, { rot: sin(T / 400) * 0.3 }); return; }
    if (t.k === 'door') { K.pic(SP('play/tower_door'), x + nod(i), y + 1, 54 * z, { foot: 1 }); chip(x + nod(i) - 17, y - 80 * z - 14, 34, 28, v.s.keys ? '#4c9e2b' : '#8a5a2b'); K.pic(KEY, x + nod(i), y - 80 * z, 23); return; }
    if (t.k === 'well') { K.pic(FOUNT, x + nod(i), y + 4, 62 * z, { foot: 1 }); const c = y - 74 * z; chip(x - 27, c - 14, 54, 28); K.tx('3', x - 18, c + 1, 15, '#a8321c'); K.pic(HEART, x - 6, c, 15); K.pic(t.give === 'sword' ? SWORD : SHIELD, x + 14, c, 23); return; }
    const fl = sin(T / 300 + x) * 3; K.pic(SP(`dungeon/loot_${{ heart: 1, key: 4, sword: 3, shield: 2, bomb: 4 }[t.k]}`), x, y + 6, 50 * z, { foot: 1, a: 0.9 }); if (t.k === 'heart') { const n = t.n + v.s.rain; hearts(n, x + nod(i), y - (n > 4 ? 42 : n > 2 ? 34 : 24) * z + fl, 21, 2); } else K.pic({ key: KEY, sword: SWORD, shield: SHIELD, bomb: BOMB }[t.k], x + nod(i), y - 26 * z + fl, (t.k === 'key' ? 36 : 44) * z);
  }
  // 怪头上的牌子：打它现在要几颗心
  function label(i, can) {
    if (v.act?.i === i && v.act.k === 'fight') return; const [x, y] = labAt(i); const l = low[i]; const c = l && l.t < 0 ? l.was : cost(i); const boss = i === C.BOSS; const s = boss ? 19 : 14; const row = boss ? (c > 10 ? 8 : 5) : 3; const rows = max(1, ceil(c / row)); const pop = l && l.t >= 0 ? 1 + sin(min(1, l.t / 420) * PI) * 0.25 : 1; if (armed && can && !boss) { chip(x - 17, y - 16, 34, 32, '#c9502f'); K.pic(BOMB, x, y, 26 * (1 + sin(T / 120) * 0.06)); return; }
    const big = c > (boss ? 16 : 6); const w = big ? 52 : c ? min(row, c) * s * 0.92 + 12 : 46; const h = big ? 25 : rows * s * 0.92 + 8; const cy = max(TOP() + h / 2 + 3, big ? y : y - ((rows - 1) * s * 0.92) / 2); ctx.save(); ctx.translate(x + nod(i), cy); ctx.scale(pop, pop); chip(-w / 2, -h / 2, w, h, c >= v.s.hp ? '#c9502f' : c ? '#8a5a2b' : '#4c9e2b'); if (big) { K.pic(HEART, -12, 0, 18); K.tx(String(c), 11, 1, 17, '#a8321c'); } else if (c) hearts(c, 0, -((rows - 1) * s * 0.92) / 2, s, row); else K.tx('不掉', 0, 1, 14, '#3c7d1f'); ctx.restore();
  }
  // 主角：整张画的姿势（gd.js），做什么动作在 step 里写进 v.do；图没下好时先用零件小人（man.js），再没有就用原来那张站着的
  function man() { const [x, y] = v.pos; const z = zoom(); if (!/climb|mount/.test(v.do.act)) K.shadow(x, y + 1, 20 * z); if (!v.m.draw(K, { look: K.look, wear: v.w, x, y: y + 1, h: 63 * z, face: v.face, now: T, L: 430, bob: 0.6, up: 250, ...v.do })) K.pic(hero(K.look, v.w, 'idle'), x, y + 6.5 * z, 76 * z, { foot: 1, flip: v.face < 0 }); }
  // 塔顶的笼子和关着的伙伴
  function cage() { const y = floorY(3); const x = 318; if (end) { K.pic(save, x - 40, y - abs(sin(T / 160)) * 12, 52, { foot: 1 }); return; } K.cell('run_tiles', 5, 3, 2, x, y - 31, 66); K.pic(save, x, y - 28, 30); ctx.lineCap = 'round'; for (const [c, w] of [['#5a3208', 5], ['#d9b27a', 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; for (const d of [-8, 1, 10]) { ctx.beginPath(); ctx.moveTo(x + d, y - 43); ctx.lineTo(x + d, y - 15); ctx.stroke(); } } }
  // 大王在第 10 层等着：下面几段右上角一直挂着它，现在打它要几颗心
  function kingChip() { const c = C.kingCost(P[2][0].put, v.s); if (!kc || kc.c !== c) kc = { c, t: kc ? 420 : 0 }; const x = W - 56; const y = TOP() + 27; const q = 1 + sin((kc.t / 420) * PI) * 0.22; ctx.save(); ctx.translate(x, y); ctx.scale(q, q); chip(-50, -21, 100, 42, '#8a5a2b', 14); K.pic(mobSrc(king.m || pl.king), -27, -1, 44); K.pic(HEART, 4, 0, 20); K.tx(String(c), 29, 1, 21, '#a8321c'); ctx.restore(); }
  // 打中、爆炸的光（ANIM 那几种）画在怪前面、主角后面，不挡脸；最亮的那格只留 0.1 秒。别的（扬土、盾）照旧在最前面。滑屏时旧的一段不再画一遍
  const ANIM = { crit: 'impact_crit', imp: 'impact', boom: 'explosion' };
  function blaze(back) {
    if (back && lit) return; if (back) lit = true; for (const f of fx) { const nm = ANIM[f.src]; if (!nm !== !back) continue; const q = f.t / f.T; if (nm) K.pic(SP(`battle/fx_${nm}_f${f.t < 45 ? 0 : f.t < 145 ? 1 : q < 0.68 ? 2 : 3}`), f.x, f.y, f.s); else K.pic(f.src, f.x, f.y, f.s * (0.7 + 0.5 * q), { a: 1 - q }); }
  }
  function scene() {
    const { roof, fh } = geo(); const t = TOP(); if (v.part === 2) cover(SP('play/tower_sky'), -6, t - 8, W + 12, roof + 12, 0.25); else cover(SP(`play/tower_bg_${pl.bg}`), -6, t - 8, W + 12, roof + 12, 0); for (let f = 2; f >= 0; f--) cover(SP(`play/tower_bg_${pl.bg}`), 0, floorY(f) - fh + SLAB, W, fh, 0);
    for (let f = 3; f >= 0; f--) { const y = floorY(f); const m = f > 2 && v.part === 2 ? 14 : 0; const h = SLAB + (f > 2 ? 3 : 0); tile(SP('play/tower_stone'), m, y, W - m * 2, h, 40); ctx.fillStyle = 'rgba(255,246,214,.75)'; ctx.fillRect(m, y, W - m * 2, 2); ctx.fillStyle = 'rgba(60,30,8,.55)'; ctx.fillRect(m, y + h - 2, W - m * 2, 2); if (f < 3) K.tx(String(v.part * 3 + f + 1), 11, y - fh + SLAB + 15, 15, '#fff', 'center', { line: 'rgba(60,30,8,.75)', lw: 4 }); }
    for (let f = 0; f < 3; f++) { ladder(slotX(f % 2 ? 2 : 4), floorY(f), floorY(f + 1) - 2); if (v.s.link === f + 1) ladder(slotX(f % 2 ? 4 : 2), floorY(f), floorY(f + 1) - 2); }
    K.glads(); const r = v.s.win ? [] : C.hits(v.s); for (let i = 0; i < 16; i++) if (C.has(v.s, i) && !v.camp) thing(i, r.includes(i)); if (v.part === 2) cage(); blaze(true); man(); if (!v.camp) for (let i = 0; i < 16; i++) if (C.has(v.s, i) && C.isFoe(put(i))) label(i, r.includes(i)); if (v.part < 2 && !(ev && ev.e !== 'envoy')) kingChip();
  }
  // 平台上的奇遇：两块牌子点一块，拿到什么、花几颗心都写在上面
  const mini = (seg, x, y, w, h) => { const rh = h / 4; const ic = { heart: HEART, key: KEY, sword: SWORD, shield: SHIELD, bomb: BOMB, well: FOUNT, door: SP('play/tower_door') }; K.pic(mobSrc(seg.put[C.BOSS].m), x + w / 2 - 12, y + rh / 2 + 1, rh * 1.05); K.pic(HEART, x + w / 2 + 10, y + rh / 2 + 1, 13); K.tx(String(C.cost(seg, C.start(v.camp), C.BOSS)), x + w / 2 + 25, y + rh / 2 + 2, 14, '#a8321c'); for (let f = 0; f < 3; f++) { const cy = y + h - rh * (f + 0.5); ctx.fillStyle = 'rgba(138,90,43,.3)'; ctx.fillRect(x + 7, cy + rh / 2 - 1, w - 14, 1.5); for (let j = 0; j < 5; j++) { const t = seg.put[f * 5 + j]; K.pic(t.m ? mobSrc(t.m) : ic[t.k], x + 15 + (j * (w - 30)) / 4, cy, min(rh * 0.95, 22) * (t.k === 'heart' ? 0.75 : 1)); } } };
  function board() {
    const { e, t } = ev; const E = C.EVS[e]; const y = floorY(3); const [src, w] = NPC[e]; const gate = e === 'gate'; if (src) K.pic(SP(src), 342 + (1 - min(1, t / 380)) * 90, y + 4, w, { foot: 1 }); if (e === 'hurt') K.pic(SP('battle/emo_sweat'), 372, y - 62, 22); say = { t: E.say, ms: 400 };
    const cw = gate ? 134 : 92; const ch = min(112, geo().roof - 24); const cy = y - ch - 12; E.o.forEach((o, j) => {
      const u = min(1, max(0, (t - 200 - j * 120) / 260)); if (!u) return; const x = 100 + j * (cw + 8); const bad = !C.afford(v.camp.hp, o); const mx = x + cw / 2; ctx.save(); ctx.globalAlpha *= u; ctx.translate(0, (1 - u) * 14); K.rr(x, cy, cw, ch, 14); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = bad ? '#c9502f' : '#b98a4e'; ctx.stroke();
      if (gate) mini(P[v.part + 1][o.way], x, cy + 2, cw, ch - 5); else { const top0 = cy + ch * (o.pay ? 0.33 : 0.4); const s = min(48, ch * 0.46); const pair = (a, b) => { K.pic(a, mx - 20, top0, s * 0.72, { a: 0.55 }); K.tx('→', mx, top0, 15, '#8a5a2b'); K.pic(b, mx + 21, top0, s * 0.8); }; let nm = '';
        if (o.sh < 0) { pair(SHIELD, SWORD); nm = '盾换成剑'; } else if (o.sw) { K.pic(SWORD, mx, top0, s); nm = '剑'; } else if (o.sh) { K.pic(SHIELD, mx, top0, s); nm = '盾'; } else if (o.free) { K.pic(AMU, mx, top0, s); nm = '白打一个怪'; } else if (o.bomb) { K.pic(BOMB, mx, top0, s); nm = '樱桃响炮'; } else if (o.keys) { K.pic(KEY, mx, top0, s * 0.85); nm = '一把钥匙'; } else if (o.king) { K.pic(mobSrc(pl.king), mx, top0, s * 1.15); nm = '大王变弱'; } else if (o.weak) { K.pic(mobSrc(pl.gate[1]), mx, top0, s * 1.1); nm = '看门的变弱'; } else if (o.hp) { hearts(min(4, o.hp), mx, top0 - 9, 23, 2); nm = o.hp > 9 ? '心补满' : `${o.hp} 颗心`; }
        if (!nm) K.tx(NO[e] || '不换', mx, cy + ch / 2, 18, '#74553a'); else if (!o.pay) K.tx(nm, mx, cy + ch - 17, 15, '#6b3a12'); else { K.tx('给', mx - o.pay * 7 - 10, cy + ch - 16, 15, '#a8321c'); for (let q = 0; q < o.pay; q++) K.pic(HEART, mx - o.pay * 7 + 12 + q * 15, cy + ch - 16, 16); K.tx(nm, mx, cy + ch - 36, 14, '#6b3a12'); } } ctx.restore(); if (u === 1) K.hit(x, cy, cw, ch, () => choose(j)); });
  }
  // 顶上一条：心、剑、盾、钥匙、护身符
  function bar() {
    const y = K.y0 - 4; tile(SP('ui/topwood'), 0, y, W, BAR, BAR * 1.6); K.rr(10, y + 3, 262, 31, 15); ctx.fillStyle = '#4a2a10'; ctx.fill(); const hp = round(v.hp); for (let j = 0; j < C.CAP; j++) K.pic(HEART, 26 + j * 25.4, y + 19, 23, { a: j < hp ? 1 : 0.18 });
    const l = [[SWORD, v.s.sw, 26], [SHIELD, v.s.sh, 26], [KEY, v.s.keys, 24], [AMU, v.s.free, 25]].filter((x) => x[1]); const gap = min(28, 110 / max(1, l.length)); l.forEach(([src, n, s], j) => { const x = 290 + j * gap; K.pic(src, x, y + 18, s); if (n > 1) K.tx(String(n), x + 10, y + 27, 15, '#fff', 'center', { line: '#3c1e08' }); });
  }
  function foot() {
    const y = K.H - FOOT; tile(SP('ui/topwood'), 0, y, W, FOOT, FOOT * 1.2); const q = nudge ? 1 + sin(T / 120) * 0.04 : 1; K.btn(8, y + 7, 84 * q, 42, '退一步', undo, nudge ? 'yellow' : 'cream', 16); K.btn(W - 92, y + 7, 84, 42, '重来这段', again, 'cream', 15); let x0 = 98; const x1 = W - 98;
    if (v.s.bomb && !ev) { const cx = 119; const cy = y + 28; K.cell('pad_base', armed ? 3 : 0, 2, 2, cx, cy, 48); K.pic(BOMB, cx, cy - 1, 32 * (armed ? 1 + sin(T / 120) * 0.08 : 1)); if (v.s.bomb > 1) K.tx(String(v.s.bomb), cx + 15, cy + 13, 15, '#fff', 'center', { line: '#3c1e08' }); K.hit(97, y + 4, 46, 50, () => { if (!free()) return; K.sfx.tap(); armed = !armed; if (armed) talk('点一个小怪，炸掉它', 5000); }); x0 = 146; }
    if (say) { const t = say.t; const c = t.search(/[，：！]/) + 1; const wd = x1 - x0; const L = c && c < t.length && K.wide(t, 16) > wd ? [t.slice(0, c), t.slice(c)] : [t]; const z = min(16, ...L.map((l) => (16 * wd) / max(1, K.wide(l, 16)))); ctx.globalAlpha = min(1, say.ms / 250); L.forEach((l, j) => K.tx(l, (x0 + x1) / 2, y + 28 + (j - (L.length - 1) / 2) * 20, z, '#fff6dc', 'center', { line: '#3c1e08' })); ctx.globalAlpha = 1; }
  }
  // 滑一屏时旧的一段往下走，新的从上面下来
  const as = (o, fn) => { const now = v; const e = ev; v = o; ev = null; fn(); v = now; ev = e; };
  function draw() {
    lit = false;
    const { a } = geo(); const t = TOP(); if (!v.act && !ev && !end) v.pos = v.s.at < 0 ? cellXY([0, 2]) : v.act ? v.pos : at(v.s.at); const u = slide ? 1 - (1 - min(1, slide / 1000)) ** 3 : 1; const sh = shake > 0.4 ? shake * shakeK() : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(0, t, W, a); ctx.clip(); ctx.save(); ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh + (u - 1) * a); scene();
    if (v.act?.k === 'bomb') { const q = min(1, max(0, (v.act.t - 170) / 250)); const { from: f0, to: g } = v.act; const f = [f0[0] + v.face * 14, f0[1] - 6]; K.pic(BOMB, f[0] + (g[0] - f[0]) * q, f[1] + (g[1] - f[1]) * q - sin(q * PI) * 60, 34, { rot: q * 9 }); } if (v.act?.k === 'mid' && v.act.e === 'meteor' && !v.act.done) { const q = v.act.t / 560; const [x, y] = at(C.BOSS); K.pic(SP('plants/meteor_nut'), x + 150 * (1 - q), y - 30 - 120 * (1 - q), 46, { rot: q * 6 }); } if (v.act?.k === 'mid' && v.act.e === 'pal') { const q = min(1, v.act.t / 560); K.pic(SP('plants/sprout'), v.pos[0] + (1 - q) * 200 + 34, v.pos[1] - abs(sin(q * 12)) * 8, 44, { foot: 1 }); } if (v.act?.k === 'mid' && v.act.e === 'fly' && !v.act.done) { const q = v.act.t / 560; K.pic(HEART, v.pos[0] - 160 * (1 - q), v.pos[1] - 60 - (1 - q) * 70 + sin(q * 9) * 10, 30); }
    if (v.s.rain && !ev) K.pic(SP('plants/rainbow_flower'), 34, t + geo().roof + 4 - abs(sin(T / 400)) * 4, 52, { foot: 1 });
    blaze(false); for (const b of bits) K.pic(b.src, b.x, b.y, b.s, { a: min(1, (700 - b.t) / 260) });
    if (ev) board(); ctx.restore(); if (old) { ctx.save(); ctx.translate(0, u * a); as(old, scene); ctx.restore(); } ctx.restore(); bar(); foot();
  }
  return {
    title: `用心闯塔 ${lv}`, now: () => min(200, top * 20), step, draw, down: pick,
    dbg: { C, P, at, get v() { return v; }, get ev() { return ev; }, get end() { return end; }, get slide() { return slide; }, get time() { return time; }, get say() { return say?.t; }, get armed() { return armed; }, pick, choose, undo, again, seed, setEv(e) { ev = { e, t: 0 }; }, bomb() { armed = true; } },
  };
}
