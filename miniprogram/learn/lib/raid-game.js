// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 花园行动（12-22）对局本体：俯视角的搜、打、撤。规则、横屏 HUD 照着孩子喜欢的搜打撤射击游戏做，图和名字都是我们自己的
//   左手摇杆走，右手按住开火（自动瞄准；按住往外拖 = 自己瞄）。
//   12-24 装备台：出发前想拿什么就点什么，答对一题拿走一件，最多 3 题（PREP），一题不答也能出发。
//   局里的学习是「看得见的东西」，不弹题、不停、不罚（scenes）：对讲机报一个词，去开写着它的箱子；岔路口两扇石门，得数对的那扇后面是宝箱。不理它照样玩
//   进图以后保险箱、首领箱用密码卡开；换弹永远不答题（有备用弹匣 1 秒，没有就慢一点）；密匣站在圈里守住就行；闸门直接拉
//   12-22 总方案：三档难度、护甲和子弹分级、机房（门禁卡）、4 种投掷物、每把枪 2 种专属改装、走路步态图（raid-walk.js）
//   12-25：地图放大三成，多一个半路小门；五块随机空地、两件奇遇、天气在 raid-spots.js
//   12-22 第二版：5 把枪、手雷、翻滚、精英怪、随机事件（空投 / 停电 / 首领巡逻 / 临时撤离点）、破译密匣、连对技能（5 题空投、8 题火力覆盖）、保险箱三档
//   画布、手指、画界面的小工具在 raid-ui.js；局外的规则在 raid-base.js；地图和战利品在 raid-map.js；出题在 raid-q.js；大厅和结算在 raid.js
import { W, H, MAPS, BOX, TIERS, QC, QN, ITEMS, rollItems, FOES, layBoxes, layFoes, mapImages, SIGN, DOOR } from './raid-map.js';
import { GUNS, SGUNS, gunOf, baseOf, sheetOf, opImg, progress, redOne } from './raid-base.js';
import { G, LINE, GOLD, RED, DIM, clamp, money } from './raid-ui.js';
import { AR0, GK, SPARE, SPARE_MAX, THROWS } from './raid-eco.js';
import { makeAsk } from './raid-ask.js';
import { FXF, fxFrame } from '../../web/art.js'; import { fx4At } from '../../web/redraw.js';
import { imgBusy } from '../../web/loading.js';
import { makeSpots, spotImages, pickWeather, WEATHER } from './raid-spots.js';
import { typeOf, learnFast, QUICK } from './raid-calc.js';
import { foeSheet, legs, drawFrame, foeFrame, drawBent, bend, drawBall, CYCLE } from './raid-walk.js';
import { sfx, startBgm, stopMusic, shakeK } from '../../web/sound.js';
import { isMini, playVoice } from '../../web/platform.js';

const LW = 4; const LH = 4; const any = (l) => l[Math.floor(Math.random() * l.length)];
const hyp = Math.hypot; const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// op：{ key, mag, sp, meds, ar } 干员；easy：越小越简单（raid-base 的 easeOf）；lost：上次丢的东西；first：第一次玩（出操作提示）
// lv：0 普通 / 1 机密 / 2 绝密；arm / ammo：护甲、子弹几级（0 是免费的）；thr：带哪两种投掷物；tune：开着的专属改装；gold：满级枪口冒金光；card：有几张门禁卡
// fast：练熟的题型（raid-calc 的 learnFast 状态，会在里面接着记）；nameOf：单元编号 → 名字
// gun / mods：带哪把枪、装了哪些配件；perk：特勤处给的加成；sup：这局带的补给；cons：3 张契约；pity：大红保底的几率；mate：兄弟丢的背包
// 12-25：tower 瞭望塔建好了（开局标 2 个好箱子）；need 工坊还缺的材料 { 编号: 几个 }；lure 工坊里正缺的样枪（更容易捡到）
const PERK = { crit: 0.05, nade: 0, hp: 0, meds: 0, bag: [5, 4], safe: [2, 2] };
// 特制枪的子弹和打中图（和对战里同一套元素图，头都朝右）
const ELF = '/sprites/battle/fx_el_'; const ELFX = Object.fromEntries([['fire', 'fire'], ['ice', 'ice'], ['bolt', 'electric']].map(([k, n]) => [k, { shot: `${ELF}${n}_shot.webp`, hit: `${ELF}${n}_hit.webp` }]));
export function runRaid(st, { grade = 3, asker, op = { key: 'assault' }, easy = 1, lost = [], lostRef = null, first = false, map = MAPS.town, gun: gk = 'rifle', mods = [], perk = PERK, sup = [], cons = [], pity = 0, mate = null, lv = 0, arm = 0, ammo = 0, thr = ['nade', 'smoke'], tune = [], gold: goldGun = false, card = 0, fast = {}, scene = {}, tower = false, need = {}, lure = [], nameOf, onEnd, force = null, mode = null }) { // mode：玩法（raid-camp.js 守到天亮、raid-story.js 剧情任务），不传就是只有搜和撤的老玩法（自测、跑局比难度还在用）
  if (mode?.map) map = mode.map(map); let M = null; // force：自测用，指定天气、空地、奇遇
  let gun = gunOf(gk); let alt = false; /* 手里是不是捡来的那把：配件和专属改装只装在自己的枪上 */ const mod = (k) => !alt && mods.includes(k); const [BW, BH] = perk.bag; const [SW, SH] = perk.safe; const { deco: DECO, paths: PATHS } = map; const room = { x: map.room[0], y: map.room[1], open: false }; const BUILDINGS = [...map.buildings, { key: 'room', name: '机房', img: map.room[2], x: room.x, y: room.y, w: 150, hit: [58, 48] }]; const tn = (n) => tune.includes(n); const is = (g, n) => !alt && gun.key === g && tn(n); const snow = map.key === 'snow';
  // 换枪就重算一遍这把枪的数
  let SLUG; let RATE; let RANGE; let SEE; let SPREAD; let CRIT; let MAG; let HERO; let WALK;
  const refit = () => { SLUG = is('shotgun', 2); RATE = gun.rate * (mod('bolt') ? 0.85 : 1); RANGE = gun.range * (mod('barrel') ? 1.2 : 1) * (SLUG ? 1.45 : 1); SEE = Math.max(380, RANGE + 20); SPREAD = (SLUG ? 0.03 : gun.spread * (is('smg', 1) ? 1.7 : 1)) * (mod('grip') ? 0.45 : 1); CRIT = perk.crit + (mod('sight') ? 0.1 : 0); MAG = Math.round(gun.mag * (op.mag ? 1.33 : 1) * (mod('mag') ? 1.25 : 1)); HERO = opImg(op.key, gun.key); WALK = sheetOf(op.key, gun.key); };
  const LUCK = sup.includes('luck') ? 0.18 : 0;
  const { ctx, img, ok, tx, fitTx, box, cut, btn, hit, glyph, fit, cell, keys } = st; const low = grade <= 2; const LIMIT = mode?.limit ? mode.limit / 1000 : low ? 600 : 480; const wx = WEATHER[force?.wx || pickWeather()]; refit();
  let w = st.w; let h = st.h; let Z = 1; let zoom = 1; let ended = false; let clock = 0; let ui = 0; /* 界面的钟：答题时世界停住，它还在走 */ let intro = 2600;
  const pic = (src, x, y, pw, ph) => { const i = img(src); if (ok(i)) ctx.drawImage(i, x, y, pw, ph); };
  const PEA = '/sprites/battle/fx_pea_shot.webp'; const SHOT = '/sprites/battle/fx_re_delta_shot.webp'; const HIT = '/sprites/battle/fx_impact.webp'; const FLASH = '/sprites/battle/fx_muzzle_flash.webp'; const POOF = '/sprites/battle/fx_poof.webp'; const ACORN = '/sprites/battle/fx_acorn.webp'; const RING = '/sprites/battle/fx_warn_ring.webp'; const GRASS = map.floor || '/sprites/ui/page_grass.webp'; const NADE = '/sprites/raid/nade.webp';
  const frm = (u, p) => { const f4 = fx4At(u, p, (q) => ok(img(q))); if (f4) return img(f4); const n = FXF[u.slice(u.lastIndexOf('/') + 1, -5)]; if (!n) return img(u); const all = Array.from({ length: n }, (_, i) => img(u.replace('.webp', `_f${i}.webp`))); const m = all[fxFrame(n, p)]; return ok(m) ? m : img(u); }; // 分几格的特效（art.js 的 FXF）按进度换格
  raidImages(op.key, map, gun.key).forEach(img); mode?.images?.forEach(img); const BOOM = '/sprites/battle/fx_explosion.webp'; const SMOKE = '/sprites/battle/fx_smoke.webp'; const SNOWB = '/sprites/battle/fx_snowball_shot.webp'; const ICE = '/sprites/battle/fx_ice_patch.webp'; const LAKE = '/sprites/raid/sn_lake_v2.webp';

  // ---------- 局面 ----------
  const sp = any(map.spawns); const AR = (arm ? GK[`arm${arm}`].ar : AR0) + (op.ar || 0); const nadeN = 2 + perk.nade + (sup.includes('nade') ? 1 : 0); const medsN = 2 + (op.meds || 0) + perk.meds + (sup.includes('med') ? 2 : 0);
  const me = { x: sp[0], y: sp[1], r: 13, hp: 100 + perk.hp, max: 100 + perk.hp, ar: AR, arMax: AR, face: -Math.PI / 2, dir: 1, mag: MAG, gold: 0, meds: medsN, thr: Object.fromEntries(thr.map((k) => [k, nadeN])), spare: Array.from({ length: SPARE(low) }, () => ({ gold: false })), loose: 0, relT: 0, relMax: 1000, gl: is('rifle', 1) ? 1 : 0, chg: 0, burst: null, heat: 0, hotT: 0, still: 0, sh: 0, ph: 0, air: 0, ult: 0, rollT: 0, rollAt: -1e9, vx: 0, vy: 0, shotAt: -1e9, hurtAt: -1e9, medT: 0, moving: false };
  const bag = []; const safe = []; // { k, x, y, w, h }
  const HPK = easy > 1 ? 1 + (easy - 1) * 0.7 : 1; const crewN = easy > 1.25 ? 1 : 0;
  const exits = map.exits.map((e) => ({ ...e })); if (map.mids.length) { const [x, y] = any(map.mids); exits.push({ key: 'mid', name: '半路小门', img: '/sprites/hall1/flag.webp', x, y, w: 62, r: 66, open: true }); }
  const foes = (mode?.foes ? mode.foes(layFoes(map), map, easy) : layFoes(map).filter(([k, x, y], i) => FOES[k].boss || (!(easy < 0.9 && i % 4 === 3) && hyp(x - sp[0], y - sp[1]) > 250))).map(([k, x, y]) => mk(k, x, y));
  if (easy > 1.1 && !mode) for (let i = 0; i < Math.round((easy - 1) * 9); i++) { const [x, y] = any(map.route); foes.push(mk(any(map.crew), x + (Math.random() - 0.5) * 260, y + (Math.random() - 0.5) * 200)); }
  { const g = exits.find((e) => e.key === 'mid'); if (g) for (let i = 0; i < (low || snow || mode ? 2 : 4); i++) { const a = 0.6 + i * 1.57; foes.push(mk(i === 1 ? map.guard : any(map.crew), g.x + Math.cos(a) * 95, g.y + Math.sin(a) * 80)); } } // 半路小门近，有怪守着
  const box1 = (kind, x, y, items, o = {}) => ({ kind, x, y, items: items.map((k) => ({ k })), seen: 0, t: 0, open: false, locked: !!BOX[kind].lock, cap: 2, ...o });
  const boxes = (mode?.boxes ? mode.boxes(map) : layBoxes(map)).map((b) => box1(b.kind, b.x, b.y, rollItems(b.kind, LUCK, lv), { place: b.place }));
  // 精英怪：铁甲（血厚）、狂暴（跑得快）、分裂（倒下变两只小的）
  const ELITE = { iron: { name: '铁甲', hp: 2.3, sp: 1, c: '#9fd0ff' }, rage: { name: '狂暴', hp: 1.5, sp: 1.35, c: '#ff8a5e' }, split: { name: '分裂', hp: 1.6, sp: 1, c: '#c9a2ff' } };
  const elite = (z, k) => { const e = ELITE[k]; z.el = k; z.f = { ...z.f, name: `${e.name}${z.f.name}`, sp: z.f.sp * e.sp, w: z.f.w * 1.22, dmg: z.f.dmg * 1.15 }; z.hp = z.max = z.max * e.hp; return z; };
  foes.filter((z) => !z.f.boss && !z.f.fly && z.y < 1950).sort(() => Math.random() - 0.5).slice(0, (low ? 1 : 3) + (wx.k === 'moon' ? 1 : 0)).forEach((z) => elite(z, any(Object.keys(ELITE))));
  if (lost.length) boxes.push(box1('lost', sp[0] + (sp[0] < W / 2 ? 90 : -90), sp[1] - 60, lost.filter((k) => ITEMS[k]).slice(0, 5)));
  if (mate) { const [x, y] = any(map.drops); boxes.push(box1('mate', x + 30, y + 20, mate.items)); }
  // 瞭望塔：离出生点最近的 2 个好箱子，开局就标在小地图上
  const marks = tower ? boxes.filter((b) => b.kind === 'safe' || b.kind === 'tool').sort((a, b) => (a.kind === 'safe' ? 0 : 500) + hyp(a.x - sp[0], a.y - sp[1]) - (b.kind === 'safe' ? 0 : 500) - hyp(b.x - sp[0], b.y - sp[1])).slice(0, 2) : [];
  // 花园密匣：站在圈里分几次破译，中间要守住（vault.n 破译到第几步）
  const vp = any(map.vaults); const vault = { x: vp[0], y: vp[1], n: 0, need: low ? 3 : 5, on: false, done: false, cool: 0, wave: 0 };
  let exitT = 0; let exitAt = null;
  const shots = []; const smokes = []; const dust = []; const falls = []; const fx = []; const texts = []; const feed = []; const hints = [];
  const stat = { kills: 0, correct: 0, total: 0, streak: 0, best: 0, ru: {}, wrong: [], rightIds: [], words: [], pr: {}, lever: false, boxes: 0, places: [], air: 0, elite: 0, nade: 0, boss: 0, crack: 0, hard: 0, red: false, exit: null, back: null, help: null, retry: 0, qt: {}, skip: [], fastNew: [], bench: 0, sc: {}, found: [], press: 0, urgent: 0, card: 0 }; const nades = []; const bombs = []; let ban = null; let darkT = 0; let pityLeft = pity; let cut2 = -1e9; const banner = (t, s = '', c = G) => { ban = { t, s, c, at: ui }; };
  const live = () => ({ ...stat, q3: [...bag, ...safe].some((i) => ITEMS[i.k].q >= 3) ? 1 : 0, worth: value(bag) + value(safe) });
  let panel = null; let cam = { x: me.x, y: me.y }; let shake = 0; let noise = 0; let sel = null; let note = null; let bagN = 0;
  // ---------- 地上能捡的（12-25）：枪走近了点「换枪」，护甲 / 子弹 / 投掷物走过去就用上 ----------
  //   一局先挑好会出哪几把（两把普通的、一把特制的），图先下好；至少掉一把：打开第 2 个箱子还没见过就掉
  const loots = []; const arcs = []; const slots = [{ g: gun }, null]; let cur = 0; let gunN = 0; let opened = 0;
  const spKey = lure.length && Math.random() < 0.75 ? any(lure) : any(SGUNS.filter((g) => g.key !== gk)).key;
  const others = [...GUNS.filter((g) => g.key !== baseOf(gk)).sort(() => Math.random() - 0.5).slice(0, 2), SGUNS.find((g) => g.key === spKey)].map((g) => ({ key: g.key, img: g.img, sp: g.sp, out: false })); const SP = others[2];
  for (const g of others) [g.img, opImg(op.key, g.key), sheetOf(op.key, g.key)].forEach((s) => s && img(s)); for (const e of [...new Set([SP.key, gun.sp])].filter(Boolean)) Object.values(ELFX[e]).forEach(img);
  const dropGun = (x, y, sure = false) => { const l = others.filter((g) => !g.out); if (!l.length) return null; const g = !SP.out && (sure || Math.random() < (lure.length ? 0.45 : 0.3)) ? SP : l.find((q) => q !== SP) || l[0]; g.out = true; gunN++; const o = { t: 'gun', g: gunOf(g.key), x, y, r: 16, at: clock }; push(o, 16); loots.push(o); sfx.sun(); return o; };
  const dropBit = (x, y) => { const o = { t: any(['ar', 'thr', ammo < 2 ? 'ammo' : 'ar']), x, y, at: clock }; push(o, 14); loots.push(o); };
  const nearGun = () => { let best = null; let bd = 58; for (const o of loots) if (o.t === 'gun') { const d = hyp(o.x - me.x, o.y - me.y); if (d < bd) { bd = d; best = o; } } return best; };
  const sample = (g) => (g?.sp ? `g_${g.sp}` : null); const holds = (k) => bag.some((i) => i.k === k) || safe.some((i) => i.k === k);
  const equip = (i) => { if (i === cur || !slots[i]) return; Object.assign(slots[cur], { mag: me.mag, gold: me.gold, spare: me.spare, loose: me.loose, gl: me.gl }); cur = i; const s = slots[i]; gun = s.g; alt = i === 1; refit(); Object.assign(me, { mag: s.mag, gold: s.gold, spare: s.spare, loose: s.loose, gl: s.gl, relT: 0, chg: 0, burst: null, heat: 0, hotT: 0 }); sfx.confirm(); };
  const swapGun = () => { if (panel || me.medT || !slots[1]) return; equip(1 - cur); };
  // 把捡来的那把放回地上（样枪也从背包里拿出来）；自己的枪丢不掉
  const layGun = (x = me.x + 26, y = me.y + 10) => { const s = slots[1]; if (!s) return; if (cur === 1) equip(0); slots[1] = null; const k = sample(s.g); for (const l of [bag, safe]) { const i = l.findIndex((q) => q.k === k); if (i >= 0) l.splice(i, 1); } const o = { t: 'gun', g: s.g, had: s, x, y, at: clock }; push(o, 16); loots.push(o); };
  const pickGun = (o) => {
    if (panel || !o) return; loots.splice(loots.indexOf(o), 1); layGun(o.x, o.y); const { g } = o; const m = Math.round(g.mag * (op.mag ? 1.33 : 1)); slots[1] = o.had || { g, mag: m, gold: 0, spare: Array.from({ length: SPARE(low) - 1 }, () => ({ gold: false })), loose: 0, gl: 0 }; equip(1); stat.guns = (stat.guns || 0) + 1; stow(true); };
  // 特制枪要带出去：样枪放进背包（2×2）。放不下就先拿着打，腾出地方会自己放进去
  const stow = (tell = false) => { const g = slots[1]?.g; const k = sample(g); if (!k) { if (tell) say(`换上${g.name}，这一局能用`, G, 2400); return; } if (holds(k)) return; if (put(k)) { say(`${g.name}！样枪放进背包，带出去才算`, GOLD, 3000); sfx.levelup(); } else if (tell) say(`${g.name}！背包没地方放样枪，腾出 2×2 才带得走`, '#ffb454', 3200); };
  const stepLoots = (dt) => { for (const z of foes) if (z.cold > 0) z.cold = Math.max(0, z.cold - dt / 3600); for (let i = loots.length - 1; i >= 0; i--) { const o = loots[i]; if (o.t === 'gun' || hyp(o.x - me.x, o.y - me.y) > 34 || clock - o.at < 350) continue; loots.splice(i, 1); sfx.confirm();
    if (o.t === 'ar') { me.arMax = Math.min(150, me.arMax + 12); me.ar = me.arMax; say('护甲补满，还厚了一点', G); } else if (o.t === 'ammo') { ammo = Math.min(2, ammo + 1); say(`换上${ammo === 2 ? '紫' : '蓝'}色子弹，打护甲更疼`, G); } else { me.thr[thr[0]]++; say(`${THROWS.find((q) => q.key === thr[0]).name} +1`, G); } } };
  // 特制枪打中：火会一直烧、冰会变慢再冻住、电会跳到旁边两只
  const elHit = (z, s, dmg) => {
    fx.push({ i: ELFX[s.el].hit, x: z.x, y: z.y - z.f.w * 0.42, s: 44, at: clock, ms: 230 });
    if (s.el === 'fire') { z.burn = clock + (wx.k === 'rain' ? 1600 : 2600); z.fl = true; }
    else if (s.el === 'ice') { if (z.frz > clock || clock < (z.frzAt || -1e9) + 3200) return; z.cold = Math.min(1, (z.cold || 0) + 0.13); if (z.cold >= 1) { z.cold = 0.5; z.frzAt = clock; z.frz = clock + (z.f.boss ? 700 : 1700); z.wind = 0; sfx.freeze(); } }
    else { const near = foes.filter((o) => o !== z && !o.dead).map((o) => [hyp(o.x - z.x, o.y - z.y), o]).filter(([d]) => d < 150).sort((a, b) => a[0] - b[0]).slice(0, 2); let from = z; for (const [, o] of near) { arcs.push({ a: from, b: o, at: clock, sd: Math.random() * 99 }); hitFoe(o, dmg * (wx.k === 'rain' ? 0.4 : 0.25), { shot: true, el: 'bolt', a: Math.atan2(o.y - from.y, o.x - from.x) }); from = o; } }
  };
  const HARD = (low ? 0.65 : grade === 3 ? 0.6 : 0.7) * easy;
  function mk(k, x, y) { const f = FOES[k]; return { k, f, x, y, hx: x, hy: y, hp: f.hp * HPK, max: f.hp * HPK, st: 'idle', dir: 1, va: 0, atk: 0, atkAt: 0, wob: Math.random() * 6, tx: x, ty: y, idleT: Math.random() * 3000, hurtAt: -1e9, stuck: 0, side: 1, dodge: 0, ph: Math.random(), go: 0, stun: 0, frz: 0, mark: 0, burn: 0, pl: f.boss ? lv : lv === 1 ? (Math.random() < 0.45 ? 1 : 0) : lv === 2 ? (Math.random() < 0.42 ? 2 : Math.random() < 0.5 ? 1 : 0) : 0 }; }
  const solid = [...BUILDINGS.map((b) => ({ x0: b.x - b.hit[0], x1: b.x + b.hit[0], y0: b.y - b.hit[1], y1: b.y - 6 }))];
  const round = DECO.filter((d) => d.r).map((d) => ({ x: d.x, y: d.y - d.r * 0.6, r: d.r }));
  const push = (o, r) => { // 圆推出方块、圆
    for (const s of solid) { const nx = clamp(o.x, s.x0, s.x1); const ny = clamp(o.y, s.y0, s.y1); const dx = o.x - nx; const dy = o.y - ny; const d = hyp(dx, dy); if (d >= r) continue;
      if (d > 0.01) { o.x = nx + (dx / d) * r; o.y = ny + (dy / d) * r; } else { const m = [o.x - s.x0, s.x1 - o.x, o.y - s.y0, s.y1 - o.y]; const i = m.indexOf(Math.min(...m)); if (i === 0) o.x = s.x0 - r; else if (i === 1) o.x = s.x1 + r; else if (i === 2) o.y = s.y0 - r; else o.y = s.y1 + r; } }
    for (const c of round) { const dx = o.x - c.x; const dy = o.y - c.y; const d = hyp(dx, dy) || 0.01; if (d < c.r + r) { o.x = c.x + (dx / d) * (c.r + r); o.y = c.y + (dy / d) * (c.r + r); } }
    o.x = clamp(o.x, 62, W - 62); o.y = clamp(o.y, 104, H - 52);
  };
  // 两点之间有没有建筑挡着
  const clear = (ax, ay, bx, by) => { for (const s of solid) { let t0 = 0; let t1 = 1; const dx = bx - ax; const dy = by - ay; let hit = true; for (const [p, d, a, b] of [[ax, dx, s.x0, s.x1], [ay, dy, s.y0, s.y1]]) { if (Math.abs(d) < 1e-6) { if (p < a || p > b) { hit = false; break; } } else { let u = (a - p) / d; let v = (b - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { hit = false; break; } } } if (hit) return false; } return true; };
  const value = (l) => l.reduce((a, i) => a + ITEMS[i.k].v, 0);
  const say = (t, c = '#fff', ms = 1800) => { note = { t, c, until: ui + ms }; };
  const text = (x, y, t, c = '#fff', s = 13) => { texts.push({ x, y, t, c, s, at: clock }); if (texts.length > 14) texts.shift(); };

  // ---------- 随机探索：五块空地、两件奇遇、天气 ----------
  const makeWild = () => makeSpots({ force, wx, clock: () => clock, playT: () => playT, ctx, img, ok, tx, map, me, foes, boxes, round, exits, stat, bag, need, snow, low, fx, shots, box1, push, clear, mk, hitFoe, wave, say, text, banner, put, seen, shadow, roll: (k) => rollItems(k, LUCK, lv), quake: (n) => { shake = Math.max(shake, n); noise = 1; },
    busy: (x, y) => hyp(vault.x - x, vault.y - y) < 150 || scenes.some((c) => !c.done && hyp(c.x - x, c.y - y) < 230), quiet: () => !panel && !exitAt && !(vault.on && !vault.done) && !chased() && calm() && playT < (LIMIT - 60) * 1000 });
  const calm = () => !M?.calm || M.calm(); // 天黑、说话的时候不放奇遇和点名箱子
  const hidden = (z) => me.hideT > clock || fog(me) || fog(z);
  const modeKit = () => ({ st, ctx, img, ok, tx, fitTx, fit, hit, shadow, clock: () => clock, view: () => ({ Z, ox: view.ox, oy: view.oy }), letGo: () => T.clear(), playT: () => playT, me, foes, boxes, box1, exits, map, solid, round, fx, shots, arcs, stat, bag, push, clear, hitFoe, hurt, boom, wave, mk, say, banner, text, apart, hidden, ask, finish, low, easy, lv, snow, luck: LUCK, grade, scene, put, seen, chased, dropGun, op, thr, panel: () => panel, setPanel: (v) => { panel = v; T.clear(); }, giveMags, wild: () => wild, fell: null });

  // ---------- 背包格子 ----------
  const spot = (list, gw, gh, k) => { const it = ITEMS[k]; for (const [iw, ih] of it.w === it.h ? [[it.w, it.h]] : [[it.w, it.h], [it.h, it.w]]) for (let y = 0; y + ih <= gh; y++) for (let x = 0; x + iw <= gw; x++) if (!list.some((o) => x < o.x + o.w && x + iw > o.x && y < o.y + o.h && y + ih > o.y)) return { k, x, y, w: iw, h: ih }; return null; };
  const put = (k) => { const s = spot(bag, BW, BH, k); if (!s) return false; s.n = ++bagN; bag.push(s); return true; };
  // 箱子里的东西先排好格子：大件先占位，再按原来的顺序（越稀有越晚）翻出来
  const lay = (b) => { const got = b.items.filter((i) => i.w); for (const it of b.items.filter((i) => !i.w).sort((x, y) => ITEMS[y.k].w * ITEMS[y.k].h - ITEMS[x.k].w * ITEMS[x.k].h)) { let p = spot(got, LW, LH, it.k); if (!p) for (let c = 0; c < LW * LH && !p; c++) { const x = c % LW; const y = Math.floor(c / LW); if (!got.some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) p = { x, y, w: 1, h: 1 }; } Object.assign(it, p || { x: 0, y: 0, w: 1, h: 1 }); got.push(it); } };
  const take = (b, i, quiet = false) => { const it = b.items[i]; if (!it || i >= b.seen) return false; if (!put(it.k)) { if (!quiet) { say('背包满了，点背包里的东西丢掉一件', '#ffb454'); sfx.wrong(); } return false; } b.items.splice(i, 1); b.seen--; if (!quiet) sfx.coin(); return true; };
  const toSafe = (it) => { const s = spot(safe, SW, SH, it.k); if (!s) { say('安全箱放不下', '#ffb454'); sfx.wrong(); return; } bag.splice(bag.indexOf(it), 1); safe.push(s); sel = null; sfx.confirm(); };
  const fromSafe = (it) => { if (!put(it.k)) { say('背包满了', '#ffb454'); return; } safe.splice(safe.indexOf(it), 1); sfx.tap(); };
  const drop = (it) => { if (ITEMS[it.k].gun) { sel = null; sfx.tap(); if (sample(slots[1]?.g) === it.k) layGun(); else { bag.splice(bag.indexOf(it), 1); loots.push({ t: 'gun', g: gunOf(ITEMS[it.k].gun), x: me.x + 26, y: me.y + 10, at: clock }); } return; } bag.splice(bag.indexOf(it), 1); sel = null; const near = boxes.find((b) => b.kind === 'body' && hyp(b.x - me.x, b.y - me.y) < 40 && b.items.length < 6); if (near) { near.items.unshift({ k: it.k }); near.seen++; lay(near); } else boxes.push({ kind: 'body', x: me.x + 20, y: me.y + 6, items: [{ k: it.k }], seen: 1, t: 0, open: true, locked: false }); sfx.tap(); };

  // ---------- 答题 ----------
  const Q = makeAsk(st, { grade }); const held = {}; let swaps = 3; let fresh = null; // held：点了「先走」的题留着，回来还是这一道
  // 判出对错时记一笔（第一次就对才算答对、涨连对；改对的照样装满、开锁，连对不断也不涨）
  const count = ({ ok: right, first: one, picked, ms, q }, by = asker) => {
    stat.total++; const ru = (stat.ru[q.item.unit] ||= [0, 0]); ru[1]++; if (q.item.k != null) { const z = (stat.pr[q.item.k] ||= [0, 0]); z[1]++; if (right && one) z[0]++; } // 试卷专练：第几道错题
    stat.words.push(eng(q) ? { en: q.en, zh: q.zh, ok: right } : { en: q.title, zh: q.a, subj: q.subj, ok: right });
    if (!q.scene) { const [tk, name] = typeOf(q, nameOf); const c = !right ? 'x' : one && ms <= QUICK(low) ? 'f' : 's'; stat.qt[tk] = (stat.qt[tk] || '') + c; const was = fast[tk]?.on; fast[tk] = learnFast(fast[tk], c); if (fast[tk].on && !was) { stat.fastNew.push(name); fresh = name; } }
    if (right && one) { stat.correct++; stat.streak++; stat.best = Math.max(stat.best, stat.streak); ru[0]++; const c5 = stat.streak % 5; if (c5 === 3) { me.air++; banner('空投就绪', `${stat.streak} 连对，点右边的降落伞`, GOLD); } else if (c5 === 0) { me.ult++; banner('火力覆盖就绪', `${stat.streak} 连对，点右边的闪电`, '#ff9a5e'); } if (q.rec.id) stat.rightIds.push(q.rec.id); }
    else if (right) stat.retry++; else { stat.streak = 0; stat.wrong.push({ ...q.rec, pick: String(picked ?? '').slice(0, 60) }); by.miss?.(q); }
  };
  const ask = (kind, done, lab = null, o = {}) => {
    T.clear(); const nm = { mag: '压弹', urgent: '应急换弹', lock: '输入密码', hard: '输入密码', lost: '认领背包', lever: '拉开闸门' }[kind]; const q = held[kind] || asker.next(kind); held[kind] = null;
    panel = Q.open({ kind, q, lab: { t: nm, s: '答对就打开', c: G, ...lab }, streak: () => stat.streak, gold: () => stat.streak >= 3, left: () => swaps, swap: kind === 'urgent' ? null : (old) => { swaps--; stat.skip.push({ ...old.rec, unit: old.item?.unit || old.rec.unit }); return asker.next(kind); }, shut: () => { panel = null; }, ...o,
      count: (i) => { count(i); o.count?.(i); }, quit: () => { held[kind] = panel?.q || p0.q; o.quit?.(); }, done: (right, i) => { if (fresh) { banner(`${fresh}`, '练成秒答了，应急换弹会考它', GOLD); fresh = null; } done(right, i); } }); const p0 = panel;
  };
  // ---------- 出发前：装备台（想拿哪件点哪件，答对就拿走） ----------
  const PREP = 3; const prep = { on: true, i: 0, ok: 0 }; let pass = 1; // pass：密码卡，每局先送 1 张
  const DESK = [
    { k: 'card', name: '密码卡', get: '+2 张', tip: '开保险箱、首领箱', img: '/sprites/raid/eq_keycard.webp', kind: 'lock', fn: (i) => { pass += i.big ? 3 : 2; } },
    { k: 'mag', name: '弹匣', get: '+2 个', tip: '其中 1 个是金色的', img: '/sprites/raid/mod_mag.webp', kind: 'mag', fn: () => { giveMags(1, true); giveMags(1, false); } },
    { k: 'arm', name: '护甲片', get: '+25', tip: '护甲更厚，更耐打', img: '/sprites/raid/eq_armor_blue.webp', kind: 'mag', fn: () => { me.arMax += 25; me.ar = me.arMax; } },
    { k: 'nade', name: '补给', get: '各 +1', tip: '投掷物和医疗包', img: '/sprites/raid/nade.webp', kind: 'mag', fn: () => { thr.forEach((k) => me.thr[k]++); me.meds++; } },
  ]; const taken = {};
  const depart = () => { prep.on = false; panel = null; T.clear(); intro = 2600; sfx.confirm(); };
  const desk = () => { panel = { t: 'desk', at: ui }; };
  const pickDesk = (d) => {
    if (!prep.on || prep.i >= PREP || panel?.t !== 'desk') return; sfx.tap();
    ask(lost.length && !prep.i ? 'lost' : d.kind, desk, { t: `${d.name} ${d.get}`, s: '答对就拿走' }, { mag: d.k === 'mag' ? MAG : 0, away: '先不拿', quit: desk, gain: () => `${d.name} ${d.get}`,
      count: (i) => { prep.i++; stat.bench = prep.i; if (!i.ok) return; prep.ok++; taken[d.k] = (taken[d.k] || 0) + 1; d.fn(i); } });
  };
  const usePass = (n) => { if (pass < n) { say(pass ? `要 ${n} 张密码卡，还有 ${pass} 张` : '没有密码卡了：出发前在装备台能拿', '#ffb454', 2600); sfx.wrong(); return false; } pass -= n; stat.pass = (stat.pass || 0) + n; sfx.confirm(); return true; };
  const eng = (q) => !q.subj; // 数学、语文的题带 subj；英语没有
  const answer = (right, picked) => Q.answer(panel, right, picked); const tile = (i) => Q.tile(panel, i); const typeKey = (k) => Q.type(panel, k); // 自动测试用
  // ---------- 弹匣 ----------
  const loadMag = (g = false) => { me.mag = MAG; me.gold = g ? MAG : 0; if (is('rifle', 1)) me.gl = 1; };
  const addLoose = (n) => { me.loose += n; while (me.loose >= MAG && me.spare.length < SPARE_MAX) { me.loose -= MAG; me.spare.push({ gold: false }); } me.loose = Math.min(MAG, me.loose); if (!me.mag && !me.spare.length) { me.mag = Math.min(MAG, me.loose); me.loose -= me.mag; } };
  const giveMags = (n, g) => { for (let i = 0; i < n; i++) { if (me.mag <= 0) loadMag(g); else if (me.spare.length < SPARE_MAX) { if (g) me.spare.unshift({ gold: true }); else me.spare.push({ gold: false }); } else if (me.mag < MAG || g) loadMag(g); } };
  const fog = (o) => smokes.some((c) => hyp(c.x - o.x, c.y - o.y) < c.r); // 躲在烟里
  const chased = () => !fog(me) && foes.some((z) => !z.dead && z.st === 'chase' && !(z.stun > clock) && !(z.frz > clock) && hyp(z.x - me.x, z.y - me.y) < 420);
  // 换弹：有备用弹匣 1 秒，没有就从子弹袋里慢慢装（2.2 秒），永远不用答题
  const reload = () => { if (ended || panel || me.medT || me.relT || me.rollT > 0 || me.tun) return; if (me.mag >= MAG) { say('弹匣是满的'); return; } me.relMax = me.spare.length ? 1000 : 2200; me.relT = me.relMax; me.chg = 0; me.burst = null; sfx.tap(); };
  const swapMag = () => { const left = me.gold > 0 ? 0 : me.mag; const m = me.spare.shift(); if (m) { loadMag(m.gold); if (left) addLoose(left); if (m.gold) say('金色弹匣，伤害翻倍', GOLD); } else loadMag(); sfx.confirm(); };
  const useMed = () => { if (me.medT || panel || me.relT || me.tun) return; if (!me.meds) { say('没有医疗包了', '#ffb454'); return; } if (me.hp >= me.max) { say('血是满的'); return; } me.medT = 2200; sfx.tap(); };

  // ---------- 互动 ----------
  const nearBox = () => { let best = null; let bd = 62; for (const b of boxes) { if ((b.open && b.seen >= b.items.length && !b.items.length) || clock < (b.land || 0)) continue; const d = hyp(b.x - me.x, b.y - me.y); if (d < bd) { bd = d; best = b; } } return best; };
  const nearLever = () => exits.find((e) => e.lever && !e.open && hyp(e.x - me.x, e.y - me.y) < e.r + 14);
  const nearRoom = () => !room.open && hyp(room.x - me.x, room.y + 8 - me.y) < 78;
  const openRoom = () => { if (!card) { say('要 1 张门禁卡：课堂里过关一组就有', '#ffb454', 2600); sfx.wrong(); return; } room.open = true; stat.card = 1; noise = 1; for (const dx of [-62, 0, 62]) { const b = box1('card', room.x + dx, room.y + 44, rollItems('card', LUCK, lv)); boxes.push(b); } banner('机房打开了', '里面有 3 个好箱子', GOLD); sfx.levelup(); };
  const nearVault = () => !vault.done && hyp(vault.x - me.x, vault.y - me.y) < 78;
  const openBox = (b) => {
    if (!b.open) { // 头一回打开：停电时每箱多一件；大红保底放进第一个打开的保险箱
      if (!['lost', 'body', 'elite', 'mate', 'aid'].includes(b.kind)) { stat.boxes++; if (b.place && !stat.places.includes(b.place)) stat.places.push(b.place); if (b.kind === 'air') stat.air = 1; opened++; if ((!gunN && opened >= 2) || (['safe', 'red', 'vault', 'card', 'air'].includes(b.kind) && Math.random() < 0.3)) { const o = dropGun(b.x + (me.x > b.x ? 34 : -34), b.y + 22); if (o) say(`箱子里有一把${o.g.name}，放在旁边了`, o.g.sp ? GOLD : G, 2600); } }
      if (b.scn && !b.scn.done && settleScene(b.scn, b.opt)) b.items.push({ k: any(rollItems('short', LUCK, lv)) });
      if (darkT > 0 && ['wood', 'tool', 'safe'].includes(b.kind)) b.items.push({ k: any(rollItems('tool', 0.3, lv)) });
      if (pityLeft && ['safe', 'red', 'vault'].includes(b.kind)) { if (Math.random() < pityLeft) b.items.push({ k: redOne() }); pityLeft = 0; }
      if (b.kind === 'lost') stat.back = lostRef;
    }
    if (!b.open && !b.hit1) { b.hit1 = true; M?.box?.(b); } lay(b); if (b.kind === 'lost' && !b.open) b.seen = b.items.length; // 自己丢的背包，不用再搜一遍
    panel = { t: 'loot', b, at: clock }; b.open = true; sel = null; me.aimT = 0; T.clear(); sfx.tap(); };
  // 保险箱：花几张密码卡，开几档（1 / 2 / 3 张）
  const tryTier = (b, i) => { const t = TIERS[i]; if (!usePass(i + 1)) return; b.locked = false; b.items = rollItems(t.roll, LUCK, lv).map((k) => ({ k })); if (i === 2) stat.hard = 1; openBox(b); };
  // 花园密匣：站在圈里守住，自己一格一格破译（step 里走）
  const crack = () => { if (vault.on) { say('站在金圈里守住就行', GOLD); return; } vault.on = true; vault.wave = 2500; vault.cool = low ? 3500 : 4200; banner('开始破译', '站在金圈里守住，敌人会冲过来', '#ffb454'); noise = 1; };
  const cracked = () => { vault.done = true; stat.crack = 1; const b = box1('vault', vault.x, vault.y, rollItems('vault', LUCK, lv)); boxes.push(b); banner('破译成功', '花园密匣打开了，快去拿', GOLD); sfx.levelup(); };
  const costOf = (b) => (b.kind === 'red' ? 2 : 1);
  const interact = () => {
    const l = nearLever(); if (l) { l.open = true; stat.lever = true; noise = 1; say('闸门拉开了！站进圈里等 10 秒', G, 2600); wave(l, 3); return; }
    if (nearVault()) { crack(); return; }
    const b = nearBox(); if (!b) { const s = M?.near?.() || wild.near(); if (s) s.go(); else if (nearRoom()) openRoom(); return; }
    if (b.locked && b.kind === 'safe') { panel = { t: 'tier', b, at: clock }; T.clear(); sfx.tap(); }
    else if (b.locked) { const free = ['lost', 'mate'].includes(b.kind); if (!free && !usePass(costOf(b))) return; b.locked = false; if (b.kind === 'mate') { stat.help = { kid: mate.kid, ref: mate.ref, items: mate.items }; boxes.splice(boxes.indexOf(b), 1); banner(`找到${mate.name}的背包`, '带出去就还给 TA，你也有奖励'); sfx.levelup(); return; } openBox(b); if (free) say('上次丢的东西找回来了！', G); }
    else openBox(b);
  };
  const wave = (at, n, R = 330) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const z = mk(map.crew[i % 4], clamp(at.x + Math.cos(a) * R, 80, W - 80), clamp(at.y + Math.sin(a) * R, 120, H - 80)); push(z, 14); z.st = 'chase'; foes.push(z); } sfx.groan(true); };
  // ---------- 手雷、翻滚、连对技能 ----------
  const boom = (x, y, r, dmg, src) => { fx.push({ i: BOOM, x, y: y - 14, s: r * 2.1, at: clock, ms: 420 }, { i: SMOKE, x, y: y - 40, s: r * 1.2, at: clock, ms: 900 }); sfx.boom(); shake = Math.max(shake, 10); noise = 1; for (const z of foes.slice()) { if (z.dead) continue; const d = hyp(z.x - x, z.y - y); if (d < r + 12) hitFoe(z, dmg * (1 - (d / (r + 12)) * 0.45), { src, big: true, a: Math.atan2(z.y - y, z.x - x), push: 30 }); } };
  const throwNade = (k = thr[0]) => {
    if (panel || me.medT || clock - (me.nadeAt || -1e9) < 600) return; const nm = THROWS.find((x) => x.key === k).name; if (!(me.thr[k] > 0)) { say(`没有${nm}了`, '#ffb454'); return; }
    let tx1 = me.x + Math.cos(me.face) * 170; let ty1 = me.y + Math.sin(me.face) * 170; let bd = 300; let any1 = false; for (const z of foes) { const d = hyp(z.x - me.x, z.y - me.y); if (!z.dead && d < bd && seen(z)) { bd = d; tx1 = z.x; ty1 = z.y; any1 = true; } }
    if (k === 'smoke') { tx1 = me.x + (any1 ? (tx1 - me.x) * 0.22 : 0); ty1 = me.y + (any1 ? (ty1 - me.y) * 0.22 : 0); bd = 40; } // 烟雾弹扔在自己脚边，马上能躲进去
    me.thr[k]--; me.nadeAt = clock; nades.push({ k, x0: me.x, y0: me.y, x1: tx1, y1: ty1, at: clock, ms: 380 + bd }); sfx.swing();
  };
  const land = (g) => { const { x1: x, y1: y } = g; const each = (r, fn) => foes.forEach((z) => { if (!z.dead && hyp(z.x - x, z.y - y) < r) fn(z); });
    if (g.k === 'smoke') { smokes.push({ x, y, r: 96, at: clock, until: clock + 9000 }); sfx.pop(); say('躲进烟雾里，怪看不见你', G); return; }
    if (g.k === 'flash') { fx.push({ i: FLASH, x, y: y - 16, s: 210, at: clock, ms: 380 }); flashAt = clock; sfx.thunder(); noise = 1; each(150, (z) => { z.stun = clock + (z.f.boss ? 1400 : 3000); z.thrT = clock + 4000; z.wind = 0; if (z.st === 'idle') z.st = 'chase'; }); return; }
    if (g.k === 'ice') { fx.push({ i: ICE, x, y, s: 150, at: clock, ms: 420 }); sfx.freeze(); each(116, (z) => { z.frz = clock + (z.f.boss ? 1500 : 3600); z.thrT = clock + 4600; z.wind = 0; if (z.st === 'idle') z.st = 'chase'; }); return; }
    boom(x, y, g.k === 'gl' ? 74 : 100, g.k === 'gl' ? 6 : 9, g.k === 'gl' ? 'gl' : 'nade'); };
  let flashAt = -1e9;
  // 大豌豆弹：每个弹匣送 1 颗
  const fireGl = () => { if (panel || !me.gl || me.medT || me.relT) return; let bd = RANGE; let to = null; for (const z of foes) { const d = hyp(z.x - me.x, z.y - me.y); if (!z.dead && d < bd && seen(z)) { bd = d; to = z; } } me.gl = 0; const x1 = to ? to.x : me.x + Math.cos(me.face) * 200; const y1 = to ? to.y : me.y + Math.sin(me.face) * 200; if (to) me.face = Math.atan2(y1 - me.y, x1 - me.x); nades.push({ k: 'gl', x0: me.x, y0: me.y - 10, x1, y1, at: clock, ms: 300 }); sfx.gun('shotgun'); };
  const roll = () => { if (panel || me.tun || clock - me.rollAt < 2600) return; let mx = 0; let my = 0; for (const t of T.values()) if (t.t === 'move') { mx = t.x - t.x0; my = t.y - t.y0; } if (keys.has('a')) mx = -1; if (keys.has('d')) mx = 1; if (keys.has('w')) my = -1; if (keys.has('s')) my = 1; me.rollA = hyp(mx, my) > 0.5 ? Math.atan2(my, mx) : me.face; me.rollT = 270; me.rollAt = clock; me.medT = 0; me.relT = 0; sfx.swing(); };
  const callAir = () => { if (panel || !me.air) return; me.air--; loadMag(); while (me.spare.length < 3) me.spare.push({ gold: false }); me.hp = Math.min(me.max, me.hp + 40); me.ar = me.arMax; thr.forEach((k) => me.thr[k]++); const b = box1('aid', me.x + 34, me.y + 8, rollItems('aid', 0, lv), { land: clock + 1500 }); push(b, 20); boxes.push(b); banner('空投支援', '子弹、护甲补满，投掷物各 +1', GOLD); sfx.levelup(); };
  const callUlt = () => { if (panel || !me.ult) return; me.ult--; cut2 = clock; const l = foes.filter((z) => !z.dead && hyp(z.x - me.x, z.y - me.y) < 420).sort((a, b) => hyp(a.x - me.x, a.y - me.y) - hyp(b.x - me.x, b.y - me.y)); for (let i = 0; i < 10; i++) { const z = l[i % Math.max(1, l.length)]; const a = (i / 10) * 6.283; bombs.push({ z: z || null, x: me.x + Math.cos(a) * 170, y: me.y + Math.sin(a) * 130, at: clock + 700 + i * 130 }); } sfx.roar(); };
  // ---------- 随机事件：每局两个 ----------
  const evs = [...(mode ? ['air', 'air'] : ['air', 'quick', ...(low ? [] : ['dark', 'patrol'])])].sort(() => Math.random() - 0.5); if (cons.some((c) => c.ev === 'air')) evs.sort((a, b) => (b === 'air') - (a === 'air')); const plan = [{ k: evs[0], at: 35000 + Math.random() * 20000 }, { k: evs[1], at: 95000 + Math.random() * 30000 }];
  const areaOf = (x, y) => BUILDINGS.reduce((a, b) => (hyp(b.x - x, b.y - y) < hyp(a.x - x, a.y - y) ? b : a)).name;
  const event = (k) => {
    if (k === 'air') { const [x, y] = any(map.drops.filter(([a, b]) => hyp(a - me.x, b - me.y) > 160)); boxes.push(box1('air', x, y, rollItems('air', LUCK, lv), { land: clock + 3000, mark: true })); for (let i = 0; i < (low ? 1 : 3); i++) { const z = mk(any(map.crew), x + (Math.random() - 0.5) * 170, y + (Math.random() - 0.5) * 140); push(z, 14); foes.push(z); } banner('空投来了', `落在${areaOf(x, y)}附近`, GOLD); sfx.levelup(); }
    if (k === 'quick') { const [x, y] = any(map.drops); exits.push({ key: 'quick', name: '临时热气球', img: map.exits[0].img, x, y, w: 104, r: 66, open: true, need: 4000, until: clock + 55000 }); banner('临时撤离点', `${areaOf(x, y)}附近，只停 55 秒`); sfx.confirm(); }
    if (k === 'dark') { darkT = 32000; banner('停电了', '看不远了，但每个箱子多一件东西', '#8fb8ff'); sfx.thunder(); }
    if (k === 'patrol') { const z = foes.find((f) => f.f.boss); if (!z) { event('air'); return; } z.route = map.route; z.ri = 0; banner('首领出来巡逻了', '绕开走，或者准备好再打', RED); sfx.roar(); }
  };

  // ---------- 局里的学习：对讲机点名的箱子、岔路口的石门 ----------
  const scenes = []; const sceneAt = [scene.eng && { k: 'eng', at: 22000 + Math.random() * 14000 }, scene.math && { k: 'math', at: 72000 + Math.random() * 22000 }].filter(Boolean);
  // 找一块空地：n 样东西排成一排都不压着房子、树、箱子；离得不远也不贴脸
  const freeRow = (n, gap) => {
    const row = ([x, y]) => Array.from({ length: n }, (_, i) => ({ x: x + (i - (n - 1) / 2) * gap, y })); const okAt = (o) => { const q = { ...o }; push(q, 26); return hyp(q.x - o.x, q.y - o.y) < 2 && o.y > 170 && !boxes.some((b) => hyp(b.x - o.x, b.y - o.y) < 52) && !exits.some((e) => hyp(e.x - o.x, e.y - o.y) < e.r + 40) && !scenes.some((c) => hyp(c.x - o.x, c.y - o.y) < 260) && !wild.sites.some((c) => hyp(c.x - o.x, c.y - o.y) < 230) && !wild.meets.some((c) => !c.done && hyp(c.x - o.x, c.y - o.y) < 200) && hyp(vault.x - o.x, vault.y - o.y) > 120; };
    const l = []; for (const [x, y] of [...map.drops, ...map.vaults, ...map.route]) for (const dy of [0, 60, -60]) for (const dx of [0, 70, -70]) { const d = hyp(x + dx - me.x, y + dy - me.y); if (d > 190 && d < 860) { const q = row([x + dx, y + dy]); if (q.every(okAt)) l.push([d, q]); } }
    l.sort((p, q) => p[0] - q[0]); return l.length ? any(l.slice(0, 4))[1] : null;
  };
  const startScene = (k) => {
    const q = scene[k]?.scene?.(); if (!q) return true; const at = freeRow(q.opts.length, k === 'eng' ? 104 : 168); if (!at) return false; const c = { k, q, x: at.reduce((p, o) => p + o.x, 0) / at.length, y: at[0].y, opts: at.map((o, i) => ({ ...o, t: String(q.opts[i]) })), done: 0, at: clock, near: false }; scenes.push(c); const where = areaOf(c.x, c.y);
    if (k === 'eng') { c.boxes = c.opts.map((o) => { const b = box1('word', o.x, o.y, rollItems('word', LUCK, lv), { land: clock + 1500, scn: c, opt: o.t }); boxes.push(b); return b; }); banner(`对讲机：${q.title}`, `${where}附近有箱子，${q.rev ? '找写着这个英语的' : '找写着这个意思的'}`, '#8fe3ff'); if (!q.rev) playVoice(q.voice); } else { banner(`岔路口：${q.sum} = ？`, `${where}附近，走得数对的那扇门`, '#8fe3ff'); sfx.confirm(); }
    return true;
  };
  // 选了一个：对了多给，错了照常给，不说「错了」；牌子上把答案亮出来，看一眼就行
  const settleScene = (c, t) => {
    if (c.done) return false; c.done = clock; const right = t === c.q.a || Number(t) === Number(c.q.a); const z = (stat.sc[c.k] ||= [0, 0]); z[1]++; if (right) z[0]++;
    count({ ok: right, first: true, picked: t, ms: 0, q: c.q }, scene[c.k]); if (c.k === 'eng') playVoice(c.q.voice); if (right) { pass++; sfx.sun(); say('找对了，密码卡 +1', G, 2400); } return right;
  };
  const stepScenes = () => {
    if (sceneAt.length && playT > sceneAt[0].at && !panel && !exitAt && !(vault.on && !vault.done) && !chased() && calm() && playT < (LIMIT - 70) * 1000) { if (startScene(sceneAt[0].k)) sceneAt.shift(); else sceneAt[0].at = playT + 6000; }
    for (const c of scenes) { if (c.done) continue; const d = hyp(c.x - me.x, c.y - me.y);
      if (!c.near && d < 240) { c.near = true; if (c.k === 'eng' && !c.q.rev) playVoice(c.q.voice); }
      if (c.k === 'math' && !panel) for (const o of c.opts) if (hyp(o.x - me.x, (o.y + 4 - me.y) * 1.3) < 34) { const right = settleScene(c, o.t); const b = box1(right ? 'short' : 'wood', o.x, o.y - 18, rollItems(right ? 'short' : 'wood', LUCK, lv)); boxes.push(b); fx.push({ i: POOF, x: o.x, y: o.y - 30, s: 110, at: clock, ms: 420 }); break; } }
  };

  // ---------- 手指 / 键盘 ----------
  const T = new Map(); const full = () => panel && panel.t !== 'q'; // 背包、搜箱子、退出确认是整屏的
  const LAY = () => { const u = st.u; const x = w - st.R; return { fire: [x - 62 * u, h - 86 * u, 42 * u], reload: [x - 146 * u, h - 50 * u, 27 * u], med: [x - 136 * u, h - 124 * u, 24 * u], bag: [x - 30 * u, h - 170 * u, 24 * u], stick: [st.L + 92 * u, h - 96 * u], roll: [x - 202 * u, h - 104 * u, 24 * u], nade: [x - 92 * u, h - 166 * u, 23 * u], skill: [x - 158 * u, h - 188 * u, 26 * u], nade2: [x - 32 * u, h - 224 * u, 22 * u], tune: [x - 208 * u, h - 160 * u, 22 * u], swap: [x - 326 * u, h - 130 * u, 84 * u, 38 * u], pick: [x - (is('rifle', 1) ? 402 : 356) * u, h * 0.5 - 54 * u, 156 * u, 40 * u], act: [x - (is('rifle', 1) ? 402 : 356) * u, h * 0.5 - 6, 156 * u, 40 * u] }; };
  const inC = (x, y, c, m = 9) => hyp(x - c[0], y - c[1]) < c[2] + m;
  const down = (id, x, y) => {
    if (ended || intro > 900 || full()) return;
    if (panel) { Q.down(panel, id, x, y); return; }
    const L = LAY(); if (M?.down?.(x, y, id)) return;
    { if (inC(x, y, L.fire, 12)) { T.set(id, { t: 'fire', x0: x, y0: y, x, y }); if (!me.mag) reload(); return; } if (inC(x, y, L.reload)) { reload(); return; } if (inC(x, y, L.med)) { useMed(); return; } if (inC(x, y, L.bag)) { openBag(); return; } if (inC(x, y, L.roll)) { roll(); return; } if (inC(x, y, L.nade, 7)) { throwNade(thr[0]); return; } if (thr[1] && inC(x, y, L.nade2, 6)) { throwNade(thr[1]); return; } if (is('rifle', 1) && me.gl && inC(x, y, L.tune, 7)) { fireGl(); return; } if ((me.ult || me.air) && inC(x, y, L.skill)) { if (me.ult) callUlt(); else callAir(); return; } }
    if (x < w * 0.5) T.set(id, { t: 'move', x0: x, y0: y, x, y });
  };
  const move = (id, x, y) => { if (panel?.t === 'q') { Q.move(panel, id, x, y); return; } if (M?.move?.(id, x, y)) return; const t = T.get(id); if (t) { t.x = x; t.y = y; } };
  const up = (id) => { if (panel?.t === 'q') Q.up(panel, id); M?.up?.(id, !!panel); T.delete(id); };
  const openBag = () => { panel = { t: 'bag', at: clock }; sel = null; T.clear(); sfx.tap(); };
  const close = () => { panel = null; sel = null; sfx.tap(); stow(); };
  const key = (k) => {
    if (ended || intro > 900) return;
    if (panel?.t === 'q') { Q.key(panel, k); return; }
    if (panel?.t === 'desk') { if (k === 'enter' || k === 'escape') depart(); else if (/^[1-4]$/.test(k)) pickDesk(DESK[k - 1]); return; }
    if (k === 'escape') { if (full()) close(); else if (!panel) panel = { t: 'quit', at: clock }; return; }
    if (k === 'b' || k === 'tab') { if (full()) close(); else if (!panel) openBag(); return; }
    if (k === 'e' || k === 'f') { if (panel?.t === 'loot') takeAll(); else if (!panel) interact(); return; } if (panel?.t === 'tier' && /^[1-3]$/.test(k)) { tryTier(panel.b, k - 1); return; } if (panel || M?.key?.(k)) return;
    if (k === ' ' && !me.mag) reload(); if (k === 'r') reload(); if (k === 'h') useMed(); if (k === 'g') throwNade(thr[0]); if (k === 't' && thr[1]) throwNade(thr[1]); if (k === 'v') fireGl(); if (k === 'c') pickGun(nearGun()); if (k === 'z') swapGun(); if ((k === '1' || k === '2') && !me.medT) equip(k - 1); if (k === 'q' || k === 'shift') roll(); if (k === 'x') { if (me.ult) callUlt(); else callAir(); }
  };

  // ---------- 每一步 ----------
  const seen = (z) => { const d = hyp(z.x - me.x, z.y - me.y); if (d < 90 || z.mark > clock || M?.spots?.(z)) return true; if (d > sight()) return false; return Math.abs(angd(Math.atan2(z.y - me.y, z.x - me.x), me.face)) < 1.15 && clear(me.x, me.y - 6, z.x, z.y - 6); };
  const sight = () => (darkT > 0 ? 210 : SEE * wx.see);
  const hurt = (n, x, y) => {
    if (ended || me.rollT > 0 || me.tun) return; n = Math.max(1, Math.round(n * HARD)); if (me.sh > 0) { const k = Math.min(me.sh, n); me.sh -= k; n -= k; if (n <= 0) { me.hurtAt = clock; me.hurtA = Math.atan2(y - me.y, x - me.x); sfx.clang(); return; } } const a = Math.min(me.ar, Math.round(n * 0.6)); me.ar -= a; me.hp -= n - a; me.hurtAt = clock; me.hurtA = Math.atan2(y - me.y, x - me.x); me.medT = 0; shake = 7; sfx.hit(); if (panel && full() && panel.t !== 'quit') panel = null;
    if (me.hp <= 0) { me.hp = 0; finish('dead'); }
  };
  const hitFoe = (z, dmg, o = {}) => {
    if (o.quiet && z.dead) return; let weak = false; if (o.shot && z.pl > ammo) { dmg *= 0.6; weak = true; } if (z.mark > clock) dmg *= 1.35; if (z.frz > clock && !o.burn && !(z.frzAt && clock < z.frzAt + 900)) { dmg *= 2; o = { ...o, big: true }; z.frz = 0; fx.push({ i: ICE, x: z.x, y: z.y - 20, s: 70, at: clock, ms: 300 }); sfx.clang(); } if (o.a != null) z.hurtA = o.a;
    z.hp -= dmg; z.hurtAt = clock; if (z.st === 'idle') z.st = 'chase'; fx.push({ i: HIT, x: z.x, y: z.y - z.f.w * 0.45, s: 26, at: clock, ms: 160 }); const n = Math.max(1, Math.round(dmg * 10)); if (!o.quiet) text(z.x + (Math.random() - 0.5) * 18, z.y - z.f.w * 0.9, o.crit ? `暴击 ${n}` : String(n), o.burn ? '#ff8a3c' : o.crit ? '#ff9a5e' : o.gold || o.big ? '#ffd257' : weak ? '#9fb3c4' : '#fff', o.crit || o.big ? 19 : o.gold ? 17 : 14); if (!o.burn && !o.quiet) { me.markAt = clock; if (o.crit) sfx.crit(); else if (!o.big) sfx.pop(); } if (o.push && !z.f.boss) { z.x += Math.cos(o.a) * o.push; z.y += Math.sin(o.a) * o.push; push(z, 13); }
    if (z.hp > 0) return;
    if (z.fl && z.burn > clock) { fx.push({ i: ELFX.fire.hit, x: z.x, y: z.y - 20, s: 120, at: clock, ms: 380 }); for (const o of foes) if (o !== z && !o.dead && hyp(o.x - z.x, o.y - z.y) < 95) { o.burn = clock + 2600; o.fl = true; if (o.st === 'idle') o.st = 'chase'; } } // 火焰霰弹枪：倒下时点着旁边的
    z.dead = true; const side = z.hurtA != null ? (Math.cos(z.hurtA) >= 0 ? 1 : -1) : -z.dir; falls.push({ z, at: clock, side }); if (o.quiet) stat.tw = (stat.tw || 0) + 1; else { me.killAt = clock; stat.kills++; } M?.kill?.(z, o); if (o.src === 'nade' || o.src === 'gl' || z.thrT > clock) stat.nade++; feed.push({ t: z.f.name, at: clock }); if (feed.length > 3) feed.shift(); sfx.zombieDown(); fx.push({ i: POOF, x: z.x + side * (14 + z.f.w * 0.36), y: z.y - 10, s: z.f.boss ? 120 : 60, at: clock + 430, ms: 380 });
    if (z.f.thief) wild.thiefDown(z);
    else if (z.f.boss) { stat.boss = 1; banner('首领倒下了', M?.bossSay || '大红箱就在石门后面', '#ff6a5e'); me.meds++; thr.forEach((k) => me.thr[k]++); dropGun(z.x, z.y + 10, true); }
    else if (z.el) { stat.elite++; boxes.push(box1('elite', z.x, z.y, rollItems('elite', LUCK, lv))); const o9 = !gunN || Math.random() < 0.5 ? dropGun(z.x + 30, z.y + 14) : null; if (!o9 && Math.random() < 0.6) dropBit(z.x - 26, z.y + 12); say(o9 ? `${z.f.name}掉了一把${o9.g.name}` : `打倒了${z.f.name}！`, GOLD); if (z.el === 'split') for (const s of [-1, 1]) { const c = mk(z.k, z.x + s * 22, z.y); c.f = { ...c.f, w: c.f.w * 0.75, sp: c.f.sp * 1.15 }; c.hp = c.max = c.max * 0.5; c.st = 'chase'; c.small = true; foes.push(c); } }
    else if (!z.small && Math.random() < 0.09) dropBit(z.x, z.y + 4); else if (!z.small && Math.random() < 0.26) boxes.push(box1('body', z.x, z.y, rollItems('body', 0, lv)));
  };
  // 打出一发（霰弹枪是一把小弹丸）。o：dmg 伤害乘几、crit 必暴击
  const shoot = (aim, o = {}) => {
    me.mag--; me.hideT = 0; const gold = me.gold > 0; if (gold) me.gold--; me.shotAt = clock; noise = 1; shake = Math.max(shake, baseOf(gun.key) === 'sniper' ? 7 : baseOf(gun.key) === 'shotgun' ? 6 : 1.6); const N = SLUG ? 1 : gun.pel || 1; const v = gun.pierce ? 1150 : 760; const two = is('smg', 1);
    const base = (SLUG ? 5.2 : gun.dmg * (is('shotgun', 1) && !SLUG ? 0.72 : 1)) * (gold ? 2 : 1) * (o.dmg || 1) * (is('lmg', 2) ? 1 + 0.55 * me.heat : 1) * (two ? 0.68 : 1);
    for (let j = 0; j < (two ? 2 : 1); j++) for (let i = 0; i < N; i++) { const s = aim + (N > 1 ? (i / (N - 1) - 0.5) * SPREAD * 2 + (Math.random() - 0.5) * 0.05 : (Math.random() - 0.5) * SPREAD * 2); const crit = o.crit || Math.random() < CRIT; const off = two ? (j - 0.5) * 11 : 0; shots.push({ x: me.x + Math.cos(aim) * 20 - Math.sin(aim) * off, y: me.y - 22 + Math.sin(aim) * 14 + Math.cos(aim) * off, vx: Math.cos(s) * v, vy: Math.sin(s) * v, d: 0, dmg: base * (crit ? 2 : 1), crit, gold, mine: true, fire: is('shotgun', 1), slug: SLUG, hop: is('smg', 2), mk: is('sniper', 2), big: o.dmg > 1.4, el: gun.sp, hit: gun.pierce ? new Set() : null }); }
    if (is('lmg', 2)) { me.heat = Math.min(1, me.heat + 0.03); if (me.heat >= 1) { me.hotT = 1500; say('枪太热了，停一下', '#ff8a5e'); } } sfx.gun(baseOf(gun.key));
  };
  const fire = (dt = 16) => {
    let t = null; for (const q of T.values()) if (q.t === 'fire') t = q; const hold = !!t || keys.has(' ');
    if (clock - me.shotAt > 260 && me.heat > 0) me.heat = Math.max(0, me.heat - dt / 1700); if (me.hotT > 0) me.hotT -= dt;
    if (panel || M?.building || me.medT || me.rollT > 0 || me.relT || me.tun) { me.chg = 0; me.burst = null; return false; } if (!hold && !me.chg && !me.burst) return false;
    let aim = null; const drag = t ? hyp(t.x - t.x0, t.y - t.y0) : 0;
    if (me.burst) aim = me.burst.aim; else if (drag > 22) aim = Math.atan2(t.y - t.y0, t.x - t.x0); else { let bs = 1e9; for (const z of foes) { if (z.dead) continue; const d = hyp(z.x - me.x, z.y - me.y); if (d > RANGE || (wx.see < 1 && d > sight()) || !clear(me.x, me.y - 6, z.x, z.y - 6)) continue; const sc = d + Math.abs(angd(Math.atan2(z.y - me.y, z.x - me.x), me.face)) * 50 - (z.st === 'chase' ? 60 : 0); if (sc < bs) { bs = sc; aim = Math.atan2(z.y - z.f.w * 0.35 - (me.y - 22), z.x - me.x); } } }
    if (aim == null) aim = me.face; me.face = aim; me.aimT = 260;
    if (!me.mag) { me.chg = 0; me.burst = null; if (clock - (me.dryAt || 0) > 500) { me.dryAt = clock; reload(); } return true; }
    if (is('sniper', 1)) { // 电磁蓄力：按住攒着，松手或者攒满就打出去
      if (clock - me.shotAt < RATE * 0.55) return true; if (hold && me.chg < 1200) { me.chg = Math.min(1200, me.chg + dt); return true; } const k = me.chg / 1200; me.chg = 0; shoot(aim, { dmg: 0.7 + 1.25 * k }); return true;
    }
    if (is('rifle', 2)) { // 三连点射：一扣三发，中间停一下
      if (me.burst) { if (clock - me.shotAt >= 75) { me.burst.n--; shoot(aim, { crit: me.burst.n === 0 }); if (!me.burst.n || !me.mag) { me.burst = null; me.nextAt = clock + RATE * 2.1; } } return true; }
      if (hold && clock >= (me.nextAt || 0)) { me.burst = { n: 2, aim }; shoot(aim); if (!me.mag) me.burst = null; } return true;
    }
    if (me.hotT > 0 || clock - me.shotAt < RATE * (is('lmg', 1) && me.still > 400 ? 0.76 : 1)) return true;
    shoot(aim); return true;
  };
  const stepFoe = (z, dt, slow) => {
    const { f } = z; if (z.burn > clock && clock > (z.burnAt || 0)) { z.burnAt = clock + 500; hitFoe(z, 0.55, { burn: true, src: 'burn' }); if (z.dead) return; } if (z.stun > clock || z.frz > clock) { z.wind = 0; return; } if (f.thief) { wild.flee(z, dt); return; } if (M?.foe?.(z, dt, slow)) return;
    // 烟雾：看不见人了，走到最后看见的地方，找一会儿就算了
    const lostMe = me.hideT > clock || (smokes.length > 0 && (fog(me) || smokes.some((c) => { const t = clamp(((c.x - z.x) * (me.x - z.x) + (c.y - z.y) * (me.y - z.y)) / (hyp(me.x - z.x, me.y - z.y) ** 2 || 1), 0, 1); return hyp(z.x + (me.x - z.x) * t - c.x, z.y + (me.y - z.y) * t - c.y) < c.r * 0.8; })));
    if (lostMe && z.st === 'chase') { z.wind = 0; z.lx ??= me.x + (Math.random() - 0.5) * 150; z.ly ??= me.y + (Math.random() - 0.5) * 150; const ex = z.lx - z.x; const ey = z.ly - z.y; const e = hyp(ex, ey); z.blind = (z.blind || 0) + dt; if (e > 8) { const v = f.sp * 0.6 * (dt / 1000); z.x += (ex / e) * v; z.y += (ey / e) * v; if (Math.abs(ex) > 4) z.dir = ex > 0 ? 1 : -1; } if (fog(z)) { const c = smokes.find((q) => hyp(q.x - z.x, q.y - z.y) < q.r); const a = Math.atan2(z.y - c.y, z.x - c.x); z.x = c.x + Math.cos(a) * c.r; z.y = c.y + Math.sin(a) * c.r; } if (z.blind > 4200) { z.st = 'idle'; z.hx = z.x; z.hy = z.y; z.blind = 0; } if (!f.fly) push(z, 13); return; } if (lostMe) return; z.lx = z.ly = undefined; z.blind = 0;
    const dx = me.x - z.x; const dy = me.y - z.y; const d = hyp(dx, dy) || 1; const los = d < f.see + 80 && clear(z.x, z.y - 6, me.x, me.y - 6);
    if (z.st === 'idle') {
      if ((d < f.see * (me.moving ? 1 : 0.8) * (darkT > 0 ? 0.7 : 1) * wx.eye && los) || (noise > 0.5 && d < wx.ear)) { z.st = 'chase'; z.bang = clock; if (d < 400) sfx.groan(); }
      if (z.route) { const p = z.route[z.ri % z.route.length]; z.tx = p[0]; z.ty = p[1]; if (hyp(z.tx - z.x, z.ty - z.y) < 26 || z.stuck > 1600) { z.ri++; z.stuck = 0; } } else z.idleT -= dt; if (z.idleT < 0) { z.idleT = 1800 + Math.random() * 3200; z.tx = z.hx + (Math.random() - 0.5) * 120; z.ty = z.hy + (Math.random() - 0.5) * 90; }
      const ex = z.tx - z.x; const ey = z.ty - z.y; const e = hyp(ex, ey); if (e > 6) { const v = f.sp * (z.route ? 0.85 : 0.35) * (dt / 1000) * slow; const ox = z.x; const oy = z.y; z.x += (ex / e) * v; z.y += (ey / e) * v; z.dir = ex > 0 ? 1 : -1; if (z.route) { push(z, 13); if (hyp(z.x - ox, z.y - oy) < v * 0.5) z.stuck += dt; } }
    } else {
      if (d > 620) { z.st = 'idle'; z.hx = z.x; z.hy = z.y; return; }
      if (Math.abs(dx) > 4) z.dir = dx > 0 ? 1 : -1; const want = f.range && los ? f.range * 0.8 : f.boss ? 40 : 28;
      if (z.wind) { z.wind -= dt * slow; if (z.wind <= 0) { z.wind = 0; z.atkAt = clock + (f.boss ? 1300 : f.range ? 1900 : 1000); if (f.range) { const a = Math.atan2(me.y - 18 - (z.y - 22), dx); shots.push({ x: z.x, y: z.y - 22, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, d: 0, dmg: f.dmg, mine: false, snow: !!f.snow }); } else if (d < want + 22) hurt(f.dmg, z.x, z.y); } return; }
      if (d <= want + 6 && clock > z.atkAt && (!f.range || los)) { z.wind = f.boss ? 620 : 430; z.windMax = z.wind; return; }
      if (d > want) {
        let a = Math.atan2(dy, dx); if (z.dodge > 0) { z.dodge -= dt; a += z.side * 1.25; } const v = f.sp * (dt / 1000) * slow * (f.boss && d > 130 ? 1.7 : 1); const ox = z.x; const oy = z.y; z.x += Math.cos(a) * v; z.y += Math.sin(a) * v; if (!f.fly) push(z, 13);
        if (hyp(z.x - ox, z.y - oy) < v * 0.45) { z.stuck += dt; if (z.stuck > 260 && z.dodge <= 0) { z.dodge = 700; z.side *= -1; z.stuck = 0; } } else z.stuck = 0;
      }
    }
    apart(z);
  };
  // 怪和怪别叠在一起
  function apart(z) { for (const o of foes) if (o !== z && !o.dead) { const ex = z.x - o.x; const ey = z.y - o.y; const e = hyp(ex, ey); if (e > 0.1 && e < 26) { z.x += (ex / e) * (26 - e) * 0.25; z.y += (ey / e) * (26 - e) * 0.25; } } if (!z.f.fly) push(z, 13); }
  function step(dt) {
    if (!(dt > 0)) return; ui += dt; // 两帧时间一样时不走（除以 0 会把步子算坏）
    if (panel?.t === 'q') { Q.tick(panel, dt); return; } if (prep.on) return; // 答题时整个世界停住：怪、子弹、倒计时都不动
    clock += dt; if (intro > 0) { intro -= dt; return; } if (ended) return;
    const left = LIMIT - playT / 1000; playT += dt; if (left <= 0) { finish('time'); return; } if (left < 60 && !warned && !M) { warned = true; say('只剩 1 分钟，快去撤离点！', '#ff6a5e', 3000); sfx.wrong(); }
    // 走
    let mx = 0; let my = 0; for (const t of T.values()) if (t.t === 'move') { mx = t.x - t.x0; my = t.y - t.y0; }
    const m = hyp(mx, my); const R = 46; if (m > 6 && !full()) { const k = Math.min(1, m / R) / m; mx *= k; my *= k; } else { mx = my = 0; }
    if (keys.has('a') || keys.has('arrowleft')) mx = -1; if (keys.has('d') || keys.has('arrowright')) mx = 1; if (keys.has('w') || keys.has('arrowup')) my = -1; if (keys.has('s') || keys.has('arrowdown')) my = 1; let ml = hyp(mx, my); if (ml > 1) { mx /= ml; my /= ml; } if (full() || me.tun) { mx = 0; my = 0; ml = 0; }
    if (!told && wx.tip) { told = true; banner(snow && wx.k === 'rain' ? '下大雪' : wx.name, wx.tip, '#8fe3ff'); }
    const slow = 1; const v = 132 * (op.sp || 1) * (me.medT ? 0.45 : me.relT ? 0.8 : me.chg ? 0.6 : 1) * (clock - me.shotAt < 220 ? gun.move : 1) * (wild.water(me) ? 0.55 : 1);
    const bx0 = me.x; const by0 = me.y; me.moving = ml > 0.1; if (me.rollT > 0) { me.rollT -= dt; me.x += Math.cos(me.rollA) * 470 * (dt / 1000); me.y += Math.sin(me.rollA) * 470 * (dt / 1000); push(me, me.r); }
    // 冰面：停不下来，也起不了步
    const onIce = map.ice.some(([x, y, r]) => hyp(me.x - x, (me.y - y) * 1.6) < r); const k9 = onIce ? 0.045 : 1; me.vx += (mx * v - me.vx) * k9; me.vy += (my * v - me.vy) * k9; if (onIce && !me.moving && !(me.rollT > 0)) { me.x += me.vx * (dt / 1000); me.y += me.vy * (dt / 1000); push(me, me.r); }
    if (me.moving && !(me.rollT > 0)) { me.x += me.vx * (dt / 1000); me.y += me.vy * (dt / 1000); push(me, me.r); if (!(me.aimT > 0)) me.face = Math.atan2(my, mx); }
    me.aimT = Math.max(0, (me.aimT || 0) - dt); me.dir = Math.cos(me.face) >= 0 ? 1 : -1;
    { const gx = me.x - bx0; const gy = me.y - by0; const go = hyp(gx, gy); if (me.rollT > 0) me.go = 0; else { me.go = go / (dt / 1000); if (go > 0.05) stride(me, go, gx, 72, CYCLE.op); } me.still = me.moving ? 0 : me.still + dt; }
    if (is('lmg', 1)) me.sh = me.still > 400 ? Math.min(20, me.sh + dt / 70) : Math.max(0, me.sh - dt / 20);
    fire(dt); if (me.relT) { me.relT -= dt; if (me.relT <= 0) { me.relT = 0; swapMag(); } }
    noise = Math.max(0, noise - dt / 400);
    if (me.medT) { me.medT -= dt; if (me.medT <= 0) { me.medT = 0; me.meds--; me.hp = Math.min(me.max, me.hp + 55); say('回血 +55', G); sfx.sun(); } }
    // 搜箱子：一件件翻出来
    if (panel?.t === 'loot') { const { b } = panel; if (b.seen < b.items.length) { b.t += dt; const need = 420 + ITEMS[b.items[b.seen].k].q * 230; if (b.t >= need) { b.t = 0; const q = ITEMS[b.items[b.seen].k].q; b.items[b.seen].at = clock; b.seen++; b.popAt = clock; if (q >= 5) { stat.red = true; sfx.levelup(); shake = 9; say(`出大红了！${ITEMS[b.items[b.seen - 1].k].n}`, '#ff6a5e', 3200); } else if (q === 4) { sfx.win(); say(`珍品：${ITEMS[b.items[b.seen - 1].k].n}`, '#ffd257'); } else if (q === 3) sfx.sun(); else sfx.tap(); } } }
    for (const z of foes) if (!z.dead) { const x9 = z.x; const y9 = z.y; stepFoe(z, dt, slow * (1 - 0.55 * (z.cold || 0)) * (!z.f.fly && wild.water(z) ? 0.55 : 1) * (M?.slow ? M.slow(z) : 1)); const go = hyp(z.x - x9, z.y - y9); z.go += (go / (dt / 1000) - z.go) * 0.25; if (go > 0.05 && z.go > 6) stride(z, go, z.x - x9, z.f.w * 0.8, CYCLE.foe); }
    for (let i = smokes.length - 1; i >= 0; i--) if (clock > smokes[i].until) smokes.splice(i, 1); for (let i = falls.length - 1; i >= 0; i--) if (clock - falls[i].at > 760) falls.splice(i, 1);
    for (let i = foes.length - 1; i >= 0; i--) if (foes[i].dead) foes.splice(i, 1);
    // 子弹
    for (const s of shots) { const k = (dt / 1000) * (s.mine ? 1 : slow); const n = s.mine ? 3 : 1; for (let j = 0; j < n && !s.dead; j++) { s.x += (s.vx * k) / n; s.y += (s.vy * k) / n; s.d += (hyp(s.vx, s.vy) * k) / n; if (s.d > (s.mine ? RANGE + 30 : 330)) s.dead = true; if (solid.some((q) => s.x > q.x0 && s.x < q.x1 && s.y + 16 > q.y0 && s.y + 16 < q.y1)) { s.dead = true; fx.push({ i: HIT, x: s.x, y: s.y, s: 16, at: clock, ms: 120 }); } if (s.mine && M?.mineHit?.(s)) s.dead = true; else if (!s.mine && M?.shotHit?.(s)) s.dead = true; else if (s.mine) { for (const z of foes) if (!z.dead && !s.hit?.has(z) && Math.abs(s.x - z.x) < z.f.w * 0.27 && s.y > z.y - z.f.w * 0.95 && s.y < z.y + 4) { if (s.hit && !s.one) s.hit.add(z); else s.dead = true; const a9 = Math.atan2(s.vy, s.vx); if (s.fire) z.burn = clock + 3000; hitFoe(z, s.dmg, { shot: true, crit: s.crit, gold: s.gold, push: s.slug ? 60 : gun.push, a: a9 }); if (s.el) elHit(z, s, s.dmg); if (s.mk) z.mark = clock + 6000; if (s.hop) { let to = null; let b9 = 135; for (const o of foes) { const d9 = hyp(o.x - z.x, o.y - z.y); if (o !== z && !o.dead && d9 < b9) { b9 = d9; to = o; } } if (to) { const a2 = Math.atan2(to.y - to.f.w * 0.35 - s.y, to.x - s.x); shots.push({ x: s.x, y: s.y, vx: Math.cos(a2) * 760, vy: Math.sin(a2) * 760, d: RANGE - 130, dmg: s.dmg * 0.6, crit: s.crit, gold: s.gold, mine: true, hit: new Set([z]), one: true }); } } break; } } else if (!(me.rollT > 0) && hyp(s.x - me.x, s.y - (me.y - 18)) < 17) { s.dead = true; hurt(s.dmg, s.x - s.vx, s.y - s.vy); } } }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) shots.splice(i, 1);
    // 手雷、火力覆盖
    for (let i = nades.length - 1; i >= 0; i--) { const g = nades[i]; if (clock - g.at >= g.ms) { nades.splice(i, 1); land(g); } }
    for (let i = bombs.length - 1; i >= 0; i--) { const g = bombs[i]; if (clock >= g.at) { bombs.splice(i, 1); if (g.z && !g.z.dead) { g.x = g.z.x; g.y = g.z.y; } boom(g.x, g.y, 90, 11, 'ult'); } }
    // 随机事件、停电、临时撤离点到点就走
    for (const e of plan) if (!e.done && playT > e.at) { if (!calm()) { e.at = playT + 4000; continue; } e.done = true; if (!exitAt) event(e.k); } if (darkT > 0) darkT -= dt; stepScenes(); stepLoots(dt); wild.step(dt); if (M) { M.step(dt); if (ended) return; }
    for (let i = exits.length - 1; i >= 0; i--) if (exits[i].until && clock > exits[i].until && exitAt !== exits[i]) { exits.splice(i, 1); say('临时热气球飞走了', '#ffb454'); }
    // 破译中：过一阵来一拨；走远了先停
    if (vault.on && !vault.done) { const vd = hyp(vault.x - me.x, vault.y - me.y); if (vd < 92) { vault.cool -= dt; if (vault.cool <= 0) { vault.n++; vault.cool = low ? 3500 : 4200; me.hp = Math.min(me.max, me.hp + 10); sfx.sun(); if (vault.n >= vault.need) cracked(); else say(`破译 ${vault.n}/${vault.need}，守住！`, G); } } if (vd < 320) { vault.wave -= dt; if (vault.wave <= 0) { vault.wave = low ? 15000 : 13000; wave(vault, (low ? 1 : 2) + crewN, 310); } } }
    // 撤离
    exitAt = exits.find((e) => e.open && hyp(e.x - me.x, e.y - me.y) < e.r) || null;
    if (exitAt) { if (!exitT && !exitAt.woke) { exitAt.woke = true; if (!exitAt.need) wave(exitAt, (low ? 1 : 3) + crewN); say(`正在撤离，守住 ${HOLD() / 1000} 秒！`, G, 2400); } const o = Math.ceil(exitT / 1000); exitT += dt; if (Math.ceil(exitT / 1000) !== o) sfx.rep(); if (exitT >= HOLD()) { stat.exit = exitAt.lever ? 'gate' : exitAt.key; finish('ok'); } } else exitT = 0;
    // 隔一阵来一小队增援（在看不见的地方出来，往这边走）
    if (!M && playT > nextWave) { nextWave += low ? 70000 : 60000; if (!exitAt) { wave(me, (low ? 1 : 2) + crewN, 430); say('有脚步声靠近', '#ffb454'); } }
    if (me.ar < me.arMax && clock - me.hurtAt > 9000) me.ar = Math.min(me.arMax, me.ar + dt / 260);
  }
  // 走了多远就迈到哪一格；往后退倒着走。脚落地的那两格扬一点土（雪地是雪沫）
  const stride = (o, go, gx, fh, cyc) => { const was = legs(o.ph); const rev = Math.abs(gx) > go * 0.3 && gx * o.dir < 0; o.ph += ((rev ? -1 : 1) * go) / (fh * cyc); const f = legs(o.ph); if (f !== was && f % 2 === 0 && !o.f?.fly && (o === me ? o.go > 60 : o.go > 40 && o.va > 0.5)) for (let i = 0; i < (o === me ? 3 : 2); i++) dust.push({ x: o.x - Math.sign(gx || 1) * (6 + Math.random() * 8), y: o.y + (Math.random() - 0.5) * 5, r: 3 + Math.random() * 3.5, vx: -Math.sign(gx || 1) * (6 + Math.random() * 14), at: clock, ms: 360 + Math.random() * 200 }); if (dust.length > 60) dust.splice(0, dust.length - 60); };
  const HOLD = () => exitAt?.need || 10000; let playT = 0; let warned = false; let told = false; let nextWave = low ? 75000 : 50000;
  function finish(why) { if (ended) return; ended = true; T.clear(); panel = null; endAt = clock; endWhy = why; stopMusic(); if (why === 'ok') sfx.win(); else sfx.lose(); const keep = (why === 'ok' ? [...bag, ...safe] : safe).map((i) => i.k); const gone = why === 'ok' ? [] : bag.map((i) => i.k);
    const x = live(); const con = why === 'quit' ? [] : cons.filter((c) => (!c.end || why === 'ok') && progress(c, x) >= c.n).map((c) => c.k); const help = why === 'ok' ? stat.help : null; const bunny = why === 'ok' && wild.home() ? any(rollItems('safe0', 0.5, lv)) : null; const pay = [...cons.filter((c) => con.includes(c.k)).map((c) => c.pay), ...(bunny ? [bunny] : []), ...(help ? [any(Object.keys(ITEMS).filter((k) => ITEMS[k].q === 3))] : [])];
    const more = M?.end?.(why) || {}; setTimeout(() => onEnd({ ...stat, ...more, why, keep, gone, con, pay, help, bunny, wx: wx.k, left: { nade: Math.max(...thr.map((k) => me.thr[k])) >= 2, med: me.meds >= 2 }, value: keep.reduce((a, k) => a + ITEMS[k].v, 0), sec: Math.round(playT / 1000) }), 1500); }
  let endAt = 0; let endWhy = '';

  // ---------- 画 ----------
  let ground = null; let mini = null;
  const makeGround = () => {
    if (!ok(img(GRASS)) || (snow && (imgBusy(img(LAKE)) || (!ok(img(LAKE)) && !ok(img(ICE)))))) return; const S = isMini ? 0.6 : 1; const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const g = c.getContext('2d'); g.scale(S, S);
    // 一块一块翻着铺，接缝两边的明暗就对得上
    if (map.floor) for (let y = 0; y < H; y += 512) for (let x = 0; x < W; x += 512) g.drawImage(img(GRASS), x, y, 513, 513); // 雪地本身四边能接上
    else for (let y = 0, j = 0; y < H; y += 1000, j++) for (let x = 0, i = 0; x < W; x += 540, i++) { g.save(); g.translate(x + (i % 2 ? 540 : 0), y + (j % 2 ? 1000 : 0)); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(img(GRASS), 0, 0, 541, 1001); g.restore(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (p) => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); g.stroke(); };
    for (const [lw, col] of map.road) { g.lineWidth = lw; g.strokeStyle = col; PATHS.forEach(line); }
    for (const [x, y, r] of map.ice) { let i = img(LAKE); if (!ok(i)) i = img(ICE); if (ok(i)) g.drawImage(i, x - r * 1.05, y - r * 0.68, r * 2.1, r * 1.36); }
    g.fillStyle = map.dusk; g.fillRect(0, 0, W, H); ground = c;
    const m = document.createElement('canvas'); m.width = W / 10; m.height = H / 10; const n = m.getContext('2d'); n.fillStyle = '#17211f'; n.fillRect(0, 0, m.width, m.height); n.scale(0.1, 0.1); n.strokeStyle = '#4d5c55'; n.lineWidth = 46; n.lineCap = 'round'; for (const p of PATHS) { n.beginPath(); n.moveTo(...p[0]); p.slice(1).forEach((q) => n.lineTo(...q)); n.stroke(); } n.fillStyle = '#7f918a'; for (const b of BUILDINGS) n.fillRect(b.x - b.hit[0], b.y - b.hit[1] - 20, b.hit[0] * 2, b.hit[1] + 20); mini = m;
  };
  // 木牌：深字写在浅木板上，远一点也看得清；on：答案亮出来了
  const sign = (x, y, t, on = false, s = 15) => { const a = Math.max(56, st.wide(t, s, 900) / 0.74 + 8); const b = s + 17; // 牌子两头是木框和叶子，字只占中间 74%
    const i = img(SIGN); if (ok(i)) ctx.drawImage(i, x - a / 2, y - b / 2, a, b); else { ctx.fillStyle = '#f7e3b4'; ctx.fillRect(x - a / 2, y - b / 2, a, b); } tx(t, x, y + 0.5, s, on ? '#1d6b2f' : '#4a2a10', 'center', 900); };
  function drawWorld() {
    const sx = (Math.random() - 0.5) * shake * shakeK(); const sy = (Math.random() - 0.5) * shake * shakeK(); const vw = w / Z; const vh = h / Z;  const pan = 0;
    const ex = vw * 0.22; const ey = vh * 0.2; // 走到地图边上时镜头再多移出去一点，不然人被两边的按钮挡住
    const look = M?.look; const gx = look ? look.x : clamp(me.x + Math.cos(me.face) * 46, vw / 2 - ex, W - vw / 2 + ex); const gy = look ? look.y : clamp(me.y - 14 + Math.sin(me.face) * 46 + pan, vh / 2 - ey, H - vh / 2 + ey + pan); cam.x += (gx - cam.x) * 0.12; cam.y += (gy - cam.y) * 0.12;
    const ox = w / 2 - cam.x * Z + sx; const oy = h / 2 - cam.y * Z + sy; st.at(Z, ox, oy);
    const x0 = cam.x - vw / 2 - 90; const x1 = cam.x + vw / 2 + 90; const y0 = cam.y - vh / 2 - 20; const y1 = cam.y + vh / 2 + 190; const inV = (o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
    ctx.fillStyle = map.far; ctx.fillRect(cam.x - vw, cam.y - vh, vw * 2, vh * 2); if (ground) ctx.drawImage(ground, 0, 0, W, H); else { ctx.fillStyle = '#4c6b45'; ctx.fillRect(0, 0, W, H); }
    for (const e of exits) if (inV(e)) { const on2 = e.open; const p = 0.5 + 0.5 * Math.sin(clock / 300); ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.29); ctx.fillStyle = on2 ? `rgba(29,242,160,${0.1 + p * 0.08})` : 'rgba(255,180,84,.1)'; ctx.fill(); ctx.strokeStyle = on2 ? G : '#ffb454'; ctx.lineWidth = 2.5; ctx.stroke(); }
    { const c = snow ? '240,247,255' : '206,186,146'; for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; const p = (clock - d.at) / d.ms; if (p >= 1) { dust.splice(i, 1); continue; } ctx.beginPath(); ctx.arc(d.x + (d.vx * p * d.ms) / 1000, d.y - p * 7, d.r * (0.7 + p), 0, 6.29); ctx.fillStyle = `rgba(${c},${0.55 * (1 - p)})`; ctx.fill(); } }
    wild.ground(inV); M?.ground?.(inV); const list = []; wild.sort(list, inV); M?.sort?.(list, inV);
    for (const f of falls) if (inV(f.z)) list.push([f.z.y, () => drawFall(f)]);
    if (!room.open && inV(room)) list.push([room.y + 2, () => { tx('机房 · 要门禁卡', room.x, room.y + 20, 12, card ? G : '#ffb454', 'center', 800, true); }]);
    for (const b of BUILDINGS) if (inV(b) || Math.abs(b.x - cam.x) < vw) list.push([b.y - 4, () => { const i = img(b.img); if (!ok(i)) return; const bh = (b.w * i.height) / i.width; shadow(b.x, b.y - 8, b.hit[0] * 1.05, 20); const hide = me.y < b.y - b.hit[1] && me.y > b.y - bh && Math.abs(me.x - b.x) < b.w / 2; if (hide) ctx.globalAlpha = 0.45; ctx.drawImage(i, b.x - b.w / 2, b.y - bh, b.w, bh); ctx.globalAlpha = 1; }]);
    for (const d of DECO) if (inV(d)) list.push([d.y, () => { const i = img(d.img); if (!ok(i)) return; const dh = (d.w * i.height) / i.width; const hide = d.w > 80 && me.y < d.y && me.y > d.y - dh * 0.8 && Math.abs(me.x - d.x) < d.w * 0.4; if (hide) ctx.globalAlpha = 0.5; ctx.drawImage(i, d.x - d.w / 2, d.y - dh * 0.92, d.w, dh); ctx.globalAlpha = 1; }]);
    for (const e of exits) if (inV(e)) list.push([e.y - 10, () => { const i = img(e.img); if (!ok(i)) return; const eh = (e.w * i.height) / i.width; const fl = exitAt === e ? Math.min(30, exitT / 300) : 0; ctx.drawImage(i, e.x - e.w / 2, e.y - eh - 10 - fl, e.w, eh); }]);
    for (const b of boxes) if (inV(b)) list.push([b.y, () => { const B = BOX[b.kind]; const empty = b.open && !b.items.length; if (empty && ['body', 'elite', 'aid'].includes(b.kind)) return; const i = img(b.open ? B.open : B.img); if (!ok(i)) return; const bh = (B.w * i.height) / i.width; shadow(b.x, b.y - 2, B.w * 0.45, 8); const fall = b.land ? clamp((b.land - clock) / 3000, 0, 1) : 0; if (fall) { ctx.drawImage(i, b.x - B.w / 2, b.y - bh - fall * 330, B.w, bh); return; } if (empty) ctx.globalAlpha = 0.45; ctx.drawImage(i, b.x - B.w / 2, b.y - bh, B.w, bh); ctx.globalAlpha = 1; if (!empty && !(b.scn && clock - (b.scn.done || clock) < 7000) && hyp(b.x - me.x, b.y - me.y) < 150) tx(b.locked ? `${B.name} · 有锁` : B.name, b.x, b.y - bh - 9, 12, b.locked ? '#ffb454' : '#eaf5f0', 'center', 700, true); }]);
    for (const c of scenes) { const [q, old] = [c.q, c.done && clock - c.done > 7000]; if (old && c.k === 'math') continue;
      if (c.k === 'eng') { if (!c.done) c.boxes.forEach((b) => { if (inV(b) && clock >= b.land) list.push([b.y + 1, () => sign(b.x, b.y - 50, b.opt)]); }); else { const b = c.boxes.find((o) => o.opt === q.a); if (!old && inV(b)) list.push([b.y + 1, () => sign(b.x, b.y - 50, `${q.en} ${q.zh}`, true)]); } continue; }
      if (!inV(c)) continue; list.push([c.y + 400, () => sign(c.x, c.y - 112, c.done ? `${q.sum} = ${q.a}` : `${q.sum} = ？`, !!c.done, 17)]);
      if (!c.done) for (const o of c.opts) list.push([o.y, () => { const i = img(DOOR); if (ok(i)) { const dh = (92 * i.height) / i.width; shadow(o.x, o.y - 3, 40, 9); ctx.drawImage(i, o.x - 46, o.y - dh, 92, dh); } sign(o.x, o.y - 40, o.t, false, 19); }]); }
    for (const z of foes) { const see = seen(z); z.va += ((see ? 1 : 0) - z.va) * 0.18; if (z.va > 0.04 && inV(z)) list.push([z.y, () => drawFoe(z)]); }
    if (inV(vault) && !vault.done) list.push([vault.y, () => { const B = BOX.vault; const i = img(B.img); if (!ok(i)) return; const bh = (B.w * i.height) / i.width; const p = 0.5 + 0.5 * Math.sin(clock / 260); ctx.beginPath(); ctx.arc(vault.x, vault.y - 6, 78, 0, 6.29); ctx.strokeStyle = `rgba(255,210,87,${0.35 + p * 0.4})`; ctx.lineWidth = 2.5; ctx.stroke(); shadow(vault.x, vault.y - 2, 36, 9); ctx.drawImage(i, vault.x - B.w / 2, vault.y - bh + (vault.on ? Math.sin(clock / 30) * 1.5 : 0), B.w, bh); tx(vault.on ? `站在圈里守住 ${vault.n}/${vault.need}` : B.name, vault.x, vault.y - bh - 12, 12.5, GOLD, 'center', 800, true); if (vault.on) for (let q = 0; q < vault.need; q++) { ctx.fillStyle = q < vault.n ? G : 'rgba(0,0,0,.55)'; ctx.fillRect(vault.x - vault.need * 8 + q * 16 + 1, vault.y + 8, 14, 5); } }]);
    for (const o of loots) if (inV(o)) list.push([o.y, () => drawLoot(o)]);
    list.push([me.y, drawMe]); list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
    for (const s of shots) { const a = Math.atan2(s.vy, s.vx); ctx.save(); ctx.translate(s.x, s.y); if (s.mine) { ctx.rotate(a); if (s.gold || s.fire || s.big || ammo) { ctx.strokeStyle = s.fire ? '#ff7a2e' : s.gold ? '#ffd257' : s.big ? '#7fd8ff' : ammo === 2 ? '#b98cff' : '#6fb8ff'; ctx.lineWidth = s.big || s.slug ? 8 : 5; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.globalAlpha = 1; } if (s.pal) { const i = img(PEA); if (ok(i)) ctx.drawImage(i, -11, -9, 20, 18); ctx.restore(); continue; } if (s.el) { const e = frm(ELFX[s.el].shot, (clock / 180) % 1); const w9 = s.el === 'fire' ? 32 : s.el === 'ice' ? 42 : 46; if (ok(e)) { const h9 = w9 * e.height / e.width; ctx.drawImage(e, -w9 * 0.75, -h9 / 2, w9, h9); } ctx.restore(); continue; } const i = img(SHOT); const k = s.slug ? 1.6 : gun.pierce ? 1.7 : gun.pel || baseOf(gun.key) === 'smg' ? 0.72 : 1; if (ok(i)) { const w9 = 34 * k; const h9 = w9 * i.height / i.width; ctx.drawImage(i, -w9 * 0.75, -h9 / 2, w9, h9); } } else if (s.snow) { ctx.rotate(a + Math.PI); const i = img(SNOWB); if (ok(i)) ctx.drawImage(i, -14, -13, 38, 26); } else { ctx.rotate(clock / 120); const i = img(ACORN); if (ok(i)) ctx.drawImage(i, -11, -9, 22, 18); } ctx.restore(); }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; const p = (clock - f.at) / f.ms; if (p >= 1) { fx.splice(i, 1); continue; } const s = f.s * (0.6 + p * 0.7); ctx.globalAlpha = 1 - p * p; const m = frm(f.i, p); if (ok(m)) { const hh = s * Math.min(1, m.height / m.width); ctx.drawImage(m, f.x - s / 2, f.y - hh / 2, s, hh); } ctx.globalAlpha = 1; }
    for (const g of nades) { const p = (clock - g.at) / g.ms; const x = g.x0 + (g.x1 - g.x0) * p; const y = g.y0 + (g.y1 - g.y0) * p; shadow(x, y, 7, 3); ctx.save(); ctx.translate(x, y - 14 - Math.sin(p * Math.PI) * 80); ctx.rotate(p * 12); const i = img(g.k === 'gl' ? PEA : THROWS.find((q) => q.key === g.k).img); const gs = g.k === 'gl' ? 24 : 27; if (ok(i)) { const k9 = gs / Math.max(i.width, i.height); ctx.drawImage(i, (-i.width * k9) / 2, (-i.height * k9) / 2, i.width * k9, i.height * k9); } ctx.restore(); pic(RING, g.x1 - 50, g.y1 - 22, 100, 44); }
    wild.above(); M?.above?.(); for (const c of smokes) { const a = clamp((clock - c.at) / 350, 0, 1) * clamp((c.until - clock) / 900, 0, 1); for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.283 + clock / 5200; const rr = i ? c.r * 0.62 : 0; const x = c.x + Math.cos(q * 1.0 + i) * rr; const y = c.y - 12 + Math.sin(q + i) * rr * 0.7; const s = c.r * (1.15 + 0.1 * Math.sin(clock / 500 + i)); const g = ctx.createRadialGradient(x, y, 0, x, y, s * 0.62); const col = snow ? '205,216,232' : '196,206,200'; g.addColorStop(0, `rgba(${col},${0.42 * a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, s * 2, s * 2); } }
    // 闪电步枪：电从一只跳到另一只
    for (let i = arcs.length - 1; i >= 0; i--) { const c = arcs[i]; const p = (clock - c.at) / 200; if (p >= 1) { arcs.splice(i, 1); continue; } const [x3, y3, x4, y4] = [c.a.x, c.a.y - c.a.f.w * 0.42, c.b.x, c.b.y - c.b.f.w * 0.42]; const L9 = hyp(x4 - x3, y4 - y3) || 1; ctx.globalAlpha = 1 - p; ctx.lineJoin = 'round'; for (const [lw, col] of [[7, 'rgba(255,214,60,.5)'], [2.6, '#fffbe0']]) { ctx.beginPath(); ctx.moveTo(x3, y3); for (let j = 1; j < 6; j++) { const f = Math.sin(c.sd + j * 7.7 + Math.floor(p * 3) * 2.1) * 9; ctx.lineTo(x3 + ((x4 - x3) * j) / 6 - ((y4 - y3) / L9) * f, y3 + ((y4 - y3) * j) / 6 + ((x4 - x3) / L9) * f); } ctx.lineTo(x4, y4); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(); } ctx.globalAlpha = 1; }
    // 视野：身后和远处是暗的
    const cx = me.x; const cy = me.y - 14; const R = 1200; const half = 1.15; const dk = darkT > 0; const fogy = wx.k === 'fog'; const far = dk ? 210 : SEE * wx.see + 80; const veil = fogy ? '112,136,148' : wx.k === 'moon' ? '8,18,46' : '4,11,12';
    if (!look) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, me.face + half, me.face - half + Math.PI * 2); ctx.closePath(); ctx.fillStyle = `rgba(4,11,12,${fogy ? 0.2 : 0.34})`; ctx.fill();
    const g = ctx.createRadialGradient(cx, cy, dk ? 60 : fogy ? 90 : 130, cx, cy, far); g.addColorStop(0, `rgba(${veil},0)`); g.addColorStop(1, dk ? 'rgba(3,7,14,.95)' : `rgba(${veil},${fogy ? 0.86 : 0.72})`); ctx.fillStyle = g; ctx.fillRect(cam.x - vw, cam.y - vh, vw * 2, vh * 2); } // 搭营地时镜头拉远看全，不压暗
    for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; const p = (clock - t.at) / 620; if (p >= 1) { texts.splice(i, 1); continue; } ctx.globalAlpha = 1 - p * p; tx(t.t, t.x, t.y - p * 24, t.s, t.c, 'center', 900, true); ctx.globalAlpha = 1; }
    for (const e of exits) if (inV(e)) tx(e.until ? `${e.name} · 还停 ${Math.max(0, Math.ceil((e.until - clock) / 1000))} 秒` : e.open ? `撤离点 · ${e.name}` : `${e.name}（要拉闸）`, e.x, e.y + e.r + 14, 12, e.open ? G : '#ffb454', 'center', 800, true);
    st.at(); wild.sky(w, h); M?.sky?.(w, h); if (clock - flashAt < 420) { ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - (clock - flashAt) / 420)})`; ctx.fillRect(0, 0, w, h); } shake *= 0.86; if (shake < 0.3) shake = 0; view = { ox, oy };
  }
  let view = { ox: 0, oy: 0 };
  const shadow = (x, y, a, b) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, b / a); ctx.beginPath(); ctx.arc(0, 0, a, 0, 6.29); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore(); };
  // 地上的枪和补给：脚下一圈光、一道光柱，走近了写名字
  const drawLoot = (o) => {
    const g = o.t === 'gun' ? o.g : null; const c = g ? (g.sp ? '255,196,64' : '88,180,255') : '29,242,160'; const p = 0.5 + 0.5 * Math.sin(clock / 300 + o.x); const pop = clamp((clock - o.at) / 260, 0, 1); const y = o.y - (g ? 12 : 9) - p * 3 - Math.sin(pop * Math.PI) * 20;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.4); const r = g ? 40 : 22; const l = ctx.createRadialGradient(0, 0, 0, 0, 0, r); l.addColorStop(0, `rgba(${c},${0.55 + p * 0.2})`); l.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = l; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
    if (g) { const hh = g.sp ? 120 : 74; const b = ctx.createLinearGradient(0, o.y - hh, 0, o.y); b.addColorStop(0, `rgba(${c},0)`); b.addColorStop(1, `rgba(${c},${g.sp ? 0.5 : 0.32})`); ctx.fillStyle = b; ctx.fillRect(o.x - 9, o.y - hh, 18, hh); }
    const i = img(g ? g.img : o.t === 'ar' ? '/sprites/raid/eq_armor_blue.webp' : o.t === 'ammo' ? GK[ammo >= 1 ? 'ammo2' : 'ammo1'].img : THROWS.find((q) => q.key === thr[0]).img); if (ok(i)) { const k = (g ? 58 : 26) / Math.max(i.width, i.height); ctx.drawImage(i, o.x - (i.width * k) / 2, y - (i.height * k) / 2, i.width * k, i.height * k); }
    if (g && nearGun() !== o && hyp(o.x - me.x, o.y - me.y) < 190) tx(g.name, o.x, o.y - (g.sp ? 44 : 36), 12.5, g.sp ? GOLD : '#dff1ff', 'center', 800, true);
  };
  // 怪的身子：有步态图就按走了多远换格，没有就用原来的图晃一晃
  const foeBody = (z, still = false) => { const src = foeSheet(z.f.img); const sh = src && img(src); if (sh && ok(sh)) { const fh = z.f.w * 0.8 * (z.f.boss ? 1.05 : 1); const run = !still && z.go > 8; const by = run ? 0 : Math.sin(clock / 420 + z.wob) * 0.012; return { h: fh, bob: 0, draw: () => { ctx.save(); ctx.scale(1, 1 + by); foeFrame(ctx, src, sh, z.ph, run, fh); ctx.restore(); } }; } const i = img(z.f.img); if (!ok(i)) return null; const fw = z.f.w; const fh = (fw * i.height) / i.width; return { h: fh, bob: still ? 0 : z.go > 8 ? Math.abs(Math.sin(z.ph * 6.283)) * 3 : Math.sin(clock / 400 + z.wob), draw: () => ctx.drawImage(i, -fw / 2, -fh * 0.97, fw, fh) }; };
  // 倒下：往挨打的反方向摔倒，再化成一股烟
  function drawFall(f) { const { z } = f; const b = foeBody(z, true); if (!b) return; const p = clamp((clock - f.at) / 330, 0, 1); const e = p * p; ctx.save(); ctx.globalAlpha = clamp((760 - (clock - f.at)) / 260, 0, 1); shadow(z.x, z.y, z.f.w * 0.3 * (1 + e * 0.5), 7); ctx.translate(z.x + f.side * e * 14, z.y - Math.sin(p * Math.PI) * 6); ctx.rotate(f.side * e * 1.45); if (z.dir > 0) ctx.scale(-1, 1); b.draw(); ctx.restore(); ctx.globalAlpha = 1; }
  function drawFoe(z) {
    const b = foeBody(z); if (!b) return; const fw = z.f.w; const fh = b.h; const fly = z.f.fly ? 14 + Math.sin(clock / 160 + z.wob) * 4 : 0; const wind = z.wind ? 1 - z.wind / z.windMax : 0; ctx.globalAlpha = Math.min(1, z.va); shadow(z.x, z.y, fw * 0.3, 7); const hurtP = clamp(1 - (clock - z.hurtAt) / 190, 0, 1); const back = z.hurtA != null ? Math.sign(Math.cos(z.hurtA)) * hurtP * 0.2 : 0; const cold = z.frz > clock; const dizzy = z.stun > clock;
    if (z.el) { const c = ELITE[z.el].c; ctx.save(); ctx.translate(z.x, z.y - 2); ctx.scale(1, 0.36); ctx.beginPath(); ctx.arc(0, 0, fw * 0.5, 0, 6.29); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
    if (z.wind) pic(RING, z.x - fw * 0.5, z.y - fw * 0.22, fw, fw * 0.5);
    ctx.save(); ctx.translate(z.x + (dizzy ? Math.sin(clock / 90) * 2 : 0), z.y - fly - b.bob); ctx.rotate(back); if (z.dir > 0) ctx.scale(-1, 1); ctx.rotate(-wind * 0.22); b.draw(); if (clock - z.hurtAt < 70 || cold) { ctx.globalAlpha = 0.45 * z.va; ctx.globalCompositeOperation = 'lighter'; b.draw(); ctx.globalCompositeOperation = 'source-over'; } ctx.restore();
    if (z.cold > 0.1 && !cold) { ctx.globalAlpha = 0.5 * z.cold * z.va; const i = img(ICE); if (ok(i)) ctx.drawImage(i, z.x - fw * 0.45, z.y - fw * 0.24, fw * 0.9, fw * 0.44); }
    if (cold) { ctx.globalAlpha = 0.6 * z.va; const i = img(ICE); if (ok(i)) ctx.drawImage(i, z.x - fw * 0.6, z.y - fw * 0.36, fw * 1.2, fw * 0.62); } if (z.burn > clock) { ctx.globalAlpha = 0.8 * z.va; for (let j = 0; j < 4; j++) { const q = ((clock / 420 + j / 4) % 1); ctx.beginPath(); ctx.arc(z.x + Math.sin(j * 2.4 + clock / 200) * fw * 0.24, z.y - fh * (0.15 + q * 0.7), 5.5 * (1 - q) + 1, 0, 6.29); ctx.fillStyle = q < 0.4 ? '#ffd257' : '#ff7a2e'; ctx.fill(); } }
    ctx.globalAlpha = Math.min(1, z.va); const top = z.y - fh - fly; if (z.el) tx(z.f.name, z.x, top - 14, 12, ELITE[z.el].c, 'center', 800, true); if (z.hp < z.max || z.f.boss || z.pl) { const bw = z.f.boss ? 84 : 40; const by = top - 6; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(z.x - bw / 2 - 1, by - 1, bw + 2, 6); ctx.fillStyle = '#f04b42'; ctx.fillRect(z.x - bw / 2, by, (bw * Math.max(0, z.hp)) / z.max, 4); if (z.pl) { ctx.fillStyle = z.pl === 2 ? '#b98cff' : '#58b4ff'; for (let j = 0; j < 3; j++) ctx.fillRect(z.x - bw / 2 + (j * (bw + 2)) / 3, by - 5, (bw + 2) / 3 - 2, 3); } }
    if (dizzy) for (let j = 0; j < 3; j++) { const q = clock / 260 + j * 2.09; ctx.beginPath(); ctx.arc(z.x + Math.cos(q) * 15, top + 2 + Math.sin(q) * 5, 3, 0, 6.29); ctx.fillStyle = GOLD; ctx.fill(); }
    if (z.mark > clock) { const m = fw * 0.36; const cy = z.y - fly - fh * 0.5; ctx.strokeStyle = RED; ctx.lineWidth = 2.5; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(z.x + a * m, cy + c * (m - 8)); ctx.lineTo(z.x + a * m, cy + c * m); ctx.lineTo(z.x + a * (m - 8), cy + c * m); ctx.stroke(); } }
    if (z.bang && clock - z.bang < 700) tx('!', z.x, top - 16, 22, '#ff5a4e', 'center', 900, true); ctx.globalAlpha = 1;
  }
  function drawMe() {
    if (me.tun) return; // 在地道里
    const sh = WALK && ok(img(WALK)) ? img(WALK) : null; const i = img(HERO); if (!sh && !ok(i)) return; const mh = 72; const mw = ok(i) ? (mh * i.width) / i.height : mh; const rec = clock - me.shotAt < 90 ? 1 - (clock - me.shotAt) / 90 : 0; const run = me.moving && me.go > 12; shadow(me.x, me.y, 19, 7);
    if (endWhy === 'dead') { const p = clamp((clock - endAt) / 380, 0, 1); ctx.save(); ctx.translate(me.x, me.y); ctx.rotate(-me.dir * p * p * 1.5); if (me.dir < 0) ctx.scale(-1, 1); if (sh) drawFrame(ctx, sh, 6, 0, mh); else ctx.drawImage(i, -mw / 2, -mh, mw, mh); ctx.restore(); return; }
    if (me.rollT > 0) { const p = 1 - me.rollT / 270; ctx.save(); ctx.translate(me.x, me.y - mh * 0.36); ctx.rotate((Math.cos(me.rollA) >= 0 ? 1 : -1) * p * 6.283); if (me.dir < 0) ctx.scale(-1, 1); if (sh) drawBall(ctx, sh, 6, 5, mh); else { ctx.globalAlpha = 0.85; ctx.drawImage(i, -mw * 0.42, -mh * 0.42, mw * 0.84, mh * 0.84); } ctx.restore(); ctx.globalAlpha = 1; return; }
    const hurtP = clamp(1 - (clock - me.hurtAt) / 200, 0, 1); const lean = -Math.sign(Math.cos(me.hurtA || 0)) * hurtP * 0.18; const sw = run && !sh ? Math.sin(me.ph * 6.283) : 0;
    ctx.save(); ctx.translate(me.x - Math.cos(me.face) * rec * 4, me.y - Math.abs(sw) * 4 - Math.sin(me.face) * rec * 2); ctx.rotate(lean); if (me.dir < 0) ctx.scale(-1, 1); if (sh) { const up = clock - (me.rollAt || -1e9) - 270; const sy = (up >= 0 && up < 160 ? 1 - Math.sin((up / 160) * 3.14) * 0.1 : 1) * (run ? 1 : 1 + Math.sin(clock / 480) * 0.01) * (me.medT ? 0.95 : 1); ctx.scale(2 - sy, sy); const body = () => drawBent(ctx, sh, 6, run ? 1 + legs(me.ph) : 0, mh, bend(me, clock, { run, rec, hurt: hurtP, loot: panel?.t === 'loot' })); body(); if (hurtP > 0.6) { ctx.globalAlpha = 0.4; ctx.globalCompositeOperation = 'lighter'; body(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } } else { ctx.rotate(sw * 0.05); ctx.drawImage(i, -mw / 2, -mh, mw, mh); } ctx.restore();
    if (me.sh > 2) { ctx.beginPath(); ctx.arc(me.x, me.y - 32, 42, 0, 6.29); ctx.strokeStyle = `rgba(120,215,255,${0.25 + me.sh / 40})`; ctx.lineWidth = 3; ctx.stroke(); }
    if (rec > 0.2) { const a = me.face; ctx.save(); ctx.translate(me.x + Math.cos(a) * 24, me.y - 22 + Math.sin(a) * 16); ctx.rotate(a); const m = img(FLASH); const k = goldGun ? 1.35 : 1; if (ok(m)) ctx.drawImage(m, -4, -11 * k, 33 * k, 22 * k); if (goldGun) { const g = ctx.createRadialGradient(12, 0, 0, 12, 0, 26); g.addColorStop(0, 'rgba(255,214,90,.75)'); g.addColorStop(1, 'rgba(255,214,90,0)'); ctx.fillStyle = g; ctx.fillRect(-16, -28, 58, 56); } ctx.restore(); }
    if (me.chg) { const a = me.face; const k = me.chg / 1200; const x = me.x + Math.cos(a) * 34; const y = me.y - 22 + Math.sin(a) * 22; const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + 14 * k); g.addColorStop(0, `rgba(190,240,255,${0.4 + 0.6 * k})`); g.addColorStop(1, 'rgba(80,190,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 24, y - 24, 48, 48); }
    const ring = me.medT ? 1 - me.medT / 2200 : me.relT ? 1 - me.relT / me.relMax : null; if (ring != null) { ctx.beginPath(); ctx.arc(me.x, me.y - 90, 13, -Math.PI / 2, -Math.PI / 2 + 6.283 * ring); ctx.strokeStyle = G; ctx.lineWidth = 4; ctx.stroke(); glyph(me.medT ? 'med' : 'reload', me.x, me.y - 90, 12, '#fff'); }
  }

  const round2 = (c, k, { on: act = false, num = null, hot = false } = {}) => { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 6.29); ctx.fillStyle = hot ? 'rgba(29,242,160,.28)' : act ? 'rgba(255,255,255,.3)' : 'rgba(10,18,18,.46)'; ctx.fill(); ctx.strokeStyle = hot ? G : 'rgba(235,245,240,.6)'; ctx.lineWidth = hot ? 2.4 : 1.5; ctx.stroke(); if (k) glyph(k, c[0], c[1], c[2] * 0.95, hot ? G : '#f2f7f5'); if (num != null) { const r = 8.5 * st.u; ctx.beginPath(); ctx.arc(c[0] + c[2] * 0.75, c[1] + c[2] * 0.72, r, 0, 6.29); ctx.fillStyle = 'rgba(8,14,15,.9)'; ctx.fill(); tx(String(num), c[0] + c[2] * 0.75, c[1] + c[2] * 0.72 + 0.5, 11 * st.u, '#fff', 'center', 900); } };
  // 新手提示（12-23）：直接写在草地上看不清，垫一条深色底；字一直是实的，只让左边的绿条一闪一闪
  const hint = (t, x, y) => { const s = 14 * st.u; const a = st.wide(t, s, 800) + 24 * st.u; const b = 23 * st.u; const X = Math.min(x - a / 2, w - a - 6); ctx.fillStyle = 'rgba(6,14,14,.78)'; ctx.fillRect(X, y - b / 2, a, b); ctx.globalAlpha = 0.65 + 0.35 * Math.sin(clock / 260); ctx.fillStyle = G; ctx.fillRect(X, y - b / 2, 3, b); ctx.globalAlpha = 1; tx(t, X + a / 2 + 1, y + 0.5, s, '#fff', 'center', 800); };
  // 字后面的深色底，两头（或右头）渐隐，不像一块补丁
  const shade = (x, y, a, b, both, k = 0.6) => { const g = ctx.createLinearGradient(x, 0, x + a, 0); const c = `rgba(6,14,14,${k})`; g.addColorStop(0, both ? 'rgba(6,14,14,0)' : c); g.addColorStop(both ? 0.25 : 0.6, c); if (both) g.addColorStop(0.75, c); g.addColorStop(1, 'rgba(6,14,14,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, a, b); };
  function drawHud() {
    const { u, R: IR, TL } = st; const L = LAY(); const left = Math.max(0, LIMIT - playT / 1000); const top = 10; const cx = w / 2; const calm9 = !panel; const bld = calm9 && !!M?.building; // bld：正在搭营地，准星、方位条、小地图都让开
    // 受伤红边、血少红边
    const hr = clock - me.hurtAt; const lowHp = me.hp < 30; if (hr < 420 || lowHp) { const a = Math.max(hr < 420 ? 0.5 * (1 - hr / 420) : 0, lowHp ? 0.2 + 0.1 * Math.sin(clock / 200) : 0); const g = ctx.createRadialGradient(cx, h / 2, h * 0.45, cx, h / 2, w * 0.6); g.addColorStop(0, 'rgba(200,20,16,0)'); g.addColorStop(1, `rgba(200,20,16,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    // 挨打的方向、看不见的脚步
    const hx = me.x * Z + view.ox; const hy = (me.y - 20) * Z + view.oy; const arc = (a, r, c, s, lw) => { ctx.beginPath(); ctx.arc(hx, hy, r, a - s, a + s); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.stroke(); };
    if (hr < 900) arc(me.hurtA, 78 * u, `rgba(255,64,54,${1 - hr / 900})`, 0.4, 7);
    for (const z of foes) if (z.st === 'chase' && z.va < 0.3) { const d = hyp(z.x - me.x, z.y - me.y); if (d < 400) arc(Math.atan2(z.y - me.y, z.x - me.x), 104 * u, `rgba(255,170,80,${0.75 * (1 - d / 430)})`, 0.12, 5); }
    // 准星和命中标记
    if (!bld) { const ax = hx + Math.cos(me.face) * 96 * u; const ay = hy + Math.sin(me.face) * 96 * u; const spread = 5 + Math.max(0, 1 - (clock - me.shotAt) / 200) * 5; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.6; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(ax + p * spread, ay + q * spread); ctx.lineTo(ax + p * (spread + 6), ay + q * (spread + 6)); ctx.stroke(); }
    if (clock - (me.markAt || -1e9) < 130) { ctx.strokeStyle = clock - (me.killAt || -1e9) < 260 ? RED : '#fff'; ctx.lineWidth = 2.6; for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.beginPath(); ctx.moveTo(ax + p * 6, ay + q * 6); ctx.lineTo(ax + p * 13, ay + q * 13); ctx.stroke(); } }
    }
    // 顶上的方位条
    if (!bld) {
    const cw = Math.min(w * 0.36, 330 * u, (w / 2 - st.TR - 168 * u) * 2); /* 右上角还有密码卡、击倒 */ ctx.save(); ctx.beginPath(); ctx.rect(cx - cw / 2, top - 4, cw, 34 * u); ctx.clip(); shade(cx - cw / 2, top - 4, cw, 23 * u, true, 0.5); const deg = ((me.face * 180) / Math.PI + 90 + 720) % 360;
    for (let a = Math.floor((deg - 75) / 15) * 15; a <= deg + 75; a += 15) { const x = cx + ((a - deg) * cw) / 140; const n = (a + 360) % 360; const nm = { 0: '北', 45: '东北', 90: '东', 135: '东南', 180: '南', 225: '西南', 270: '西', 315: '西北' }[n]; ctx.globalAlpha = Math.max(nm ? 0.7 : 0.3, 1 - Math.abs(a - deg) / 70); if (nm) tx(nm, x, top + 8 * u, (nm.length > 1 ? 12 : 14) * u, n === 0 ? G : '#fff', 'center', 800, true); else { ctx.fillStyle = '#fff'; ctx.fillRect(x - 0.5, top + 3 * u, 1, 8 * u); } }
    ctx.globalAlpha = 1; for (const e of exits) if (e.open) { let d2 = (Math.atan2(e.y - me.y, e.x - me.x) * 180) / Math.PI + 90 - deg; while (d2 > 180) d2 -= 360; while (d2 < -180) d2 += 360; const x = clamp(cx + (d2 * cw) / 140, cx - cw / 2 + 6, cx + cw / 2 - 6); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - 6, top + 19 * u); ctx.lineTo(x + 6, top + 19 * u); ctx.lineTo(x, top + 26 * u); ctx.closePath(); ctx.fill(); } ctx.restore();
    }
    // 小地图、剩余时间、在哪
    if (!bld) {
    const ms = 104 * u; const mx = TL; const my = top; ctx.save(); ctx.beginPath(); ctx.rect(mx, my, ms, ms); ctx.clip(); ctx.fillStyle = '#17211f'; ctx.fillRect(mx, my, ms, ms); const mz = ms / 760; const px = (x) => mx + ms / 2 + (x - me.x) * mz; const py = (y) => my + ms / 2 + (y - me.y) * mz; if (mini) ctx.drawImage(mini, px(0), py(0), W * mz, H * mz);
    for (const b of boxes) if (b.locked) { ctx.fillStyle = b.kind === 'lost' ? G : b.kind === 'red' ? RED : '#ffb454'; ctx.fillRect(px(b.x) - 2, py(b.y) - 2, 4, 4); }
    const flag = (x, y, c) => { const X = clamp(px(x), mx + 5, mx + ms - 5); const Y = clamp(py(y), my + 5, my + ms - 5); ctx.fillStyle = c; ctx.fillRect(X - 3.5, Y - 3.5, 7, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(X - 3.5, Y - 3.5, 7, 7); }; for (const b of boxes) if ((b.kind === 'air' && !b.open) || b.kind === 'mate') flag(b.x, b.y, b.kind === 'air' ? GOLD : G); for (const o of loots) if (o.t === 'gun') flag(o.x, o.y, o.g.sp ? GOLD : '#58b4ff'); for (const b of marks) if (!b.open) flag(b.x, b.y, '#c79bff'); if (!vault.done) flag(vault.x, vault.y, '#c98a2b'); for (const c of scenes) if (!c.done) flag(c.x, c.y, '#5cd0ff');
    wild.mini(px, py, [mx, my, mx + ms, my + ms], fit); M?.mini?.(px, py, [mx, my, mx + ms, my + ms], flag); for (const z of foes) if (z.va > 0.4 || (z.st === 'chase' && hyp(z.x - me.x, z.y - me.y) < 330)) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(px(z.x), py(z.y), z.f.boss ? 4.5 : 2.8, 0, 6.29); ctx.fill(); }
    for (const e of exits) { const ex = clamp(px(e.x), mx + 7, mx + ms - 7); const ey = clamp(py(e.y), my + 7, my + ms - 7); ctx.fillStyle = e.open ? G : '#ffb454'; ctx.beginPath(); ctx.moveTo(ex, ey - 6); ctx.lineTo(ex + 5, ey + 4); ctx.lineTo(ex - 5, ey + 4); ctx.closePath(); ctx.fill(); }
    ctx.translate(mx + ms / 2, my + ms / 2); ctx.rotate(me.face + Math.PI / 2); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, ms * 0.36, -Math.PI / 2 - 1.1, -Math.PI / 2 + 1.1); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.restore(); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.strokeRect(mx + 0.5, my + 0.5, ms, ms);
    { const c = M?.clockTx?.() || [`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, left < 60 ? RED : '#fff']; tx(c[0], mx, my + ms + 14 * u, (M ? 15 : 17) * u, c[1], 'left', 900, true); } const area = BUILDINGS.reduce((a, b) => (hyp(b.x - me.x, b.y - me.y) < hyp(a.x - me.x, a.y - me.y) ? b : a)); if (!M) tx(area.name, mx + ms, my + ms + 14 * u, 12 * u, '#dfeae5', 'right', 700, true);
    // 左边：3 张契约（做完的变绿）
    const goals = scenes.filter((c) => !c.done); if (calm9 && cons.length + goals.length) { shade(mx - 6 * u, my + ms + 25 * u, 236 * u, (cons.length + goals.length + (stat.help ? 1 : 0)) * 17 * u + 3 * u, false); goals.forEach((c, i) => { const y = my + ms + 35 * u + (cons.length + (stat.help ? 1 : 0) + i) * 17 * u; ctx.fillStyle = '#5cd0ff'; ctx.fillRect(mx, y - 5 * u, 2.5, 10 * u); st.dotTx(c.k === 'eng' ? `对讲机：找「${c.q.title}」的箱子` : `石门：${c.q.sum} = ？`, mx + 8, y, 220 * u, 12 * u, '#bfeeff', 'left', 800); }); const x9 = live(); cons.forEach((c, i) => { const n = progress(c, x9); const done = n >= c.n; const y = my + ms + 35 * u + i * 17 * u; ctx.fillStyle = done ? G : 'rgba(255,255,255,.55)'; ctx.fillRect(mx, y - 5 * u, 2.5, 10 * u); st.dotTx(`${c.text}${c.n > 1 && c.k !== 'worth' && !done ? `  ${n}/${c.n}` : ''}${done && c.end ? '（带出去才算）' : ''}`, mx + 8, y, 220 * u, 12 * u, done ? G : '#e2ece8', 'left', 700); }); if (stat.help) tx(`带着${mate.name}的背包`, mx + 8, my + ms + 35 * u + cons.length * 17 * u, 12 * u, GOLD, 'left', 800, true); }
    }
    if (darkT > 0 && !(ban && ui - ban.at < 2800)) tx(`停电 ${Math.ceil(darkT / 1000)} 秒`, cx, top + 78 * u, 13 * u, '#8fb8ff', 'center', 800, true);
    // 右上：退出、带着多少、击倒
    const rx = w - st.TR; const qs = 30 * u; box(rx - qs, top, qs, qs, 'rgba(8,14,15,.55)'); glyph('x', rx - qs / 2, top + qs / 2, 14 * u, '#fff'); if (!full()) hit(rx - qs - 8, top - 8, qs + 16, qs + 16, () => { if (panel?.t === 'q') return; T.clear(); panel = { t: 'quit', at: clock }; sfx.tap(); });
    tx(money(value(bag) + value(safe)), rx - qs - 12, top + 9 * u, 18 * u, GOLD, 'right', 900, true); if (!bld) tx(`密码卡 ${pass}　击倒 ${stat.kills}`, rx - qs - 12, top + 26 * u, 12 * u, '#d5e2dc', 'right', 700, true);
    feed.forEach((f, i) => { const p = clock - f.at; if (p > 3200) return; ctx.globalAlpha = Math.min(1, (3200 - p) / 500); tx(`击倒 ${f.t}`, w - IR, top + 48 * u + i * 19 * u, 12.5 * u, '#ff8a7d', 'right', 800, true); ctx.globalAlpha = 1; });
    if (exitAt && !ended) { const s = Math.max(0, (HOLD() - exitT) / 1000); const ey = h * 0.27; tx('正在撤离', cx, ey - 26 * u, 14 * u, G, 'center', 800, true); tx(s.toFixed(1), cx, ey + 3, 38 * u, '#fff', 'center', 900, true); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(cx - 90 * u, ey + 26 * u, 180 * u, 5); ctx.fillStyle = G; ctx.fillRect(cx - 90 * u, ey + 26 * u, 180 * u * clamp(exitT / HOLD(), 0, 1), 5); }
    if (ban && ui - ban.at < 2800 && !full() && !exitAt) { const p = ui - ban.at; const a = Math.min(1, p / 180, (2800 - p) / 350); const by = h * (M ? 0.33 : 0.24); ctx.globalAlpha = a; const g = ctx.createLinearGradient(cx - 230 * u, 0, cx + 230 * u, 0); g.addColorStop(0, 'rgba(6,14,14,0)'); g.addColorStop(0.5, 'rgba(6,14,14,.82)'); g.addColorStop(1, 'rgba(6,14,14,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 230 * u, by - 26 * u, 460 * u, 60 * u); tx(ban.t, cx - (1 - a) * 30, by - 5 * u, 25 * u, ban.c, 'center', 900, true); if (ban.s) tx(ban.s, cx, by + 20 * u, 13 * u, '#e4eeea', 'center', 700, true); ctx.globalAlpha = 1; }
    if (note && ui < note.until && !full()) { const s = 14 * u; ctx.globalAlpha = Math.min(1, (note.until - ui) / 300); const nw = st.wide(note.t, s, 800) + 34; const ny = exitAt ? h * 0.27 + 42 * u : top + (M ? 82 : 34) * u; const nh = 28 * u; ctx.fillStyle = 'rgba(6,14,14,.72)'; ctx.fillRect(cx - nw / 2, ny, nw, nh); ctx.fillStyle = note.c; ctx.fillRect(cx - nw / 2, ny, 3, nh); tx(note.t, cx, ny + nh / 2 + 0.5, s, note.c, 'center', 800); ctx.globalAlpha = 1; }
    if (!calm9) return; M?.hud?.(L, { cx, top, view, Z }); if (bld) { M.bar(); return; }
    // 下面正中：护甲三格 + 血条
    const bw = 190 * u; const bx = cx - bw / 2; const by = h - 24 * u; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, by, bw, 8 * u); ctx.fillStyle = lowHp ? RED : '#f4f8f6'; ctx.fillRect(bx, by, (bw * me.hp) / me.max, 8 * u); for (let i = 0; i < 3; i++) { const sw = (bw - 6) / 3; const p = clamp((me.ar - (i * me.arMax) / 3) / (me.arMax / 3), 0, 1); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx + i * (sw + 3), by - 8 * u, sw, 5 * u); ctx.fillStyle = ['#c3d0ca', '#58b4ff', '#b98cff'][arm]; ctx.fillRect(bx + i * (sw + 3), by - 8 * u, sw * p, 5 * u); } if (me.sh > 1) { ctx.fillStyle = '#7fe0ff'; ctx.fillRect(bx, by - 12 * u, (bw * me.sh) / 20, 2.5 * u); } tx(String(Math.ceil(me.hp)), bx - 7, by + 1, 16 * u, lowHp ? RED : '#fff', 'right', 900, true);
    // 摇杆
    let s0 = null; for (const t of T.values()) if (t.t === 'move') s0 = t; const [sx, sy] = s0 ? [s0.x0, s0.y0] : L.stick; const R0 = 48 * u; ctx.beginPath(); ctx.arc(sx, sy, R0, 0, 6.29); ctx.fillStyle = 'rgba(10,18,18,.28)'; ctx.fill(); ctx.strokeStyle = `rgba(235,245,240,${s0 ? 0.65 : 0.34})`; ctx.lineWidth = 1.5; ctx.stroke(); let kx = 0; let ky = 0; if (s0) { kx = s0.x - s0.x0; ky = s0.y - s0.y0; const m = hyp(kx, ky); if (m > R0) { kx *= R0 / m; ky *= R0 / m; } } ctx.beginPath(); ctx.arc(sx + kx, sy + ky, 20 * u, 0, 6.29); ctx.fillStyle = `rgba(240,248,244,${s0 ? 0.78 : 0.4})`; ctx.fill();
    M?.button?.();
    // 右下：开火、换弹、医疗、背包、弹药
    const firing = [...T.values()].some((t) => t.t === 'fire') || keys.has(' '); round2(L.fire, 'fire', { on: firing }); round2(L.reload, 'reload', { hot: me.mag <= 5 }); round2(L.med, 'med', { num: me.meds }); round2(L.bag, 'bag', { num: bag.length || null }); const thrB = (c, k) => { if (!k) return; round2(c, null, { num: me.thr[k] }); ctx.globalAlpha = me.thr[k] ? 1 : 0.35; fit(THROWS.find((q) => q.key === k).img, c[0] - c[2] * 0.62, c[1] - c[2] * 0.62, c[2] * 1.24, c[2] * 1.24); ctx.globalAlpha = 1; }; thrB(L.nade, thr[0]); thrB(L.nade2, thr[1]); if (is('rifle', 1)) { ctx.globalAlpha = me.gl ? 1 : 0.4; round2(L.tune, null, { hot: !!me.gl }); fit(PEA, L.tune[0] - L.tune[2] * 0.6, L.tune[1] - L.tune[2] * 0.6, L.tune[2] * 1.2, L.tune[2] * 1.2); ctx.globalAlpha = 1; tx('大豌豆', L.tune[0], L.tune[1] - L.tune[2] - 8 * u, 12 * u, me.gl ? G : DIM, 'center', 800, true); } if (is('lmg', 2) && me.heat > 0.03) { const c = L.fire; ctx.beginPath(); ctx.arc(c[0], c[1], c[2] + 5 * u, -1.57, -1.57 + 6.283 * me.heat); ctx.strokeStyle = me.heat > 0.75 ? RED : '#ffb454'; ctx.lineWidth = 4; ctx.stroke(); } if (me.chg) { const c = L.fire; ctx.beginPath(); ctx.arc(c[0], c[1], c[2] + 5 * u, -1.57, -1.57 + (6.283 * me.chg) / 1200); ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 4; ctx.stroke(); }
    const cd = clamp((clock - me.rollAt) / 2600, 0, 1); ctx.globalAlpha = cd < 1 ? 0.5 : 1; round2(L.roll, 'roll'); ctx.globalAlpha = 1; if (cd < 1) { ctx.beginPath(); ctx.arc(L.roll[0], L.roll[1], L.roll[2], -1.57, -1.57 + 6.283 * cd); ctx.strokeStyle = G; ctx.lineWidth = 2.5; ctx.stroke(); } if (me.ult || me.air) { const c = L.skill; const p = 1 + 0.06 * Math.sin(clock / 130); round2([c[0], c[1], c[2] * p], me.ult ? 'ult' : 'air', { hot: true, num: me.ult ? (me.ult > 1 ? me.ult : null) : me.air > 1 ? me.air : null }); tx(me.ult ? '火力覆盖' : '叫空投', c[0], c[1] - c[2] - 9 * u, 12 * u, me.ult ? '#ff9a5e' : GOLD, 'center', 900, true); }
    const mxx = L.reload[0] - L.reload[2] - 14 * u; const myy = L.reload[1]; tx(`/${MAG}`, mxx, myy + 5 * u, 13 * u, '#cdd9d4', 'right', 700, true); tx(String(me.mag), mxx - st.wide(`/${MAG}`, 13 * u) - 3, myy, 30 * u, me.mag <= 5 ? RED : me.gold ? GOLD : '#fff', 'right', 900, true); tx(me.gold ? '金色子弹' : ammo ? (ammo === 2 ? '紫色子弹' : '蓝色子弹') : gun.name, mxx, myy + 20 * u, 12 * u, me.gold ? GOLD : '#cdd9d4', 'right', 800, true); for (let i = 0; i < SPARE_MAX; i++) { const m = me.spare[i]; const x9 = mxx - (SPARE_MAX - i) * 11 * u + 2; ctx.fillStyle = m ? (m.gold ? GOLD : '#e6efeb') : 'rgba(0,0,0,.45)'; ctx.fillRect(x9, myy - 32 * u, 8 * u, 12 * u); if (!m) { ctx.strokeStyle = 'rgba(235,245,240,.45)'; ctx.lineWidth = 1; ctx.strokeRect(x9 + 0.5, myy - 32 * u + 0.5, 8 * u - 1, 12 * u - 1); } } if (me.loose) tx(`散 ${me.loose}`, mxx - SPARE_MAX * 11 * u - 3, myy - 26 * u, 12 * u, '#cdd9d4', 'right', 700, true); if (!me.mag && Math.floor(clock / 300) % 2) tx('换弹', L.reload[0], L.reload[1] - L.reload[2] - 11 * u, 13 * u, RED, 'center', 900, true);
    // 身上两把枪：点一下换到另一把
    if (slots[1]) { const [x, y, a, b] = L.swap; const o = slots[1 - cur]; ctx.fillStyle = 'rgba(8,16,16,.66)'; ctx.fillRect(x, y, a, b); ctx.strokeStyle = o.g.sp ? GOLD : LINE; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, a - 1, b - 1); fit(o.g.img, x + 5 * u, y + 3 * u, a - 10 * u, b - 6 * u); tx('换到', x + a / 2, y - 8 * u, 12 * u, '#fff', 'center', 800, true); hit(x - 5, y - 16 * u, a + 10, b + 22 * u, swapGun); }
    { const o = nearGun(); if (o) { const [x, y, a, b] = L.pick; ctx.fillStyle = 'rgba(6,14,14,.8)'; ctx.fillRect(x, y, a, b); ctx.fillStyle = o.g.sp ? GOLD : '#58b4ff'; ctx.fillRect(x, y, 3, b); fit(o.g.img, x + 7 * u, y + 5 * u, 40 * u, b - 10 * u); fitTx(`换枪 ${o.g.name}`, x + 52 * u, y + b / 2 + 0.5, a - 58 * u, 14.5 * u, '#fff', 'left', 800); hit(x - 8, y - 6, a + 16, b + 8, () => pickGun(o)); } }
    // 互动提示
    const lv9 = nearLever(); const nv = !lv9 && nearVault(); const nb = nearBox(); const ns = !lv9 && !nv && !nb ? M?.near?.() || wild.near() : null; const nr = !lv9 && !nv && !nb && !ns && nearRoom(); if (ns) actSpot(ns); else if (nb || lv9 || nv || nr) { const [x, y, a, b] = L.act; ctx.fillStyle = 'rgba(6,14,14,.76)'; ctx.fillRect(x, y, a, b); ctx.fillStyle = G; ctx.fillRect(x, y, 3, b); glyph(lv9 || nv || nr || nb.locked ? 'lock' : 'look', x + 21 * u, y + b / 2, 17 * u, G); fitTx(nr ? (card ? '刷门禁卡进机房' : '机房（要门禁卡）') : lv9 ? '拉开闸门' : nv ? (vault.on ? `守住 ${vault.n}/${vault.need}` : '破译花园密匣') : nb.locked && !['lost', 'mate', 'safe'].includes(nb.kind) ? `${BOX[nb.kind].name}（${costOf(nb)} 张密码卡）` : `${nb.locked ? '打开' : '搜索'} ${BOX[nb.kind].name}`, x + 38 * u, y + b / 2 + 0.5, a - 46 * u, 14.5 * u, '#fff', 'left', 800); hit(x - 8, y - 8, a + 16, b + 16, interact); }
    if (first && playT < 14000 && !stat.kills) { hint('按住往前推，走路', L.stick[0], L.stick[1] - R0 - 16 * u); hint('按住开火', L.fire[0], L.fire[1] + L.fire[2] + 14 * u); }
  }

  // 空地能做的事：和搜箱子同一个按钮。用掉什么、换到什么画在按钮上面，右边的小按钮换一组
  function actSpot(s) {
    const { u } = st; const [x, y, a, b] = LAY().act; const more = s.more ? 46 * u : 0; ctx.fillStyle = 'rgba(6,14,14,.8)'; ctx.fillRect(x, y, a, b); ctx.fillStyle = GOLD; ctx.fillRect(x, y, 3, b); fitTx(s.t, x + 12 * u, y + b / 2 + 0.5, a - 18 * u, 14.5 * u, '#fff', 'left', 800); hit(x - 6, y - 4, a + 6, b + 12, s.go);
    if (more) { ctx.fillStyle = 'rgba(6,14,14,.8)'; ctx.fillRect(x + a + 5 * u, y, more, b); ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.strokeRect(x + a + 5 * u + 0.5, y + 0.5, more - 1, b - 1); tx('换一件', x + a + 5 * u + more / 2, y + b / 2 + 0.5, 12 * u, '#fff', 'center', 800); hit(x + a + 2 * u, y - 4, more + 8 * u, b + 12, s.more); }
    if (s.from) { const c = 38 * u; const n = s.from.length + (s.to ? 1.6 : 0); const X = x; const Y = y + b + 6 * u; ctx.fillStyle = 'rgba(6,14,14,.8)'; ctx.fillRect(X, Y, n * c + 6 * u, c + 6 * u); s.from.forEach((k, i) => cell(X + 4 * u + i * c, Y + 4 * u, c - 3 * u, c - 3 * u, ITEMS[k], { QC })); if (s.to) { tx('换', X + 4 * u + (s.from.length + 0.3) * c, Y + c / 2 + 3 * u, 14 * u, GOLD, 'center', 900); cell(X + 4 * u + (s.from.length + 0.6) * c, Y + 4 * u, c - 3 * u, c - 3 * u, ITEMS[s.to], { QC }); } }
  }

  // ---------- 答题：面板在 raid-ask.js，外面的世界停住 ----------
  function drawQ() { const { u } = st; if (prep.on) { ctx.fillStyle = 'rgba(6,13,14,.72)'; ctx.fillRect(0, 0, w, h); } else drawFreeze(); Q.draw(panel); const top = Q.rect().y; if (top > 24 * u) { tx(prep.on ? '不着急，慢慢想' : '外面停住了，慢慢想', w / 2, top / 2 + 1, 13.5 * u, '#cfe0d9', 'center', 800, true); } }
  // 装备台：四样东西摆着，想拿哪件点哪件；右下角随时能出发
  function drawDesk() {
    const { u } = st; ctx.fillStyle = 'rgba(6,13,14,.86)'; ctx.fillRect(0, 0, w, h); const x0 = st.TL; const xr = w - st.R; const left = PREP - prep.i;
    ctx.fillStyle = G; ctx.fillRect(x0, 20 * u, 4, 38 * u); tx(mode ? `${mode.name} · 装备台` : '装备台', x0 + 14 * u, 31 * u, 23 * u, '#fff', 'left', 900); tx(left ? '点一件想带的，答对就拿走。不拿也能直接出发' : '挑好了，出发吧', x0 + 14 * u, 53 * u, 13.5 * u, '#cfe0d9', 'left', 700);
    for (let i = 0; i < PREP; i++) { const X = w - st.TR - (PREP - i) * 22 * u; box(X, 28 * u, 16 * u, 16 * u, i < prep.i ? 'rgba(255,255,255,.12)' : G, i < prep.i ? LINE : null, 3); } tx(`还能拿 ${left} 次`, w - st.TR - PREP * 22 * u - 8 * u, 36.5 * u, 13.5 * u, '#fff', 'right', 800);
    const xl = Math.max(st.L + 4, 12); const g = 12 * u; const y = Math.max(74 * u, st.CY + 10 * u); const ch = h - y - 72 * u; const cw = (xr - xl - g * 3) / 4;
    DESK.forEach((d, i) => { const x = xl + i * (cw + g); const n = taken[d.k] || 0; ctx.globalAlpha = left ? 1 : 0.5; cut(x, y, cw, ch, 'rgba(24,36,36,.96)', n ? G : 'rgba(210,235,225,.35)', 12); const is0 = Math.min(cw - 24 * u, ch - 82 * u); fit(d.img, x + (cw - is0) / 2, y + 8 * u, is0, is0); fitTx(`${d.name} ${d.get}`, x + cw / 2, y + ch - 54 * u, cw - 14 * u, 16 * u, '#fff', 'center', 900); fitTx(d.tip, x + cw / 2, y + ch - 32 * u, cw - 14 * u, 12.5 * u, '#b9c9c3', 'center', 700); ctx.globalAlpha = 1; if (n) { const t = n > 1 ? `拿到 ×${n}` : '拿到了'; const a = st.wide(t, 12.5 * u, 900) + 16 * u; ctx.fillStyle = G; ctx.fillRect(x + cw - a - 8 * u, y + 8 * u, a, 21 * u); tx(t, x + cw - a / 2 - 8 * u, y + 19 * u, 12.5 * u, '#06231a', 'center', 900); } if (left) { tx('点它答题', x + cw / 2, y + ch - 13 * u, 12.5 * u, G, 'center', 800); hit(x, y, cw, ch, () => pickDesk(d)); } });
    const gw = 190 * u; const by = h - 60 * u; tx(`身上：密码卡 ${pass} 张　备用弹匣 ${me.spare.length} 个　护甲 ${me.arMax}　医疗包 ${me.meds} 个${me.air ? '　空投 1 次' : ''}`, xl + 2, by + 23 * u, 13 * u, '#cfe0d9', 'left', 700); cut(xr - gw, by, gw, 46 * u, G, null, 11); tx(mode?.go || '出发', xr - gw / 2, by + 24 * u, 20 * u, '#06231a', 'center', 900); hit(xr - gw - 6, by - 6, gw + 12, 58 * u, depart);
  }
  const drawFreeze = () => { ctx.fillStyle = 'rgba(8,22,26,.35)'; ctx.fillRect(0, 0, w, h); };

  // ---------- 背包 / 搜箱子：整屏，安全箱、背包、箱子三列 ----------
  const grid = (gw, gh, x, y, c) => { for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) box(x + i * c, y + j * c, c - 2, c - 2, 'rgba(255,255,255,.045)', 'rgba(210,235,225,.14)'); };
  // 工坊还缺的材料：左上角一个小绿条
  const lackTag = (k, x, y) => { if (!(need[k] > 0)) return; const s = 12 * st.u; const a = st.wide('工坊', s, 900) + 8 * st.u; ctx.fillStyle = G; ctx.fillRect(x, y, a, 17 * st.u); tx('工坊', x + a / 2, y + 9 * st.u, s, '#06231a', 'center', 900); };
  const things = (list, x, y, c, fn) => { for (const it of list) { const X = x + it.x * c; const Y = y + it.y * c; const a = it.w * c - 2; const b = it.h * c - 2; cell(X, Y, a, b, ITEMS[it.k], { on: sel === it, QC }); lackTag(it.k, X, Y); hit(X, Y, a + 2, b + 2, () => fn(it)); } };
  const takeAll = () => { const { b } = panel; let n = 0; for (let i = b.seen - 1; i >= 0; i--) if (take(b, i, true)) n++; if (n) sfx.coin(); if (b.seen) say('背包满了，点背包里的东西丢掉一件', '#ffb454'); if (!b.items.length) close(); };
  function drawPack() {
    const { u, L: IL, R: IR, TL, CY } = st; const loot = panel.t === 'loot' ? panel.b : null; const inn = clamp((clock - panel.at) / 140, 0, 1); ctx.globalAlpha = inn; ctx.fillStyle = 'rgba(7,13,14,.9)'; ctx.fillRect(0, 0, w, h); const cols = SW + BW + (loot ? LW : 0); const gapX = 26 * u; const availW = w - IL - IR - 20 - gapX * (loot ? 2 : 1); const c = Math.min(74 * u, availW / cols, (h - 62 * u - 62 * u) / BH); const all = cols * c + gapX * (loot ? 2 : 1); const x0 = Math.max(IL + 4, (w - all) / 2); const y = 60 * u; const xb = Math.max(TL, x0 + SW * c + gapX); const xl = xb + BW * c + gapX; const ys = Math.max(y, CY + 22 * u); /* 安全箱在胶囊按钮下面，所以能贴到最左边 */ const head = (t, sub, x, col = '#fff', y1 = y) => { ctx.fillStyle = col; ctx.fillRect(x, y1 - 21 * u, 3, 13 * u); tx(t, x + 9, y1 - 14 * u, 13.5 * u, '#fff', 'left', 800); if (sub) tx(sub, x + 15 + st.wide(t, 13.5 * u, 800), y1 - 13.5 * u, 11 * u, DIM); };
    head('安全箱', '倒下不丢', x0, G, ys); grid(SW, SH, x0, ys, c); things(safe, x0, ys, c, fromSafe); ctx.strokeStyle = G; ctx.lineWidth = 1.2; ctx.strokeRect(x0 - 3, ys - 3, c * SW + 4, c * SH + 4); fit(HERO, x0, ys + c * SH + 8, c * SW, h - ys - c * SH - 22 * u);
    head('背包', `${bag.reduce((a, i) => a + i.w * i.h, 0)}/${BW * BH}`, xb); grid(BW, BH, xb, y, c); things(bag, xb, y, c, (it) => { sel = sel === it ? null : it; sfx.tap(); });
    if (loot) { head(BOX[loot.kind].name, loot.seen < loot.items.length ? '搜索中' : loot.items.length ? '点一下拿走' : '空了', xl, '#ffb454'); grid(LW, LH, xl, y, c); loot.items.forEach((o, i) => { const it = ITEMS[o.k]; const X = xl + o.x * c; const Y = y + o.y * c; const a = o.w * c - 2; const b = o.h * c - 2; if (i < loot.seen) { const pop = clamp((clock - (o.at || 0)) / 260, 0, 1); cell(X, Y, a, b, it, { QC }); lackTag(o.k, X, Y); if (pop < 1) { ctx.globalAlpha = 1 - pop; ctx.fillStyle = QC[it.q]; ctx.fillRect(X - 4 * pop, Y - 4 * pop, a + 8 * pop, b + 8 * pop); ctx.globalAlpha = inn; } hit(X, Y, a + 2, b + 2, () => { const j = loot.items.indexOf(o); take(loot, j); if (!loot.items.length) close(); }); } else { box(X, Y, a, b, '#111a1a', LINE); const now = i === loot.seen; const m = Math.min(a, b); if (now) { ctx.beginPath(); ctx.arc(X + a / 2, Y + b / 2, m * 0.33, -1.57, -1.57 + 6.28 * Math.max(0.03, loot.t / (420 + it.q * 230))); ctx.strokeStyle = G; ctx.lineWidth = 3; ctx.stroke(); } glyph('look', X + a / 2, Y + b / 2, m * 0.3, now ? '#fff' : '#4d5f58'); } }); }
    // 最下面一行：选中的东西 / 总价值，按钮
    const fy = h - 50 * u; const fh = 38 * u; const right = Math.min(w - IR, x0 + all); if (sel && bag.includes(sel)) { const it = ITEMS[sel.k]; const s0 = sel; tx(it.n, xb, fy + 11 * u, 15 * u, it.q ? QC[it.q] : '#dfe7e4', 'left', 800); tx(it.gun ? '带出去，进工坊学会一个本领就归你' : need[sel.k] > 0 ? `花园工坊还缺 ${need[sel.k]} 个` : `${QN[it.q]}　${money(it.v)}`, xb, fy + 29 * u, 12 * u, '#b9c9c3'); const bw2 = 82 * u; btn(xb + BW * c - bw2 * 2 - 10 * u, fy, bw2, fh, '放安全箱', () => toSafe(s0), { main: true, s: 14 * u }); btn(xb + BW * c - bw2, fy, bw2, fh, '丢掉', () => drop(s0), { s: 14 * u }); } else { tx('总价值', xb, fy + 20 * u, 12 * u, DIM); tx(money(value(bag) + value(safe)), xb + 44 * u, fy + 19 * u, 19 * u, GOLD, 'left', 900); }
    if (loot) { btn(right - 90 * u, fy, 90 * u, fh, '离开', close, { s: 14 * u }); btn(right - 90 * u * 2 - 10 * u, fy, 90 * u, fh, '全拿', takeAll, { main: true, off: !loot.seen, s: 14 * u }); } else btn(sel ? Math.min(right, w - st.TR) - 78 * u : right - 90 * u, sel ? y - 58 * u + 14 * u : fy, sel ? 78 * u : 90 * u, sel ? 30 * u : fh, '收起', close, { s: 14 * u });
    if (note && ui < note.until) { const s = 14 * u; const nw = st.wide(note.t, s, 800) + 30; const nx = Math.max(TL + nw / 2, w / 2); ctx.fillStyle = 'rgba(20,32,32,.96)'; ctx.fillRect(nx - nw / 2, 6, nw, 27 * u); ctx.fillStyle = note.c; ctx.fillRect(nx - nw / 2, 6, 3, 27 * u); tx(note.t, nx, 6 + 14 * u, s, note.c, 'center', 800); }
    ctx.globalAlpha = 1;
  }
  // 保险箱：三张卡选难度
  function drawTier() {
    const { u } = st; const { b } = panel; const inn = clamp((clock - panel.at) / 140, 0, 1); ctx.globalAlpha = inn; ctx.fillStyle = 'rgba(7,13,14,.9)'; ctx.fillRect(0, 0, w, h); tx('用几张密码卡开', w / 2, 34 * u, 24 * u, '#fff', 'center', 900); tx(pityLeft >= 1 ? '大红保底到了：打开这个箱子必出大红' : `还有 ${pass} 张密码卡，用得越多，里面的东西越好`, w / 2, 60 * u, 13.5 * u, pityLeft >= 1 ? '#ff7a6e' : DIM, 'center');
    const gap = 16 * u; const cw = Math.min(210 * u, (w - st.L - st.R - gap * 2 - 20) / 3); const ch = h - 158 * u; const x0 = w / 2 - (cw * 3 + gap * 2) / 2; const y = 84 * u;
    TIERS.forEach((t, i) => { const x = x0 + i * (cw + gap); const off = i + 1 > pass; const c = QC[t.q]; ctx.globalAlpha = inn * (off ? 0.35 : 1); cut(x, y, cw, ch, 'rgba(18,28,28,.95)', c, 14); ctx.fillStyle = c; ctx.fillRect(x, y, cw - 14, 4); tx(t.name, x + cw / 2, y + 34 * u, 22 * u, '#fff', 'center', 900); tx(t.sub, x + cw / 2, y + 60 * u, 13.5 * u, '#c8d6d0', 'center'); const R1 = BOX[t.roll]; const all = R1.q.reduce((a, v) => a + v, 0); const odd = (q) => { const p = R1.q.slice(q).reduce((a, v) => a + v, 0) / all; return Math.round((1 - (1 - p) ** ((R1.n[0] + R1.n[1]) / 2)) * 100); }; [[3, '出稀有'], [4, '出珍品'], [5, '出大红']].forEach(([q, n], j) => { const yy = y + (90 + j * 24) * u; tx(n, x + 22 * u, yy, 13 * u, QC[q], 'left', 800); tx(`${odd(q)}%`, x + cw - 22 * u, yy, 15 * u, '#fff', 'right', 900); }); const bh = 36 * u; const by = y + ch - bh - 14 * u; if (off) tx('密码卡不够', x + cw / 2, by + bh / 2, 13 * u, '#ffb454', 'center', 800); else { btn(x + 16 * u, by, cw - 32 * u, bh, '就选它', null, { main: true, s: 15 * u }); hit(x, y, cw, ch, () => tryTier(b, i)); } });
    ctx.globalAlpha = inn; btn(w / 2 - 60 * u, h - 56 * u, 120 * u, 38 * u, '先不开', close, { s: 14 * u }); ctx.globalAlpha = 1;
  }
  function drawQuit() { const { u } = st; ctx.fillStyle = 'rgba(5,10,11,.78)'; ctx.fillRect(0, 0, w, h); const cx = w / 2; tx('现在离开？', cx, h * 0.36, 24 * u, '#fff', 'center', 900); tx('背包里的物资会丢掉，安全箱里的留着', cx, h * 0.36 + 32 * u, 14 * u, '#b9c9c3', 'center'); btn(cx - 170 * u, h * 0.56, 160 * u, 46 * u, '离开', () => finish('quit'), { s: 16 * u }); btn(cx + 10 * u, h * 0.56, 160 * u, 46 * u, '继续行动', close, { main: true, s: 16 * u }); }
  function draw(dt) {
    w = st.w; h = st.h; Z = clamp(h / 430, 0.86, 1.9) * (gun.pierce ? 0.86 : 1); { const to = M?.look ? M.look.z / Z : 1; zoom += (to - zoom) * 0.2; if (Math.abs(to - zoom) < 0.004) zoom = to; Z *= zoom; } if (!ground) makeGround(); if (ended || panel?.t === 'quit') { ui += dt; if (ended) clock += dt; } else step(dt);
    if (dead) return; drawWorld(); if (panel?.t === 'q') { drawQ(); return; } if (panel?.t === 'desk') { drawDesk(); return; } drawHud(); if (panel?.t === 'quit') drawQuit(); else if (panel?.t === 'tier') drawTier(); else if (panel) drawPack();
    if (clock - cut2 < 900) { const p = (clock - cut2) / 900; const { u } = st; const a = Math.min(1, p * 6, (1 - p) * 5); ctx.globalAlpha = a; ctx.save(); ctx.beginPath(); ctx.moveTo(0, h * 0.24); ctx.lineTo(w, h * 0.12); ctx.lineTo(w, h * 0.72); ctx.lineTo(0, h * 0.84); ctx.closePath(); ctx.clip(); const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3a1408'); g.addColorStop(0.6, '#a83c14'); g.addColorStop(1, '#ff9a3c'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); fit(HERO, w * 0.06 + p * 40 * u, h * 0.06, h * 1.15, h * 1.15); tx('火力覆盖', w * 0.66 - p * 30 * u, h * 0.46, 54 * u, '#fff', 'center', 900, true); ctx.restore(); ctx.globalAlpha = 1; }
    if (intro > 0) { const { u } = st; const a = clamp(intro / 700, 0, 1); ctx.fillStyle = `rgba(5,9,10,${a * 0.94})`; ctx.fillRect(0, 0, w, h); if (intro > 300) { const n = Math.floor((2600 - intro) / 65); const x = w * 0.2; const y = h * 0.44; ctx.fillStyle = G; ctx.fillRect(x, y - 24 * u, 3, 92 * u); tx(map.name.slice(0, n), x + 18, y, 36 * u, '#fff', 'left', 900); tx((mode?.lines?.[0] || `搜集物资，去绿色撤离点。限时 ${LIMIT / 60} 分钟`).slice(0, Math.max(0, n - 4)), x + 18, y + 34 * u, 15 * u, '#b9c9c3', 'left', 600); tx((mode?.lines?.[1] ? mode.lines[1] : wx.tip ? `今天${snow && wx.k === 'rain' ? '下大雪' : wx.name}：${wx.tip}` : '行动开始').slice(0, Math.max(0, n - 18)), x + 18, y + 58 * u, 14 * u, G, 'left', 800); } }
    if (ended) { const { u } = st; const p = clamp((clock - endAt) / 500, 0, 1); ctx.fillStyle = `rgba(5,9,10,${0.75 * p})`; ctx.fillRect(0, 0, w, h); const good = endWhy === 'ok'; ctx.globalAlpha = p; tx(good ? M?.good || '撤离成功' : { time: '没赶上撤离', quit: '离开行动', dead: '倒下了' }[endWhy], w / 2, h * 0.46, 48 * u, good ? G : RED, 'center', 900); ctx.globalAlpha = 1; }
  }
  const wild = makeWild(); if (mode) M = mode.make(modeKit()); let dead = false; startBgm('spooky');
  // 给自动测试用的把手也在这里（me、foes、boxes……）
  desk(); intro = 0;
  return { Q, prep, wild, wx, zoom: () => ({ Z, ox: view.ox, oy: view.oy }), get M() { return M; }, op, solid, round, get left() { return LIMIT - playT / 1000; }, desk: DESK, pickDesk, depart, scenes, sceneAt, startScene, settleScene, get pass() { return pass; }, set pass(v) { pass = v; }, fireGl, chased, smokes, falls, room, openRoom, hitFoe, land, count, get spareN() { return me.spare.length; }, map, get gun() { return gun; }, loots, slots, others, marks, arcs, dropGun, dropBit, pickGun, nearGun, swapGun, equip, seen, get ammo() { return ammo; }, get cur() { return cur; }, vault, event, roll, throwNade, callAir, callUlt, tryTier, crack, get MAG() { return MAG; }, plan, get exitAt() { return exitAt; }, get playT() { return playT; }, get ended() { return ended; }, get end() { return endWhy; }, typeKey, draw, down, move, up, key, stop() { dead = true; stopMusic(); }, me, foes, boxes, exits, bag, safe, stat, step, interact, reload, tile, answer, finish, ask, wave, put, takeAll, lay: LAY, get panel() { return panel; }, set panel(v) { panel = v; }, get clock() { return clock; }, skip() { if (prep.on) depart(); intro = 0; }, late(s) { playT = (LIMIT - s) * 1000; }, get cam() { return { Z, ...view }; } };
}
// 这一局要用的图：大厅里就开始下
export const raidImages = (op, map = MAPS.town, gun = 'rifle') => [opImg(op, gun), sheetOf(op, gun), ...[...map.foes.map(([k]) => k), ...map.crew].map((k) => foeSheet(FOES[k].img)), ...THROWS.map((x) => x.img), '/sprites/battle/fx_ice_patch.webp', '/sprites/battle/fx_pea_shot.webp', '/sprites/battle/fx_re_delta_shot.webp', '/sprites/battle/fx_impact.webp', '/sprites/battle/fx_muzzle_flash.webp', '/sprites/battle/fx_poof.webp', '/sprites/battle/fx_acorn.webp', '/sprites/battle/fx_warn_ring.webp', SIGN, DOOR, '/sprites/hall1/flag.webp', ...spotImages(map.key === 'snow'), ...['eq_keycard', 'mod_mag', 'eq_armor_blue'].map((x) => `/sprites/raid/${x}.webp`), map.floor || '/sprites/ui/page_grass.webp', '/sprites/raid/nade.webp', ...new Set(mapImages(map)), '/sprites/battle/fx_explosion.webp', '/sprites/battle/fx_smoke.webp', ...(map.key === 'snow' ? ['/sprites/battle/fx_snowball_shot.webp', '/sprites/raid/sn_lake_v2.webp'] : []), ...new Set(Object.values(BOX).flatMap((b) => (b.img ? [b.img, b.open] : []))), ...new Set(map.foes.map(([k]) => FOES[k].img)), ...map.crew.map((k) => FOES[k].img), ...Object.values(ITEMS).map((i) => i.img)].filter(Boolean);
