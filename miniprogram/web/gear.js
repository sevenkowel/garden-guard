// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城装备（2.0 G 组）：主角 7 个装备位、5 种稀有度、主属性 + 随机副属性、套装、专属武器、卡牌信物、强化
// 只有数据和计算，不碰页面；store.js 记事件、dgcore.js 战斗、dungeon.js 界面都用它
import { PLANTS } from './data.js';

// 装备位：主属性
export const SLOTS = {
  weapon: { name: '武器', main: 'atk', icon: 'sword' },
  hat: { name: '帽子', main: 'hp', icon: 'cap' },
  cloth: { name: '衣服', main: 'def', icon: 'shirt' },
  pants: { name: '裤子', main: 'hp', icon: 'bag' },
  shoe: { name: '鞋', main: 'spd', icon: 'sport' },
  ring: { name: '戒指', main: 'crit', icon: 'medal' },
  neck: { name: '项链', main: 'aura', icon: 'heart' },
};
export const SLOT_KEYS = Object.keys(SLOTS);
// 属性：名字、显示方式（百分比的存小数）
export const STATS = {
  atk: { name: '攻击' }, hp: { name: '血量' }, def: { name: '防御' },
  spd: { name: '攻速', pct: true }, crit: { name: '暴击', pct: true }, critDmg: { name: '暴击伤害', pct: true },
  dodge: { name: '闪避', pct: true }, aura: { name: '跟班加成', pct: true }, atkP: { name: '攻击', pct: true }, hpP: { name: '血量', pct: true },
};
export const statText = (k, v) => (STATS[k]?.pct ? `${STATS[k].name} +${Math.round(v * 100)}%` : `${STATS[k]?.name || k} +${Math.round(v)}`);

// 稀有度：白绿蓝紫橙
export const RARITY = [
  { name: '普通', color: '#9e9e9e', mult: 1, subs: 0 },
  { name: '优秀', color: '#43a047', mult: 1.3, subs: 1 },
  { name: '精良', color: '#1e88e5', mult: 1.7, subs: 1 },
  { name: '史诗', color: '#8e24aa', mult: 2.2, subs: 2 },
  { name: '传说', color: '#fb8c00', mult: 3, subs: 3 },
];

// 普通装备：每个位置 3 个样子（图标名对应出图提示词里的 eq_*）
export const BASES = {
  weapon: [['shovel', '小铲子'], ['can', '浇水壶'], ['slingshot', '弹弓'], ['sword', '木剑'], ['knight', '骑士剑'], ['staff', '魔法杖'], ['bow', '小弓'], ['hammer', '大木锤']], // 12-14 加后 5 种
  hat: [['straw', '草帽'], ['helmet', '橡果头盔'], ['flower', '花冠']],
  cloth: [['overall', '背带工装'], ['vest', '皮背心'], ['cloak', '树叶斗篷']],
  pants: [['work', '工装裤'], ['shorts', '运动短裤'], ['armor', '护膝裤']],
  shoe: [['boots', '雨靴'], ['sneaker', '跑鞋'], ['sandal', '草编凉鞋']],
  ring: [['flower', '花戒指'], ['seed', '种子戒指'], ['leaf', '叶子戒指']],
  neck: [['seed', '种子项链'], ['clover', '四叶草项链'], ['acorn', '橡果项链']],
};

// 套装：防具 4 件（帽子、衣服、裤子、鞋），饰品 2 件（戒指、项链）
export const SETS = {
  scarecrow: { name: '稻草人', slots: ['hat', 'cloth', 'pants', 'shoe'], b2: { hpP: 0.15 }, b4: { def: 20, regen: 0.015 }, d2: '血量 +15%', d4: '防御 +20，每秒回 0.5% 血' },
  frost: { name: '冰霜', slots: ['hat', 'cloth', 'pants', 'shoe'], b2: { atkP: 0.1 }, b4: { frost: 1 }, d2: '攻击 +10%', d4: '主角打中的怪攻击变慢' },
  flame: { name: '烈焰', slots: ['hat', 'cloth', 'pants', 'shoe'], b2: { crit: 0.08 }, b4: { burn: 1 }, d2: '暴击 +8%', d4: '主角打中的怪会被点燃' },
  nut: { name: '坚果铠甲', slots: ['hat', 'cloth', 'pants', 'shoe'], b2: { def: 15 }, b4: { shieldP: 0.3 }, d2: '防御 +15', d4: '每进一间房多一层护盾（血量的 30%）' },
  seedheart: { name: '种子之心', slots: ['ring', 'neck'], b2: { aura: 0.2 }, d2: '跟班加成 +20%' },
  clover: { name: '四叶草', slots: ['ring', 'neck'], b2: { critDmg: 0.3, dodge: 0.05 }, d2: '暴击伤害 +30%、闪避 +5%' },
};
const SET_NAMES = { hat: '帽', cloth: '衣', pants: '裤', shoe: '靴', ring: '戒指', neck: '项链' };
export const setPieceName = (set, slot) => `${SETS[set].name}${SET_NAMES[slot] || SLOTS[slot].name}`;

// 主角专属武器：换掉主角的第一个技能
export const EXCLUSIVES = {
  comet_can: { name: '彗星喷壶', skill: 'all', desc: '技能「彗星雨」：打所有怪' },
  sun_staff: { name: '太阳法杖', skill: 'sun', desc: '技能「太阳光」：重击，同时回 15% 血' },
  vine_whip: { name: '藤蔓鞭', skill: 'vine', desc: '技能「缠绕」：缠住小怪 2.2 秒并造成伤害' },
  frost_hoe: { name: '冰霜锄头', skill: 'frost', desc: '技能「冰封」：冻住小怪 2.6 秒并造成伤害' },
  thunder_rake: { name: '雷电耙子', skill: 'thunder', desc: '技能「连锁闪电」：连续落下 8 道雷' },
};
// 卡牌信物：传说、限定卡各一个，戴在戒指或项链位；带那张卡出战时它的战力 ×1.6，主角攻击带上它的元素
export const tokenOk = (key) => ['传说', '限定'].includes(PLANTS[key]?.rarity);
export const TOKEN = { power: 1.6, star: 3, stones: 30, sun: 300 };

// 特殊词条：精良有 1/4 机会带 1 条，史诗 1 条，传说 2 条（不重复）；v 是史诗的数值范围，传说 ×1.3
// 图标 perk_{key}（出图提示词第二轮），没图时用 ui 小图标；cap 是全身加起来的上限
const pc = (v) => `${Math.round(v * 100)}%`;
export const PERKS = {
  lifesteal: { name: '回春', ui: 'heart', v: [0.04, 0.08], cap: 0.25, w: 300, desc: (v) => `普攻伤害的 ${pc(v)} 变成自己的血` },
  double: { name: '连击', ui: 'sword', v: [0.08, 0.15], cap: 0.5, w: 220, desc: (v) => `${pc(v)} 的机会普攻多打一下` },
  thorns: { name: '仙人掌刺', ui: 'shield', v: [0.15, 0.3], cap: 0.8, w: 90, desc: (v) => `挨打时把 ${pc(v)} 的伤害弹回去` },
  execute: { name: '收尾', ui: 'target', v: [0.2, 0.4], cap: 1, w: 70, desc: (v) => `怪的血少于 3 成时，伤害 +${pc(v)}` },
  boss: { name: '打大个', ui: 'trophy', v: [0.1, 0.2], cap: 0.8, w: 120, desc: (v) => `打精英和 Boss 伤害 +${pc(v)}` },
  shield: { name: '开场护盾', ui: 'shield', v: [0.08, 0.15], cap: 0.5, w: 160, desc: (v) => `每进一间房多一层护盾（血量的 ${pc(v)}）` },
  killheal: { name: '打倒回血', ui: 'plants', v: [0.04, 0.08], cap: 0.3, w: 300, desc: (v) => `打倒一只怪回 ${pc(v)} 血` },
  cdr: { name: '技能快充', ui: 'timer', v: [0.1, 0.2], cap: 0.5, w: 150, desc: (v) => `技能冷却 -${pc(v)}` },
};
export const perkText = ([k, v]) => `${PERKS[k]?.name || k}：${PERKS[k]?.desc(v) || ''}`;
function rollPerks(rar) {
  const n = rar >= 4 ? 2 : rar === 3 ? 1 : rar === 2 && Math.random() < 0.25 ? 1 : 0;
  const keys = Object.keys(PERKS); const out = [];
  for (let i = 0; i < n; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0];
    const [a, b] = PERKS[k].v;
    out.push([k, Math.round((a + Math.random() * (b - a)) * (rar >= 4 ? 1.3 : 1) * 100) / 100]);
  }
  return out;
}

// 强化：+1 ～ +10，每级主属性 +8%；+7 以上可能失败（不掉级）
export const ENHANCE = { max: 10, step: 0.08, rate: [1, 1, 1, 1, 1, 1, 0.8, 0.65, 0.5, 0.35], cost: (lv) => ({ stones: (lv + 1) * 2, sun: 10 * (lv + 1) }) };
// 分解：按稀有度给强化石
export const SALVAGE = [1, 2, 4, 8, 15];
export const BAG_MAX = 60;

// 主属性的基础值（1 级、普通）：每级 +12%
const MAIN_BASE = { atk: 6, hp: 40, def: 4, spd: 0.04, crit: 0.03, aura: 0.06 };
const SUB_POOL = { atkP: [0.03, 0.06], hpP: [0.03, 0.07], def: [2, 5], crit: [0.02, 0.04], critDmg: [0.06, 0.12], dodge: [0.01, 0.03], spd: [0.02, 0.04], aura: [0.03, 0.06] };
const lvMul = (lv) => 1 + 0.12 * (lv - 1);
const rnd = (a, b) => a + Math.random() * (b - a);
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);

// 掉一件装备：lv 装备等级（地下城主题 / 爬塔层数决定），rar 稀有度 0～4；set / ex 指定套装或专属
export function rollItem({ lv = 1, rar = 0, slot = null, set = null, ex = null, token = null } = {}) {
  if (set) slot ||= SETS[set].slots[Math.floor(Math.random() * SETS[set].slots.length)];
  if (ex) slot = 'weapon';
  if (token) slot ||= Math.random() < 0.5 ? 'ring' : 'neck';
  slot ||= SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)];
  const base = BASES[slot][Math.floor(Math.random() * BASES[slot].length)][0];
  const mk = SLOTS[slot].main;
  const main = MAIN_BASE[mk] * lvMul(lv) * RARITY[rar].mult;
  const keys = Object.keys(SUB_POOL).filter((k) => k !== mk);
  const subs = [];
  for (let i = 0; i < RARITY[rar].subs; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0];
    const [a, b] = SUB_POOL[k];
    subs.push([k, Math.round(rnd(a, b) * lvMul(lv) * (STATS[k].pct ? 1000 : 1)) / (STATS[k].pct ? 1000 : 1)]);
  }
  const perks = rollPerks(rar);
  return { id: uid(), slot, base, lv, rar, main: [mk, Math.round(main * (STATS[mk].pct ? 1000 : 10)) / (STATS[mk].pct ? 1000 : 10)], subs, ...(perks.length ? { perks } : {}), ...(set ? { set } : {}), ...(ex ? { ex } : {}), ...(token ? { token } : {}) };
}
// 稀有度掉落：bias 越大越容易出好的（精英、Boss、宝箱加）
export function rollRarity(bias = 0) {
  const r = Math.random() * 100 - bias * 8;
  return r < 2 ? 4 : r < 9 ? 3 : r < 28 ? 2 : r < 60 ? 1 : 0;
}

export function itemName(it) {
  if (it.ex) return EXCLUSIVES[it.ex].name;
  if (it.token) return `${PLANTS[it.token]?.name || ''}信物`;
  if (it.set) return setPieceName(it.set, it.slot);
  return BASES[it.slot].find(([k]) => k === it.base)?.[1] || SLOTS[it.slot].name;
}
// 主属性（算上强化）
export const mainValue = (it, plus = 0) => it.main[1] * (1 + ENHANCE.step * plus);
// 一件装备给的全部属性
export function itemStats(it, plus = 0) {
  const out = { [it.main[0]]: mainValue(it, plus) };
  for (const [k, v] of it.subs) out[k] = (out[k] || 0) + v;
  return out;
}
// 粗略战力分（背包排序、「一键穿最好」用）
const SCORE = { atk: 3, hp: 0.35, def: 2.2, spd: 120, crit: 160, critDmg: 50, dodge: 180, aura: 110, atkP: 140, hpP: 90 };
export function itemScore(it, plus = 0) {
  const s = itemStats(it, plus);
  return Object.entries(s).reduce((a, [k, v]) => a + (SCORE[k] || 0) * v, 0) + (it.perks || []).reduce((a, [k, v]) => a + (PERKS[k]?.w || 0) * v, 0) + (it.set ? 8 : 0) + (it.ex ? 30 : 0) + (it.token ? 20 : 0);
}

// ---------- 主角属性 ----------
// lv 主角等级；equip { slot: item }；plus { itemId: 强化等级 }；followers [卡牌 key]；power(key) 卡牌战力
export const HERO_BASE = { hp: 220, atk: 18, def: 6, spd: 0, crit: 0.05, critDmg: 0.5, dodge: 0.02, aura: 0 };
export function heroStats({ lv = 1, equip = {}, plus = {}, followers = [] }) {
  const s = { ...HERO_BASE };
  s.hp += (lv - 1) * 26; s.atk += (lv - 1) * 2.4; s.def += (lv - 1) * 0.8;
  let atkP = 0; let hpP = 0;
  const fx = {}; // 套装特效
  const perk = {}; // 特殊词条（全身加起来，有上限）
  const setCount = {};
  for (const it of Object.values(equip)) {
    if (!it) continue;
    for (const [k, v] of Object.entries(itemStats(it, plus[it.id] || 0))) {
      if (k === 'atkP') atkP += v; else if (k === 'hpP') hpP += v; else s[k] = (s[k] || 0) + v;
    }
    if (it.set) setCount[it.set] = (setCount[it.set] || 0) + 1;
    for (const [k, v] of it.perks || []) if (PERKS[k]) perk[k] = Math.min(PERKS[k].cap, (perk[k] || 0) + v);
  }
  const sets = [];
  for (const [k, n] of Object.entries(setCount)) {
    const st = SETS[k];
    const add = (b) => { for (const [x, v] of Object.entries(b || {})) { if (x === 'atkP') atkP += v; else if (x === 'hpP') hpP += v; else if (['regen', 'frost', 'burn', 'shieldP'].includes(x)) fx[x] = (fx[x] || 0) + v; else s[x] = (s[x] || 0) + v; } };
    if (n >= 2) { add(st.b2); sets.push(`${st.name} 2 件：${st.d2}`); }
    if (n >= 4 && st.b4) { add(st.b4); sets.push(`${st.name} 4 件：${st.d4}`); }
  }
  s.atk *= 1 + atkP; s.hp *= 1 + hpP;
  s.hp = Math.round(s.hp); s.atk = Math.round(s.atk * 10) / 10; s.def = Math.round(s.def * 10) / 10;
  s.crit = Math.min(0.75, s.crit); s.dodge = Math.min(0.4, s.dodge);
  s.interval = 1000 / (1 + s.spd); // 每几毫秒打一下
  const weapon = equip.weapon;
  return { ...s, fx, perk, sets, skill: weapon?.ex ? EXCLUSIVES[weapon.ex].skill : 'smash', tokens: Object.values(equip).filter((it) => it?.token).map((it) => it.token), followers };
}

// 带队力：普通 1、稀有 2、史诗 3、传说 / 限定 4，最多 7
export const LEAD_MAX = 7;
export const LEAD_COST = { 普通: 1, 稀有: 2, 史诗: 3, 传说: 4, 限定: 4 };
export const leadOf = (keys) => keys.reduce((a, k) => a + (LEAD_COST[PLANTS[k]?.rarity] || 1), 0);

// 主角战力（装备页上的大数字）：输出 × 生存，粗略算
export function heroPower(h) {
  const dps = h.atk * (1 + h.crit * h.critDmg) * (1000 / h.interval) * (1 + (h.perk?.double || 0));
  const tank = h.hp * (1 + h.def / 60) / (1 - Math.min(0.4, h.dodge));
  return Math.round(dps * 12 + tank * 0.6 + (h.aura || 0) * 300);
}
