// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的随机探索（12-25，方案 docs/design/2026-12-25-花园行动地图和随机探索方案.md）
//   空地：地图上 5 块（raid-map.js 的 sites），每局从 8 种里抽 5 种。小地图上先是问号，走近了才知道
//   奇遇：每局从 6 种里抽 2 种，过一阵出现在附近，不理也没事
//   天气：一局一种，出发时报一声
//   规矩：不出题、不弹框、不停下来；给什么动手之前就看得见；没碰上的不提。名字和图在 raid-map.js 的 FINDS
import { W, H, FINDS, ITEMS, rollItems } from './raid-map.js';
import { G, GOLD, clamp } from './raid-ui.js';
import { sfx } from '../../web/sound.js';

const hyp = Math.hypot; const any = (l) => l[Math.floor(Math.random() * l.length)]; const shuf = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const D = '/sprites/adventure/deco/'; const BT = '/sprites/battle/'; const FX = { mound: `${BT}fx_dirt_mound.webp`, water: `${BT}cskin_water_boom.webp`, ball: `${BT}cskin_water_shot.webp`, poof: `${BT}fx_poof.webp`, boom: `${BT}fx_explosion.webp`, ring: `${BT}fx_warn_ring.webp`, glow: '/sprites/lab/fx_suck_glow.webp', pond: '/sprites/raid/pond_v2.webp', duck: `${D}deco_duck.webp`, lily: `${D}deco_lilypad.webp`, crack: '/sprites/lab/lab_egg_crack.webp', rock: `${BT}fx_ult_meteor.webp` };
const PALS = ['pea', 'thunder_bunny', 'moon_rabbit'].map((k) => `/sprites/plants/${k}.webp`);
const F = Object.fromEntries(FINDS.map((f) => [f.k, f])); export const SITES8 = FINDS.filter((f) => f.site).map((f) => f.k); export const MEETS6 = FINDS.filter((f) => !f.site).map((f) => f.k);
export const spotImages = (snow) => [...FINDS.map((f) => f.img), ...Object.values(FX), ...PALS, snow ? '/sprites/raid/sn_tomb_v2.webp' : `${D}deco_tomb.webp`, snow ? '/sprites/raid/sn_dead_v2.webp' : `${D}deco_deadtree.webp`, snow ? '/sprites/raid/sn_lantern_v2.webp' : `${D}deco_lantern.webp`];
// see 我看多远乘几、eye 怪看多远乘几、ear 怪听多远
export const WEATHER = {
  sun: { k: 'sun', name: '晴天', tip: '', see: 1, eye: 1, ear: 330 },
  fog: { k: 'fog', name: '大雾', tip: '看不远，怪也看不远，适合悄悄搜', see: 0.72, eye: 0.62, ear: 330 },
  rain: { k: 'rain', name: '下雨', tip: '脚步声小了，怪更晚发现你', see: 1, eye: 0.76, ear: 220 },
  moon: { k: 'moon', name: '月夜', tip: '萤火虫多，精英怪也多一只', see: 1, eye: 1, ear: 330 },
};
const DROPS = Array.from({ length: 64 }, () => [Math.random(), Math.random()]); // 雨点、雪花从哪落下
export const pickWeather = () => (Math.random() < 0.5 ? 'sun' : any(['fog', 'rain', 'moon']));

// C：对局里的东西（raid-game.js 传进来，会变的都是函数）
export function makeSpots(C) {
  const { ctx, img, ok, tx, map, me, foes, boxes, round, exits, stat, bag, need, snow, low, fx, shots, box1, push, clear, mk, hitFoe, wave, say, text, banner, put, seen, shadow, roll } = C; const T = () => C.clock(); const tomb = snow ? '/sprites/raid/sn_tomb_v2.webp' : `${D}deco_tomb.webp`; const dead = snow ? '/sprites/raid/sn_dead_v2.webp' : `${D}deco_deadtree.webp`; const lamp = snow ? '/sprites/raid/sn_lantern_v2.webp' : `${D}deco_lantern.webp`;
  const dist = (o, x = 0, y = 0) => hyp(o.x + x - me.x, o.y + y - me.y); const add = (kind, x, y, o = {}) => { const b = box1(kind, x, y, roll(kind), o); push(b, 18); boxes.push(b); return b; };
  const pop = (i, x, y, s, ms = 420) => fx.push({ i, x, y, s, at: T(), ms }); const wall = (x, y, r) => round.push({ x, y, r }); const meet = (k) => { if (!stat.found.includes(k)) stat.found.push(k); };

  // ---------- 五块空地 ----------
  const sites = shuf(C.force?.sites || SITES8).slice(0, map.sites.length).map((k, i) => ({ k, x: map.sites[i][0], y: map.sites[i][1], seen: false, done: false }));
  const setup = {
    pond: (s) => { s.pads = [[-86, -12], [4, 36], [88, -20]].map(([x, y]) => ({ x: s.x + x, y: s.y + y, on: true })); s.good = Math.floor(Math.random() * 3); s.duck = { x: s.pads[s.good].x + 4, y: s.pads[s.good].y + 16, d: 1 }; },
    camp: (s) => { wall(s.x, s.y - 14, 28); add('basket', s.x - 100, s.y + 34); add('tool', s.x + 100, s.y + 30); },
    mole: (s) => { s.ends = [[-135, -24], [135, 30]].map(([x, y]) => ({ x: s.x + x, y: s.y + y })); },
    tomb: (s) => { s.stones = [[-84, -34], [0, -62], [84, -34]].map(([x, y]) => ({ x: s.x + x, y: s.y + y })); s.stones.forEach((q) => wall(q.x, q.y - 10, 18)); s.tree = { x: s.x + 138, y: s.y + 16 }; wall(s.tree.x, s.tree.y - 8, 13); },
    cannon: (s) => { s.n = 8; s.at = -1e9; s.d = 1; wall(s.x, s.y - 14, 30); },
    fount: (s) => { wall(s.x, s.y - 26, 54); s.i = 0; },
    stall: (s) => { wall(s.x, s.y - 20, 44); s.i = 0; s.n = 2; s.give = [0, 1, 2, 3].map((q) => any(Object.values(ITEMS).filter((x) => x.q === q + 1)).k); },
    egg: (s) => { wall(s.x, s.y - 14, 30); s.t = 0; s.need = low ? 12000 : 15000; },
  };
  for (const s of sites) setup[s.k](s);
  const water = (o) => sites.some((s) => s.k === 'pond' && ((o.x - s.x) / 150) ** 2 + ((o.y - s.y) / 80) ** 2 < 1);
  const lose = (s) => { for (const z of foes) if (z.st === 'chase') { z.wind = 0; z.lx = s.x; z.ly = s.y; z.blind = 1700; } }; // 钻地道：追着的怪跑到洞口就找不着人了
  const dive = (s, i) => { const to = s.ends[1 - i]; me.tun = { x0: me.x, y0: me.y, x1: to.x, y1: to.y + 22, t: 0, ms: 750 }; me.medT = 0; me.relT = 0; me.hideT = T() + 3600; s.cd = T() + 2200; lose(s.ends[i]); pop(FX.poof, me.x, me.y - 14, 80); sfx.swing(); };
  // 水炮：打最近的一只，落地冲开一圈
  const balls = []; const blast = (s) => {
    if (T() - s.at < 620) return; let to = null; let bd = 440; for (const z of foes) { const d = hyp(z.x - s.x, z.y - s.y); if (!z.dead && d < bd && seen(z)) { bd = d; to = z; } } if (!to) { say('怪走近了再开', '#8fe3ff'); return; }
    s.at = T(); s.n--; s.d = to.x >= s.x ? 1 : -1; balls.push({ x0: s.x + s.d * 34, y0: s.y - 60, x1: to.x, y1: to.y, at: T(), ms: 240 + bd * 0.6 }); sfx.shoot(); if (!s.n) say('水用完了', '#8fe3ff'); };
  const splash = (b) => { pop(FX.water, b.x1, b.y1 - 34, 170, 460); sfx.boom(); for (const z of foes.slice()) { if (z.dead) continue; const d = hyp(z.x - b.x1, z.y - b.y1); if (d < 96) { z.stun = T() + (z.f.boss ? 300 : 900); hitFoe(z, 1.8, { a: Math.atan2(z.y - me.y, z.x - me.x), push: 88, src: 'water', big: true }); } } };
  // 喷泉、小摊拿什么：便宜的在前，工坊还缺的排最后，样枪不动
  const spare = () => bag.filter((i) => !ITEMS[i.k].gun).sort((a, b) => (need[a.k] > 0) - (need[b.k] > 0) || ITEMS[a.k].v - ITEMS[b.k].v); const drop = (it) => bag.splice(bag.indexOf(it), 1);
  const pairs = (s) => [3, 2, 1, 0].map((q) => { const l = spare().filter((i) => ITEMS[i.k].q === q).slice(0, 2); return l.length === 2 ? { l, to: s.give[q] } : null; }).filter(Boolean);
  const wish = (s) => { const l = spare(); if (!l.length) { say('丢 1 件背包里的东西进去，血和护甲就补满', '#8fe3ff', 2600); return; } if (me.hp >= me.max && me.ar >= me.arMax) { say('血和护甲都是满的，等会儿再来', '#8fe3ff', 2400); return; } drop(l[s.i % l.length]); me.hp = me.max; me.ar = me.arMax; s.done = true; pop(FX.water, s.x, s.y - 90, 120, 620); say('许愿成功，血和护甲都满了', G, 2400); sfx.heal(); };
  const deal = (s) => { const p = pairs(s); if (!p.length) { say('要 2 件同样颜色的东西，才能换 1 件更好的', GOLD, 2600); return; } const o = p[s.i % p.length]; const was = bag.slice(); o.l.forEach(drop); if (!put(o.to)) { bag.splice(0, bag.length, ...was); say(`背包放不下「${ITEMS[o.to].n}」，先腾点地方`, '#ffb454', 2600); return; } s.n--; s.i = 0; if (!s.n) s.done = true; say(`换到「${ITEMS[o.to].n}」`, GOLD, 2400); sfx.coin(); };
  // 走近了能做什么：{ t 按钮上的字, go, from 用掉的, to 换到的, more 换一组 }
  const near = () => {
    for (const s of sites) { if (s.done) continue;
      if (s.k === 'mole' && !me.tun && T() > (s.cd || 0)) { const i = s.ends.findIndex((e) => hyp(e.x - me.x, e.y - me.y) < 52); if (i >= 0) return { t: '钻进地道', go: () => dive(s, i) }; }
      if (s.k === 'cannon' && s.n && dist(s) < 80) return { t: `开水炮　还有 ${s.n} 发`, go: () => blast(s) };
      if (s.k === 'fount' && dist(s, 0, -10) < 100) { const l = spare(); const it = l.length ? l[s.i % l.length] : null; return { t: it ? `丢进「${ITEMS[it.k].n}」补满血` : '许愿喷泉', go: () => wish(s), from: it ? [it.k] : null, more: l.length > 1 ? () => { s.i++; sfx.tap(); } : null }; }
      if (s.k === 'stall' && dist(s, 0, -6) < 92) { const p = pairs(s); const o = p.length ? p[s.i % p.length] : null; return { t: o ? `换「${ITEMS[o.to].n}」` : '小摊：2 件换 1 件', go: () => deal(s), from: o ? o.l.map((i) => i.k) : null, to: o?.to, more: p.length > 1 ? () => { s.i++; sfx.tap(); } : null }; } }
    return null; };
  let pal = null;
  const stepSite = (s, dt) => {
    const d = dist(s); if (!s.seen && d < 270) { s.seen = true; meet(s.k); say(`发现：${F[s.k].n}`, GOLD, 2200); sfx.sun(); }
    if (s.k === 'pond') { const u = s.duck; if (!s.swam && d < 210) { s.swam = true; const a = s.pads[s.good]; s.to = { x: s.x + (a.x > s.x ? -46 : 46), y: s.y - 44 }; } if (s.to) { const ex = s.to.x - u.x; const ey = s.to.y - u.y; const e = hyp(ex, ey); if (e > 3) { u.x += (ex / e) * dt * 0.055; u.y += (ey / e) * dt * 0.055; u.d = ex > 0 ? 1 : -1; } }
      for (const [i, p] of s.pads.entries()) if (p.on && hyp(p.x - me.x, (p.y - me.y) * 1.2) < 34) { p.on = false; pop(FX.water, p.x, p.y - 20, i === s.good ? 110 : 64, 420); if (i === s.good) { add('find', p.x, p.y); say('荷叶底下有箱子！', GOLD); sfx.levelup(); } else sfx.pop(); } }
    if (s.k === 'camp' && d < 112 && me.hp > 0 && me.hp < me.max && T() - me.hurtAt > 2500) { const was = Math.floor(me.hp / 10); me.hp = Math.min(me.max, me.hp + dt * 0.008); if (Math.floor(me.hp / 10) > was) text(me.x, me.y - 78, '+10', G, 15); }
    if (s.k === 'tomb') { if (!s.gang && d < 128) { s.gang = [-62, 62].slice(0, low ? 1 : 2).map((x) => { const z = mk(any(map.crew), s.x + x, s.y + 8); push(z, 14); z.st = 'chase'; z.stun = T() + 900; pop(FX.mound, z.x, z.y - 4, 90, 900); foes.push(z); return z; }); sfx.groan(true); } if (s.gang && !s.done && s.gang.every((z) => z.dead)) { s.done = true; pop(FX.poof, s.x, s.y - 16, 100); add('find', s.x, s.y + 6); say('墓碑后面有个箱子', GOLD); sfx.levelup(); } }
    if (s.k === 'egg' && !s.done && d < 100) { if (!s.t) { wave(s, low ? 1 : 2, 330); say('守在旁边，它要孵出来了', GOLD, 2400); } s.t += dt; if (s.t >= s.need) { s.done = true; s.at = T(); pal = { img: any(PALS), x: s.x, y: s.y + 26, d: 1, at: 0, ph: 0 }; pop(FX.poof, s.x, s.y - 30, 150, 520); say('小伙伴孵出来了，它会帮你打', G, 3000); sfx.levelup(); } }
  };
  const stepPal = (dt) => { const d = hyp(me.x - pal.x, me.y - pal.y); if (d > 420) { pal.x = me.x - 30; pal.y = me.y; } else if (d > 58) { const v = Math.min(d - 50, dt * 0.165); pal.x += ((me.x - pal.x) / d) * v; pal.y += ((me.y - pal.y) / d) * v; pal.ph += dt; pal.d = me.x > pal.x ? 1 : -1; push(pal, 10); }
    if (T() < pal.at) return; let to = null; let bd = 250; for (const z of foes) { const q = hyp(z.x - pal.x, z.y - pal.y); if (!z.dead && q < bd && seen(z) && clear(pal.x, pal.y - 6, z.x, z.y - 6)) { bd = q; to = z; } } if (!to) return; pal.at = T() + 900; const a = Math.atan2(to.y - to.f.w * 0.35 - (pal.y - 22), to.x - pal.x); pal.d = Math.cos(a) > 0 ? 1 : -1; pal.hit = T(); shots.push({ x: pal.x, y: pal.y - 22, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, d: 0, dmg: 1.3, mine: true, pal: true, hit: null }); };

  // ---------- 两件奇遇 ----------
  const meets = []; const list6 = shuf(C.force?.meets || MEETS6).slice(0, 2); const plan = list6.map((k, i) => ({ k, at: (i ? 118000 : 46000) + Math.random() * 16000 })); if (C.wx.k === 'moon') plan.push({ k: 'fly', at: 20000, x: 1 }, { k: 'fly', at: 90000, x: 1 }); plan.sort((a, b) => a.at - b.at);
  // 离人 a～b 远、r 这么大一圈都空着的地方
  const freeAt = (a, b, r = 26, from = me) => { for (let i = 0; i < 80; i++) { const q = Math.random() * 6.283; const d = a + Math.random() * (b - a); const o = { x: from.x + Math.cos(q) * d, y: from.y + Math.sin(q) * d }; if (o.x < 150 || o.x > W - 150 || o.y < 210 || o.y > H - 130) continue; const p = { ...o }; push(p, r); if (hyp(p.x - o.x, p.y - o.y) > 1) continue;
    if (map.buildings.some((m) => Math.abs(m.x - o.x) < m.w / 2 + 24 && o.y > m.y - 210 && o.y < m.y + 20) || hyp(map.room[0] - o.x, map.room[1] - o.y) < 150 || sites.some((s) => hyp(s.x - o.x, s.y - o.y) < 235) || meets.some((m) => !m.done && hyp(m.x - o.x, m.y - o.y) < 260) || boxes.some((m) => hyp(m.x - o.x, m.y - o.y) < 70 + r) || exits.some((e) => hyp(e.x - o.x, e.y - o.y) < e.r + 60) || C.busy(o.x, o.y)) continue; return o; } return null; };
  const start = (k, extra = false) => {
    const o = freeAt(k === 'fly' ? 190 : 300, k === 'meteor' ? 430 : k === 'fly' ? 330 : 560, k === 'lamps' ? 96 : 30); if (!o) return false; const m = { k, ...o, at: T(), extra, seen: false, done: false };
    if (k === 'thief') { m.z = mk('thief', o.x, o.y); m.z.thief = m; foes.push(m.z); }
    if (k === 'lamps') { m.l = [[-76, 0], [0, -56], [76, 0], [0, 56]].map(([x, y]) => ({ x: o.x + x, y: o.y + y, on: false })); m.seq = shuf([0, 1, 2, 3]); m.i = 0; m.show = -1; }
    if (k === 'fly') { const to = freeAt(420, 860, 26, o); if (!to) return false; m.to = to; m.ph = Math.random() * 6; }
    if (k === 'meteor') { m.land = T() + 3600; banner('流星掉下来了', '亮圈的地方，石头里有好东西', GOLD); sfx.thunder(); }
    meets.push(m); return true; };
  const FAR = { map: 260, thief: 330, lamps: 240, bunny: 240, meteor: 460, fly: 240 };
  const HI = { map: '前面掉了一张藏宝图', thief: '是背包怪，追上它！', lamps: '看好哪盏先亮，照着顺序走过去', bunny: '小兔迷路了，带它一起走吧', fly: '跟着萤火虫走' };
  const stepMeet = (m, dt) => {
    if (m.done) return; if (m.z && !m.z.dead) { m.x = m.z.x; m.y = m.z.y; } const d = dist(m); if (!m.seen && d < FAR[m.k]) { m.seen = true; m.seenAt = T(); meet(m.k); if (HI[m.k]) say(HI[m.k], '#8fe3ff', 2600); }
    if (m.k === 'map') { if (!m.to) { if (d < 38) { m.to = freeAt(380, 900, 30) || freeAt(200, 1200, 26); if (m.to) { m.t = 0; say('小地图上的红叉就是宝藏', GOLD, 2800); sfx.levelup(); } } return; } if (dist(m.to) < 54) { m.t += dt; if (Math.floor(m.t / 400) !== Math.floor((m.t - dt) / 400)) { pop(FX.poof, m.to.x + (Math.random() - 0.5) * 40, m.to.y - 8, 44, 320); sfx.rep(); } if (m.t >= 2800) { m.done = true; add('find', m.to.x, m.to.y - 4); pop(FX.poof, m.to.x, m.to.y - 20, 120); say('挖到宝箱了！', GOLD); sfx.levelup(); } } }
    if (m.k === 'thief') { if (m.z.dead) { m.done = true; return; } if (m.seen && T() - m.seenAt > 20000) { m.done = true; m.z.dead = true; pop(FX.mound, m.x, m.y - 6, 100, 1100); pop(FX.poof, m.x, m.y - 20, 80); sfx.swing(); } }
    if (m.k === 'lamps') { if (!m.i && !m.stop) { if (d < 230) { const p = T() - (m.from ??= T() + 500); const n = Math.floor(p / 620); m.show = n >= 0 && n < 4 && p % 620 < 520 ? m.seq[n] : -1; if (n !== m.was) { m.was = n; if (n >= 0 && n < 4) sfx.rep(); } if (n > 6) m.from = undefined; } else { m.from = undefined; m.show = -1; } } else m.show = -1; if (m.stop && T() > m.stop) { m.stop = 0; m.from = undefined; }
      if (!m.stop) for (const [i, l] of m.l.entries()) if (!l.on && hyp(l.x - me.x, (l.y - me.y) * 1.15) < 33) { if (m.last === i) continue; m.last = i; if (m.seq[m.i] === i) { l.on = true; m.i++; sfx.sun(); if (m.i === 4) { m.done = true; add('find', m.x, m.y); pop(FX.poof, m.x, m.y - 20, 130); say('四盏全亮了，宝箱出来了', GOLD); sfx.levelup(); } } else { m.i = 0; m.l.forEach((q) => { q.on = false; }); m.stop = T() + 700; sfx.pop(); say('再看一遍，照着亮的顺序走', '#8fe3ff', 2400); } } if (m.last != null && hyp(m.l[m.last].x - me.x, (m.l[m.last].y - me.y) * 1.15) > 40) m.last = null; }
    if (m.k === 'bunny') { if (!m.go) { if (d < 62) { m.go = true; say('小兔跟着你了，一起撤离它会送谢礼', G, 3000); sfx.sun(); } } else if (d > 430) { m.x = me.x + 34; m.y = me.y + 6; } else if (d > 70) { const v = Math.min(d - 62, dt * 0.16); m.x += ((me.x - m.x) / d) * v; m.y += ((me.y - m.y) / d) * v; m.ph = (m.ph || 0) + dt; m.d = me.x > m.x ? 1 : -1; push(m, 10); } }
    if (m.k === 'meteor' && T() >= m.land) { m.done = true; C.quake(9); pop(FX.boom, m.x, m.y - 14, 200, 460); sfx.boom(); add('star', m.x, m.y); foes.filter((z) => !z.f.boss && !z.f.thief && z.st === 'idle' && !z.route && hyp(z.x - m.x, z.y - m.y) < 640).sort((a, b) => hyp(a.x - m.x, a.y - m.y) - hyp(b.x - m.x, b.y - m.y)).slice(0, low ? 1 : 3).forEach((z) => { z.route = [[m.x, m.y]]; z.ri = 0; z.pull = m; }); }
    if (m.k === 'fly') { const e = hyp(m.to.x - m.x, m.to.y - m.y); if (e < 6) { if (d < 130) { m.done = true; add(m.extra ? 'tool' : 'find', m.to.x, m.to.y); pop(FX.poof, m.to.x, m.to.y - 16, 100); say('萤火虫找到了藏着的箱子', GOLD); sfx.levelup(); } } else if (d < 175) { const v = Math.min(e, dt * 0.125); m.d = m.to.x > m.x ? 1 : -1; m.x += ((m.to.x - m.x) / e) * v; m.y += ((m.to.y - m.y) / e) * v; } }
  };
  // 背包怪：往离人远、不撞墙的方向跑
  const flee = (z, dt) => { z.st = 'idle'; const d = hyp(z.x - me.x, z.y - me.y); if (!z.thief.seen || d > 560) { z.go = 0; return; } z.pick = (z.pick || 0) - dt; if (z.pick <= 0) { z.pick = 240; let best = -1e9; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const o = { x: z.x + Math.cos(a) * 110, y: z.y + Math.sin(a) * 110 }; const p = { ...o }; push(p, 16); const v = hyp(o.x - me.x, o.y - me.y) - hyp(p.x - o.x, p.y - o.y) * 3 - (o.x < 190 || o.x > W - 190 ? 90 : 0) - (o.y < 230 || o.y > H - 170 ? 90 : 0) + Math.cos(a - (z.fa || 0)) * 26; if (v > best) { best = v; z.fb = a; } } z.fa = z.fb; } const v = z.f.sp * (dt / 1000) * (1 - 0.55 * (z.cold || 0)); z.x += Math.cos(z.fa) * v; z.y += Math.sin(z.fa) * v; z.dir = Math.cos(z.fa) > 0 ? 1 : -1; push(z, 14); };
  const thiefDown = (z) => { add('sack', z.x, z.y); say('背包怪的包掉下来了', GOLD, 2400); sfx.levelup(); };

  const step = (dt) => {
    if (me.tun) { const t = me.tun; t.t += dt; const p = Math.min(1, t.t / t.ms); me.x = t.x0 + (t.x1 - t.x0) * p; me.y = t.y0 + (t.y1 - t.y0) * p; if (p >= 1) { me.tun = null; push(me, me.r); pop(FX.mound, me.x, me.y - 4, 90, 500); say('甩掉它们了', G); sfx.pop(); } }
    for (const s of sites) stepSite(s, dt); if (pal) stepPal(dt); for (const m of meets) stepMeet(m, dt); for (let i = meets.length - 1; i >= 0; i--) if (meets[i].done && T() - meets[i].at > 6e4) meets.splice(i, 1);
    for (const z of foes) if (z.pull && (z.st !== 'idle' || hyp(z.x - z.pull.x, z.y - z.pull.y) < 80)) { z.route = null; z.hx = z.x; z.hy = z.y; z.pull = null; }
    for (let i = balls.length - 1; i >= 0; i--) if (T() - balls[i].at >= balls[i].ms) splash(balls.splice(i, 1)[0]);
    if (plan.length && C.playT() > plan[0].at) { if (C.quiet() && start(plan[0].k, plan[0].x)) plan.shift(); else plan[0].at = C.playT() + 5000; } };

  // ---------- 画 ----------
  const pic = (src, x, y, w, flip = false, a = 1) => { const i = img(src); if (!ok(i)) return; const h = (w * i.height) / i.width; const al = ctx.globalAlpha; ctx.globalAlpha = al * a; if (flip) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(i, -w / 2, -h, w, h); ctx.restore(); } else ctx.drawImage(i, x - w / 2, y - h, w, h); ctx.globalAlpha = al; };
  const glow = (x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  const circle = (x, y, r) => { const i = img(FX.glow); if (ok(i)) { ctx.globalAlpha = 0.6 + 0.25 * Math.sin(T() / 300); ctx.drawImage(i, x - r, y - r * 0.62, r * 2, r * 1.24); ctx.globalAlpha = 1; } };
  // 贴着地的：水面、光圈、土堆
  const ground = (inV) => {
    for (const s of sites) { if (!inV(s)) continue; if (s.k === 'pond') { const i = img(FX.pond); if (ok(i)) ctx.drawImage(i, s.x - 178, s.y - 102, 356, 206); for (const p of s.pads) if (p.on) pic(FX.lily, p.x, p.y + 26 + Math.sin(T() / 700 + p.x) * 2, 82); }
      if (s.k === 'camp') glow(s.x, s.y - 20, 120 + 5 * Math.sin(T() / 170), '255,170,70', 0.42); if (s.k === 'mole') s.ends.forEach((e) => pic(FX.mound, e.x, e.y + 20, 118)); if (s.k === 'egg' && !s.done) circle(s.x, s.y - 6, 112); }
    for (const m of meets) { if (m.k === 'meteor' && !m.done) { const p = clamp((T() - m.at) / 3600, 0, 1); circle(m.x, m.y - 4, 96 - 26 * p); } if (m.k === 'map' && m.to && !m.done) { circle(m.to.x, m.to.y - 4, 62); pic(FX.mound, m.to.x, m.to.y + 14, 84); } }
  };
  const label = (t, x, y, c = '#eaf5f0') => tx(t, x, y, 12.5, c, 'center', 800, true);
  const sort = (list, inV) => {
    for (const s of sites) { if (!inV(s)) continue; const f = F[s.k]; const cl = dist(s) < 230; const at = (y, fn) => list.push([y, fn]);
      if (s.k === 'pond') { const u = s.duck; at(u.y + 8, () => pic(FX.duck, u.x, u.y + 14 + Math.sin(T() / 400) * 2, 56, u.d < 0)); }
      if (s.k === 'camp') at(s.y, () => { shadow(s.x, s.y - 4, 46, 12); pic(f.img, s.x, s.y + 8, 112); });
      if (s.k === 'mole') { if (cl) s.ends.forEach((e) => hyp(e.x - me.x, e.y - me.y) > 60 && at(e.y + 1, () => label('地道', e.x, e.y - 46))); }
      if (s.k === 'tomb') { s.stones.forEach((q) => at(q.y, () => pic(tomb, q.x, q.y + 6, 70))); at(s.tree.y, () => pic(dead, s.tree.x, s.tree.y + 6, 108)); }
      if (s.k === 'cannon') at(s.y, () => { const k = clamp(1 - (T() - s.at) / 180, 0, 1); shadow(s.x, s.y - 4, 44, 12); pic(f.img, s.x - s.d * k * 8, s.y + 10, 116, s.d < 0, s.n ? 1 : 0.6); if (s.n && cl && dist(s) > 80) label(`水炮 ${s.n}/8`, s.x, s.y - 112, '#a8e6ff'); });
      if (s.k === 'fount') at(s.y, () => { shadow(s.x, s.y - 6, 66, 16); pic(f.img, s.x, s.y + 10, 156, false, s.done ? 0.75 : 1); if (cl && dist(s) > 112) label(s.done ? '许过愿了' : f.n, s.x, s.y - 172, s.done ? '#c8d6d0' : '#a8e6ff'); });
      if (s.k === 'stall') at(s.y, () => { shadow(s.x, s.y - 4, 50, 13); pic(f.img, s.x, s.y + 10, 132, false, s.done ? 0.7 : 1); if (cl && dist(s) > 98) label(s.done ? '收摊了' : `${f.n}：2 件换 1 件`, s.x, s.y - 132, s.done ? '#c8d6d0' : GOLD); });
      if (s.k === 'egg') at(s.y, () => { if (s.done && T() - s.at > 900) return; const w = s.t / s.need; const sh = s.t && !s.done && dist(s) < 100 ? Math.sin(T() / 45) * (1 + w * 3) : 0; shadow(s.x, s.y - 4, 42, 11); pic(s.done ? FX.crack : f.img, s.x + sh, s.y + 10, 112, false, s.done ? clamp(1 - (T() - s.at) / 900, 0, 1) : 1); if (!s.done && cl) { label(s.t ? `守着它 ${Math.floor(s.t / 1000)}/${s.need / 1000} 秒` : `${f.n}：守在旁边会孵出来`, s.x, s.y - 108, GOLD); if (s.t) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(s.x - 42, s.y + 16, 84, 6); ctx.fillStyle = G; ctx.fillRect(s.x - 42, s.y + 16, 84 * w, 6); } } }); }
    for (const m of meets) {
      if (m.k === 'map' && !m.to && inV(m)) list.push([m.y, () => { glow(m.x, m.y - 16, 46, '255,214,90', 0.55); pic(F.map.img, m.x, m.y - 2 - 3 * Math.sin(T() / 300), 50); if (dist(m) < 230) label('藏宝图', m.x, m.y - 62, GOLD); }]);
      if (m.k === 'map' && m.to && !m.done && inV(m.to) && dist(m.to) < 230) list.push([m.to.y, () => { label(m.t ? '正在挖' : '站在这里挖', m.to.x, m.to.y - 40, GOLD); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(m.to.x - 32, m.to.y + 20, 64, 6); ctx.fillStyle = G; ctx.fillRect(m.to.x - 32, m.to.y + 20, 64 * clamp(m.t / 2800, 0, 1), 6); }]);
      if (m.k === 'lamps' && inV(m) && !(m.done && T() - m.at > 5e4)) m.l.forEach((l, i) => list.push([l.y, () => { const on = l.on || m.show === i; if (on) { glow(l.x - 8, l.y - 30, 66, '255,196,70', 0.85); } pic(lamp, l.x, l.y + 4, 60, false, on ? 1 : 0.62); }]));
      if (m.k === 'bunny' && !m.done && inV(m)) list.push([m.y, () => { const hop = m.go && dist(m) > 74 ? Math.abs(Math.sin((m.ph || 0) / 110)) * 9 : 0; shadow(m.x, m.y - 1, 16, 6); pic(F.bunny.img, m.x, m.y + 4 - hop, 56, m.d < 0); if (!m.go && dist(m) < 200) label('迷路的小兔', m.x, m.y - 60, '#ffd9ec'); }]);
      if (m.k === 'meteor' && !m.done) list.push([m.y + 2, () => { const p = clamp(1 - (m.land - T()) / 900, 0, 1); if (p > 0) pic(FX.rock, m.x + (1 - p) * 260, m.y + 14 - (1 - p) * 420, 130); }]);
      if (m.k === 'fly' && !m.done && inV(m)) list.push([m.y + 60, () => { const y = m.y - 46 + Math.sin(T() / 260 + m.ph) * 6; glow(m.x, y, 60, '220,255,110', 0.6); pic(F.fly.img, m.x, y + 16, 48, m.d < 0); }]); }
    if (pal) list.push([pal.y, () => { const r = clamp(1 - (T() - (pal.hit || -1e9)) / 160, 0, 1); shadow(pal.x, pal.y - 1, 17, 6); pic(pal.img, pal.x - pal.d * r * 4, pal.y + 5 - Math.abs(Math.sin(pal.ph / 120)) * 6, 58, pal.d < 0); }]);
  };
  const above = () => { for (const b of balls) { const p = (T() - b.at) / b.ms; const x = b.x0 + (b.x1 - b.x0) * p; const y = b.y0 + (b.y1 - b.y0) * p - Math.sin(p * Math.PI) * 70; const i = img(FX.ball); if (ok(i)) ctx.drawImage(i, x - 20, y - 18, 40, 36); } };
  // 小地图：近的两处没去过的地方，贴边也标出来；去过的画小图
  const mini = (px, py, r, fit) => { // r：[左, 上, 右, 下]
    const un = sites.filter((s) => !s.seen).sort((a, b) => dist(a) - dist(b)); const dot = (X, Y, t, c) => { ctx.beginPath(); ctx.arc(X, Y, 6.5, 0, 6.29); ctx.fillStyle = 'rgba(8,16,16,.9)'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke(); tx(t, X, Y + 0.5, 10.5, c, 'center', 900); };
    for (const s of sites) { let X = px(s.x); let Y = py(s.y); const out = X < r[0] || X > r[2] || Y < r[1] || Y > r[3]; if (s.seen) { if (!out) fit(F[s.k].img, X - 8, Y - 8, 16, 16); continue; } if (out && un.indexOf(s) > 1) continue; X = clamp(X, r[0] + 7, r[2] - 7); Y = clamp(Y, r[1] + 7, r[3] - 7); dot(X, Y, '?', GOLD); }
    for (const m of meets) { if (m.done || m.go) continue; const o = m.to && m.k === 'map' ? m.to : m; const X = clamp(px(o.x), r[0] + 7, r[2] - 7); const Y = clamp(py(o.y), r[1] + 7, r[3] - 7); if (m.k === 'map' && m.to) { ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X - 5, Y - 5); ctx.lineTo(X + 5, Y + 5); ctx.moveTo(X + 5, Y - 5); ctx.lineTo(X - 5, Y + 5); ctx.stroke(); } else if (m.extra && !m.seen) continue; else dot(X, Y, '!', '#8fe3ff'); } };
  // 天气：雨丝、雪花画在屏幕上；雾在视野里算
  const sky = (w, h) => { if (C.wx.k !== 'rain') return; const t = T(); ctx.strokeStyle = 'rgba(200,226,244,.34)'; ctx.fillStyle = 'rgba(245,250,255,.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); for (let i = 0; i < 64; i++) { const [a, b] = DROPS[i]; if (snow) { const y = ((b + t / (5200 + a * 2600)) % 1) * h; const x = (a * w + Math.sin(t / 900 + i) * 14 + w) % w; const r = 1.4 + a * 1.8; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.29); } else { const y = ((b + t / (520 + a * 200)) % 1) * (h + 40) - 20; const x = ((a + t / 9000) % 1) * w; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 17); } } if (snow) ctx.fill(); else ctx.stroke(); };
  const home = () => meets.some((m) => m.k === 'bunny' && m.go); // 撤离时小兔跟着
  return { sites, meets, plan, water, near, step, ground, sort, above, mini, sky, flee, thiefDown, start, freeAt, home, get pal() { return pal; }, balls };
}
