// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { location } from '../dom/globals.js';
// 怪物词缀和技能的数据（2026-12-06）：纯数据，不引任何模块（棋局 chesscore、爬塔 dgcore 引它，monsters.js 也转出去）
// ---------- 怪物词缀和技能（2026-12-06）：卡牌强了，怪物也要会点东西 ----------
// 纯数据 + 抽签，效果由各玩法自己实现：每日对战 battle.js、棋局 chesscore.js、爬塔 dgcore.js
// ch：徽章上的一个字（正式徽章图出来前，画布上画「彩色圆 + 这个字」）；desc：第一次见到时给孩子看的一句话
// 精英怪的随机强化（金边徽章）
export const AFFIXES = {
  big: { name: '壮硕', ch: '壮', color: '#e53935', desc: '个子大一圈，血量多很多，走得稍微慢一点' },
  fast: { name: '疾行', ch: '快', color: '#039be5', desc: '跑得特别快，要早点打它' },
  rage: { name: '狂暴', ch: '暴', color: '#f4511e', desc: '血掉到一半会发狂，跑得更快' },
  armor: { name: '铁皮', ch: '铁', color: '#607d8b', desc: '皮很硬，小伤害打上去会少一截，用大伤害打它' },
  regen: { name: '再生', ch: '愈', color: '#43a047', desc: '一会儿没挨打就慢慢回血，要一直打它' },
  shield: { name: '护盾', ch: '盾', color: '#1e88e5', desc: '身上有护盾，前 3 下打不动' },
  coldproof: { name: '抗冰', ch: '暖', color: '#fb8c00', desc: '不怕冰，减速和冻住对它都没用' },
  split: { name: '分裂', ch: '裂', color: '#7cb342', desc: '被打倒后会变成 2 只小的' },
};
export const AFFIX_KEYS = Object.keys(AFFIXES);

export const MOB_SKILL_OF = {
  cellar_potato: 'hide', cellar_rat: 'dash', mush_spore: 'spore', mush_bat: 'dive', ice_penguin: 'slide',
  ice_snowman: 'freeze', lava_cactus: 'thorns', lava_chili: 'blast', castle_knight: 'guard', castle_jester: 'blink',
  // 12-13 新怪：地下城每个主题 +4
  cellar_pumpkin: 'shell', cellar_worm: 'burrow', cellar_scarecrow: 'caller', cellar_crow: 'dive',
  mush_snail: 'slime', mush_toad: 'leap', mush_shaman: 'hex',
  ice_hedgehog: 'spikes', ice_snowball: 'roll', ice_sprite: 'freeze', ice_walrus: 'guard',
  lava_slime: 'puddle', lava_lizard: 'firebreath', lava_golem: 'crust', lava_moth: 'blast',
  castle_hound: 'dash', castle_mage: 'ward', castle_gargoyle: 'stone',
  // 每日对战地图的地头怪（每张图 2 只）
  meadow_squirrel: 'throw', meadow_stump: 'root', farm_mole: 'burrow', farm_cabbage: 'peel', volcano_ember: 'blast', volcano_turtle: 'shell',
  orchard_worm: 'cocoon', orchard_hornet: 'dive', beach_crab: 'sidestep', beach_gull: 'dive', snow_husky: 'slide', snow_yeti: 'snowball',
  moon_owl: 'blink', moon_lantern: 'wisp',
};
// 12-13：怪物的特性（光环之类，一只最多一个）
export const MOB_TRAIT_OF = {
  cellar_scarecrow: 'scare', cellar_crow: 'pack', mush_jelly: 'healAura', ice_sprite: 'frostAura', ice_walrus: 'guardAura',
  lava_moth: 'smoke', castle_hound: 'pack', castle_drummer: 'drum',
  volcano_ember: 'ignite', orchard_hornet: 'swarm', beach_gull: 'pack', snow_husky: 'pack', moon_owl: 'shroud',
};
// 12-13：天生带的强化（和精英的随机强化同一套效果，但不算精英、不加血）
export const MOB_AFFIX_OF = {
  ice_hedgehog: ['coldproof'], ice_snowball: ['split'], lava_slime: ['split'], lava_golem: ['armor'],
  castle_gargoyle: ['armor'], castle_drummer: ['rage'], volcano_turtle: ['armor'], orchard_worm: ['regen'],
};
// 12-13：图还没画好的新怪、新徽章（出图提示词那份文档里的）：这里的怪不出场、图鉴不显示；徽章先画「彩色圆 + 一个字」
// 图到了：放进 sprites，再把对应的 key 从这里删掉就行
export const ART_PENDING = new Set([
  // 12-13 下午：34 只新怪的图都到了（豆包 CLI 出图、验收、抠图，scripts/doubao-ship.py），名单清空
]);
// 测试时（网址带 allmobs）图没到的新怪也出场，用同主题旧怪的图顶着，好试技能
export const ART_TEST = typeof location !== 'undefined' && /[?&]allmobs/.test(location.search);
export const artReady = (key) => ART_TEST || !ART_PENDING.has(key);


// 数值都在这里调
export const FOE_TUNE = {
  eliteFrom: 3, // 第几波开始出精英
  eliteBase: 0.04, eliteWave: 0.025, eliteMax: 0.32, // 精英概率 = base + wave × 第几波，最多 max
  eliteHp: 1.25, // 精英本身多 25% 血（词缀另算）
  twoFrom: 8, twoChance: 0.35, // 第几波开始，精英有机会带 2 个词缀
  big: { hp: 1.6, size: 1.2, speed: 0.9 }, fast: 1.35, rage: 1.5,
  armor: { below: 0.1, k: 0.6 }, // 一下伤害低于最大血量 10% 的，只打出 60%
  regen: { wait: 1000, pct: 0.025 }, // 1 秒没挨打，每秒回 2.5% 血
  shield: 3, split: { n: 2, hp: 0.3, size: 0.72 },
  dash: { cd: 3800, warn: 650, ms: 420, k: 3.5 }, dive: { cd: 4500, warn: 350, ms: 500, k: 3 },
  slide: { wait: 1500, k: 1.6 }, freeze: { cd: 6500, warn: 550, ms: 2200, r: 0.32 },
  thorns: { chance: 0.22, ms: 900 }, blast: { warn: 550, ms: 1800, r: 0.2 }, spore: { ms: 2000, r: 0.2 },
  guard: { cd: 4500, ms: 1500, k: 0.3 }, blink: { at: 0.6, far: 0.12 },
  enrage: { at: 0.5, k: 1.45, hold: 1100, r: 0.38, ms: 2000, cd: 0.5 }, summon: { at: 0.35, n: 3 },
  // 12-12 每日对战 Boss 技能：hold / warn 是预警时间（Boss 站住蓄力），暴怒后冷却 × enrage.cd
  // 12-12 晚加强：冷却更短、圈更大、晕更久；冲锋撞晕路边植物（tr 半径、trMs 晕多久）；召唤血掉到 bsummon.at 各叫一次
  slam: { cd: 6000, warn: 1100, r: 0.32, ms: 2500, first: 3000 }, charge: { cd: 7500, warn: 900, ms: 800, k: 4.5, first: 5000, tr: 0.24, trMs: 1200 },
  bsummon: { at: [0.65, 0.3], n: 4 },
};

// 这只普通怪是不是精英、带几个词缀：返回 0 / 1 / 2
export function eliteCount(wave, rnd = Math.random, k = 1) {
  const T = FOE_TUNE;
  if (wave < T.eliteFrom) return 0;
  if (rnd() >= Math.min(T.eliteMax, T.eliteBase + T.eliteWave * wave) * k) return 0;
  return wave >= T.twoFrom && rnd() < T.twoChance ? 2 : 1;
}
// 抽 n 个不重复的词缀；ban 里的不抽（比如会飞的不给分裂）
export function rollAffixes(n, rnd = Math.random, ban = []) {
  const pool = AFFIX_KEYS.filter((k) => !ban.includes(k));
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
// 图片路径 → 小怪的 key（/sprites/dungeon/mob_cellar_rat.webp → cellar_rat）
export const mobKeyOf = (img) => { const m = String(img || '').match(/[?&]as=([a-z_]+)/); return m ? m[1] : String(img || '').split('?')[0].split('/').pop().replace(/^mob_/, '').replace(/\.webp$/, ''); }; // ?as=：测试时顶着别的图的新怪

// 地下城那份名单（dgcore.js）里还有几个老名字，显示的时候一律换成自己起的（docs/功能/原创清单.md）
const OWN_NAME = { 僵尸骑士: '黑甲骑士' };
// 坏习惯的小怪 2026-12-27 起叫「捣蛋虫」。以前的记录里存着旧名字：记录不改，拿出来显示时换
export const habitName = (t) => String(t || '').replace(/匹诺曹僵尸/g, '长鼻子捣蛋虫').replace(/僵尸/g, '捣蛋虫');
export const ownName = (n) => OWN_NAME[n] || String(n).replace(/(.)僵尸$/, '$1怪').replace(/僵尸/g, '怪物');
