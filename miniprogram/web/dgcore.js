// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城 / 爬塔的战斗核心和关卡内容（2.0 G 组）
// 纯计算：不碰页面、不碰存储，node 里能直接跑（scripts/sim-dgrun.mjs 调难度）
import { heroStats } from './gear.js';
import { MOB_SKILL_OF, MOB_TRAIT_OF, MOB_AFFIX_OF, FOE_TUNE as FT, eliteCount, rollAffixes, mobKeyOf, ART_PENDING, ART_TEST } from './foes.js';

// 打架的场地（2027-01-01 重画）：爬塔每 20 层换一处（TOWER_ART 是画好了的），魔王城堡换新图，别的照旧
const TOWER_ART = 5;
export const bossPic = (t) => t.boss[1].replace('dungeon/boss_', 'od/bs_'); // 选关页上大王的小像
export const arenaImg = (mode, key, floor = 1) => (mode === 'tower' ? `/sprites/od/arena_tower${Math.min(TOWER_ART, 5, 1 + Math.floor((floor - 1) / 20))}.webp` : key === 'castle' ? '/sprites/od/arena_castle.webp' : `/sprites/dungeon/dg_${key}_arena.webp`);

// ---------- 5 个地下城主题 ----------
// lv：怪物强度起点；set：这里掉的套装；ex：第一次打倒 Boss 给的专属武器；mobs：小怪（名字、图）
// 图都在 /sprites/dungeon/：小怪 mob_*、Boss boss_*，背景 dg_{key}_map（选路）/ dg_{key}_fight（战斗）
const D = '/sprites/dungeon/';
// 12-13 怪物精修：每个地下城从 2 种小怪扩到 6 种（名字、图名里 mob_{主题}_ 后面那段）。
// 图没到的（foes.js 的 ART_PENDING）先不出场；网址带 allmobs 时用这个主题第一只旧怪的图顶着（?as= 记着它真正是谁）
const MORE = {
  cellar: [['南瓜灯怪', 'pumpkin'], ['钻地蚯蚓', 'worm'], ['稻草人怪', 'scarecrow'], ['地窖乌鸦', 'crow']],
  mushroom: [['发光水母菇', 'jelly'], ['苔藓蜗牛', 'snail'], ['毒菇蛤蟆', 'toad'], ['蘑菇小巫师', 'shaman']],
  ice: [['冰刺猬', 'hedgehog'], ['雪球滚滚', 'snowball'], ['冰晶精灵', 'sprite'], ['海象守卫', 'walrus']],
  lava: [['熔岩史莱姆', 'slime'], ['喷火蜥蜴', 'lizard'], ['火山石头人', 'golem'], ['火星蛾', 'moth']],
  castle: [['王城猎犬', 'hound'], ['魔法学徒', 'mage'], ['石像鬼', 'gargoyle'], ['鼓手怪', 'drummer']],
};
const PRE = { cellar: 'cellar', mushroom: 'mush', ice: 'ice', lava: 'lava', castle: 'castle' };
const withMore = (t) => {
  const more = (MORE[t.key] || []).map(([name, k]) => [name, `${PRE[t.key]}_${k}`]);
  const ready = more.filter(([, key]) => !ART_PENDING.has(key)).map(([name, key]) => [name, `${D}mob_${key}.webp`]);
  const test = ART_TEST ? more.filter(([, key]) => ART_PENDING.has(key)).map(([name, key]) => [name, `${t.mobs[0][1]}?as=${key}`]) : [];
  return { ...t, base: t.mobs, mobs: [...t.mobs, ...ready, ...test] };
};
const THEMES0 = [
  { key: 'cellar', name: '菜园地窖', lv: 1, sky: ['#4e342e', '#8d6e63'], ground: '#5d4037', set: 'scarecrow', ex: 'comet_can',
    mobs: [['土豆怪', `${D}mob_cellar_potato.webp`], ['偷萝卜鼠', `${D}mob_cellar_rat.webp`]], boss: ['泡菜坛大王', `${D}boss_cellar.webp`] },
  { key: 'mushroom', name: '蘑菇洞', lv: 4, sky: ['#311b92', '#5e35b1'], ground: '#3e2a5c', set: 'nut', ex: 'vine_whip',
    mobs: [['瞌睡孢子球', `${D}mob_mush_spore.webp`], ['洞穴蝙蝠', `${D}mob_mush_bat.webp`]], boss: ['大蘑菇巫师', `${D}boss_mush.webp`] },
  { key: 'ice', name: '冰窟', lv: 7, sky: ['#01579b', '#4fc3f7'], ground: '#b3e5fc', set: 'frost', ex: 'frost_hoe',
    mobs: [['滑冰企鹅', `${D}mob_ice_penguin.webp`], ['雪人怪', `${D}mob_ice_snowman.webp`]], boss: ['雪怪王', `${D}boss_ice.webp`] },
  { key: 'lava', name: '熔岩温室', lv: 10, sky: ['#b71c1c', '#ff7043'], ground: '#5d1f12', set: 'flame', ex: 'sun_staff',
    mobs: [['仙人掌怪', `${D}mob_lava_cactus.webp`], ['辣椒怪', `${D}mob_lava_chili.webp`]], boss: ['花盆巨人', `${D}boss_lava.webp`] },
  { key: 'castle', name: '怪物王城', lv: 13, sky: ['#212121', '#6d4c41'], ground: '#3e2723', set: 'clover', ex: 'thunder_rake',
    mobs: [['黑甲骑士', `${D}mob_castle_knight.webp`], ['小丑怪', `${D}mob_castle_jester.webp`]], boss: ['怪物皇帝', `${D}boss_castle.webp`] },
];
export const THEMES = THEMES0.map(withMore);
export const themeOf = (k) => THEMES.find((t) => t.key === k) || THEMES[0];
export const FLOORS = 3; // 每个地下城 3 层

// ---------- 怪物强度（L = 难度等级）----------
export function mobOf(L, [name, img], kind = 'mob') {
  const hp = 60 * 1.24 ** (L - 1); const atk = 8 * 1.19 ** (L - 1);
  const k = kind === 'boss' ? { hp: 5.5, atk: 1.6 } : kind === 'elite' ? { hp: 3, atk: 1.4 } : { hp: 1, atk: 1 };
  return { name, img, kind, hp: Math.round(hp * k.hp), maxHp: Math.round(hp * k.hp), atk: atk * k.atk, def: 2 + L * 1.5, interval: kind === 'boss' ? 1700 : 1500 };
}
// 一场战斗的怪：普通战 2～3 只小怪，精英 1 只 + 1 只小怪，Boss 1 只（带知识护盾）
// 12-13 怪物精修：出怪不重样 ——
//   · 每层的怪池不一样：主题的怪按顺序排（老怪在前），第 1 层用前 4 种、第 2 层往后挪、第 3 层全部（tier 0～3，爬塔每 5 层换一档）
//   · 同一场里尽量不出两只一样的；上一场出过的这一场尽量不出（recent）
//   · 有 15% 机会混进一只隔壁主题的「串门怪」
//   · 精英随便挑一种（以前总是主题第一只）
//   · 小怪都带自己的技能、特性和天生强化（以前地下城的怪没技能，只有爬塔有）
let recent = [];
export function mobPool(t, tier = 0) {
  const all = t.mobs; if (all.length <= 4) return all;
  const n = all.length; const w = Math.min(n, 4);
  const start = Math.min(n - w, Math.round((tier / 3) * (n - w)));
  return tier >= 3 ? all : all.slice(start, start + w);
}
export function pickMobs(t, n, tier, rnd = Math.random) {
  const pool = mobPool(t, tier);
  const idx = THEMES.indexOf(t);
  const near = THEMES[idx + (idx < THEMES.length - 1 ? 1 : -1)];
  const out = [];
  for (let i = 0; i < n; i++) {
    if (near && rnd() < 0.15 && !out.some((m) => m.stray)) { const m = near.mobs[Math.floor(rnd() * near.mobs.length)]; out.push(Object.assign([...m], { stray: true })); continue; }
    const used = out.map((m) => m[1]);
    let cand = pool.filter((m) => !used.includes(m[1]) && !recent.includes(m[1]));
    if (!cand.length) cand = pool.filter((m) => !used.includes(m[1]));
    if (!cand.length) cand = pool;
    out.push(cand[Math.floor(rnd() * cand.length)]);
  }
  recent = out.map((m) => m[1]);
  return out;
}
// 给一只小怪装上它的技能、特性、天生强化
export function dressMob(e, skill = true) {
  const key = mobKeyOf(e.img);
  if (skill && !e.skill) e.skill = MOB_SKILL_OF[key] || null;
  e.trait = MOB_TRAIT_OF[key] || null;
  const inn = (MOB_AFFIX_OF[key] || []).filter((a) => a !== 'split');
  if (inn.length) e.aff = [...new Set([...(e.aff || []), ...inn])];
  // 强度预算：带光环（特性）、天生强化的怪，血和攻击打点折扣，总体不比老怪难
  const k = (e.trait ? 0.82 : 1) * 0.88 ** inn.length;
  if (k < 1) { e.hp = e.maxHp = Math.round(e.maxHp * k); e.atk *= e.trait ? 0.85 : 1; }
  return e;
}
// 地下城第 floor 层（1～3）的难度等级
export const dungeonL = (theme, floor) => themeOf(theme).lv + (floor - 1);
// 爬塔第 f 层的难度等级（每 10 层一个 Boss）
export const towerL = (f) => 1 + (f - 1) * 0.45;

// ---------- 跟班（出战的卡牌）----------
// 每种打法在地下城里的职责：pea / star / rocket / corn 远程，mushroom / dragon / cherry 范围，nut 护盾坦克，flower 回血，spring 打晕
// f = { key, body, power, els, ep, token }（power = 卡牌战力，ep = 元素强度，token = 主角戴着它的信物）
const ROLE = {
  pea: { kind: 'shot', every: 1200, dmg: 9 }, star: { kind: 'bounce', every: 1300, dmg: 7 },
  rocket: { kind: 'splash', every: 2200, dmg: 14 }, corn: { kind: 'splash', every: 2000, dmg: 12 },
  mushroom: { kind: 'area', every: 2000, dmg: 7 }, dragon: { kind: 'area', every: 1000, dmg: 3.5 }, cherry: { kind: 'area', every: 4000, dmg: 24 },
  nut: { kind: 'shield', every: 3000, dmg: 0 }, flower: { kind: 'heal', every: 3000, dmg: 0 }, spring: { kind: 'stun', every: 3000, dmg: 6 },
};
export const ROLE_TEXT = { shot: '跟着射击', bounce: '弹射两只', splash: '远程炸一片', area: '打所有怪', shield: '给主角加护盾、挡伤害', heal: '给主角回血、加攻击', stun: '把怪打晕' };
export const roleOfBody = (b) => ROLE[b] || ROLE.pea;

// 一趟怎么打：2026-12-23 改成动作玩法，规则 learn/dgrun.js（分包）、画面 learn/dgrun-ui.js

// ---------- 主角等级 ----------
export const HERO_MAX = 50;
export const heroNeed = (lv) => 40 + lv * 30; // 升到下一级要的经验
export function heroLevel(xp) { let lv = 1; let left = xp; while (lv < HERO_MAX && left >= heroNeed(lv)) { left -= heroNeed(lv); lv++; } return { lv, xp: left, need: heroNeed(lv) }; }
export const fightXp = (type, L) => Math.round((type === 'boss' ? 60 : type === 'elite' ? 25 : 12) * (1 + L * 0.25));

export { heroStats };
