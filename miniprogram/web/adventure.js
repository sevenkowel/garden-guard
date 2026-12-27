// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, Image } from '../dom/globals.js';
// 冒险地图：3 个世界 × 10 关
// 玩法：开合跳发射豌豆、深蹲发射坚果炮、举手挥臂扔星星镖；
// 铁桶 / 潜水僵尸只怕深蹲，气球 / 蝙蝠僵尸只怕举手——孩子要看僵尸换动作
// 房子有 5 颗心，僵尸啃到家门口会扣心；剩的心越多星星越多

import { LEVELS, WORLDS, ZTYPES, MOVES, PLANTS, plantDamage, BOSS_SKILL_TEXT, UPGRADE_COST, SHARD_COST, MAX_PLANT_LEVEL, ADV_MODES, ADV_MODE_KEYS, advTarget, advChallenge, ADV_STAR_TEXT, modeLevel, worldLook, advArt, BASE_Z, ADV_WIDE } from './data.js';
import * as S from './store.js';
import { poseHtml, plantSvg, plantImage, ztypeSvg, ztypeImage, ztypeImgUrl, seedSvg, cardSkill, uiIcon, sunSvg, PLANT_ART, gameIcon, iconImgUrl, starImg, starRow, isIcy, ICE_SLOW, skinCanvas, drawSkinned, skinFxOf, skinFxUrl, SKIN_FX, pill3, SEG_TRACK, segOn } from './art.js';
import { enter } from './playtime.js';
import { sfx, startMusic, stopMusic } from './sound.js';
import { toast, askPin, modal, esc } from './app.js';
import { runQuiz, learnQuiz } from './study.js';
import { yardLayer, fieldLayer, makeParticles } from './scene.js';
import { resultPanel, woodFrame, artBtn, cardTile, cardName } from './kit.js';
import { canCamera, canManual } from './platform.js';
import { ZARCH } from './monsters.js';
import { withLoad, watchImg } from './loading.js';
import { initFeel, advance, hitFeel, pose, deathPose, whiteOf, shadowAt, footPad } from './feel.js';

export const HEARTS = 5;
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Boss 分阶段：每个阶段只怕某一种动作（null = 都可以）
export const BOSS_PHASES = { giant: [null], batking: ['arms', 'jack'], kraken: ['jack', 'squat', 'arms'], houqing: [null], hanba: [null], yinggou: ['arms', 'jack'], jiangchen: ['jack', 'squat', 'arms'], redking: ['squat', 'jack'], baltan: ['arms', 'jack'], gomora: ['squat', 'arms'], zetton: ['jack', 'squat', 'arms'] };

// ---------- 难度换算 ----------
// 血量用「下」算：普通一发打掉 1，深蹲打铁桶 / 潜水 / Boss 打掉 2，暴击再 ×1.5。
// 每关大约要做 advTarget 个动作（和植物等级无关）。每只僵尸最多约 5.5 下，多出来的动作用多出僵尸来补；
// 出怪间隔、走路速度按「打倒一只要几秒」算（开合跳 1 秒、举手 1.25 秒、深蹲 1.6 秒），保证按正常节奏做得过来。
// 这些系数是用离线模拟调出来的：普通难度一般节奏全部能过，困难要做得快一点，噩梦后两个世界很难
const SQUAT_WEAK = new Set(['bucket', 'diver']);
const MV_SEC = { jack: 1.0, arms: 1.25, squat: 1.6, knee: 0.9, cross: 1.2, side: 1.9, rise: 2.2 };
const PER_ZOMBIE = 5.5;
// 打倒一只（units 下血）要几秒：按它怕的动作算；不挑动作的用开合跳（这关没有开合跳就用这关第一个动作）
const zSec = (t, units, moves) => { // 只给普通难度和图没到齐的难度用
  const z = ZTYPES[t];
  const mv = z.weak ? z.weak[0] : moves.includes('jack') ? 'jack' : moves[0];
  return Math.ceil(units / (SQUAT_WEAK.has(t) ? 2 : 1)) * MV_SEC[mv];
};
// 困难 / 噩梦的新关卡（12-24）：总量还按原来的动作量定，累的动作一个顶一个多（MOVES 的 load），所以实际次数会少一些
// 一只怪：普通动作约 5 下、累的动作约 3 下打倒；Boss 占四成。返回的 hits / bossUnits 是血量，sec 正常节奏要多久，least 三个动作里最少的那个要做几下
function newScale(lv, mode) {
  const M = ADV_MODES[mode]; const pow = (mv) => MOVES[mv].pow || 1; const load = (mv) => MOVES[mv].load || 1; const total = advTarget(lv, mode); const part = lv.boss ? 0.6 : 1;
  const per = (mv) => (pow(mv) > 1 ? 3 : 5); const k = Math.max(1, (total * part) / lv.waves.reduce((a, [, n, mv]) => a + n * per(mv) * load(mv), 0));
  const waves = lv.waves.map(([t, n, mv]) => [t, Math.max(1, Math.round(n * k)), mv]); const count = waves.reduce((a, [, n]) => a + n, 0);
  const q = (total * part) / waves.reduce((a, [, n, mv]) => a + n * per(mv) * load(mv), 0);
  const need = (mv) => Math.max(1, Math.round(per(mv) * q)); const mvOf = (t) => lv.waves.find(([x]) => x === t)?.[2] || (ZTYPES[t].weak || lv.moves)[0];
  const ph = lv.boss?.phases || []; const avg = (f) => ph.reduce((a, mv) => a + f(mv), 0) / Math.max(1, ph.length);
  // Boss 那四成里先扣掉打护盾、清帮手、回血要多做的，剩下的才是血量（最少留六成），整关总数不会越加越多
  const bossAll = lv.boss ? Math.round((total * 0.4) / avg(load)) : 0; const bsk = lv.boss ? bossSkillsOf(lv, mode) : [];
  const side = bsk.reduce((a, s) => a + (s.kind === 'shield' ? s.hits : s.kind === 'summon' ? s.n * need(mvOf(s.type)) : 0), 0); const heal = bsk.reduce((a, s) => a + (s.kind === 'heal' ? s.pct : 0), 0);
  const bossReps = Math.max(Math.round(bossAll * 0.6), Math.round((bossAll - side) / (1 + heal))); const bossUnits = lv.boss ? Math.round(bossReps / avg((mv) => 1 / pow(mv))) : 0;
  const sec = waves.reduce((a, [, n, mv]) => a + n * need(mv) * MV_SEC[mv], 0); const perSec = sec / Math.max(1, count); const lvSp = Math.pow(lv.speed || 1, 0.7);
  const gap = Math.max(1600, Math.min(12000, perSec * 1000 * M.gap)); const maxAlive = Math.min(5, 3 + M.alive);
  const fastest = Math.min(...waves.map(([t, , mv]) => 7.4 / (need(mv) * MV_SEC[mv] * 1.5 * ZTYPES[t].speed))); const walk = Math.max(0.25, Math.min(1.1, 7.4 / (perSec * 2.4) / lvSp, fastest / lvSp));
  let bossWalk = 1; let bossSec = 0; 
  if (lv.boss) {
    const more = bsk.reduce((a, s) => a + (s.kind === 'shield' ? s.hits * MV_SEC[s.move] : s.kind === 'heal' ? bossReps * s.pct * avg((mv) => MV_SEC[mv]) : s.kind === 'summon' ? s.n * need(mvOf(s.type)) * MV_SEC[mvOf(s.type)] : 0), 0);
    bossSec = bossReps * avg((mv) => MV_SEC[mv]) + more; bossWalk = Math.max(0.08, Math.min(1, 7.4 / (lv.boss.huge ? 0.3 : 0.55) / (bossSec * 1.6) / lvSp));
  }
  const byMv = {}; for (const [, n, mv] of waves) byMv[mv] = (byMv[mv] || 0) + n * need(mv);
  return { M, m: 1, waves, count, bossReps, gap, maxAlive, walk, bossWalk, target: Object.values(byMv).reduce((a, b) => a + b, 0) + Math.round(bossReps * (1 + heal)) + side, sec: sec + bossSec, least: Math.min(...Object.values(byMv)), hits: (t) => need(mvOf(t)) * pow(mvOf(t)), bossUnits };
}
export function levelScale(lv, mode = 'normal') {
  lv = modeLevel(lv, mode); if (lv.mode) return newScale(lv, mode);
  const M = ADV_MODES[mode] || ADV_MODES.normal;
  const target = advTarget(lv, mode);
  // 僵尸数量：动作量多了就按比例多出几只（Boss 关里 Boss 大约占四成动作）
  const count0 = lv.waves.reduce((a, [, n]) => a + n, 0);
  const k = Math.max(1, (target * (lv.boss ? 0.6 : 1)) / (count0 * PER_ZOMBIE));
  const waves = lv.waves.map(([t, n]) => [t, Math.max(1, Math.round(n * k))]);
  const count = waves.reduce((a, [, n]) => a + n, 0);
  const eff = waves.reduce((a, [t, n]) => a + n * ZTYPES[t].hp / (SQUAT_WEAK.has(t) ? 2 : 1), 0) + (lv.boss ? lv.boss.hp / 1.5 : 0);
  const m = target / eff;
  const bossReps = lv.boss ? Math.round(lv.boss.hp * m / 1.5) : 0;
  const hitsOf = (t) => Math.max(1, Math.round(ZTYPES[t].hp * m));
  // 出怪间隔 ≈ 平均打倒一只的秒数 × 难度系数（普通 1.35、困难 1.15、噩梦 1.0）
  const perSec = waves.reduce((a, [t, n]) => a + n * zSec(t, hitsOf(t), lv.moves), 0) / Math.max(1, count);
  const gap = Math.max(1600, Math.min(12000, perSec * 1000 * M.gap));
  const wi = WORLDS.findIndex((x) => x.key === lv.world);
  const maxAlive = Math.min(6, [3, 3, 4, 4, 5][wi] + M.alive);
  // 走路速度：走完全程（约 7.4 秒 ÷ 速度）至少是打倒一只时间的 2.2 倍；跑得快的种类（撑杆）也要来得及打（1.3 倍）；
  // 关卡自己的加速只算一部分（0.7 次方），不然和这里叠在一起太快
  const lvSp = Math.pow(lv.speed || 1, 0.7);
  const fastest = Math.min(...waves.map(([t]) => 7.4 / (zSec(t, hitsOf(t), lv.moves) * 1.3 * (ZTYPES[t].speed || 1))));
  const walk = Math.max(0.3, Math.min(1.15, 7.4 / (perSec * 2.2) / lvSp, fastest / lvSp));
  // Boss：本体 + 护盾 + 回血 + 叫来的小弟一共要几秒，走完全程是它的 1.6 倍
  let bossWalk = 1;
  if (lv.boss) {
    const skillSec = bossSkillsOf(lv, mode).reduce((a, sk) => a + (sk.kind === 'shield' ? sk.hits * MV_SEC[sk.move]
      : sk.kind === 'heal' ? bossReps * sk.pct * 1.3 : sk.kind === 'summon' ? sk.n * zSec(sk.type, hitsOf(sk.type), lv.moves) * 0.6 : 0), 0);
    const bossBase = 7.4 / (lv.boss.huge ? 0.3 : 0.55);
    bossWalk = Math.max(0.1, Math.min(1, bossBase / ((bossReps * 1.3 + skillSec) * 1.6) / lvSp));
  }
  return { M, target, m, waves, count, bossReps, gap, maxAlive, walk, bossWalk };
}
// 现在选的难度（12-24 起在冒险页顶上选，五张地图一起换；关卡页、关卡介绍和开局沿用）
let curMode = 'normal';
export const modeOf = () => curMode;
export function pickMode(mode) { if (ADV_MODES[mode]) curMode = mode; }
export const bookOf = (d, mode) => (mode === 'normal' ? d.adv : d.advMode[mode]);

export function mainPlant() {
  const d = S.derive();
  const want = S.profile()?.mainPlant;
  return want && d.unlockedPlants.has(want) ? want : 'pea';
}

// 出战植物的卡牌技能：卡册里翻开过才有
export function plantSkill(plant = mainPlant(), d = S.derive()) {
  return d.activated.has(plant) ? cardSkill(plant) : null;
}
export function skillLine(plant, d) {
  const sk = cardSkill(plant);
  if (!sk) return '';
  return d.activated.has(plant) ? ` · ${sk.name}` : ' · 技能未翻开';
}

// 皮肤带来的效果，一行字说清楚
export function perkLine(plant) {
  const p = S.skinPerk(plant);
  if (!p.skin) return '';
  return `${p.crit ? ` · 暴击 ${Math.round(p.crit * 100)}%` : ''}${p.skillDef ? ` · ${gameIcon(`sskill_${p.skill}`, p.skillDef.icon, 16)}${p.skillDef.name}` : ''}`;
}

// ---------- 地图 ----------

let curWorld = null;

// 这个难度现在该打哪一关：第一个还没过完的世界里的下一关；都过了返回 null
export function advNow(d, mode = 'normal') {
  const book = bookOf(d, mode);
  for (const w of WORLDS) {
    const l = d.worldUnlocked(w.key) && LEVELS.find((x) => x.world === w.key && d.advUnlocked(x.id, mode) && !(book[x.id] > 0));
    if (l) return { w, l };
  }
  return null;
}
export const worldStars = (d, wk) => LEVELS.filter((l) => l.world === wk).reduce((a, l) => a + (bookOf(d, curMode)[l.id] || 0), 0);
// 前一个难度还差几关没过（0 = 这个难度开了）
const PREV_MODE = { hard: 'normal', nm: 'hard' };
const modeLeft = (d, mode) => (d.advModeOpen(null, mode) ? 0 : LEVELS.filter((l) => !(bookOf(d, PREV_MODE[mode])[l.id] > 0)).length);
// 底下固定的一条（冒险页、关卡页共用）：左边出战植物（点了换），右边开打。和地图卡片长得不一样，一眼分得开
function advDock(d, btn) {
  const mp = mainPlant(); const lv = d.plantLevels[mp] || 1;
  return `<div class="ad-dock">
    <button class="ad-who" data-act="pick-plant" aria-label="换出战植物"><span class="ad-slot"><img class="ad-sbg" data-fill="" src="/sprites/ui/bag_slot.webp" alt="" draggable="false">${plantSvg(mp, 42, false, S.skinOf(mp))}${canUpPlant(mp, d) ? '<i class="pk3-dot"></i>' : ''}</span>
      <span class="ad-nm"><b>${esc(cardName(PLANTS[mp].name))}</b><small>Lv.${lv} · 换</small></span></button>
    ${btn}</div>`;
}
export const starSum = (d, mode = 'normal') => LEVELS.reduce((a, l) => a + (bookOf(d, mode)[l.id] || 0), 0);
// 冒险页（12-24 第二次改版）：顶上选难度，五张地图跟着换成这个难度的进度；出战植物挪到底下一条
export function worldListHtml() {
  const d = S.derive();
  const mode = curMode; const look = (w) => worldLook(w, mode); const book = bookOf(d, mode);
  const left = modeLeft(d, mode); const at = left ? null : advNow(d, mode);
  const total = starSum(d);
  // 都打完了：挑第一关没拿满三颗星的接着补
  const more = !left && !at ? LEVELS.find((l) => d.worldUnlocked(l.world) && (book[l.id] || 0) < 3) : null;
  const btn = left ? `<button class="btn sun ad-go" data-advmode="${PREV_MODE[mode]}">去打${ADV_MODES[PREV_MODE[mode]].name}</button>`
    : at ? `<button class="btn ad-go" data-level="${at.l.id}">接着打第 ${at.l.n} 关</button>`
      : more ? `<button class="btn sun ad-go" data-level="${more.id}">补三颗星</button>` : `<span class="ad-all">${uiIcon('trophy', 22)}全部三颗星</span>`;
  return `<div class="wl-page">
    <div class="seg big-seg adv-modes">${SEG_TRACK}${ADV_MODE_KEYS.map((mk) => `<button data-advmode="${mk}" class="${mode === mk ? 'on' : ''}">${segOn(mode === mk)}${modeIc(mk, 22)}${ADV_MODES[mk].name}${modeLeft(d, mk) ? uiIcon('lock', 15) : ''}</button>`).join('')}</div>
    ${left ? `<div class="wl-need">${uiIcon('lock', 18)}<span>先把${ADV_MODES[PREV_MODE[mode]].name}全部打完，还差 ${left} 关</span></div>` : ''}
    <div class="wl-list">${WORLDS.map((w) => {
      const open = !left && d.worldUnlocked(w.key);
      const levels = LEVELS.filter((l) => l.world === w.key);
      const now = at?.w === w;
      const row = !open && !left ? `<small>再拿 ${Math.max(0, w.needStars - total)} 颗星打开</small>`
        : `<span class="wl-dots">${levels.map((l) => `<i class="${book[l.id] > 0 ? 'on' : ''}"></i>`).join('')}</span>`;
      return `<div class="wl-w ${open ? '' : 'locked'} ${now ? 'now' : ''}">
        <img class="wl-bg" data-fill="cover" src="${advArt(look(w).pic, 'head')}" alt="" draggable="false"><i class="lb-sh"></i>
        <span class="wl-t"><b>${look(w).name}</b>${row}</span>
        <button class="wl-hit" data-openworld="${w.key}" aria-label="${look(w).name}" ${open ? '' : 'disabled'}></button>
        ${open ? `<em class="wl-pill">${uiIcon('star', 15)} ${levels.reduce((a, l) => a + (book[l.id] || 0), 0)}/30</em>` : `<em class="wl-lock">${uiIcon('lock', 26)}</em>`}
      </div>`;
    }).join('')}</div>
  </div>${advDock(d, btn)}`;
}

// 难度标志图（adventure/mode_normal / mode_hard / mode_nm），以前是 emoji
export const modeIc = (mk, size) => `<img class="mode-ic" src="/sprites/adventure/mode_${mk}.webp" width="${size}" height="${size}" alt="" draggable="false">`;

// 关卡路线两侧的小装饰（每个世界不一样；2026-12-09 换成图 adventure/deco/，以前是代码画的）
const DECOR_W = { tree: 46, bush: 44, flower: 34, rock: 34, moon: 44, star: 28, pad: 44, duck: 38, volcano: 56, grave: 36, lantern: 36, deadtree: 44 };
const DECOR_FILE = { pad: 'lilypad', grave: 'tomb' };
const decorImg = (k) => `<img src="/sprites/adventure/deco/deco_${DECOR_FILE[k] || k}.webp" width="${DECOR_W[k]}" height="${DECOR_W[k]}" alt="" draggable="false">`;

const DECOR_SET = {
  day: ['tree', 'bush', 'flower', 'rock'], night: ['tree', 'bush', 'star', 'moon'], pool: ['pad', 'duck', 'pad', 'rock'],
  tomb: ['grave', 'lantern', 'deadtree', 'rock'], kaiju: ['volcano', 'rock', 'bush', 'rock'],
};

// 平滑曲线穿过每个关卡（Catmull-Rom 转三次贝塞尔），坐标是 0–100 的百分比
function smoothPath(pts) {
  let dd = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6; const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6; const c2y = p2.y - (p3.y - p1.y) / 6;
    dd += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return dd;
}

// 竖屏：一关一行，左右蛇形往下走（高度按关卡数算，页面往下滑）；横屏：从左到右的波浪，铺满一屏宽
const STEP = 104; const PAD_T = 64; const PAD_B = 76;
function levelSpots(n, landscape) {
  if (landscape) return Array.from({ length: n }, (_, i) => ({ x: 7 + (i * 86) / (n - 1), y: 50 - 26 * Math.sin(i * 1.05 + 0.5) }));
  const h = PAD_T + (n - 1) * STEP + PAD_B;
  return Array.from({ length: n }, (_, i) => ({ x: 50 + 30 * Math.sin(i * 1.05 + 0.25), y: ((PAD_T + i * STEP) / h) * 100 }));
}

// 竖屏路线图宽度的估计值（12-24 起地图左右铺满，就是屏宽），只决定路线 SVG 的宽高比。
// 估得不准只是行距差一点（SVG 自己撑开高度，关卡跟着它按百分比摆），路线和关卡不会错开
function roadWidth() {
  return Math.max(240, Math.round(Math.min(window.innerWidth || 375, 1200)));
}

// 关卡页背景图（/sprites/adventure/）：竖版上下接着铺（图做成了首尾相接），横版铺满居中
// 小程序里样式表的 url() 背景图加载不到，所以用 <img> 叠在最下面一层
const PAD = '/sprites/adventure/'; // 关卡踏板图
const ADV_BG_COLOR = { day: '#8ba454', night: '#2d5c6b', pool: '#76c8d5', tomb: '#e5b871', kaiju: '#8aa35d',
  hard_day: '#22473b', hard_night: '#421431', hard_pool: '#0e7f84', hard_tomb: '#d3671e', hard_kaiju: '#553b3b', nm_day: '#224528', nm_night: '#172641', nm_pool: '#015d8d', nm_tomb: '#2e564c', nm_kaiju: '#43214a' };
function advBgHtml(key, landscape) {
  const src = advArt(key, landscape ? 'wide' : 'tall');
  return `<div class="wm-bgs" aria-hidden="true">${landscape ? `<img class="wm-bgw" src="${src}" alt="" draggable="false">`
    : Array.from({ length: 4 }, () => `<img class="wm-bgt" src="${src}" alt="" draggable="false">`).join('')}</div>`;
}

// 这一关第一次出现的僵尸（按全部关卡的顺序，前面的关都没出现过）：关卡点上挂一个小头像
const newZs = {};
function newZombieOf(l, mode = 'normal') {
  let newZ = newZs[mode];
  if (!newZ) {
    newZ = newZs[mode] = {}; const seen = new Set(BASE_Z.filter(() => mode !== 'normal'));
    for (const x0 of LEVELS) { const x = modeLevel(x0, mode); const fresh = x.waves.map(([t]) => t).find((t) => !seen.has(t)); for (const [t] of x.waves) seen.add(t); if (fresh && (mode !== 'normal' || x !== LEVELS[0])) newZ[x.id] = fresh; }
  }
  return newZ[l.id] || null;
}

// 一个世界的关卡页：蛇形关卡路线左右铺满；底下固定一条（出战植物 + 开始第 n 关）。难度在冒险页选，这里不能切
export function worldPageHtml(key, landscape = false) {
  const d = S.derive();
  if (key) curWorld = key;
  const w = WORLDS.find((x) => x.key === curWorld) || WORLDS[0];
  const mode = d.advModeOpen(w.key, curMode) ? curMode : 'normal'; const pic = worldLook(w, mode).pic;
  const levels = LEVELS.filter((l) => l.world === w.key).map((l) => modeLevel(l, mode));
  const book = bookOf(d, mode);
  const next = levels.find((l) => d.advUnlocked(l.id, mode) && !(book[l.id] > 0));
  const pts = levelSpots(levels.length, landscape);
  // 竖屏：路线 SVG 用像素坐标、放在正常文档流里撑开高度（关卡按钮按百分比摆在同一个盒子里）。
  // 以前是固定高度 + viewBox 100×100 拉伸：小程序里 SVG 变成 widthFix 图片，高度只有宽度那么高，路线只画了上面一截
  const roadW = landscape ? 100 : roadWidth();
  const roadH = landscape ? 100 : PAD_T + (levels.length - 1) * STEP + PAD_B;
  const road = smoothPath(landscape ? pts : pts.map((p) => ({ x: (p.x / 100) * roadW, y: (p.y / 100) * roadH })));
  // 装饰摆在关卡的另一侧（竖屏：关卡偏左就放右边；横屏：关卡偏上就放下边）
  const set = DECOR_SET[w.key] || DECOR_SET.day;
  const own = pic !== w.key && !(landscape && !ADV_WIDE.has(pic)); // 困难 / 噩梦自己的地图：两边画好了景，不再摆小装饰、不再盖一层颜色
  const decor = own ? '' : pts.map((p, i) => {
    const side = landscape ? (p.y < 46 ? 84 : p.y > 54 ? 16 : null) : (p.x < 42 ? 88 : p.x > 58 ? 12 : null);
    if (side == null) return '';
    const pos = landscape ? `left:${p.x.toFixed(1)}%;top:${side}%` : `left:${side}%;top:${p.y.toFixed(1)}%`;
    return `<i style="${pos}">${decorImg(set[i % set.length])}</i>`;
  }).join('');
  const bgHtml = advBgHtml(pic, landscape);
  return `
    <div class="wm world-${w.key} mode-${mode} ${own ? 'own' : ''} ${landscape ? 'land' : ''} ${bgHtml ? 'has-bg' : ''}" ${bgHtml ? `style="background:${ADV_BG_COLOR[own ? pic : w.key]}"` : ''}>
      ${bgHtml}
      <div class="wm-path ${landscape ? '' : 'tall'}">
        <svg class="wm-road" viewBox="0 0 ${roadW} ${roadH}" ${landscape ? 'preserveAspectRatio="none"' : ''} aria-hidden="true">
          <path d="${road}" class="road-edge"/><path d="${road}" class="road-fill"/><path d="${road}" class="road-line"/>
        </svg>
        <div class="wm-decor" aria-hidden="true">${decor}</div>
        ${levels.map((l, i) => {
          const open = d.advUnlocked(l.id, mode);
          const nz = newZombieOf(l, mode);
          const st = book[l.id] || 0;
          const isNext = next && next.id === l.id;
          // 关卡踏板（2026-12-06 第 22 轮出图）：每个世界一套（树桩、月光石、荷叶、砂岩、火山岩），没解锁是灰的，Boss 关是带红金边的大台子
          // 打过的垫半圈绿叶花环（三星金叶），下一关垫一圈金光、头上一条「下一关」缎带；星星放在踏板下面的小木牌里
          const pad = `${PAD}lvpad_${w.key}${l.boss ? '_boss' : open ? '' : '_lock'}.webp`;
          return `<button class="wn pad ${open ? '' : 'locked'} ${l.boss ? 'boss' : ''} ${isNext ? 'next' : ''} ${st ? 'done' : ''}" data-level="${l.id}" ${open ? '' : 'disabled'} style="left:${pts[i].x.toFixed(1)}%;top:${pts[i].y.toFixed(1)}%">
            ${isNext ? `<img class="wn-glow" src="${PAD}lvpad_glow.webp" alt="" draggable="false">` : ''}
            ${st ? `<img class="wn-wreath" src="${PAD}${st >= 3 ? 'lvpad_wreath_gold' : 'lvpad_wreath'}.webp" alt="" draggable="false">` : ''}
            <img class="wn-pad" src="${pad}" alt="" draggable="false">
            ${l.boss ? `<span class="wn-boss">${ztypeSvg(l.boss.look, 52)}</span>` : `<b>${l.n}</b>`}
            ${nz && !l.boss ? `<span class="wn-newz">${ztypeSvg(nz, 26)}<em>新</em></span>` : ''}
            ${st ? `<span class="wn-plaque"><img src="${PAD}lvpad_stars.webp" alt="" draggable="false">${[0, 1, 2].map((k) => (k < st ? `<i class="wn-st s${k}">${starImg(13)}</i>` : '')).join('')}</span>` : ''}
            ${open ? '' : `<span class="wn-lock">${uiIcon('lock', 16)}</span>`}
            ${isNext ? `<span class="wn-ribbon"><img src="${PAD}lvpad_flag.webp" alt="" draggable="false"><em>下一关</em></span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>
    ${advDock(d, next ? `<button class="btn ad-go" data-level="${next.id}">${next.boss ? '打 Boss' : `开始第 ${next.n} 关`}</button>` : '<button class="btn sun ad-go" data-subback>都过了，换张地图</button>')}`;
}

export function setWorld(k) {
  curWorld = k;
}

// ---------- 关卡介绍 ----------

// 这种怪走哪条路 = 要做哪个动作才打得动（adv-run 出怪也用这个）
export const moveOf = (lv, t) => lv.waves.find(([x, , mv]) => mv && x === t)?.[2] || (ZTYPES[t]?.weak || []).find((m) => lv.moves.includes(m)) || (lv.moves.includes('jack') ? 'jack' : lv.moves[0]);
const SKILL_NAME = { summon: '叫帮手', shield: '护盾', blink: '闪开', heal: '回血' };
export function openLevel(id, mode = null) {
  if (!enter('adventure')) return;
  let lv = LEVELS.find((l) => l.id === id);
  const d = S.derive();
  mode = mode || modeOf(lv.world);
  if (!d.advModeOpen(lv.world, mode)) mode = 'normal';
  lv = modeLevel(lv, mode);
  const sc = levelScale(lv, mode);
  const ch = advChallenge(lv, mode, sc);
  const best = bookOf(d, mode)[id] || 0;
  const world = WORLDS.find((x) => x.key === lv.world); const look = worldLook(world, mode);
  // 12-24 简化（docs/design/2026-12-24-关卡弹框简化方案.md）：最大的是要做的动作，每张卡底下直接画它打哪种怪；星星条件、奖励是小字；一件事只说一次
  const chShort = ch.kind === 'time' ? `${ch.sec} 秒内过关` : ch.kind === 'clean' ? '动作全做对' : ch.kind === 'perfect' ? '一颗心都不掉' : `每种动作做到 ${ch.n} 下`;
  const goals = ['守住房子', '最多掉 1 颗心', chShort];
  const foes = {}; for (const [t, n] of sc.waves) { const mv = moveOf(lv, t); (foes[mv] ||= new Map()).set(t, (foes[mv].get(t) || 0) + n); }
  // 打不到怪的动作不列（普通关有几关三条路只来一种怪）；Boss 关、「每种都要做」的关全列
  const moves = lv.moves.filter((mv) => foes[mv] || lv.boss || ch.kind === 'balance');
  const sk = lv.boss ? bossSkillsOf(lv, mode) : [];
  const startBtn = canCamera ? artBtn('green', '开始！', 'data-a="go"') : canManual ? artBtn('green', '开始！<small>手动计数</small>', 'data-a="manual"') : artBtn('cream', '用手机玩<small>要摄像头</small>', 'data-a="x"');
  const m = modal(`${woodFrame()}<div class="lv-in"><div class="lv-scroll">
    <div class="lv-top ${lv.boss ? 'sm' : ''}"><img class="lv-hbg" data-fill="cover" src="${advArt(look.pic, 'head')}" alt="" draggable="false"><span class="lv-tsh"></span>
      <div class="lv-tt"><b>第 ${lv.n} 关${mode === 'normal' ? '' : ` <em class="lv-mode ${mode}">${sc.M.name}</em>`}</b>
        <small>${esc(look.name)}${lv.boss || lv.name === look.name ? '' : ` · ${esc(lv.name)}`}</small>${best ? starRow(best, 3, 20) : ''}</div></div>
    ${lv.boss ? `<button class="lv-bs" data-a="sk" ${sk.length ? '' : 'disabled'}><span class="lv-bsi">${ztypeSvg(lv.boss.look, 72)}</span><span class="lv-bst"><b>${esc(lv.boss.name)}</b>
      ${sk.length ? `<small class="lv-sks">会${sk.map((k) => k.name || SKILL_NAME[k.kind]).join('、')}</small><small class="lv-skd">${sk.map((k) => `<i>${BOSS_SKILL_TEXT[k.kind](k)}</i>`).join('')}</small>` : '<small>打着打着，要换一种动作</small>'}</span></button>` : ''}
    <div class="lv-cards ${moves.length > 2 ? 'm3' : ''}">${moves.map((mv) => `<div class="lv-card">${poseHtml(mv, S.genderOf())}<b>${MOVES[mv].name}</b>
      <span class="lv-foes">${foes[mv] ? [...foes[mv]].map(([t, n]) => `<i>${ztypeSvg(t, 34)}×${n}</i>`).join('') : `<i>${lv.boss ? '打 Boss' : '也要做'}</i>`}</span></div>`).join('')}</div>
    <div class="lv-sum">一共做 ${sc.target} 个左右</div>
    <div class="lv-st3">${goals.map((t, i) => `<span>${starRow(i + 1, i + 1, 15)}${esc(t)}</span>`).join('')}</div>
    ${best ? '' : `<div class="lv-first">第一次通关送 <b>${seedSvg(lv.seed, 20)}×${lv.seedN * sc.M.seedMult}</b>${sc.M.shards ? `<b>${uiIcon('puzzle', 18)}×${sc.M.shards}</b>` : ''}</div>`}
    </div>
    <div class="lv-foot2">${startBtn}</div>${canCamera && canManual ? '<button class="lv-manual" data-a="manual">没有摄像头，手动计数</button>' : ''}
  </div>`,
  { wide: true, close: true, className: 'lv-modal art-panel' });
  m.el.addEventListener('click', (e) => {
    const btn = e.target.closest('button'); const a = btn?.dataset.a;
    if (!a) return;
    if (a === 'sk') { btn.classList.toggle('open'); return; } // 点 Boss 卡：看技能的详细说明
    m.close();
    if (a === 'x') return; // 只关弹框，不开打
    const go = (sealed) => runLevel(lv, { manual: a === 'manual', mode, sealed });
    // Boss 关的知识护盾（2026-12-02，课堂开着才有）：开打前答一道学过的题，答对就封住 Boss 的回血或召唤
    const seal = lv.boss && S.mathOn() && bossSkillsOf(lv, mode).some((k) => k.kind === 'heal' || k.kind === 'summon');
    if (!seal) { go(false); return; }
    learnQuiz(1).then((qs) => runQuiz(qs, { title: 'Boss 的知识护盾', onDone: (r) => {
      const ok = !r.quit && r.correct >= 1;
      toast(ok ? '答对了：Boss 的一个技能被封住了！' : '没答对：Boss 技能全开', ok ? 'badge' : '');
      go(ok);
    } })).catch(() => go(false));
  });
}

// ---------- 战斗 ----------

// 这一关 Boss 的技能：困难 / 噩梦护盾要多打几下；噩梦再加一个技能（有回血就多叫小弟，没有就加回血）
export function bossSkillsOf(lv, mode) {
  const M = ADV_MODES[mode] || ADV_MODES.normal;
  lv = modeLevel(lv, mode);
  const list = (lv.boss?.skills || []).map((k) => (k.kind === 'shield' ? { ...k, hits: Math.round(k.hits * (1 + (M.reps - 1) / 2)) } : { ...k }));
  if (lv.boss && M.bossExtra && !lv.boss.own) {
    list.push(list.some((k) => k.kind === 'heal') ? { at: 0.3, kind: 'summon', n: 3, type: lv.waves[0][0], name: '噩梦召唤' } : { at: 0.3, kind: 'heal', pct: 0.15, name: '噩梦回血' });
  }
  return list.sort((a, b) => b.at - a.at);
}

// 画布上的动作图标：示范小人做到位的那一格，中心在 (x, y)、高 h；没加载好返回 false（调用方画 emoji）
const moveImgs = {};
export function drawMove(ctx, mv, x, y, h) {
  const k = `${mv}_${S.genderOf() === 'girl' ? 'girl' : 'boy'}`;
  const img = moveImgs[k] || (moveImgs[k] = watchImg(Object.assign(new Image(), { src: `/sprites/adventure/pose_${k}.webp` })));
  if (!img.complete || !(img.width > 0)) return false;
  const sw = img.width / 4; const w = (h * sw) / img.height; ctx.drawImage(img, sw * 2, 0, sw, img.height, x - w / 2, y - h / 2, w, h); return true;
}

export function shuffleWaves(waves) {
  // 按出场顺序展开，同一波里稍微打乱
  const out = [];
  for (const [t, n] of waves) for (let i = 0; i < n; i++) out.push(t); // 新关卡每种怪走哪条路是定好的（waves 第三格），按种类就查得到
  for (let i = out.length - 1; i > 0; i--) {
    if (Math.random() < 0.35) { const j = Math.max(0, i - 2); [out[i], out[j]] = [out[j], out[i]]; }
  }
  return out;
}

// runLevel 在分包里（public/js/learn/adv-run.js，小程序主包快满了）：用到时才加载
export function runLevel(lv0, o = {}) {
  const lv = modeLevel(lv0, o.mode); const w = WORLDS.find((x) => x.key === lv.world); const pic = worldLook(w, o.mode).pic; const mp = mainPlant();
  const imgs = () => [advArt(pic, pic !== w.key && window.innerWidth > window.innerHeight ? 'wide' : 'tall'), `/sprites/adventure/house_${w.key}.webp`, '/sprites/ui/frame_ring30.webp', ...[...lv.waves.map(([t]) => t), lv.boss?.look].filter(Boolean).flatMap((t) => [ztypeImgUrl(t), ztypeImgUrl(t, true)])];
  return withLoad('adv', () => require.async('../learn/lib/adv-run.js'), { pic: plantSvg(mp, 148, false, S.skinOf(mp)), title: lv.name && lv.name.length <= 8 ? lv.name : '', imgs }).then((m) => m.runLevel(lv0, o), () => toast('没加载出来，看看网络再试一次'));
}

// ---------- 选出战植物 / 升级 ----------

// 阳光和碎片都够升下一级：卡片按钮上亮红点
function canUpPlant(k, d) {
  const lv = d.plantLevels[k] || 1;
  if (lv >= MAX_PLANT_LEVEL) return false;
  return d.balance >= UPGRADE_COST[lv] && (d.shards[k] || 0) >= (SHARD_COST[lv] || 0);
}
const FAM_IC = { pea: 'skill_pea', nut: 'skill_nut', flower: 'skill_flower', mushroom: 'skill_mushroom', star: 'skill_star' };

// 2026-12-02 重排：上面是现在出战的这张（大图、技能、一个居中的升级按钮），下面按家族分页的 4 列小格子；关闭用右上角 ✕
const PICK_FAM = [['all', '全部'], ['pea', '豆子'], ['nut', '坚果'], ['flower', '花'], ['mushroom', '蘑菇'], ['star', '星星'], ['other', '其他']];
const RQ = { 普通: 0, 稀有: 1, 史诗: 2, 传说: 3, 限定: 3 };
let pickFam = 'all';
export function openPlantPicker(onDone) {
  const famOf = (k) => { const b = PLANT_ART[k]?.body || 'pea'; return PICK_FAM.some(([f]) => f === b) ? b : 'other'; };
  const draw = () => {
    const d = S.derive();
    const cur = mainPlant();
    const lvOf = (k) => d.plantLevels[k] || 1;
    const usable = Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea' || k === cur));
    const sealed = Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && !usable.includes(k)).length;
    const list = usable.filter((k) => pickFam === 'all' || famOf(k) === pickFam)
      .sort((a, b) => (b === cur) - (a === cur) || lvOf(b) - lvOf(a) || (RQ[PLANTS[b].rarity] || 0) - (RQ[PLANTS[a].rarity] || 0));
    const sk = cardSkill(cur);
    const ps = plantSkill(cur, d);
    const lv = lvOf(cur);
    const maxed = lv >= MAX_PLANT_LEVEL; const cost = UPGRADE_COST[lv]; const sh = SHARD_COST[lv] || 0; const have = d.shards[cur] || 0;
    const ok = !maxed && d.balance >= cost && have >= sh;
    // 按钮上只写「升级」，价钱在下面，差哪样标红：以前全挤在按钮里，字溢出来
    const upBtn = maxed ? '<b class="pk4-max">满级</b>' : `<button class="btn sun pk4-up" data-a="up" ${ok ? '' : 'disabled'}>升级</button>
      <small class="pk4-cost"><em class="${d.balance < cost ? 'no' : ''}">${sunSvg(15)}${cost}</em>${sh ? `<em class="${have < sh ? 'no' : ''}">${uiIcon('puzzle', 14)}${Math.min(have, sh)}/${sh}</em>` : ''}</small>`;
    const cnt = (f) => usable.filter((k) => f === 'all' || famOf(k) === f).length;
    // 12-24：上面压成一条（真卡片 + 名字 + 本事 + 升级），下面多露两排卡；分类只留图标，一排放完
    return `<div class="bm-head"><h3>出战植物</h3></div>
      <div class="pk4-cur">
        <span class="pk4-card">${cardTile(cur, d, { cls: 'ck-mini pk3-c', size: 44, noEl: true, attrs: 'disabled' })}</span>
        <div class="pk4-t"><b>${esc(PLANTS[cur].name)}</b><small><em>Lv.${lv}</em> · 伤害 ${plantDamage(lv)}${sk ? ` · ${esc(sk.name)}` : ''}</small>${ps ? `<small>${esc(ps.desc)}</small>` : ''}</div>
        <div class="pk4-r">${upBtn}</div>
      </div>
      <div class="pk4-tabs">${PICK_FAM.filter(([f]) => cnt(f)).map(([f, l]) => `<button class="${pickFam === f ? 'on' : ''}" data-pf="${f}" aria-label="${l}">${pill3(pickFam === f ? 'green' : 'cream')}${FAM_IC[f] ? gameIcon(FAM_IC[f], '', 24) : l}</button>`).join('')}</div>
      <div class="pk2-grid pk3-grid">${list.map((k) => cardTile(k, d, { cls: `ck-mini pk3-c ${k === cur ? 'sel' : ''}`, size: 44, noEl: true, attrs: `data-pick="${k}"`, badge: k === cur ? '出战中' : null })).join('')}</div>
      ${sealed ? `<div class="pk2-note">还有 ${sealed} 张没翻开：去「收藏 → 我的伙伴」翻开就能出战</div>` : ''}`;
  };
  const m = modal(draw(), { wide: true, close: true, onClose: onDone, className: 'pk2-modal' });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.pf) { pickFam = b.dataset.pf; sfx.tap(); m.el.innerHTML = draw(); return; }
    if (b.dataset.pick) { S.setProfile({ mainPlant: b.dataset.pick }); sfx.tap(); m.el.innerHTML = draw(); return; }
    if (b.dataset.a === 'up') {
      try { S.upgradePlant(mainPlant()); } catch (err) { toast(esc(err.message)); return; }
      sfx.levelup();
      toast(`${PLANTS[mainPlant()].name} 升级了！`, 'badge');
      m.el.innerHTML = draw();
    }
  });
}
