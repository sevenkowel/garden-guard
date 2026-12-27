// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园棋局（自走棋，2.0 H 组）：规则、商店、合成、棋盘战斗。纯计算，不碰页面（node 里能直接跑模拟调数值）
// 卡的元素、打法（按身体）、羁绊由界面层（chess.js）算好传进来：traits.js 要用画图数据，node 里跑不了
// 一局 9 回合：每回合拿金币 → 商店买卡、刷新、升人口、摆位置 → 自动打一场（怪物波次 / 兄弟留下的阵容）→ 输了扣花园血
// 2026-12-13 挪进 learn 分包（主包减肥）；store.js 要用的局数、段位、阳光放在主包 chessrank.js
import { THEMES, pickMobs } from '../../web/dgcore.js';
import { MOB_SKILL_OF, MOB_TRAIT_OF, MOB_AFFIX_OF, FOE_TUNE as FT, eliteCount, rollAffixes, mobKeyOf, ownName } from '../../web/foes.js';
import { CH } from '../../web/chessrank.js';
export { CH, gameSun, WEEK_TIERS, rankGain, RANKS, rankOf } from '../../web/chessrank.js';

// 每张卡这局一共几张（2026-12-07）：买走就少一张、卖掉放回去（2 星放回 3 张），商店里正摆着的也算占着；越买越难刷到，3 星要凑齐 9 张
export const COPIES = [0, 10, 9, 9];
// 卡的档次：普通、稀有 1 档（1 金币），史诗 2 档（2 金币），传说、限定 3 档（3 金币）
export const TIER_OF = { 普通: 1, 稀有: 1, 史诗: 2, 传说: 3, 限定: 3 };
export const COST = [0, 1, 2, 3];
// 人口（能上场几张）越高，商店里出高档卡的机会越大（百分比：1 档 / 2 档 / 3 档）
export const ODDS = { 2: [100, 0, 0], 3: [75, 25, 0], 4: [55, 35, 10], 5: [40, 40, 20], 6: [30, 40, 30], 7: [20, 40, 40], 8: [15, 35, 50] };
export const lvCost = (lv) => lv + 2;
// 每回合的金币：基础（第 1 回合 3 个，每回合多 1 个，最多 9 个）+ 上回合赢了 1 个 + 利息（每存着 5 个给 1 个，最多 2 个）
export const baseIncome = (round) => Math.min(9, 2 + round);
export const interestOf = (gold) => Math.min(2, Math.floor(gold / 5));
// 连输安慰金：连输 2 回合 +1，3 回合以上 +2（输了也不会越来越穷）
export const loseBonus = (streak) => (streak >= 3 ? 2 : streak >= 2 ? 1 : 0);
// 打赢怪物回合（不含皇帝）掉的东西
export const LOOT = [{ w: 40, gold: 3 }, { w: 25, gold: 5 }, { w: 35, card: true }];
// 第几回合开始前挑「三选一强化」
export const AUG_ROUNDS = [2, 4, 6];
export const sellValue = (u) => COST[u.tier] * 3 ** (u.star - 1);
export const STAR_MULT = [0, 1, 1.8, 3.2];
// 输一回合扣的花园血：1 + 对面还活着的一半（按星数算）+ 回合越后面扣得越多，最多 6 滴
export const lossDamage = (round, starsLeft) => Math.min(6, 1 + Math.ceil(starsLeft / 2) + Math.floor(round / 4));

// ---------- 打法（按植物身体）：血、攻击倍数，出手间隔，射程（格），怎么打 ----------
export const CROLE = {
  pea: { hp: 0.85, atk: 1, cd: 1000, range: 3, kind: 'shot' },
  star: { hp: 0.8, atk: 0.8, cd: 1100, range: 3, kind: 'bounce' },
  rocket: { hp: 0.7, atk: 1.3, cd: 1800, range: 4, kind: 'splash' },
  corn: { hp: 0.75, atk: 1.2, cd: 1700, range: 4, kind: 'splash' },
  mushroom: { hp: 1, atk: 0.75, cd: 1400, range: 2, kind: 'area' },
  dragon: { hp: 1.1, atk: 0.45, cd: 550, range: 1, kind: 'area' },
  cherry: { hp: 0.9, atk: 1.9, cd: 2600, range: 1, kind: 'area' },
  nut: { hp: 2.2, atk: 0.45, cd: 1200, range: 1, kind: 'tank' },
  flower: { hp: 0.85, atk: 0.35, cd: 1500, range: 3, kind: 'heal' },
  spring: { hp: 1.05, atk: 0.8, cd: 1200, range: 1, kind: 'stun' },
};
export const KIND_SHORT = { shot: '射手', bounce: '弹射', splash: '炮手', area: '范围', tank: '坦克', heal: '治疗', stun: '控制', melee: '近战' };
export const KIND_TEXT = { shot: '远处射击', bounce: '打中再弹一只', splash: '远程炸一片', area: '打一圈', tank: '血厚、少挨打', heal: '给血少的队友回血', stun: '开打先跳到对面后排，有机会打晕', melee: '近身打' };
// 能量大招：每出手一次 +12 能量，挨打一次 +5，满 100 放一次（怪物没有）
export const SKILL = {
  shot: { name: '连发', text: '对着目标连打 3 下' }, bounce: { name: '星星雨', text: '同时打 4 个敌人' },
  splash: { name: '大炸弹', text: '炸目标和旁边一圈，伤害翻倍' }, area: { name: '大爆发', text: '身边一圈敌人都挨 2 倍伤害' },
  tank: { name: '硬壳', text: '套上一层护盾，挡掉 35% 血量的伤害' }, heal: { name: '花雨', text: '全队一起回血' },
  stun: { name: '震地', text: '身边一圈敌人都晕 1.5 秒' },
};
const BASE = { hp: [0, 100, 150, 230], atk: [0, 10, 15, 23] };
// 羁绊在棋盘上分两档（名字、凑法和每日对战一样，张数和效果是棋盘自己的）
// n(info)：凑了几张（info 是 traits.js 的 deckInfo，按不同的卡算）。要两种卡的羁绊（坚果 + 蘑菇、火 + 冰……）缺一种时最多算 1 张
// t：几张开第 1 档 / 第 2 档；d：两档的效果
const both = (a, b) => (a && b ? a + b : Math.min(1, a) + Math.min(1, b));
// w：哪些卡算（羁绊面板上写着）；d：每一档的效果（2026-12-03 重写，一句孩子读得懂的话）
export const CBONDS = {
  wall: { t: [2, 4], n: (i) => both(i.body.nut, i.body.mushroom), w: '坚果、蘑菇', d: ['坚果的血量 +30%', '坚果的血量 +60%，蘑菇的伤害 +20%'] },
  icefire: { t: [2, 4], n: (i) => both(i.el.fire, i.el.ice), w: '火属性 + 冰属性', d: ['被冰冻慢的怪物，挨火打时多掉 40% 的血', '被冻慢的怪物挨火打多掉 80% 的血，冰冻的时间也更长'] },
  storm: { t: [2, 4], n: (i) => both(i.el.thunder, i.el.ice), w: '电属性 + 冰属性', d: ['电每次多连到 1 只怪物', '电每次多连到 2 只怪物，电的伤害 +30%'] },
  poison: { t: [2, 4], n: (i) => i.el.poison, w: '毒属性', d: ['中了毒的怪物掉血快 60%', '中了毒的怪物掉血快一倍多，挨别的打也更疼'] },
  sunlight: { t: [3, 5], n: (i) => (i.body.flower ? i.el.light + i.body.flower : Math.min(2, i.el.light)), w: '光属性、花', d: ['光属性的卡每打 3 下，必出一次暴击', '光属性的卡每打 2 下，必出一次暴击'] },
  earth: { t: [3, 5], n: (i) => i.el.earth, w: '土属性', d: ['全队血量 +15%，更容易把怪物绊倒', '全队血量 +30%，绊倒怪物的机会是原来的 3 倍'] },
  artillery: { t: [2, 4], n: (i) => i.body.rocket + i.body.corn, w: '火箭、玉米', d: ['远处爆炸的伤害 +25%', '远处爆炸的伤害 +50%'] },
  bounce: { t: [2, 4], n: (i) => i.body.star, w: '星星', d: ['星星镖多弹到 1 只怪物', '星星镖多弹到 2 只怪物，弹射的伤害 +30%'] },
  family: { t: [3], n: (i) => i.familyBest, w: '一个融合配方的两张材料 + 融合出来的那张', d: ['这一家的卡伤害 +20%'] },
  grass: { t: [3, 5], n: (i) => i.low, w: '1 档卡', d: ['1 档卡的伤害 +20%', '1 档卡的伤害 +40%，血量 +20%'] },
};
// 旧说法（只说第 1 档），界面里还有地方在用
export const CBOND_DESC = Object.fromEntries(Object.entries(CBONDS).map(([k, b]) => [k, b.d[0]]));
// 一套卡的羁绊状态：[{ key, n, t, lv（0～2）, next（下一档要几张，满了是 null）}]；emb：徽章强化（{ 羁绊: 多算几张 }）
export function bondState(info, emb = {}) {
  return Object.entries(CBONDS).map(([key, b]) => {
    const n = b.n(info) + (emb[key] || 0);
    const lv = b.t.filter((x) => n >= x).length;
    return { key, n, t: b.t, lv, next: b.t[lv] ?? null, d: b.d, w: b.w };
  });
}
// 只留开了的：Map 羁绊 → 第几档
export const bondLevels = (state) => new Map(state.filter((x) => x.lv > 0).map((x) => [x.key, x.lv]));

// ---------- 三选一强化（第 2、4、6 回合开始前）----------
// now：马上生效（金币、人口、送卡……）；其余在每场战斗里生效（兄弟的阵容也带着）
export const AUGS = {
  gold: { name: '一袋金币', text: '马上拿 6 个金币', icon: 'coins' },
  income: { name: '摇钱树', text: '以后每回合多 2 个金币', icon: 'coins' },
  refresh: { name: '免费刷新', text: '以后每回合第一次刷新不要钱', icon: 'sync' },
  lvup: { name: '扩建花园', text: '人口马上 +1，不用花金币', icon: 'up' },
  heal: { name: '浇水', text: '花园血 +8', icon: 'heart' },
  card2: { name: '小礼物', text: '送一张 2 星的 1 档卡', icon: 'gift' },
  card3: { name: '大礼物', text: '送一张 3 档卡', icon: 'gift' },
  emb: { name: '羁绊徽章', text: '这个羁绊多算 1 张', icon: 'medal' },
  hp: { name: '强壮', text: '全队血量 +20%', icon: 'shield' },
  haste: { name: '手快', text: '全队出手快 15%', icon: 'timer' },
  front: { name: '铁前排', text: '挨着篱笆那排的卡血量 +40%', icon: 'shield' },
  back: { name: '神射手', text: '最后一排的卡攻击 +30%', icon: 'target' },
  mana: { name: '蓄力', text: '开打就有一半能量，大招放得更早', icon: 'spark' },
};
const BATTLE_AUGS = new Set(['hp', 'haste', 'front', 'back', 'mana']);

// ---------- 每局的小卡池：从孩子的卡里挑约 19 张，选 3 个「主打羁绊」，保证这几个能凑到第 2 档 ----------
// bondKeysOf(k) → 这张卡能算进哪些羁绊
export function draftPool(pool, specOf, bondKeysOf, rng = Math.random) {
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cand = (b) => pool.filter((k) => bondKeysOf(k).includes(b));
  const okBonds = shuffle(Object.keys(CBONDS).filter((b) => b !== 'family' && cand(b).length >= CBONDS[b].t[CBONDS[b].t.length - 1]));
  const featured = okBonds.slice(0, 3);
  const pick = new Set();
  for (const b of featured) {
    const need = CBONDS[b].t[CBONDS[b].t.length - 1] + 1;
    for (const k of shuffle(cand(b)).sort((x, y) => specOf(x).tier - specOf(y).tier).slice(0, need)) pick.add(k);
  }
  const WANT = [0, 9, 6, 4];
  for (const t of [1, 2, 3]) {
    const have = [...pick].filter((k) => specOf(k).tier === t).length;
    for (const k of shuffle(pool.filter((x) => specOf(x).tier === t && !pick.has(x))).slice(0, Math.max(0, WANT[t] - have))) pick.add(k);
  }
  return { pool: pool.filter((k) => pick.has(k)), featured };
}

// 一个棋子的数值。sp：{ key, tier, body, star, lvB（卡片等级加成，最多 +30%）, els, ep（元素强度）, fam（融合家族成员）}；怪物直接给数值
// bonds：Map 羁绊 → 第几档（旧的 Set 也认，算第 1 档）
export const lvOf = (bonds, k) => (bonds?.get ? (bonds.get(k) === true ? 1 : bonds.get(k) || 0) : bonds?.has?.(k) ? 1 : 0);
export function unitStats(sp, bonds = new Map()) {
  if (sp.zombie) return { maxHp: sp.hp, atk: sp.atk, cd: sp.cd || 1200, range: sp.range || 1, kind: 'melee' };
  const r = CROLE[sp.body] || CROLE.pea;
  const m = STAR_MULT[sp.star || 1] * (1 + Math.min(0.3, sp.lvB || 0));
  let hp = BASE.hp[sp.tier] * r.hp * m;
  let atk = BASE.atk[sp.tier] * r.atk * m;
  const L = (k) => lvOf(bonds, k);
  if (L('wall') && r.kind === 'tank') hp *= L('wall') >= 2 ? 1.6 : 1.3;
  if (L('wall') >= 2 && sp.body === 'mushroom') atk *= 1.2;
  if (L('earth')) hp *= L('earth') >= 2 ? 1.3 : 1.15;
  if (L('grass') && sp.tier === 1) { atk *= L('grass') >= 2 ? 1.4 : 1.2; if (L('grass') >= 2) hp *= 1.2; }
  if (L('family') && sp.fam) atk *= 1.2;
  return { maxHp: Math.round(hp), atk, cd: r.cd, range: r.range, kind: r.kind };
}

// ---------- 怪物波次（一个人玩的回合，第 9 回合有 Boss）----------
// 怪物强度：每回合涨多少（2026-12-01 加了小卡池、强化、大招以后玩家强了很多，用模拟调过）
export const ZTUNE = { grow: 0.46, early: 0.7 };
// 怪物词缀和技能在棋局里的数（2026-12-06，通用的在 foes.js 的 FOE_TUNE）
// wave：棋局第几回合当每日对战的第几波算精英概率；eliteK：概率再乘几（一回合只有 2～5 只）
export const CFOE = {
  on: true, // 关掉就是以前的怪物（模拟对比用）
  wave: 0, eliteK: 0.9, maxAff: 1, skillFrom: 3, // maxAff：精英最多几个词缀；skillFrom：第几回合起小怪带技能（前两回合随便买两张也能赢）
  dash: { cd: 4200, n: 2 }, dive: { cd: 7000, k: 1.3 }, slide: { wait: 1500, k: 1.8 }, freeze: { cd: 8000, ms: 1200 },
  thorns: { chance: 0.15, ms: 800 }, spore: { ms: 1200 }, blast: { k: 1.6 }, guard: { cd: 4500, ms: 1500, k: 0.5 },
  mini: { atk: 0.5 }, summon: { hp: 0.3, n: 2 }, enrage: 1.15,
  // 12-13 新怪的技能、特性（棋盘上的版本；光环管 2 格以内）
  shell: { cd: 4500, ms: 1400, k: 0.2 }, burrow: { cd: 5000, ms: 700, n: 3 }, caller: { cd: 6000, hp: 0.3, max: 2 }, slime: { cd: 5000, ms: 2500, k: 1.3 },
  leap: { cd: 4500, ms: 400 }, hex: { cd: 6000, ms: 1500 }, spikes: { chance: 0.2, ms: 700 }, roll: { wait: 1500, k: 1.5 }, puddle: { ms: 3000, k: 1.3 },
  firebreath: { cd: 5500, k: 1.6, ms: 900 }, crust: 1.3, ward: { cd: 6000, n: 2 }, stone: { ms: 2000 }, throw: { cd: 5000, ms: 900, r: 3 },
  root: { cd: 5000, pct: 0.15 }, peel: 1.15, cocoon: { at: 0.3, ms: 1800, heal: 0.4 }, sidestep: 0.25, snowball: { cd: 6500, ms: 1000, r: 4 },
  aura: 2, veil: 0.18, scare: 1.15, frostAura: 1.2, guardAura: 0.75, healAura: 0.025, pack: { per: 0.1, max: 0.4 }, drum: 1.2, swarm: { n: 2, hp: 0.2, size: 0.6 }, wisp: 0.3, // 分裂 / Boss 叫来的小怪：攻击按原来的几成；Boss 叫几只小弟、血按这一回合普通怪物的几成；暴怒后出手快几倍、疼几倍
};
export function zombieWave(round, rnd = Math.random) {
  const n = [2, 2, 3, 3, 4, 4, 5, 5, 4][round - 1] || 5;
  const m = (round <= 2 ? ZTUNE.early : 1) * (1 + (round - 1) * ZTUNE.grow); // 前两回合弱一点：随便买两张也能赢
  const th = THEMES[Math.min(THEMES.length - 1, Math.floor((round - 1) / 2))];
  const out = [];
  // 12-13：同一个主题的两回合换不同的怪（前一回合用怪池前半、后一回合后半），一回合里不重样，偶尔混进隔壁主题的
  const picks = pickMobs(th, n, (round - 1) % 2 ? 3 : 0, rnd);
  for (let i = 0; i < n; i++) {
    const [nm, img] = picks[i]; const name = ownName(nm);
    const ranged = round >= 4 && i === n - 1; // 第 4 回合起，最后一只站后排、扔东西
    out.push({ zombie: true, name, img, hp: Math.round(95 * m * (ranged ? 0.7 : 1)), atk: 9 * m * (ranged ? 0.8 : 1), range: ranged ? 3 : 1, cd: 1200, star: 1,
      x: ranged ? 2 : [2, 1, 3, 0, 4][i % 5], y: ranged ? 0 : CH.half - 1 }); // 近战站最前排（挨着篱笆），远程站最后一排
    const z = out[out.length - 1];
    if (!CFOE.on) continue;
    const mk = mobKeyOf(img);
    if (round >= CFOE.skillFrom) { z.skill = MOB_SKILL_OF[mk] || null; z.trait = MOB_TRAIT_OF[mk] || null; }
    const inn = round >= CFOE.skillFrom ? (MOB_AFFIX_OF[mk] || []).filter((a) => !ranged || a !== 'split') : [];
    if (inn.length) z.aff = [...inn];
    // 强度预算：带光环、天生强化的血和攻击打点折扣
    if (z.trait || inn.length) { const k = (z.trait ? 0.82 : 1) * 0.88 ** inn.length; z.hp = Math.round(z.hp * k); if (z.trait) z.atk *= 0.85; }
    // 精英：随机带 1～2 个词缀，血多一些（开打前棋盘上就能看到金边和徽章）
    const c = Math.min(CFOE.maxAff, eliteCount(round + CFOE.wave, rnd, CFOE.eliteK));
    if (c) {
      z.elite = true; z.aff = [...new Set([...(z.aff || []), ...rollAffixes(c, rnd, ranged ? ['split'] : [])])];
      z.hp = Math.round(z.hp * FT.eliteHp * (z.aff.includes('big') ? FT.big.hp : 1));
    }
  }
  if (round >= CH.rounds) {
    const [nm, img] = THEMES[THEMES.length - 1].boss; const name = ownName(nm);
    out.push({ zombie: true, boss: true, name, img, hp: Math.round(95 * m * 4), atk: 9 * m * 1.6, range: 1, cd: 1400, star: 3, x: 2, y: CH.half - 2, bossSk: CFOE.on ? ['enrage', 'summon'] : [],
      mini: { hp: Math.round(95 * m * CFOE.summon.hp), atk: 9 * m * CFOE.mini.atk, mobs: th.mobs } });
  }
  // 位置重了就挪到空格
  const used = new Set();
  for (const z of out) {
    let k = `${z.x},${z.y}`;
    if (used.has(k)) for (let y = CH.half - 1; y >= 0 && used.has(k); y--) for (let x = 0; x < CH.cols && used.has(k); x++) if (!used.has(`${x},${y}`)) { z.x = x; z.y = y; k = `${x},${y}`; }
    used.add(k);
  }
  return out;
}

// ---------- 一场棋盘战斗 ----------
// mine / foe：{ units: [sp（带 x、y）], bonds: Map 羁绊 → 档, aug: [强化] }。我方在下面四排（y = 4～7），对面在上面四排（y = 0～3）（2026-12-02 从每边 3 排改成 4 排）
const HAND = 1.08; // 怪硬多少：调大更难（量法：电脑布阵打 150 局，手快约赢 7 场、手慢约 5 场、完全不点约 4 场）
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const FRONT = [CH.half, CH.half - 1]; const BACK = [CH.rows - 1, 0]; // 两边的前排、最后一排
export class Board {
  constructor(mine, foe) {
    let id = 0;
    this.t = 0; this.over = null; this.events = []; this.started = false; this.mk = {};
    const asMap = (b) => (b instanceof Map ? b : new Map([...(b || [])].map((k) => [k, 1])));
    this.bonds = [asMap(mine.bonds), asMap(foe.bonds)];
    this.aug = [new Set(mine.aug || []), new Set(foe.aug || [])];
    this.units = [];
    [[mine, 0], [foe, 1]].forEach(([side, s]) => {
      const A = this.aug[s];
      for (const sp of side.units) {
        const st = unitStats(sp, this.bonds[s]);
        if (!sp.zombie) {
          if (A.has('hp')) st.maxHp = Math.round(st.maxHp * 1.2);
          if (A.has('front') && sp.y === FRONT[s]) st.maxHp = Math.round(st.maxHp * 1.4);
          if (A.has('back') && sp.y === BACK[s]) st.atk *= 1.3;
          if (A.has('haste')) st.cd = Math.round(st.cd * 0.85);
        }
        this.units.push({ ...sp, ...st, id: ++id, side: s, hp: st.maxHp, last: -Math.random() * 400, moveAt: 0, stunUntil: 0, slowUntil: 0,
          burn: null, poison: null, hits: 0, dotAcc: 0, dmgOut: 0, dmgIn: 0, healOut: 0, kills: 0, mana: !sp.zombie && A.has('mana') ? 50 : 0, shield: 0, shieldUntil: 0 });
        if (sp.zombie) this.foeInit(this.units[this.units.length - 1]);
      }
    });
    this.nextId = id;
  }
  // ---------- 怪物词缀和技能（2026-12-06）----------
  // 只有怪物（side 1、zombie）有；兄弟留下的阵容是植物，不带
  foeInit(u) {
    u.aff ||= []; u.lastHit = -1e9; u.regenAcc = 0; u.ab = u.aff.includes('shield') ? FT.shield : 0; u.guardUntil = 0;
    u.hideUntil = 0; u.shellUntil = 0; u.stoneUntil = 0; u.cocoonUntil = 0; u.hasteUntil = 0; u.healAt = 0; u.calls = 0;
    const C = CFOE[u.skill];
    u.skAt = C?.cd ? C.cd * (0.5 + Math.random() * 0.4) : 0; // 第一次放技能早一点，免得还没放就被打死
  }
  has(u, k) { return !!u.aff?.includes(k) || (k === 'coldproof' && !!u.zombie && this.auraNear('ignite', u)); }
  // 12-13 特性光环：ref 身边 2 格以内有没有带着 k 的怪（不算自己）
  auraNear(k, ref) { return this.units.some((x) => !x.dead && x.zombie && x !== ref && x.trait === k && dist(x, ref) <= CFOE.aura); }
  // 怪的快慢倍数（越大越快）：成群、战鼓、岩浆坑、雪球
  foeQuick(u) {
    let k = 1;
    if (u.trait === 'pack') k *= 1 + Math.min(CFOE.pack.max, CFOE.pack.per * this.alive(1).filter((x) => x !== u && dist(x, u) <= CFOE.aura).length);
    if (this.auraNear('drum', u)) k *= CFOE.drum;
    if (this.t < u.hasteUntil) k *= CFOE.puddle.k;
    if (u.skill === 'roll' && this.t - u.lastHit >= CFOE.roll.wait) k *= CFOE.roll.k;
    return k;
  }
  // 植物出手间隔倍数：吓唬、寒气光环、黏液
  plantSlow(u) { return (this.auraNear('scare', u) ? CFOE.scare : 1) * (this.auraNear('frostAura', u) ? CFOE.frostAura : 1) * (this.t < (u.slimeUntil || 0) ? CFOE.slime.k : 1); }
  foeEv(u, k) { this.events.push({ t: 'foe', id: u.id, k }); }
  foeCd(u) {
    let cd = u.cd;
    if (this.has(u, 'fast')) cd /= FT.fast;
    if (u.raged) cd /= FT.rage;
    if (u.enraged) cd /= CFOE.enrage;
    return cd / this.foeQuick(u);
  }
  foeMoveGap(u) {
    let g = 450;
    if (this.has(u, 'fast')) g /= FT.fast;
    if (u.raged) g /= FT.rage;
    if (u.skill === 'slide' && this.t - u.lastHit >= CFOE.slide.wait) g /= CFOE.slide.k;
    return g / this.foeQuick(u);
  }
  // 离 (x, y) 最近的空格（ys：只在这几行里找，不给就整个棋盘）
  emptyNear(x, y, ys = null) {
    let best = null; let bd = 99;
    for (let yy = 0; yy < CH.rows; yy++) for (let xx = 0; xx < CH.cols; xx++) {
      if ((ys && !ys.includes(yy)) || this.at(xx, yy)) continue;
      const d = Math.max(Math.abs(xx - x), Math.abs(yy - y)) + Math.abs(xx - x) * 0.01;
      if (d < bd) { bd = d; best = { x: xx, y: yy }; }
    }
    return best;
  }
  // 分裂出来的 / Boss 叫来的小怪（不带词缀和技能）
  spawnFoe(base, near) {
    const c = this.emptyNear(near.x, near.y); if (!c) return null;
    const u = { zombie: true, mini: true, name: base.name, img: base.img, hp: Math.max(1, Math.round(base.hp)), maxHp: Math.max(1, Math.round(base.hp)), atk: base.atk, cd: 1200, range: 1, kind: 'melee', star: 1,
      sz: base.sz || 1, x: c.x, y: c.y, id: ++this.nextId, side: 1, last: this.t - Math.random() * 400, moveAt: this.t + 300, stunUntil: 0, slowUntil: 0,
      burn: null, poison: null, hits: 0, dotAcc: 0, dmgOut: 0, dmgIn: 0, healOut: 0, kills: 0, mana: 0, shield: 0, shieldUntil: 0 };
    this.foeInit(u);
    this.units.push(u);
    this.events.push({ t: 'spawn', id: u.id });
    return u;
  }
  // 我方离 u 最近的几只（d 格以内）
  plantsNear(u, d = 1) { return this.alive(0).filter((v) => dist(u, v) <= d); }
  // 倒下：孢子 / 爆炸 / 分裂
  die(u) {
    if (u.dead) return;
    u.dead = true; this.events.push({ t: 'die', id: u.id });
    if (!u.zombie) return;
    if (!u.mini && !u.boss && u.img) { const k = mobKeyOf(u.img); this.mk[k] = (this.mk[k] || 0) + 1; } // 图鉴的打倒记录
    if (u.skill === 'spore') { this.foeEv(u, 'spore'); for (const v of this.plantsNear(u)) { v.stunUntil = Math.max(v.stunUntil, this.t + CFOE.spore.ms); this.events.push({ t: 'stun', id: v.id, k: 'sleep' }); } }
    if (u.skill === 'blast') { this.foeEv(u, 'blast'); for (const v of this.plantsNear(u)) this.hit(u, v, u.atk * CFOE.blast.k, 'blast'); }
    // 12-13：岩浆坑（身边的怪跑得快）、蜂群（飞出两只小蜂）、鬼火（变成一团小鬼火）
    if (u.skill === 'puddle') { this.foeEv(u, 'puddle'); for (const x of this.alive(1)) if (dist(x, u) <= CFOE.aura) x.hasteUntil = this.t + CFOE.puddle.ms; }
    if (u.trait === 'swarm' && !u.mini) { this.foeEv(u, 'swarm'); for (let i = 0; i < CFOE.swarm.n; i++) this.spawnFoe({ name: u.name, img: u.img, hp: u.maxHp * CFOE.swarm.hp, atk: u.atk * CFOE.mini.atk, sz: CFOE.swarm.size }, u); }
    if (u.skill === 'wisp' && !u.mini) { this.foeEv(u, 'wisp'); this.spawnFoe({ name: u.name, img: u.img, hp: u.maxHp * CFOE.wisp, atk: u.atk * CFOE.mini.atk, sz: 0.7 }, u); }
    if (this.has(u, 'split')) {
      this.foeEv(u, 'split');
      for (let i = 0; i < FT.split.n; i++) this.spawnFoe({ name: u.name, img: u.img, hp: u.maxHp * FT.split.hp, atk: u.atk * CFOE.mini.atk, sz: FT.split.size }, u);
    }
  }
  // 挨了一下以后：狂暴、Boss 暴怒 / 召唤、小丑瞬移
  foeAfterHit(tg) {
    const f = tg.hp / tg.maxHp;
    if (tg.skill === 'crust' && !tg.crusted && f <= 0.5) { tg.crusted = true; tg.atk *= CFOE.crust; tg.cd /= CFOE.crust; this.foeEv(tg, 'crust'); }
    if (tg.skill === 'stone' && !tg.stoned && f <= 0.5) { tg.stoned = true; tg.stoneUntil = this.t + CFOE.stone.ms; this.foeEv(tg, 'stone'); }
    if (tg.skill === 'cocoon' && !tg.cocooned && f <= CFOE.cocoon.at) { tg.cocooned = true; tg.cocoonUntil = this.t + CFOE.cocoon.ms; this.foeEv(tg, 'cocoon'); }
    if (tg.skill === 'peel') { tg.peelN = tg.peelN || 0; while (tg.peelN < 2 && f <= [0.67, 0.34][tg.peelN]) { tg.peelN++; tg.atk *= CFOE.peel; tg.sz = (tg.sz || 1) * 0.9; this.foeEv(tg, 'peel'); } }
    if (this.has(tg, 'rage') && !tg.raged && f <= 0.5) { tg.raged = true; this.foeEv(tg, 'rage'); }
    if (tg.bossSk?.includes('enrage') && !tg.enraged && f <= FT.enrage.at) { tg.enraged = true; tg.atk *= CFOE.enrage; this.foeEv(tg, 'enrage'); }
    if (tg.bossSk?.includes('summon') && !tg.summoned && f <= FT.summon.at && tg.mini) {
      tg.summoned = true; this.foeEv(tg, 'summon');
      for (let i = 0; i < CFOE.summon.n; i++) { const [nm, img] = tg.mini.mobs[i % tg.mini.mobs.length]; this.spawnFoe({ name: ownName(nm), img, hp: tg.mini.hp, atk: tg.mini.atk }, tg); }
    }
    if (tg.skill === 'blink' && !tg.blinked && f <= FT.blink.at) {
      // 瞬移到我方最后面那只的旁边
      const back = this.alive(0).sort((a, b) => b.y - a.y || a.hp - b.hp)[0];
      const c = back && this.emptyNear(back.x, back.y);
      if (c) { tg.blinked = true; tg.x = c.x; tg.y = c.y; tg.moveAt = this.t + 300; this.foeEv(tg, 'blink'); }
    }
  }
  // 每一步：再生回血、会主动放的技能（举盾、冻结、冲刺、俯冲）。返回 true 表示这一步用掉了（不再走 / 打）
  foeAct(u, tg) {
    if (this.has(u, 'regen') && this.t - u.lastHit >= FT.regen.wait && u.hp < u.maxHp) {
      u.regenAcc += (u.maxHp * FT.regen.pct * 100) / 1000;
      if (u.regenAcc >= 1 && this.t % 1000 < 100) { const n = Math.min(Math.round(u.regenAcc), u.maxHp - u.hp); u.regenAcc = 0; u.hp += n; if (n) this.events.push({ t: 'heal', id: u.id, n }); }
    }
    // 12-13：石化 / 结茧不动；结茧结束回血；治愈光环每秒给身边的怪回血
    if (this.t < u.stoneUntil || this.t < u.cocoonUntil) return true;
    if (u.cocooned && !u.hatched) { u.hatched = true; const n = Math.round(u.maxHp * CFOE.cocoon.heal); u.hp = Math.min(u.maxHp, u.hp + n); this.events.push({ t: 'heal', id: u.id, n }); }
    if (u.trait === 'healAura' && this.t >= u.healAt) {
      u.healAt = this.t + 1000;
      for (const x of this.alive(1)) if (x !== u && x.hp < x.maxHp && dist(x, u) <= CFOE.aura) { const n = Math.min(x.maxHp - x.hp, Math.max(1, Math.round(x.maxHp * CFOE.healAura))); x.hp += n; this.events.push({ t: 'heal', id: x.id, n }); }
    }
    const C = CFOE[u.skill];
    if (!C?.cd || this.t < u.skAt) return false;
    if (this.newSkill(u, tg, C)) return true;
    if (u.skAt > this.t) return false;
    if (u.skill === 'guard') { u.guardUntil = this.t + C.ms; u.skAt = this.t + C.cd; this.foeEv(u, 'guard'); return false; }
    if (u.skill === 'freeze') {
      const near = this.plantsNear(u);
      if (!near.length) return false;
      u.skAt = this.t + C.cd; this.foeEv(u, 'freeze');
      for (const v of near) { v.stunUntil = Math.max(v.stunUntil, this.t + C.ms); this.events.push({ t: 'stun', id: v.id, k: 'ice' }); }
      return true;
    }
    if (u.skill === 'dash') {
      if (!tg || dist(u, tg) <= u.range) return false;
      u.skAt = this.t + C.cd; this.foeEv(u, 'dash');
      for (let i = 0; i < C.n && dist(u, tg) > u.range; i++) this.move(u, tg);
      u.moveAt = this.t + 450;
      return true;
    }
    if (u.skill === 'dive') {
      // 扑到血最少的那只旁边，狠狠咬一口
      const v = this.alive(0).sort((a, b) => a.hp - b.hp)[0];
      if (!v) return false;
      u.skAt = this.t + C.cd;
      if (dist(u, v) > 1) { const c = this.emptyNear(v.x, v.y); if (!c || dist(c, v) > 1) return false; u.x = c.x; u.y = c.y; }
      this.foeEv(u, 'dive');
      u.last = this.t; this.events.push({ t: 'atk', id: u.id, to: v.id, kind: 'melee' });
      this.hit(u, v, u.atk * C.k, 'dive');
      u.moveAt = this.t + 450;
      return true;
    }
    return false;
  }
  // 12-13 新技能（主动放的）。放了返回 true（这一步用掉）；没放、但定了下次什么时候再试的，返回 false
  newSkill(u, tg, C) {
    const sk = u.skill; const t = this.t;
    const plant = (r) => this.alive(0).filter((v) => dist(u, v) <= r).sort((a, b) => dist(u, a) - dist(u, b))[0];
    const stun = (v, ms, k) => { v.stunUntil = Math.max(v.stunUntil, t + ms); this.events.push({ t: 'stun', id: v.id, k }); };
    if (sk === 'burrow') {
      if (!tg || dist(u, tg) <= u.range) return false;
      u.skAt = t + C.cd; u.hideUntil = t + C.ms; this.foeEv(u, 'burrow');
      for (let i = 0; i < C.n && dist(u, tg) > u.range; i++) this.move(u, tg);
      u.moveAt = t + C.ms; return true;
    }
    if (sk === 'leap') {
      if (!tg || dist(u, tg) <= u.range) return false;
      const c = this.emptyNear(tg.x, tg.y); if (!c || dist(c, tg) > 1) { u.skAt = t + 500; return false; }
      u.skAt = t + C.cd; u.hideUntil = t + C.ms; u.x = c.x; u.y = c.y; u.moveAt = t + 450; this.foeEv(u, 'leap'); return true;
    }
    if (sk === 'caller') {
      if (u.calls >= C.max) { u.skAt = t + 1e9; return false; }
      u.calls++; u.skAt = t + C.cd; this.foeEv(u, 'caller');
      const crow = THEMES[0].mobs.find((m) => mobKeyOf(m[1]) === 'cellar_crow') || [u.name, u.img];
      this.spawnFoe({ name: crow[0], img: crow[1], hp: u.maxHp * C.hp, atk: u.atk * CFOE.mini.atk, sz: 0.8 }, u); return true;
    }
    if (sk === 'slime') {
      const near = this.plantsNear(u, 1); if (!near.length) { u.skAt = t + 400; return false; }
      u.skAt = t + C.cd; this.foeEv(u, 'slime');
      for (const v of near) { v.slimeUntil = t + C.ms; this.events.push({ t: 'stun', id: v.id, k: 'slime' }); }
      return false;
    }
    if (sk === 'hex' || sk === 'throw' || sk === 'snowball') {
      const v = plant(C.r || 99); if (!v) { u.skAt = t + 400; return false; }
      u.skAt = t + C.cd; this.foeEv(u, sk); stun(v, C.ms, sk === 'snowball' ? 'ice' : sk === 'hex' ? 'hex' : 'stun');
      u.last = t; return true;
    }
    if (sk === 'firebreath') {
      if (!tg || dist(u, tg) > 1) return false;
      u.skAt = t + C.cd; this.foeEv(u, sk); u.last = t;
      this.events.push({ t: 'atk', id: u.id, to: tg.id, kind: 'melee' });
      this.hit(u, tg, u.atk * C.k, 'fire'); if (!tg.dead) stun(tg, C.ms, 'fire');
      return true;
    }
    if (sk === 'ward') {
      const al = this.alive(1).filter((x) => x !== u && dist(x, u) <= CFOE.aura && (x.ab || 0) < 2).slice(0, C.n);
      if (!al.length) { u.skAt = t + 500; return false; }
      u.skAt = t + C.cd; this.foeEv(u, 'ward'); for (const x of al) x.ab = (x.ab || 0) + 1;
      return false;
    }
    if (sk === 'root') {
      if (u.hp > u.maxHp * 0.85) { u.skAt = t + 500; return false; }
      u.skAt = t + C.cd; this.foeEv(u, 'root');
      const n = Math.round(u.maxHp * C.pct); u.hp = Math.min(u.maxHp, u.hp + n); this.events.push({ t: 'heal', id: u.id, n });
      u.last = t + 400; u.moveAt = t + 800; return true;
    }
    return false;
  }
  lv(s, k) { return lvOf(this.bonds[s], k); }
  alive(s) { return this.units.filter((u) => !u.dead && (s == null || u.side === s)); }
  at(x, y) { return this.units.find((u) => !u.dead && u.x === x && u.y === y); }
  nearestFoe(u) {
    let best = null; let bd = 99;
    for (const v of this.units) {
      if (v.dead || v.side === u.side) continue;
      const d = dist(u, v);
      if (d < bd || (d === bd && v.hp < best.hp)) { best = v; bd = d; }
    }
    return best;
  }
  // 往目标走一格（8 个方向里选离目标最近的空格）
  move(u, tg) {
    let best = null; let bd = dist(u, tg); let be = 99;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const x = u.x + dx; const y = u.y + dy;
      if (x < 0 || y < 0 || x >= CH.cols || y >= CH.rows || this.at(x, y)) continue;
      const d = Math.max(Math.abs(x - tg.x), Math.abs(y - tg.y)); const e = (x - tg.x) ** 2 + (y - tg.y) ** 2;
      if (d < bd || (d === bd && best && e < be)) { best = { x, y }; bd = d; be = e; }
    }
    if (best) { u.x = best.x; u.y = best.y; }
  }
  // 开打：弹簧（控制）先跳到对面最后一排（离自己最近的空格）
  jumps() {
    for (const u of this.units) {
      if (u.dead || u.zombie || u.kind !== 'stun') continue;
      const row = BACK[1 - u.side];
      const xs = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - u.x) - Math.abs(b - u.x));
      const x = xs.find((c) => !this.at(c, row));
      if (x == null) continue;
      u.x = x; u.y = row; u.moveAt = 300;
      this.events.push({ t: 'jump', id: u.id });
    }
  }
  hit(u, tg, dmg, src = 'hit') {
    if (tg.dead) return;
    const s = u.side;
    if (tg.kind === 'tank') dmg *= 0.75;
    if (tg.poison && this.t < tg.poison.until) dmg *= this.lv(s, 'poison') >= 2 ? 1.3 : 1.15;
    if (u.els?.includes('fire') && this.lv(s, 'icefire') && this.t < tg.slowUntil) dmg *= this.lv(s, 'icefire') >= 2 ? 1.8 : 1.4;
    if (tg.zombie) {
      // 词缀护盾：前几下打不动；举盾：伤害少很多；铁皮 / 硬皮：小伤害少一截
      if (tg.ab > 0) { tg.ab--; tg.lastHit = this.t; this.events.push({ t: 'block', id: tg.id, k: 'ab' }); return; }
      // 12-13：钻地 / 跳在空中打不到、石化 / 结茧打不动；横走、烟幕、夜幕有机会躲开；缩壳、守护光环减伤
      if (this.t < tg.hideUntil || this.t < tg.stoneUntil || this.t < tg.cocoonUntil) { this.events.push({ t: 'block', id: tg.id }); return; }
      if (!tg.boss && (src === 'hit' || src === 'crit')) {
        const dodge = Math.max(tg.skill === 'sidestep' ? CFOE.sidestep : 0, this.auraNear('smoke', tg) || this.auraNear('shroud', tg) ? CFOE.veil : 0);
        if (dodge && Math.random() < dodge) { this.events.push({ t: 'block', id: tg.id }); return; }
      }
      if (this.t < tg.shellUntil) dmg *= CFOE.shell.k;
      if (this.auraNear('guardAura', tg)) dmg *= CFOE.guardAura;
      if (this.t < tg.guardUntil) dmg *= CFOE.guard.k;
      if ((tg.skill === 'hide' || this.has(tg, 'armor')) && dmg < tg.maxHp * FT.armor.below) dmg *= FT.armor.k;
    }
    let n = Math.max(1, Math.round(dmg));
    if (tg.shield > 0 && this.t < tg.shieldUntil) { const a = Math.min(tg.shield, n); tg.shield -= a; n -= a; tg.dmgIn = (tg.dmgIn || 0) + a; if (!n) { this.events.push({ t: 'block', id: tg.id }); return; } }
    this.count(u, tg, n);
    tg.hp -= n;
    if (!tg.zombie) tg.mana = Math.min(100, tg.mana + 5);
    this.events.push({ t: 'dmg', id: tg.id, n, src });
    if (tg.zombie) {
      tg.lastHit = this.t;
      // 仙人掌：直接打它的卡有时被扎得停一下
      if (tg.skill === 'thorns' && !u.zombie && !u.dead && (src === 'hit' || src === 'crit') && Math.random() < CFOE.thorns.chance) {
        u.stunUntil = Math.max(u.stunUntil, this.t + CFOE.thorns.ms); this.events.push({ t: 'stun', id: u.id, k: 'thorns' });
      }
      if (tg.skill === 'spikes' && !u.zombie && !u.dead && (src === 'hit' || src === 'crit') && Math.random() < CFOE.spikes.chance) {
        u.stunUntil = Math.max(u.stunUntil, this.t + CFOE.spikes.ms); this.events.push({ t: 'stun', id: u.id, k: 'ice' });
      }
      if (tg.skill === 'shell' && this.t >= tg.skAt && this.t >= tg.shellUntil) { tg.shellUntil = this.t + CFOE.shell.ms; tg.skAt = this.t + CFOE.shell.cd; this.foeEv(tg, 'shell'); }
    }
    if (tg.hp <= 0) { this.die(tg); return; }
    if (tg.zombie) this.foeAfterHit(tg);
  }
  // 伤害统计（2026-12-07）：打出去的、挨的（护盾挡掉的也算挨的）只算真掉的血，打死时多出来的不算；最后一下打倒的记一次打倒
  count(u, tg, n) {
    const real = Math.min(n, Math.max(0, tg.hp));
    if (u) { u.dmgOut = (u.dmgOut || 0) + real; if (tg.hp > 0 && n >= tg.hp) u.kills = (u.kills || 0) + 1; }
    tg.dmgIn = (tg.dmgIn || 0) + real;
  }
  healed(u, v, n) { const real = Math.min(n, Math.max(0, v.maxHp - v.hp)); if (u) u.healOut = (u.healOut || 0) + real; return real; }
  // 元素效果（稀有以上的卡才有，ep 是强度）
  element(u, tg, dmg) {
    if (!u.ep || tg.dead) return;
    const s = u.side;
    for (const el of u.els || []) {
      if (el === 'fire') tg.burn = { dps: (dmg * 0.3 * u.ep) / 2, until: this.t + 2000, by: u };
      else if (el === 'ice') tg.slowUntil = this.t + (this.lv(s, 'icefire') >= 2 ? 2200 : 1500);
      else if (el === 'poison') tg.poison = { dps: ((dmg * 0.25 * u.ep) / 3) * [1, 1.6, 2.2][this.lv(s, 'poison')], until: this.t + 3000, by: u };
      else if (el === 'thunder') {
        const L = this.lv(s, 'storm');
        this.alive(1 - s).filter((v) => v !== tg).sort((a, b) => dist(a, tg) - dist(b, tg)).slice(0, 1 + L).forEach((v) => this.hit(u, v, dmg * 0.4 * u.ep * (L >= 2 ? 1.3 : 1), 'chain'));
      } else if (el === 'earth' && Math.random() < 0.15 * u.ep * [1, 2, 3][this.lv(s, 'earth')]) { tg.stunUntil = Math.max(tg.stunUntil, this.t + 600); this.events.push({ t: 'stun', id: tg.id }); }
    }
  }
  attack(u, tg) {
    const s = u.side;
    u.hits++;
    if (!u.zombie) u.mana = Math.min(100, u.mana + 12);
    let dmg = u.atk; let src = 'hit';
    const every = [4, 3, 2][this.lv(s, 'sunlight')];
    if (u.els?.includes('light') && u.ep && u.hits % every === 0) { dmg *= 2; src = 'crit'; }
    this.events.push({ t: 'atk', id: u.id, to: tg.id, kind: u.kind });
    const foes = this.alive(1 - s);
    if (u.kind === 'bounce') {
      const L = this.lv(s, 'bounce');
      this.hit(u, tg, dmg, src);
      foes.filter((v) => v !== tg).sort((a, b) => dist(a, tg) - dist(b, tg)).slice(0, 1 + L).forEach((v) => this.hit(u, v, dmg * (L >= 2 ? 0.78 : 0.6), 'bounce'));
    } else if (u.kind === 'splash') {
      const k = [1, 1.25, 1.5][this.lv(s, 'artillery')];
      this.hit(u, tg, dmg * k, src);
      foes.filter((v) => v !== tg && dist(v, tg) <= 1).forEach((v) => this.hit(u, v, dmg * 0.5 * k, 'splash'));
    } else if (u.kind === 'area') {
      this.hit(u, tg, dmg, src);
      foes.filter((v) => v !== tg && dist(v, tg) <= 1).forEach((v) => this.hit(u, v, dmg * 0.8, 'splash'));
    } else {
      this.hit(u, tg, dmg, src);
      if (u.kind === 'stun' && Math.random() < 0.25 && !tg.dead) { tg.stunUntil = Math.max(tg.stunUntil, this.t + 1000); this.events.push({ t: 'stun', id: tg.id }); }
    }
    this.element(u, tg, dmg);
  }
  // 12-23 自己点着放大招：manual 时能量满了先留着，等孩子点；2.5 秒没点就自己放。点着放的多两成
  // 开打（人在看着打）：植物先有 20 点能量，每株都来得及放一次；怪跟着硬一点，不然比以前容易太多（以前平均赢 5 场）
  handPlay(k = HAND) {
    this.manual = true; for (const u of this.units) { if (!u.zombie) u.mana = Math.min(90, u.mana + 20); else { u.hp = Math.round(u.hp * k); u.maxHp = Math.round(u.maxHp * k); u.atk *= 1 + (k - 1) / 2; } }
  }
  canUlt(u) {
    if (u.zombie || u.mana < 100) return false; if (!this.manual || u.side !== 0) return true;
    u.readyAt ||= this.t; return u.tapped || this.t - u.readyAt > 2500;
  }
  tapUlt(id) {
    const u = this.units.find((v) => v.id === id); if (!u || u.dead || u.mana < 100 || this.over || this.t < u.stunUntil) return false;
    const tg = u.kind === 'heal' ? null : this.nearestFoe(u); if (u.kind !== 'heal' && (!tg || dist(u, tg) > Math.max(u.range, 2))) return false;
    u.tapped = true; this.skill(u, tg); return true;
  }
  // 园丁出手：一场一次。water：全队回 14% 血；bolt：点哪儿劈哪儿，周围一格的怪掉 16% 血（Boss 5%）
  help(k, x, y) {
    if (this.over || this.helped?.[k]) return false; const at = { x, y };
    if (k === 'water') { for (const v of this.alive(0)) { const n = Math.min(v.maxHp - v.hp, Math.round(v.maxHp * 0.14)); v.hp += n; if (n > 0) this.events.push({ t: 'heal', id: v.id, n }); } }
    else { const hit = this.alive(1).filter((v) => dist(v, at) <= 1); if (!hit.length) return false; for (const v of hit) { const n = Math.max(1, Math.round(v.maxHp * (v.boss ? 0.05 : 0.16))); v.hp = Math.max(0, v.hp - n); this.events.push({ t: 'dmg', id: v.id, n, src: 'crit' }); if (v.hp <= 0) this.die(v); else v.stunUntil = Math.max(v.stunUntil, this.t + 700); } }
    (this.helped ||= {})[k] = 1; this.events.push({ t: 'help', k, x, y }); return true;
  }
  // 能量满了放大招（tg：射程里的目标；治疗不需要目标）
  skill(u, tg) {
    const s = u.side; const foes = this.alive(1 - s);
    u.mana = 0; u.last = this.t;
    this.events.push({ t: 'skill', id: u.id, kind: u.kind, to: tg?.id, tap: !!u.tapped });
    const d = u.atk * (u.tapped ? 1.2 : 1); u.tapped = false; u.readyAt = 0;
    if (u.kind === 'shot') { for (let i = 0; i < 3; i++) this.hit(u, tg, d * 0.9, 'skill'); this.element(u, tg, d); }
    else if (u.kind === 'bounce') foes.sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 4).forEach((v) => this.hit(u, v, d, 'skill'));
    else if (u.kind === 'splash') foes.filter((v) => dist(v, tg) <= 1).forEach((v) => this.hit(u, v, d * 1.8, 'skill'));
    else if (u.kind === 'area') foes.filter((v) => dist(v, u) <= 1).forEach((v) => this.hit(u, v, d * 2, 'skill'));
    else if (u.kind === 'tank') { u.shield = Math.round(u.maxHp * 0.35); u.shieldUntil = this.t + 4000; }
    else if (u.kind === 'heal') this.alive(s).forEach((v) => { const n = Math.round(d * 3); this.healed(u, v, n); v.hp = Math.min(v.maxHp, v.hp + n); this.events.push({ t: 'heal', id: v.id, n, from: u.id }); });
    else if (u.kind === 'stun') foes.filter((v) => dist(v, u) <= 1).forEach((v) => { this.hit(u, v, d * 1.2, 'skill'); if (!v.dead) { v.stunUntil = Math.max(v.stunUntil, this.t + 1500); this.events.push({ t: 'stun', id: v.id }); } });
  }
  step(dt = 100) {
    if (this.over) return;
    if (!this.started) { this.started = true; this.jumps(); }
    this.t += dt;
    for (const u of this.units) {
      if (u.dead) continue;
      // 持续掉血（烧、毒），攒够 1 秒显示一次
      let dot = 0;
      if (u.burn && this.t < u.burn.until) dot += (u.burn.dps * dt) / 1000;
      if (u.poison && this.t < u.poison.until) dot += (u.poison.dps * dt) / 1000;
      if (dot) {
        u.dotAcc += dot;
        if (u.dotAcc >= 1 && this.t % 1000 < dt) { const n = Math.round(u.dotAcc); u.dotAcc = 0; this.count((u.burn && this.t < u.burn.until ? u.burn.by : null) || u.poison?.by, u, n); u.hp -= n; this.events.push({ t: 'dmg', id: u.id, n, src: 'dot' }); if (u.hp <= 0) { this.die(u); continue; } if (u.zombie) { u.lastHit = this.t; this.foeAfterHit(u); } }
      }
      if (this.t < u.stunUntil) continue;
      const slowed = this.t < u.slowUntil && !this.has(u, 'coldproof');
      const cd = (u.zombie ? this.foeCd(u) : u.cd * this.plantSlow(u)) * (slowed ? 1.4 : 1);
      if (u.kind === 'heal' && this.t - u.last >= cd) {
        if (this.canUlt(u)) { this.skill(u, null); continue; }
        const hurt = this.alive(u.side).filter((v) => v.hp < v.maxHp * 0.85 && dist(u, v) <= u.range).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (hurt) {
          const n = Math.round(u.atk * 3.2);
          this.healed(u, hurt, n); hurt.hp = Math.min(hurt.maxHp, hurt.hp + n); u.last = this.t; u.mana = Math.min(100, u.mana + 12);
          this.events.push({ t: 'heal', id: hurt.id, n, from: u.id });
          continue;
        }
      }
      const tg = this.nearestFoe(u);
      if (!tg) break;
      if (u.zombie && this.foeAct(u, tg)) continue;
      if (dist(u, tg) > u.range) {
        if (this.t >= u.moveAt) { this.move(u, tg); u.moveAt = this.t + (u.zombie ? this.foeMoveGap(u) : 450); }
      } else if (this.t - u.last >= cd) {
        if (this.canUlt(u)) this.skill(u, tg);
        else { u.last = this.t; this.attack(u, tg); }
      }
    }
    const a = this.alive(0).length; const b = this.alive(1).length;
    if (!a || !b) this.over = a ? 'win' : 'lose';
    else if (this.t >= CH.roundMs) this.over = 'lose'; // 时间到了还没打完：算输（但扣的血按对面剩下的算）
  }
  run(maxMs = CH.roundMs + 1000) { while (!this.over && this.t < maxMs) { this.step(100); this.events.length = 0; } return this.result(); }
  result() {
    const left = this.alive(this.over === 'win' ? 0 : 1);
    return { win: this.over === 'win', starsLeft: left.reduce((s, u) => s + (u.star || 1), 0), left: left.length };
  }
}

// ---------- 一局（商店、金币、人口、棋盘和备战区）----------
// pool：这局的小卡池（draftPool 挑好的）；featured：主打的 3 个羁绊；specOf(key) → 卡的数据
// bondsOf(keys, emb) → { lv: Map 羁绊 → 档, fam: Set, state }；ghostOf(round) → 兄弟这一回合留下的阵容（{ name, units, bonds, aug }）或 null
let uid = 0;
export class Game {
  constructor({ pool, featured = [], specOf, bondsOf, ghostOf = () => null, rng = Math.random }) {
    this.pool = pool; this.featured = featured; this.specOf = specOf; this.bondsOf = bondsOf; this.ghostOf = ghostOf; this.rng = rng;
    this.locked = false; this.loseStreak = 0; this.aug = []; this.emb = {}; this.augChoices = null; this.freeRefresh = false; this.lastFoe = null;
    this.round = 1; this.hp = CH.hp; this.gold = baseIncome(1); this.lv = CH.lvStart; this.wins = 0; this.wonLast = false;
    this.units = []; // { uid, key, star, tier, x, y }（在棋盘上）或 bench: 0～5（在备战区）
    this.tiers = [1, 2, 3].map((t) => pool.filter((k) => specOf(k).tier === t));
    this.left = Object.fromEntries(pool.map((k) => [k, COPIES[specOf(k).tier] || 9])); // 卡池里还剩几张（不算商店里摆着的）
    this.boards = []; // 每回合开战时的阵容（存下来给兄弟当对手）
    this.star3 = 0; this.over = false; this.log = [];
    this.rollShop();
  }
  get onBoard() { return this.units.filter((u) => u.bench == null); }
  get onBench() { return this.units.filter((u) => u.bench != null); }
  // 还能刷到几张：卡池里剩的减去商店里正摆着的
  avail(k) { return Math.max(0, (this.left[k] ?? 0) - (this.shop || []).filter((x) => x === k).length); }
  // 按剩的张数抽：剩得多的容易出；这一档抽空了就往低档找，再往高档找；全空返回 null
  pick(tier) {
    const from = (t) => {
      const ks = this.tiers[t - 1]; const n = ks.reduce((a, k) => a + this.avail(k), 0);
      if (!n) return null;
      let x = this.rng() * n;
      for (const k of ks) if ((x -= this.avail(k)) < 0) return k;
      return ks.find((k) => this.avail(k) > 0);
    };
    for (let t = tier; t >= 1; t--) { const k = from(t); if (k) return k; }
    for (let t = tier + 1; t <= 3; t++) { const k = from(t); if (k) return k; }
    return null;
  }
  // 从卡池拿走 / 放回 n 张
  take(k, n = 1) { this.left[k] = Math.max(0, (this.left[k] ?? 0) - n); }
  putBack(k, n = 1) { this.left[k] = Math.min(COPIES[this.specOf(k).tier] || 9, (this.left[k] ?? 0) + n); }
  rollShop() {
    const odds = ODDS[this.lv];
    this.shop = [];
    for (let i = 0; i < CH.shopN; i++) {
      const r = this.rng() * 100;
      const tier = r < odds[0] ? 1 : r < odds[0] + odds[1] ? 2 : 3;
      this.shop.push(this.pick(tier));
    }
  }
  refreshCost() { return this.freeRefresh ? 0 : CH.refresh; }
  refresh() {
    const c = this.refreshCost();
    if (this.gold < c) throw new Error('金币不够刷新');
    this.gold -= c; this.freeRefresh = false; this.locked = false; this.rollShop();
  }
  // 锁商店：下回合不换新的
  toggleLock() { this.locked = !this.locked; return this.locked; }
  levelUp() {
    if (this.lv >= CH.lvMax) throw new Error('人口已经最多了');
    const c = lvCost(this.lv);
    if (this.gold < c) throw new Error(`升人口要 ${c} 个金币`);
    this.gold -= c; this.lv++;
  }
  // 棋盘上的空格子：key 给了就按角色挑排——打近身的（射程 1～2：坦克、近战、范围、控制）从前排往后找，远程的（射手、炮手、弹射、治疗）从最后一排往前找
  freeCell(key = null) {
    const body = key ? this.specOf(key).body : null;
    const near = !body || (CROLE[body]?.range || 1) <= 2;
    const rows = Array.from({ length: CH.rows - CH.half }, (_, i) => CH.half + i);
    for (const y of near ? rows : rows.reverse()) for (const x of [2, 1, 3, 0, 4]) if (!this.onBoard.some((u) => u.x === x && u.y === y)) return { x, y };
    return null;
  }
  freeBench() { for (let i = 0; i < CH.bench; i++) if (!this.onBench.some((u) => u.bench === i)) return i; return null; }
  // 买：放上棋盘（人口没满）或备战区；3 张一样的（同星）自动合成高一星
  buy(i) {
    const key = this.shop[i];
    if (!key) throw new Error('这张已经买走了');
    const sp = this.specOf(key); const cost = COST[sp.tier];
    if (this.gold < cost) throw new Error(`金币不够（要 ${cost} 个）`);
    const same = this.units.filter((u) => u.key === key && u.star === 1).length;
    const cell = this.onBoard.length < this.lv ? this.freeCell(key) : null;
    const bench = cell ? null : this.freeBench();
    if (!cell && bench == null && same < 2) throw new Error('备战区满了，先卖掉一张');
    this.gold -= cost; this.shop[i] = null; this.take(key);
    const u = { uid: ++uid, key, star: 1, tier: sp.tier };
    if (cell) Object.assign(u, cell); else if (bench != null) u.bench = bench; else u.bench = -1; // -1：马上合成掉
    this.units.push(u);
    return this.merge(key);
  }
  merge(key) {
    let made = null;
    for (const star of [1, 2]) {
      const same = this.units.filter((u) => u.key === key && u.star === star);
      if (same.length < 3) continue;
      // 留下棋盘上的那张（都在备战区就留第一张）
      same.sort((a, b) => (a.bench == null ? -1 : 1) - (b.bench == null ? -1 : 1) || a.uid - b.uid);
      const keep = same[0];
      for (const u of same.slice(1, 3)) this.units.splice(this.units.indexOf(u), 1);
      keep.star = star + 1;
      if (keep.bench === -1) keep.bench = this.freeBench() ?? 0;
      if (keep.star === 3) this.star3++;
      made = keep;
    }
    return made;
  }
  sell(id) {
    const u = this.units.find((x) => x.uid === id);
    if (!u) return 0;
    this.units.splice(this.units.indexOf(u), 1);
    const v = sellValue(u); this.gold += v; this.putBack(u.key, 3 ** ((u.star || 1) - 1));
    return v;
  }
  // 挪位置：到棋盘的某格（我方半场）或备战区某格；那里有棋子就交换
  place(id, to) {
    const u = this.units.find((x) => x.uid === id);
    if (!u) return;
    const other = this.units.find((x) => x !== u && (to.bench != null ? x.bench === to.bench : x.bench == null && x.x === to.x && x.y === to.y));
    const from = u.bench != null ? { bench: u.bench } : { x: u.x, y: u.y };
    if (to.bench == null && from.bench != null && !other && this.onBoard.length >= this.lv) throw new Error(`上场最多 ${this.lv} 张，先升人口`);
    const put = (x, p) => { if (p.bench != null) { x.bench = p.bench; delete x.x; delete x.y; } else { delete x.bench; x.x = p.x; x.y = p.y; } };
    put(u, to);
    if (other) put(other, from);
  }
  // 开战前：人口没满就把备战区的自动放上去
  autoFill() {
    let n = 0;
    while (this.onBoard.length < this.lv && this.onBench.length) {
      const u = this.onBench.sort((a, b) => b.tier * b.star - a.tier * a.star)[0];
      const c = this.freeCell(u.key); if (!c) break;
      delete u.bench; u.x = c.x; u.y = c.y; n++;
    }
    return n;
  }
  side(units) {
    const keys = [...new Set(units.map((u) => u.key))];
    const b = this.bondsOf(keys, this.emb);
    return { units: units.map((u) => ({ ...this.specOf(u.key), uid: u.uid, star: u.star, x: u.x, y: u.y, fam: b.fam.has(u.key) })), bonds: b.lv, aug: this.aug.filter((a) => BATTLE_AUGS.has(a)) };
  }
  // ---------- 三选一强化 ----------
  rollAugs() {
    const taken = new Set(this.aug);
    const keys = Object.keys(AUGS).filter((k) => !taken.has(k) || k === 'emb' || k === 'gold' || k === 'heal');
    const out = [];
    while (out.length < 3 && keys.length) {
      const k = keys.splice(Math.floor(this.rng() * keys.length), 1)[0];
      if (k === 'emb') {
        // 徽章给一个主打的、或者场上已经有进度的羁绊
        const opts = this.featured.filter((b) => b !== 'family');
        if (!opts.length) continue;
        out.push({ key: 'emb', bond: opts[Math.floor(this.rng() * opts.length)] });
      } else if (k === 'lvup' && this.lv >= CH.lvMax) continue;
      else out.push({ key: k });
    }
    this.augChoices = out;
  }
  takeAug(i) {
    const c = this.augChoices?.[i];
    if (!c) return null;
    this.augChoices = null;
    this.aug.push(c.key);
    const k = c.key;
    let gift = null;
    if (k === 'gold') this.gold += 6;
    else if (k === 'lvup') this.lv = Math.min(CH.lvMax, this.lv + 1);
    else if (k === 'heal') this.hp += 8;
    else if (k === 'refresh') this.freeRefresh = true;
    else if (k === 'emb') this.emb[c.bond] = (this.emb[c.bond] || 0) + 1;
    else if (k === 'card2' || k === 'card3') {
      const t = k === 'card2' ? 1 : 3;
      const key = this.pick(t);
      if (key) gift = this.give(key, k === 'card2' ? 2 : 1); else this.gold += 3;
    }
    return { ...c, gift };
  }
  // 直接送一张卡（放备战区，备战区满了就放棋盘，都满了就换成金币）
  give(key, star = 1) {
    const sp = this.specOf(key);
    const u = { uid: ++uid, key, star, tier: sp.tier };
    const bench = this.freeBench();
    if (bench != null) u.bench = bench;
    else { const c = this.onBoard.length < this.lv ? this.freeCell(key) : null; if (!c) { this.gold += COST[sp.tier] * 3 ** (star - 1); return null; } Object.assign(u, c); }
    this.take(key, 3 ** (star - 1));
    this.units.push(u);
    if (star === 1) this.merge(key);
    return u;
  }
  // 这一回合的对手：双数回合打兄弟留下的阵容（没有就打怪物），最后一回合是怪物 Boss
  opponent() {
    if (this.round % 2 === 0 && this.round < CH.rounds) {
      const g = this.ghostOf(this.round);
      if (g && g.units?.length) return { kind: 'ghost', name: g.name, units: g.units.map((u) => ({ ...u, y: CH.rows - 1 - u.y })), bonds: g.bonds instanceof Map ? g.bonds : new Map([...(g.bonds || [])].map((k) => [k, 1])), aug: g.aug || [] };
    }
    return { kind: this.round >= CH.rounds ? 'boss' : 'zombie', name: this.round >= CH.rounds ? '怪物皇帝来了' : `怪物第 ${this.round} 波`, units: zombieWave(this.round), bonds: new Set() };
  }
  // 开战：记下阵容，返回战斗
  fight(foe = this.opponent()) {
    const me = this.side(this.onBoard);
    // 存得紧凑一点（要同步到服务器）：[卡, 星, x, y, 等级加成%]，别的数据到时候按卡重新算
    // r：存的时候棋盘有几行（读的时候按「前排对前排」挪：以前每边 2 行没有 r，后来每边 3 行 r = 6）
    // b：开了的羁绊 [羁绊, 档]；a：战斗里生效的强化；e：徽章
    this.boards[this.round - 1] = { u: me.units.map((u) => [u.key, u.star, u.x, u.y, Math.round((u.lvB || 0) * 100)]), b: [...me.bonds], a: me.aug, e: this.emb, r: CH.rows };
    this.lastFoe = foe.kind;
    return new Board(me, foe);
  }
  // 一回合打完：扣血、算钱、进下一回合
  endRound(res) {
    const r = { round: this.round, win: res.win, dmg: 0, income: 0 };
    if (res.win) { this.wins++; this.loseStreak = 0; } else { r.dmg = lossDamage(this.round, res.starsLeft); this.hp = Math.max(0, this.hp - r.dmg); this.loseStreak++; }
    this.wonLast = res.win;
    // 打赢怪物（不含皇帝）掉东西
    if (res.win && this.lastFoe === 'zombie') {
      let x = this.rng() * 100; const l = LOOT.find((o) => (x -= o.w) < 0) || LOOT[0];
      if (l.gold) { r.loot = { gold: l.gold }; this.gold += l.gold; }
      else { const key = this.pick(this.rng() < 0.6 ? 1 : 2); const u = key && this.give(key); r.loot = u ? { card: key } : { gold: 3 }; }
    }
    this.log.push(r);
    if (this.hp <= 0 || this.round >= CH.rounds) { this.over = true; return r; }
    this.round++;
    r.base = baseIncome(this.round); r.streak = res.win ? 1 : 0; r.interest = interestOf(this.gold); r.lose = loseBonus(this.loseStreak);
    r.aug = this.aug.includes('income') ? 2 : 0;
    r.income = r.base + r.streak + r.interest + r.lose + r.aug;
    this.gold += r.income;
    if (this.aug.includes('refresh')) this.freeRefresh = true;
    if (this.locked) this.locked = false; else this.rollShop();
    if (AUG_ROUNDS.includes(this.round)) this.rollAugs();
    return r;
  }
}

// ---------- 模拟用的电脑玩家：先升人口到够用，再买最贵的，合成优先 ----------
export function aiTurn(g) {
  if (g.augChoices) g.takeAug(Math.floor(g.rng() * g.augChoices.length));
  const want = { 1: 2, 2: 2, 3: 3, 4: 4, 5: 4, 6: 5, 7: 6, 8: 7, 9: 7 }[g.round] || 7;
  try { while (g.lv < want && g.gold >= lvCost(g.lv)) g.levelUp(); } catch (e) { /* */ }
  for (let pass = 0; pass < 4; pass++) {
    const order = g.shop.map((k, i) => ({ k, i })).filter((x) => x.k).sort((a, b) => {
      const sa = g.units.some((u) => u.key === a.k) ? 10 : 0; const sb = g.units.some((u) => u.key === b.k) ? 10 : 0;
      return sb + g.specOf(b.k).tier - (sa + g.specOf(a.k).tier);
    });
    for (const { i } of order) { try { g.buy(i); } catch (e) { /* */ } }
    // 备战区满了就卖最弱的
    if (g.onBench.length >= CH.bench) { const w = g.onBench.sort((a, b) => a.tier * a.star - b.tier * b.star)[0]; g.sell(w.uid); }
    if (g.gold >= 4 && g.round >= 3) { try { g.refresh(); } catch (e) { break; } } else break;
  }
  // 棋盘上最弱的换成备战区更强的
  for (const b of g.onBench.slice()) {
    const w = g.onBoard.sort((x, y) => x.tier * x.star - y.tier * y.star)[0];
    if (w && b.tier * b.star > w.tier * w.star) g.place(b.uid, { x: w.x, y: w.y });
  }
  g.autoFill();
  // 坦克站前排（y = CH.half，挨着篱笆），远程站后排
  for (const u of g.onBoard) {
    const tank = ['nut', 'spring', 'dragon', 'cherry'].includes(g.specOf(u.key).body);
    if (tank && u.y > CH.half) { const c = [0, 1, 2, 3, 4].find((x) => !g.onBoard.some((v) => v.x === x && v.y === CH.half)); if (c != null) { u.y = CH.half; u.x = c; } }
  }
}
