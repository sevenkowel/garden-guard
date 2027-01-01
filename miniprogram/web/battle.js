// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { Image } from '../dom/globals.js';
// 每日对战：怪物沿小路往下走，路边有种植坑；打死怪物攒经验，升级时 3 选 1（种新植物 / 强化已种的 / 全局强化）
// 夜袭并进来了：19 点以后打的是「夜袭局」（夜景、奖励多一半）；今天做了几类任务，开局多选几次；
// 家长今天记的坏习惯捣蛋虫越多，对战里的怪物越硬。规则检查和奖励在 store.js（battleStatus / finishBattle）
//
// 小程序注意：点画布拿不到坐标，所以不在画布上点——选了新植物以后，面板里出一张小地图选坑；
// 面板打开时（.arena-overlay 里有 .panel）小程序会先不画画布，不会被原生画布盖住

import { ownArt, fxFile, FX4, FX4_ONE, FX4_LOOP } from './redraw.js';
import { initFeel, advance, hitFeel, pose, deathPose, whiteOf, shadowAt, footPad } from './feel.js';
import { PLANTS, ZTYPES, BATTLE, MAX_PLANT_LEVEL, UPGRADE_COST, SHARD_COST, STAR_POWER, AWAKEN, TALENT_LVS } from './data.js';
import * as S from './store.js';
import { plantSvg, plantVector, plantImgUrl, ztypeVector, PLANT_ART, seedSvg, sunSvg, cardSkill, gameIcon, isIcy, ICE_SLOW, uiIcon, starRow, skinCanvas, drawSkinned, setAwakeOf, bondIcon, isCharSkin, pill3, AWAKEN_IMG, AWAKEN2, FXF, fxFrame } from './art.js';
import { enter } from './playtime.js';
import { sfx, startMusic, stopMusic } from './sound.js';
import { modal, toast, esc, confirmBox, openCard, openHow, howOnce, go as goTab } from './app.js';
import { playState } from './today.js';
import { makeParticles } from './scene.js';
import { cardTile, emptyCard, resultPanel, rqOf, qCard, patchHtml, patchOne } from './kit.js';
import { deEmoji } from './emoji.js';
import { startLoad, withLoad, coverTill, covered, oldPic } from './loading.js';
import { isMini, lowMem } from './platform.js';
const coopRun = (fn) => require.async('../cls/lib/coop.js').then(fn).catch((e) => toast(`⚠️ ${e?.message || '没连上，再点一次'}`)); // 合作对战在分包里（12-26 主包减肥）
import { BATTLE_MAPS, MAP_ORDER, DUAL, mapOf } from './maps.js';
import { elementsOf, elementPower, specialOf, deckBonds } from './traits.js';
import { openBattleQuiz, runQuiz, learnQuiz } from './study.js';
import { famRow, famPass, famClick, famEmpty } from './famfilter.js';

// 口算炮台皮肤（12-13）：第三项是解锁要花的阳光（12-14 起花阳光解锁，S.buyCskin；以前按打中次数白送），选的存在档案 profile.cannon；图 sprites/battle/cskin_*（选皮肤的页面在 learn/cannon.js）
export const CANNON_SKINS = [['classic', '经典大炮', 0], ['water', '水炮', 200], ['fire', '火炮', 300], ['frost', '冰雾炮', 400], ['laser', '激光炮', 500], ['bomber', '轰炸机群', 800]];
export const cannonSkin = () => { const k = S.profile()?.cannon; const c = CANNON_SKINS.find((x) => x[0] === k); const d = S.derive(); return c && (d.testAll || !c[2] || d.cskins.has(c[0])) ? c : CANNON_SKINS[0]; }; // 测试模式领了体验包：全部能用
// 整炮小图标（12-15）：经典大炮用原来的 btn_cannon，别的皮肤是炮座 + 炮管合成的 btn_cannon_*；对战底栏的口算炮按钮、出战页的炮台木牌都用它
export const cskinIcon = (k) => `/sprites/ui/${k === 'classic' ? 'btn_cannon' : `btn_cannon_${k}`}_v2.webp`;

export const BASE_HEARTS = 5;

// ---------- 植物在对战里的分工：按身体类型分 ----------
// range：攻击半径（× unit，unit = 画面高度的 0.55）；aura：辅助花加速光环的半径（不写就和 range 一样）；rate：多少毫秒打一次；dmg：每次伤害
// 11-19：拦路、范围、喷火、击退的半径加大了：原来坑离路 0.09～0.14 个画面高度，拦路 0.2 在 56 个坑里有 38 个够不到路。
// 范围大了以后打得到的怪物多了：拦路伤害 5→3、减速 0.45→0.35，范围类伤害 20→14；各地图再用 maps.js 的 hp 拉回原来的难度
// air：能正常打飞行怪物（别的植物打飞行怪物只有一半伤害）
export const ROLES = {
  pea: { name: '连射', icon: '🟢', tip: '朝最近的怪物连发豌豆', desc: '朝最靠近家的怪物连续发射豌豆', range: 0.48, rate: 700, dmg: 11, multi: true },
  nut: { name: '派兵', icon: '🛡️', tip: '派小坚果上路打怪物', desc: '每隔几秒派一个小坚果上路，朝怪物走过去：拦住它、跟它打', range: 0.3, rate: 1000, dmg: 9, slow: 0.35, area: true },
  mushroom: { name: '范围', icon: '💥', tip: '把身边一圈怪物都打一下', desc: '每隔一会儿，把身边一圈的怪物都打一下', range: 0.35, rate: 1300, dmg: 14, area: true },
  flower: { name: '辅助', icon: '🌼', tip: '每朵花有自己的光环本事', desc: '每朵花有自己的光环本事（看卡片上写的），在场的花越多、经验越多', range: 0.28, aura: 0.4, rate: 1100, dmg: 8, support: true, area: true },
  star: { name: '弹射', icon: '⭐', tip: '星星镖会弹到下一只', desc: '星星镖会弹到下一只怪物，飞行怪物也打得到', range: 0.45, rate: 1100, dmg: 10, bounce: 2, air: true, multi: true },
  dragon: { name: '喷火', icon: '🔥', tip: '对身边的怪物持续喷火', desc: '对身边的怪物持续喷火', range: 0.34, rate: 300, dmg: 4, area: true },
  rocket: { name: '远程', icon: '🚀', tip: '射程很远，先打 Boss', desc: '射程很远，优先打 Boss 和飞行怪物，炸一小片', range: 0.8, rate: 2200, dmg: 34, splash: 0.1, air: true, multi: true },
  corn: { name: '远程', icon: '🌽', tip: '射程很远，先打 Boss', desc: '射程很远，优先打 Boss 和飞行怪物，炸一小片', range: 0.75, rate: 1800, dmg: 24, splash: 0.09, air: true, multi: true },
  cherry: { name: '爆炸', icon: '🍒', tip: '在怪物最多处炸一大片', desc: '每隔几秒在怪物最多的地方炸一大片', range: 0.55, rate: 5000, dmg: 70, splash: 0.17, area: true },
  spring: { name: '击退', icon: '🌀', tip: '把怪物弹回去一段路', desc: '把怪物弹回去一段路', range: 0.36, rate: 1600, dmg: 9, knock: 0.05, area: true },
};
const RARITY_MULT = { 普通: 1, 稀有: 1.25, 史诗: 1.5, 传说: 1.85, 限定: 1.6 };
const RARITY_RANK = { 普通: 0, 稀有: 1, 史诗: 2, 限定: 2.5, 传说: 3 };

export function roleOf(key) { return ROLES[PLANT_ART[key]?.body] || ROLES.pea; }
// 12-12：冰属性的龙吐的是冰，不是火（玩法一样，只换说法和图标）
const ICE_BREATH = { name: '吐冰', tip: '对身边的怪物持续吐冰', desc: '对身边的怪物持续吐冰，打中会减速' };
export const iceBreath = (key) => roleOf(key) === ROLES.dragon && elementsOf(key)[0] === 'ice';
// 12-12：蘑菇按长相分招式（方案 docs/design/2026-12-12-植物招式差异化方案.md）。都还是「打一片」，打法、特效各不一样
// k：伤害倍数（和原来的「打一圈」比）；reach：射程倍数；其余是各招式自己的参数，arena.js 的 mushAct 用
export const MUSH_FORM = {
  sweep: { name: '横扫', tip: '朝怪物最多的一边扫一大片', desc: '朝怪物最多的方向横扫一大片，还会把怪物往回推一点', k: 1.15, arc: 2.1, push: 0.012 },
  spray: { name: '喷雾', tip: '朝一边喷毒雾，打中会中毒', desc: '朝怪物最多的方向喷一道又窄又长的毒雾，打中的怪物中毒 3 秒', k: 0.7, reach: 1.25, arc: 1.05, dot: 0.3 },
  lob: { name: '抛投', tip: '扔到怪物最多的地方，留一摊酱', desc: '把吃的扔到射程里怪物最多的地方，落地炸一小圈；地上留一摊酱，走过去会变慢', k: 1.2, reach: 1.5, r: 0.13, slow: 0.35, ms: 2000 },
  cannon: { name: '炮击', tip: '朝怪物最多的地方开炮', desc: '朝射程里怪物最多的地方开一炮，落地炸一小圈，打 Boss 更疼', k: 1.3, reach: 1.5, r: 0.13 },
  rune: { name: '法阵', tip: '先亮法阵，再炸开', desc: '在怪物最多的地方先亮起一个法阵，半秒后炸开，伤害很高；跑得快的怪物可能逃出去', k: 1.6, reach: 1.2, r: 0.16, warn: 500 },
  wave: { name: '声波', tip: '推出两圈声波，怪物会变慢', desc: '从自己往外推出两圈声波，每圈经过的怪物都挨一下，还会变慢一点', k: 0.55, n: 2, gap: 260, slow: 0.25 },
  light: { name: '照亮', tip: '照亮的怪物，大家打它更疼', desc: '一圈光照到的怪物会被照亮 3 秒，这段时间所有植物打它都多 20%', k: 0.6, vuln: 0.2, ms: 3000 },
  bolt: { name: '落雷', tip: '劈 3 只怪物，飞的也劈得到', desc: '从天上劈下闪电，打射程里离家最近的 3 只怪物，飞行的也劈得到，劈中的会麻一下', k: 0.75, n: 3, stun: 300 },
  paint: { name: '涂色', tip: '在路上画颜料，走过去会变慢', desc: '在怪物前面的路上画一道颜料，留 2.5 秒，走过的怪物一直掉血、变慢', k: 0.28, ms: 2500, every: 500, slow: 0.35, len: 0.09 },
  gear: { name: '回旋', tip: '齿轮飞出去再飞回来', desc: '扔出一个齿轮，飞出去再飞回来，路过的怪物去、回各挨一下', k: 0.65, w: 0.07 },
};
const MUSH_OF = {
  broom: 'sweep', giant_shroom: 'spray', pitcher_plant: 'spray',
  chef: 'lob', pizza_shroom: 'lob', picnic_shroom: 'lob', family_chef: 'lob', cannon_shroom: 'cannon',
  magic_shroom: 'rune', wizard: 'rune', archmage: 'rune', crystal_shroom: 'rune',
  kindbell: 'wave', harmony_bell: 'wave', melody_shroom: 'wave',
  glow_shroom: 'light', lantern: 'light', jelly_shroom: 'light',
  thunder_shroom: 'bolt', brush: 'paint', inventor_shroom: 'gear',
};
// 这株蘑菇的招式（{ key, name, …MUSH_FORM }），不是蘑菇或还没定招式的给 null
export function mushForm(key) {
  const f = roleOf(key) === ROLES.mushroom && MUSH_OF[key];
  return f ? { key: f, ...MUSH_FORM[f] } : null;
}
// 12-12：花的光环按绝招里最大的那样作用换样子：sun 加速、power 加伤害、goo 怪物变慢、heart 经验更多（只管画法，玩法不变）
// 没有绝招、或者绝招只加范围的花，就是基本的加速光环
// 12-15：辅助花以前差不多都是加速，花多了也一样；按名字和属性另分 4 种：暴击、射程、电击、冰冻（加速都还有）
const AURA_PICK = {
  gold: 'crit', smile_flower: 'crit', sun_god: 'crit', midas: 'crit',
  dawn_flower: 'reach', dandelion: 'reach', windmill_flower: 'reach', big_sun: 'reach',
  clockflower: 'zap', sun_king: 'zap', hourglass_flower: 'zap',
  aurora: 'frost', lotus: 'frost', bubble_flower: 'frost',
  heart: 'heart', growth_flower: 'heart',
};
// 12-17 光环花各有各的本事（不再都是「身边植物打得更快」）：FA_OF 花 → 本事，FA_TEXT 写给孩子看，FA_COL 借哪种光环的颜色
const FA_OF = { sunflower: 'haste', shield: 'shield', heart: 'heart', gold: 'crit', crown: 'crown', sun_king: 'zap', aurora: 'frost',
  butter_sun: 'goo', love_flower: 'love', clockflower: 'clock', family_sun: 'photo', smile_flower: 'smile', rainbow_flower: 'rainbow',
  growth_flower: 'growth', dawn_flower: 'dawn', sun_god: 'sunbeam', happy_home: 'happy', masterpiece: 'master', midas: 'midas',
  bubble_flower: 'bubble', dandelion: 'fluff', windmill_flower: 'whirl', lotus: 'nap', moon_flower: 'portal', hourglass_flower: 'rewind', big_sun: 'lens' }; // 12-19 双子香蕉改弹射、陪伴花生改派兵，不再是花
const FA_TEXT = {
  haste: ['加速光环', '身边的植物打得更快', '光环里的植物打得更快'],
  shield: ['泡泡盾', '小坚果兵套泡泡盾', '光环里的坚果小兵套一层泡泡盾，挡掉一次啃，过一会儿再套上'],
  heart: ['送爱心', '攒爱心给家补心', '光环里每打倒一只怪物，飘一颗爱心回家；攒满 5 颗给家补 1 颗心'],
  crit: ['暴击光环', '身边植物常打出暴击', '光环里的植物每下两成机会打出双倍伤害的暴击'],
  crown: ['戴王冠', '最凶的那株戴王冠', '光环里打得最凶的那一株戴上王冠，伤害 +40%'],
  twin: ['双子', '每 4 下多打一下', '光环里的植物每打 4 下，马上再多打一下'],
  reach: ['射程光环', '身边植物打得更远', '光环里的植物射程远四分之一'],
  zap: ['放电', '隔一会儿电光环里的怪物', '每 2.5 秒放电，打光环里离家最近的 3 只怪物'],
  frost: ['冰冻', '隔一会儿冻住怪物', '每 6 秒把光环里的怪物冻住 1 秒'],
  goo: ['黄油地', '怪物走慢、会滑倒', '光环里铺一滩黄油，怪物走得慢，时不时滑一跤'],
  love: ['迷住', '怪物被迷住往回走', '隔一会儿迷住光环里的一只怪物，让它转身往回走 2 秒'],
  company: ['陪伴', '身边植物越多越强', '光环里每多一株植物，大家伤害多 8%'],
  clock: ['闹铃', '闹铃一响吵晕怪物', '每 10 秒闹铃一响：光环里的怪物被吵晕，植物马上再打一下'],
  photo: ['拍全家福', '咔嚓一闪定住怪物', '每 15 秒拍一张全家福，闪光把光环里的怪物都定住 1.5 秒'],
  smile: ['逗笑', '怪物被逗笑、挨打更疼', '光环里的怪物被逗得哈哈笑，挨打 +15%'],
  rainbow: ['彩虹子弹', '子弹随机带火冰电', '光环里植物打中怪物时，随机带上火、冰、电三种之一'],
  growth: ['越打越大', '打倒一只长大一点', '光环里的植物每打倒一只，这局伤害多 1%（最多 20%），慢慢长大'],
  dawn: ['打鸣', '一叫照出躲着的怪物', '喔喔一声打鸣：光环里躲起来的怪物都现形，被吓到的挨打 +15%'],
  sunbeam: ['阳光柱', '往怪物堆里砸阳光', '每 6 秒往光环里怪物最多的地方砸一道阳光柱'],
  happy: ['经验泡泡', '打倒的变经验泡泡', '光环里打倒的怪物变成一串经验泡泡，飞进打倒它的植物，经验翻倍'],
  master: ['杰作', '每 5 下来一发杰作', '光环里的植物每打 5 下，来一发「杰作」，伤害 ×3'],
  midas: ['点金', '打倒的变金子碎掉', '光环里打倒的怪物变成金像碎掉，金块溅到旁边的怪物；经验翻倍'],
  bubble: ['泡泡关', '罩进泡泡飘上天', '把光环里的一只怪物罩进大泡泡，飘上天往回飘，泡泡破了摔下来'], fluff: ['吹上天', '绒毛伞吊走怪物', '吹出蒲公英绒毛伞，把 2 只怪物吊起来，晃晃悠悠飘回去'],
  whirl: ['卷风', '旋风卷进去再甩出去', '在怪物最挤的地方刮起旋风，卷进去转几圈，再甩回后面'], nap: ['午睡', '怪物躺下睡大觉', '让光环里的一只怪物躺下睡午觉，2 秒多不走路'],
  portal: ['月光门', '掉进传送门送回去', '怪物脚下开一个月光传送门，掉进去从后面的路上冒出来，晕一下'], rewind: ['时间倒流', '怪物倒着走回去', '光环里的怪物时间倒流，倒着走回去一段'],
  vine: ['藤蔓缠脚', '藤蔓缠住走不动', '地里钻出藤蔓缠住 2 只怪物的脚，挣扎着走不动'], lens: ['放大镜', '聚光烤一只，越烤越烫', '把阳光聚成一个小亮点，一直烤光环里血最多的那只，越烤越烫；被照着的怪物，大家打它都更疼'],
};
const FA_COL = { haste: 'sun', shield: 'frost', heart: 'heart', crit: 'crit', crown: 'power', twin: 'sun', reach: 'reach', zap: 'zap', frost: 'frost', goo: 'goo', love: 'heart',
  company: 'reach', clock: 'zap', photo: 'sun', smile: 'sun', rainbow: 'heart', growth: 'reach', dawn: 'frost', sunbeam: 'power', happy: 'heart', master: 'crit', midas: 'power',
  bubble: 'frost', fluff: 'sun', whirl: 'reach', nap: 'frost', portal: 'zap', rewind: 'power', vine: 'reach', lens: 'power' };
export function flowerFa(key) { return FA_OF[key] || ({ sun: 'haste', power: 'crown', goo: 'goo', heart: 'heart', crit: 'crit', reach: 'reach', zap: 'zap', frost: 'frost' })[flowerAura(key)] || 'haste'; }
export function flowerAura(key) {
  if (FA_OF[key]) return FA_COL[FA_OF[key]];
  if (AURA_PICK[key]) return AURA_PICK[key];
  const m = specialOf(key)?.mod || {};
  const score = { sun: m.haste || 0, power: (m.auraDmg || 1) - 1, goo: m.auraSlow || 0, heart: (m.xp || 1) - 1 };
  let best = 'sun';
  for (const k of ['power', 'goo', 'heart']) if (score[k] > score[best]) best = k;
  return best;
}
// 给人看的分工文字（名字、一句话说明）；判断玩法还是用 roleOf
// 12-15：辅助花以前只写「辅助」，看不出能帮什么；按光环种类写成「辅助·加速」这样，说明也跟着换
// 12-16 豌豆类按打法分开（以前全是直线发豆）：[名字, 短说明, 长说明]；没写的就是连发
const PS = { fire: ['火球', '打中的地方烧起一小片火', '火球打中的地方烧起一小片火，怪物踩上去会着火'], ice: ['冰锥', '路面结冰，走上去变慢', '冰锥打中的地方结一块冰，怪物走上去打滑变慢'], twin: ['冰火', '火球、冰锥轮流发', '火球和冰锥轮流发，地上一会儿着火、一会儿结冰'], laser: ['激光', '一道光柱打穿一条线', '射出一道光柱，这条线上的怪物全挨打'], chain: ['连锁电', '电弧跳到旁边几只', '打中一只后，电弧再跳到旁边 2 只'], poison: ['毒云', '炸成一团毒云', '豆子炸成一团毒云，停在那里一会儿，路过的都中毒'], heavy: ['重炮', '慢，但一发很重还会撞退', '打得慢，但一发很重，还把怪物往回撞一点'], cherry: ['爆豆', '打中炸开，旁边也挨', '豆子打中就炸开，旁边的怪物也挨一半'], hug: ['抱抱', '怪物晕晕地往回走', '每打 4 下抱一下，怪物晕晕地往回走几步'],
  // 12-17 坚果：每种的小兵都不一样（[名字, 一句话, 详情]）
  quick: ['勤快兵', '小兵出得特别勤', '小坚果兵出得又快又勤，一个接一个去拦怪物'], sun: ['晒太阳', '小兵会慢慢回血', '派出的小坚果晒着太阳，一边拦一边慢慢回血'],
  spore: ['孢子兵', '啃它的怪物会中毒', '派出的小坚果被啃时喷孢子，啃它的怪物一直掉血'], tall: ['高个子', '飞的怪物也拦得住', '派出的小坚果又高又壮，走得慢，天上飞的怪物也拦得住'],
  push: ['推土兵', '顶着怪物往回推', '派出的小坚果又大又慢，拦住怪物后顶着它一点点往回推'], squad: ['小分队', '一次派 3 个小兵', '一次派出 3 个小个子坚果兵，排成一队去拦'],
  gold: ['金光护体', '刚出来 3 秒不掉血', '派出的小坚果刚出来时金光护体，3 秒内怎么啃都不掉血'], frost: ['冰冻兵', '打 3 下冻住一只', '派出的小坚果每打 3 下，就把怪物冻住一会儿'],
  aura: ['守护圈', '身边的小兵少掉一半血', '派出的守护兵身边一圈金光，圈里的小坚果被啃少掉一半血'], sleepy: ['哄睡觉', '啃着啃着就睡着了', '怪物啃这个小坚果啃久了会犯困，睡着一会儿'],
  calm: ['冷静兵', '拦住的怪物放不出本事', '被这个小坚果拦住的怪物冷静下来，放不出本事'], split: ['分身', '倒下时变成两个小的', '派出的黏土小坚果被啃倒时，分成两个小黏土兵接着拦'],
  grow: ['越打越壮', '打一下长大一点', '派出的小坚果跑得快，每打一下就长大一点、更疼更耐啃'], long: ['站岗久', '站岗时间长一倍', '派出的小坚果特别自律，站岗时间是别人的两倍'],
  spike: ['尖刺兵', '啃它会被扎', '派出的小坚果浑身是刺，啃它的怪物一直被扎'], charge: ['冲锋', '跑过去先撞一下', '小坚果冲得飞快，第一下撞得特别重，把怪物撞退'],
  lava: ['熔岩脚印', '走过的地方着火', '派出的小坚果走过的地方留下岩浆，怪物踩上去着火；倒下时炸开'], sweep: ['横扫', '抡竹子扫一圈', '派出的熊猫每打 3 下抡一次竹子，扫到身边一圈怪物'],
  drop: ['空投兵', '飞过头顶往下砸星星', '派出的小坚果在天上飞，不拦路，飞过怪物头顶就往下砸星星'], bubble: ['泡泡兵', '飘着去，裹住怪物往回推', '派出的小坚果飘在天上，飞的地上的都拦；打 3 下用泡泡把怪物裹住往回推'],
  candy: ['撒糖', '撒糖让怪物停下来捡', '派出的小坚果坐着糖果飘在天上，飞的也拦；时不时撒糖，旁边的怪物停下来捡糖'],
  fall: ['从天而降', '直接砸到最前面', '派出的小坚果从天上砸到最前面的怪物跟前，砸一圈再接着拦'], boom: ['地雷兵', '钻地到怪堆里，倒下炸开', '派出的小坚果从地下拱过去，在怪物脚下顶出来；倒下时炸一圈'],
  shroom: ['蘑菇地道', '钻出来长一圈毒蘑菇', '派出的小坚果从地下拱过去，钻出来时长一圈毒孢子'], erupt: ['火山喷发', '钻出来喷一圈岩浆', '派出的小坚果从地下拱过去，钻出来时喷一圈岩浆；倒下时炸开'],
  boomer: ['回旋镖', '飞出去再飞回来', '星星镖飞出去再飞回来，路上的怪物去、回各挨一下'], orb: ['雷球', '一颗雷球直直穿过去', '射出一颗雷球直直穿过去，碰到的都挨打、麻一下'], petal: ['花瓣风暴', '卷起一阵花瓣旋风', '在怪物最多的地方卷起花瓣旋风，里面的怪物连挨几下'],
  breath: ['龙息', '一道长火烧一条线', '喷出一道长长的火焰，这条线上的怪物都着火'], ring: ['火羽', '朝每只怪物甩火羽毛', '朝射程里每只怪物各甩一根火羽毛，扎中的都着火'], meteor: ['流星雨', '天上落下小流星', '天上落下 3 颗小流星，砸在怪物最多的地方'], pop: ['爆米花', '烧死的怪物会炸开', '被它烧死的怪物砰地炸开，溅到旁边的怪物'],
  timer: ['定时炸弹', '等 1 秒，超大一炸', '炸弹落地先亮 1 秒，然后超大一炸'], spread: ['散射', '一次抛 3 颗小水果', '一次扇形抛 3 颗小水果，落在 3 只怪物身上'], chainpop: ['连环爆', '炸完再蹦出小爆米花', '落地炸开后，爆米花一颗颗蹦出去再小炸几下'], honey: ['蜂蜜地', '留一滩蜂蜜粘住怪物', '落地留下一滩蜂蜜，怪物踩上去被粘住、走得很慢'],
  homing: ['追踪', '火箭拐着弯追过去', '火箭拐着弯追着目标飞，专打 Boss 和飞的'], cluster: ['子母弹', '空中裂成 3 颗', '飞到一半裂成 3 颗小弹，分别落到 3 只身上'], burrow: ['钻地', '从怪物脚下钻出来', '竹笋从怪物脚下钻出来把它顶起来，旁边的也挨'],
  high: ['高弹', '把怪物高高弹飞', '把怪物高高弹飞往回落，落下时砸到旁边的'], snow: ['雪地', '弹回去还踩出雪地', '弹回怪物后踩出一圈雪地，走上去变慢'], hop: ['连跳', '在几只怪物头上连跳', '在 3 只怪物头上连着跳，每只都弹回一点'], moon: ['月光', '弹回去还睡 1 秒', '弹回的怪物晕晕地睡 1 秒'] };
const PS_OF = { fire_pea: 'fire', blaze_pea: 'fire', comet: 'fire', ice_pea: 'ice', steam_pea: 'twin', solar_pea: 'laser', sun_pea: 'laser', galaxy_pea: 'laser', star_pea: 'laser', rainbow_pea: 'laser', polite_pea: 'chain', scholar_pea: 'chain', timer_pea: 'chain', toxic_pea: 'poison', spore_pea: 'poison', paint_pea: 'poison', iron_pea: 'heavy', tank_pea: 'heavy', mecha_pea: 'heavy', cherry_pea: 'cherry', candy_pea: 'candy', hug_pea: 'hug',
  nut: 'quick', sun_nut: 'sun', mush_nut: 'spore', tall_nut: 'tall', wall_nut: 'push', fortress: 'squad', golden_nut: 'gold', frost_nut: 'frost', guardian: 'aura', cozy_nut: 'sleepy',
  company: 'pair', calm_nut: 'calm', clay_nut: 'split', coach_nut: 'grow', guard_nut: 'long', cactus_nut: 'spike', pumpkin_knight: 'charge', lava_coconut: 'lava', panda_bamboo: 'sweep',
  star_nut: 'drop', puff_nut: 'bubble', candy_castle: 'candy', bounce_nut: 'hop', meteor_nut: 'fall', bomb_nut: 'boom', shroom_castle: 'shroom', volcano_nut: 'erupt',
  muse_star: 'boomer', genius_star: 'boomer', focus_star: 'boomer', unicorn_grass: 'boomer', twin_sun: 'boomer', thunder_phoenix: 'orb', lemon_battery: 'orb', sakura: 'petal', sakura_samurai: 'petal',
  dragon_fire: 'breath', phoenix: 'ring', star_dragon: 'meteor', popcorn_dragon: 'pop', pineapple_bomb: 'timer', fruit_cannon: 'spread', popcorn: 'chainpop', honey_hive: 'honey', space_rocket: 'homing', shroom_rocket: 'cluster', bamboo_rocket: 'burrow', trampoline: 'high', bunny_grass: 'snow', thunder_bunny: 'hop', moon_rabbit: 'moon' };
export const peaStyle = (key) => PS_OF[key] || null; // 12-16 豌豆、坚果、星星、火龙、弹簧、火箭、玉米、樱桃都分打法
// 12-19 雷电系各打各的（打法表里还是 chain / boomer / orb，数值照旧，只是打出去的样子和说明不一样）
const PS_KEY = { peace_apple: ['平安苹果', '扔苹果弹 3 只，还护家', '扔出笑脸苹果，弹着砸 3 只，砸中的笑晕一下；每波最先到家门口的 2 只被苹果护盾弹回去（Boss 挡不住）'], scholar_pea: ['天降雷', '从天上劈一道雷', '一道雷从天上劈到目标，再分叉劈到旁边 2 只'], timer_pea: ['定时雷', '挂个闹钟，到点劈雷', '怪物身上先挂一个闹钟圈，0.9 秒后一道粗雷劈下来，旁边的也挨'],
  muse_star: ['电磁盘', '电盘飞出去再飞回来', '转着的电盘飞出去再飞回来，路上电到的都麻一下'], genius_star: ['特斯拉电流', '和目标一直连着电', '和目标之间一直连着一道电，连着的时候一直掉血'],
  // 12-19 PS 里 candy、hop 豌豆 / 坚果、坚果 / 弹簧各写了一遍，后面的盖掉前面的：卡片说明串了，这两株单独写
  // 12-19 第 2 轮盘点：激光 5 株、弹射星 4 株、机枪豆、雷云菇各打各的
  star_pea: ['星星连珠', '一串小星星连着射穿一条线', '一串小星星连珠射出去，这条线上的怪物全挨打'], solar_pea: ['蓄力炮', '先蓄力，再轰一道粗光柱', '炮口先蓄力，再轰出一道很粗的光柱，打穿一条线，还把怪物轰得往后一顿'],
  galaxy_pea: ['星河漩涡', '打出漩涡把怪物吸到一起再炸', '在怪物身上转出一个星河漩涡，把附近的怪物吸过去，转完一起炸开'], rainbow_pea: ['棱镜', '打中后分成三道彩光', '彩虹光打中第一只怪物，再分出红、绿、蓝三道光打旁边 3 只'],
  angel_star: ['光之箭', '一支光箭直直射穿', '射出一支飞得很快的光之箭，射穿前面的怪物再打后面的，飞的也射得到'], wisdom_star: ['星光环', '一圈星星绕着转再扎进去', '星星打中后，一圈小星星绕着这只怪物转一圈，再一起扎进去，只打一只但很疼'],
  super_star: ['超新星', '越飞越大，打中炸开', '星星越飞越大，打中炸成一朵星光，旁边的怪物也挨'], cosmic_gatling: ['机枪', '一梭子光弹哒哒哒', '一次哒哒哒连发 6 颗小光弹，打完停一下再来一梭子'],
  thunder_shroom: ['雷云', '乌云罩顶，劈 3 只', '头顶飘来一朵乌云，从云里同时劈下几道雷，打射程里离家最近的 3 只，飞的也劈得到，劈中的会麻一下'],
  toxic_pea: ['毒雨云', '头顶飘毒云，一直下毒雨', '打中的地方飘来一朵毒云，一直往下落毒雨，云下面的怪物一直中毒'],
  // 12-19 换外形：香蕉、花生换了分工，西瓜大炮抛西瓜
  twin_sun: ['香蕉回旋镖', '两根香蕉飞出去再飞回来', '两根香蕉一左一右飞出去再飞回来，路上的怪物去、回各挨一下'],
  company: ['花生搭档', '一次派两颗花生', '一次派出两颗手拉手的花生兵；一颗倒下，另一颗回满血、打得更狠'],
  fruit_cannon: ['西瓜散射', '一次抛 3 块西瓜', '切开的西瓜一次扇形抛出 3 块，落在 3 只怪物身上'],
 
  candy_pea: ['糖豆', '把怪物粘住变慢', '糖豆把怪物粘住，走得很慢'], bounce_nut: ['跳跳兵', '跳到怪物头上踩一脚', '派出的小坚果不拦路，跳到怪物头上踩一脚，再跳到下一只'],
  sakura_samurai: ['樱花斩', '一刀斩下去', '一刀斩下去，刀光带起花瓣，砍中目标和它旁边的'],
  focus_star: ['蓄力雷枪', '聚电后一枪打穿', '先聚一下电，再射出一道直直的粗雷，一条线上的全打穿'], thunder_phoenix: ['雷鸟俯冲', '化成雷鸟冲过去', '化成一只带电的小鸟直直冲过去，碰到的都挨打、麻一下'],
  // 12-19 同组蘑菇各打各的（arena.js 的 MUSH_KEY）
  chef: ['锅铲拍扁', '锅铲拍扁血最多的', '锅铲飞向血最多的怪物，啪地拍扁，扁着动不了一会儿'],
  family_chef: ['一锅热汤', '泼一大摊热汤', '泼下一锅热汤，地上一大摊，踩上去一直烫'], };
export const PS_MV = {}; // 12-20 新招式说明，learn/mv-text.js 填
export function roleText(key) {
  if (iceBreath(key)) return { ...roleOf(key), ...ICE_BREATH };
  const ps = PS_MV[key] || PS_KEY[key] || PS[peaStyle(key)];
  if (ps) return { ...roleOf(key), name: ps[0], tip: ps[1], desc: ps[2] };
  if (roleOf(key) === ROLES.flower) { const [name, tip, desc] = FA_TEXT[flowerFa(key)]; return { ...roleOf(key), name, tip, desc }; }
  const f = mushForm(key);
  return f ? { ...roleOf(key), name: f.name, tip: f.tip, desc: f.desc } : roleOf(key);
}
// 分工图标：skill_{长相}.webp，没有就用 emoji
export function roleIcon(key, size = 18) {
  if (iceBreath(key)) return gameIcon('mskill_freeze', '❄️', size);
  const body = ROLES[PLANT_ART[key]?.body] ? PLANT_ART[key].body : 'pea';
  return gameIcon(`skill_${body}`, ROLES[body].icon, size);
}
// 卡片等级让基础伤害变高（局外的成长，每级 +6%）；穿的皮肤每 1 点战斗加成再 +10%
// 2.0：每颗星 +8%，觉醒 ×1.25
export function cardPower(key, lv = 1) {
  const d = S.derive();
  return (RARITY_MULT[PLANTS[key]?.rarity] || 1) * (1 + 0.06 * (lv - 1)) * (1 + 0.1 * (S.skinPerk(key).raid || 0))
    * (1 + STAR_POWER * (d.stars?.[key] || 0)) * (d.awakened?.has(key) ? AWAKEN.power : 1);
}

// ---------- 卡片等级里程碑：3 / 6 / 10 / 15 / 20 级各解锁一个对战能力（按分工不一样） ----------
// 每种分工除了加数值，还有自己的「特技」（改玩法的能力），让不同植物升级有不同的味道。
// 数值：dmg 伤害倍数、rate 攻速倍数、range 范围倍数、multi 多发几枚、splash 爆炸范围倍数
// 特技：pierce 穿透几只、big 每几发一发大豌豆（×3）、bounce 多弹几只、ramp 每弹一次伤害加多少、fly 打飞行倍数、
//   boss 打 Boss 倍数、stun 打中后停几毫秒、trip 第一次走进范围摔一跤停几毫秒、dot 中毒 / 点燃（2 秒里每秒再掉打中伤害的几成）、
//   vuln 破甲（3 秒内受到伤害加几成）、slowK 减速再加多少、knock 击退倍数、targets 一次多弹几只、after 余波（再炸一次，几成伤害）、
//   auraDmg 光环里植物伤害倍数、auraSlow 光环里怪物减速、haste 加速光环再加多少、xp 经验倍数
const M = (lv, mod) => ({ lv, mod });
const MILESTONES = {
  pea: [M(3, { dmg: 1.15 }), M(6, { multi: 1 }), M(10, { pierce: 1 }), M(15, { big: 4 }), M(20, { rate: 1.25, multi: 1 })],
  nut: [M(3, { wallHp: 1.3 }), M(6, { dmg: 1.5, thorn: 0.5 }), M(10, { trip: 1000 }), M(15, { vuln: 0.2, regen: 1.5 }), M(20, { wallHp: 1.5, slowK: 0.15 })],
  mushroom: [M(3, { dmg: 1.15 }), M(6, { dot: 0.5 }), M(10, { rate: 1.25 }), M(15, { vuln: 0.15 }), M(20, { range: 1.25, dmg: 1.3 })],
  flower: [M(3, { range: 1.15 }), M(6, { auraDmg: 1.15 }), M(10, { xp: 1.2 }), M(15, { auraSlow: 0.2 }), M(20, { haste: 0.15 })],
  star: [M(3, { dmg: 1.15 }), M(6, { bounce: 1 }), M(10, { ramp: 0.3 }), M(15, { fly: 2 }), M(20, { bounce: 1, rate: 1.2 })],
  dragon: [M(3, { dmg: 1.15 }), M(6, { dot: 1 }), M(10, { range: 1.2 }), M(15, { boss: 1.5 }), M(20, { dmg: 1.5 })],
  rocket: [M(3, { dmg: 1.15 }), M(6, { splash: 1.3 }), M(10, { multi: 1 }), M(15, { boss: 1.5 }), M(20, { stun: 600, rate: 1.2 })],
  corn: [M(3, { dmg: 1.15 }), M(6, { stun: 1000 }), M(10, { multi: 1 }), M(15, { boss: 1.5 }), M(20, { splash: 1.3, rate: 1.3 })],
  cherry: [M(3, { dmg: 1.2 }), M(6, { stun: 1000 }), M(10, { rate: 1.25 }), M(15, { after: 0.5 }), M(20, { range: 1.2, dmg: 1.3 })],
  spring: [M(3, { dmg: 1.2 }), M(6, { knock: 1.4 }), M(10, { stun: 600 }), M(15, { targets: 1 }), M(20, { rate: 1.25, knock: 1.3 })],
};
// 合并里程碑时：倍数相乘、次数相加、其余取最大
const MOD_MUL = new Set(['dmg', 'rate', 'range', 'splash', 'knock', 'boss', 'fly', 'xp', 'auraDmg', 'wallHp', 'regen']);
const MOD_ADD = new Set(['multi', 'pierce', 'bounce', 'targets', 'slowK', 'haste', 'vuln', 'ramp']);
const STAT_KEYS = new Set(['dmg', 'rate', 'range', 'multi', 'splash', 'wallHp']);
export const emptyMod = () => ({ dmg: 1, rate: 1, range: 1, multi: 0, splash: 1, knock: 1, boss: 1, fly: 1, xp: 1, auraDmg: 1, pierce: 0, bounce: 0, targets: 0, slowK: 0, haste: 0, vuln: 0, ramp: 0, stun: 0, trip: 0, dot: 0, big: 0, after: 0, auraSlow: 0,
  wallHp: 1, regen: 1, thorn: 0, burst: 0, freeze: 0, execute: 0, iceWall: 0, bounceWall: 0, wallBoom: 0 });
export function addMod(md, mod) {
  for (const [k, v] of Object.entries(mod)) {
    if (MOD_MUL.has(k)) md[k] *= v; else if (MOD_ADD.has(k)) md[k] += v; else md[k] = Math.max(md[k] || 0, v);
  }
  return md;
}
export function milestones(key) { return MILESTONES[PLANT_ART[key]?.body] || MILESTONES.pea; }
// 天赋（2.0）：6 / 10 / 15 / 20 级的里程碑原来还有另一个可选的能力（2026-12-01 起不再二选一，只给默认的，这张表先留着）
const TALENT_ALT = {
  pea: { 6: { range: 1.2 }, 10: { boss: 1.4 }, 15: { bounce: 1 }, 20: { dmg: 1.5 } },
  nut: { 6: { wallHp: 1.4 }, 10: { iceWall: 1 }, 15: { bounceWall: 1 }, 20: { wallBoom: 3 } },
  mushroom: { 6: { stun: 500 }, 10: { range: 1.2 }, 15: { freeze: 6 }, 20: { dmg: 1.6 } },
  flower: { 6: { haste: 0.1 }, 10: { range: 1.2 }, 15: { auraDmg: 1.15 }, 20: { xp: 1.3 } },
  star: { 6: { dmg: 1.2 }, 10: { multi: 1 }, 15: { boss: 1.4 }, 20: { freeze: 6 } },
  dragon: { 6: { vuln: 0.15 }, 10: { rate: 1.2 }, 15: { dot: 1 }, 20: { range: 1.3 } },
  rocket: { 6: { dmg: 1.2 }, 10: { after: 0.4 }, 15: { fly: 2 }, 20: { splash: 1.4 } },
  corn: { 6: { dmg: 1.2 }, 10: { after: 0.4 }, 15: { vuln: 0.2 }, 20: { multi: 1 } },
  cherry: { 6: { dmg: 1.25 }, 10: { splash: 1.2 }, 15: { vuln: 0.2 }, 20: { rate: 1.3 } },
  spring: { 6: { dmg: 1.3 }, 10: { range: 1.2 }, 15: { vuln: 0.2 }, 20: { dmg: 1.5 } },
};
export function talentAlt(key, lv) { return TALENT_LVS.includes(lv) ? (TALENT_ALT[PLANT_ART[key]?.body] || TALENT_ALT.pea)[lv] || null : null; }
// 这一级实际生效的能力（2026-12-01 起天赋不再二选一，每一级就给一个默认能力；以前选过第二个的也按默认算）
export function milestoneMod(key, ms) { return ms.mod; }
// 这个里程碑是不是「特技」（不只是加数值）：升级页上标出来
export const isSpecial = (mod) => Object.keys(mod).some((k) => !STAT_KEYS.has(k));
export function milestoneText(key, mod) {
  const r = roleOf(key);
  const pct = (x) => `${Math.round((x - 1) * 100)}%`;
  const pc = (x) => `${Math.round(x * 100)}%`;
  const sec = (ms) => `${ms / 1000} 秒`;
  const T = {
    dmg: (v) => `${r === ROLES.nut ? '扎得更疼' : '伤害'} +${pct(v)}`,
    rate: (v) => `打得更快 +${pct(v)}`,
    range: (v) => `${r.support ? '光环范围' : r === ROLES.nut ? '派兵范围' : r === ROLES.cherry ? '爆炸范围' : '范围'} +${pct(v)}`,
    multi: () => '每次多发 1 枚',
    splash: (v) => `爆炸范围 +${pct(v)}`,
    pierce: (v) => `穿透：豌豆打穿 ${v} 只，接着打后面的`,
    big: (v) => `大豌豆：每 ${v} 发有 1 发伤害 ×3`,
    bounce: (v) => `多弹 ${v} 只怪物`,
    ramp: (v) => `越弹越疼：每弹一次伤害 +${pc(v)}`,
    fly: (v) => `打飞行怪物伤害 ×${v}`,
    boss: (v) => `Boss 克星：打 Boss 伤害 +${pct(v)}`,
    stun: (v) => `${r === ROLES.corn ? '黄油：打中的怪物被粘住' : r === ROLES.cherry || r.splash ? '炸晕：炸到的怪物停住' : '晕眩：弹到的怪物停住'} ${sec(v)}`,
    trip: (v) => `绊一跤：走进来的怪物先摔倒，停 ${sec(v)}`,
    dot: (v) => `${iceBreath(key) ? '冻伤：吐到的怪物' : r === ROLES.dragon ? '点燃：被烧到的怪物' : '中毒：打到的怪物'} 2 秒里每秒再掉 ${pc(v)} 伤害`,
    vuln: (v) => `破甲：被打到的怪物 3 秒内受到伤害 +${pc(v)}`,
    slowK: (v) => `拦得更牢：减速再 +${pc(v)}`,
    knock: (v) => `弹得更远 +${pct(v)}`,
    targets: (v) => `一次弹 ${1 + v} 只怪物`,
    after: (v) => `余波：炸完 0.5 秒后原地再炸一次（${pc(v)} 伤害）`,
    auraDmg: (v) => `光环里的植物伤害 +${pct(v)}`,
    auraSlow: (v) => `光环里的怪物走慢 ${pc(v)}`,
    haste: (v) => `身边的植物打得更快 +${Math.round(v * 100)}%`,
    xp: (v) => `打倒怪物的经验 +${pct(v)}`,
    wallHp: (v) => `小坚果血量 +${pct(v)}`,
    thorn: () => '尖刺：被小坚果拦住的怪物会被扎疼',
    regen: (v) => `派小坚果更快 +${pct(v)}`,
    burst: () => '打中炸开一小团',
    freeze: (v) => `每打 ${v} 下冻住怪物`,
    execute: (v) => `血少于 ${pc(v)} 的怪物直接打倒`,
    iceWall: () => '冰霜：被小坚果拦住的怪物被冻慢',
    bounceWall: () => '弹弹：小坚果把怪物撞回去',
    wallBoom: () => '小坚果倒下时炸一大圈',
  };
  // 特技写在前面
  return Object.entries(mod).sort(([a], [b]) => STAT_KEYS.has(a) - STAT_KEYS.has(b)).map(([k, v]) => T[k]?.(v) || '').filter(Boolean).join('、');
}

// 卡牌进阶：等级到 6 / 10 / 15 / 20 换一次卡框（青铜 → 白银 → 黄金 → 满级彩虹），和里程碑对齐
export const LV_TIERS = [{ lv: 1, name: '' }, { lv: 6, name: '青铜' }, { lv: 10, name: '白银' }, { lv: 15, name: '黄金' }, { lv: 20, name: '满级彩虹' }];
export const lvTier = (lv) => LV_TIERS.reduce((t, x, i) => (lv >= x.lv ? i : t), 0);

// 现在能不能升级（阳光、碎片都够，还没满级）：卡片页的升级标签、升级列表上的小红点用
export function canUpgrade(key, d = S.derive()) {
  const lv = d.plantLevels[key] || 1;
  return d.unlockedPlants.has(key) && lv < MAX_PLANT_LEVEL && d.balance >= (UPGRADE_COST[lv] || 0) && (d.shards[key] || 0) >= (SHARD_COST[lv] || 0);
}
// 点了升级按钮：升级并给提示，返回是否成功
export function doUpgrade(key) {
  try { S.upgradePlant(key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return false; }
  sfx.levelup();
  const lv = S.derive().plantLevels[key];
  const ms = milestones(key).find((m) => m.lv === lv);
  const more = ms ? `解锁：${milestoneText(key, ms.mod)}` : '';
  toast(`⬆️ ${esc(PLANTS[key].name)} 升到 Lv.${lv}！${more ? `<small class="toast-sub">${more}</small>` : ''}`, 'badge', { key: 'plant-up' });
  return true;
}
function openUpgradeList(onClose) {
  const draw = () => {
    const d = S.derive();
    return `<h3>⬆️ 升级卡片</h3>
      <div class="bt-chips"><span class="bt-chip">☀️ ${d.balance}</span></div>
      <div class="up-list">${deckPool(d).map((k) => `<button class="up-row" data-k="${k}">${plantArt(k, 44)}<b>${esc(PLANTS[k].name)}</b>
        <span class="up-row-lv">Lv.${d.plantLevels[k] || 1}</span><span class="up-row-sh">🧩 ${d.shards[k] || 0}</span>${canUpgrade(k, d) ? '<i class="up-row-dot">可升级</i>' : '<i class="up-row-go">›</i>'}</button>`).join('')}</div>`;
  };
  const m = modal(draw(), { wide: true, onClose, close: true });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) openCard(b.dataset.k, { tab: 'up', onClose: () => { m.el.innerHTML = draw(); } });
  });
}
// 防守型卡牌技能「坚守」：卡组里带上翻开过的坚果 / 蘑菇卡，家多几颗心（取最大的，最多 +2）
export function extraHearts(deck, d = S.derive()) {
  return Math.min(2, Math.max(0, ...deck.map((k) => { const sk = d.activated.has(k) ? cardSkill(k) : null; return sk?.kind === 'def' ? sk.n : 0; })));
}

// 能带进对战的卡：卡册里翻开过的（弹弓小豆是初始植物，随时能带）
// 派遣出去打工的卡这段时间不能上场
export function deckPool(d = S.derive()) {
  return Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && (d.activated.has(k) || k === 'pea') && !d.awayCards?.has(k));
}
function defaultDeck(d) {
  const pool = deckPool(d);
  const saved = (S.profile()?.battleDeck || []).filter((k) => pool.includes(k));
  if (saved.length) return saved.slice(0, BATTLE.deckSize);
  // 没选过：挑稀有度高、等级高的，尽量不同分工
  const sorted = pool.slice().sort((a, b) => (RARITY_RANK[PLANTS[b].rarity] || 0) - (RARITY_RANK[PLANTS[a].rarity] || 0) || (d.plantLevels[b] || 1) - (d.plantLevels[a] || 1));
  const out = [];
  const roles = new Set();
  for (const k of sorted) if (out.length < BATTLE.deckSize && !roles.has(roleOf(k).name)) { out.push(k); roles.add(roleOf(k).name); }
  for (const k of sorted) if (out.length < BATTLE.deckSize && !out.includes(k)) out.push(k);
  return out;
}

// ---------- 场地：每天一张地图（maps.js）：路线、8 个坑、开局开放哪几个坑、小特色 ----------
export const BG_ASPECT = 0.75; // 底图宽 / 高

// 元素子弹 / 命中图：fx_el_{元素}_shot（朝右飞）/ fx_el_{元素}_hit（电的图名是 electric）
export const EL_FX = { fire: 'fire', ice: 'ice', poison: 'poison', thunder: 'electric', light: 'light', earth: 'earth' };
export const elShot = (el) => (EL_FX[el] ? `fx_el_${EL_FX[el]}_shot` : null);
export const elHit = (el) => (EL_FX[el] ? `fx_el_${EL_FX[el]}_hit` : null);

// ---------- 每一波的怪物 ----------
// mult：这张图每波怪物的倍数（双路图默认 DUAL.count，单张图可以在 maps.js 里用 count 调）
export function waveList(n, mult = 1) {
  const mix = [
    ['normal'], ['normal', 'normal', 'cone'], ['normal', 'cone', 'pole'], ['normal', 'cone', 'balloon', 'pole'],
    ['normal', 'cone', 'pole', 'balloon'], ['cone', 'bucket', 'normal', 'bat'], ['cone', 'bucket', 'pole', 'balloon'],
    ['cone', 'bucket', 'bat', 'pole'], ['bucket', 'cone', 'bat', 'balloon'], ['bucket', 'cone', 'bat', 'pole', 'balloon'],
  ][n - 1];
  const count = Math.round((BAL.count0 + n * BAL.countN) * mult);
  const out = Array.from({ length: count }, (_, i) => mix[i % mix.length]);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  if (n === 5 || n === 10) out.splice(Math.floor(out.length / 2), 0, 'BOSS');
  return out;
}
export const XP_OF = { normal: 1, cone: 2, pole: 2, balloon: 2, bucket: 3, bat: 2, BOSS: 12 };
// 数值都在这里调（测试模式下可以用 window.__balOverride 临时改，跑模拟用）
export const BAL = {
  needA: 4, needB: 1.6, // 升到下一级要的经验 = needA + needB × 现在的等级（12-15：5 + 3× → 4 + 2×；12-19 夜：→ 3 + 1.2× 太快（升到 36 级）→ 4 + 1.6×）
  gardenFree: 6, gardenK: 0.16, // 种到第几株以后怪物开始变厚、每多一株血量 +几成（12-19 夜，坑能随便种以后；8 株 +10% 还是太弱 → 6 株起 +16%）
  hpGrow: 0.45, // 每多一波，怪物血量 +45%（12-17：40% → 45%，孩子说怪太弱）
  boss5: 22, boss10: 85, // Boss 的基础血量（× hpBase 以后再按波数、难度放大）
  walkMs: 21000, // 普通怪物从头走到家要多久
  hpBase: 5.8, // 怪物血量 = 图鉴里的血量 × hpBase（12-17：8 → 8.4；12-19：怪多了三成半，每只血少一些 8.4 → 5.8，模拟胜率和以前一样）
  count0: 7, countN: 2, // 每波怪物数 = count0 + countN × 第几波（12-19：5 + 1.5× → 7 + 2×，地图整张看得见、植物怪物小了一圈，怪多一些）
  gap0: 1150, gapN: 60, gapMin: 400, // 出怪间隔（毫秒）= gap0 - gapN × 第几波，最短 gapMin（12-19：怪多了，出得也密一些）
};
export const levelNeed = (lv) => BAL.needA + lv * BAL.needB;

// ---------- 美术素材：/sprites/battle/ 下的 webp（公开文件，小程序画布也能直接加载） ----------
// 加载好了就用；还没加载好或加载失败，就用原来的矢量图。只有这 8 株植物有新图，别的植物还是矢量图；
// 穿了皮肤的植物也用矢量图（皮肤画在矢量图上）
export const SPRITE_DIR = '/sprites/battle/';
// 打击感 / 怪物词缀的特效图（2026-12-06 第 22 轮）：没加载好就用原来画的
export const WARN_RING = { '255,82,82': 'fx_warn_ring', '129,212,250': 'fx_warn_ring_ice' };
export const FOE_FX = ['fx_dust', 'fx_poof', 'fx_shockwave', 'fx_speed_lines', 'fx_warn_ring', 'fx_warn_ring_ice', 'tip_monster_head', 'fx_warn_arrow', 'fx_spore_cloud', 'fx_ice_block', 'fx_shield_bubble', 'fx_regen', 'fx_ground_ring', 'fx_teleport', 'fx_elite_aura', 'elite_tag'];
const ZOMBIE_SPRITES = new Set(['normal', 'cone', 'bucket', 'balloon', 'pole', 'bat']);
const spriteCache = {};
export const fxN = (name) => (FX4.has(name) ? 4 : FXF[name] || 0); // 这个特效分几格
export function sprite(name) {
  let img = spriteCache[name];
  if (!img) {
    img = new Image();
    spriteCache[name] = img;
    const at = (n) => (n.startsWith('/') ? n : `${SPRITE_DIR}${n}.webp`); const nm = FX4.has(name) || FX4_ONE.has(name) ? `${fxFile(name)}_v2` : /^fx_pea_shot_f/.test(name) ? fxFile(name) : ownArt(name);
    img.onerror = () => { if (nm !== name && !img.old) { img.old = true; img.src = at(name); } else if (!oldPic(img)) img.bad = true; }; // 新图没下到：用旧图顶着（old），再没有才算坏
    img.onload = () => { img.came = true; }; // 到了没有：悄悄下的那一队（pump）只看这个
    img.src = at(nm); // 植物新图传的是完整路径（/sprites/plants/…）
    if (FX4.has(name)) { rest.push(name); if (rest.length === 1) setTimeout(pump, 1500); } // 重画的那批一共两百多张小图：开打前只等最亮的那一格，别的几格开打后再下
    else for (let i = 0; i < fxN(name); i++) sprite(`${name}_f${i}`); // 分几格的特效：一起下好
  }
  return img.complete && !img.bad && img.width > 0 ? img : null;
}
// 12-31 重画的特效除了最亮那格以外的三格：加载页收掉以后一样一样悄悄下（前一样到了才下一样）；旧手机省内存，用到哪样才下哪样。真的用到了马上下，那一下先画最亮的那格
//   排队只看「到了没有」（came），不去问 complete：问 complete 是「现在就要画它」的意思，加载检查（check-load.mjs）照这个数缺图。真要画的走 sprite()，没到照样会被数出来
const rest = []; const more = (name) => { if (!name) return; if (name[0] === '/') sprite(name); else for (const i of [0, 2, 3]) sprite(`${name}_f${i}`); }; let last = ''; const came = (n) => { const i = spriteCache[n]; return !i || i.bad || i.came; };
export const soon = (urls) => { if (!urls.length || lowMem) return; const idle = !rest.length; rest.unshift(...urls); if (idle) setTimeout(pump, 300); }; // 过一会儿才用得到的整张图（大王的姿势）：加载页不等它，收掉以后先下这些
let clear = 0; // 加载页收掉是什么时候：收掉 2 秒以后才开始悄悄下，别和刚露出来的第一屏抢
function pump() {
  if (lowMem) { rest.length = 0; return; }
  if (covered()) clear = 0; else clear ||= Date.now();
  if (!clear || Date.now() - clear < 2000) { setTimeout(pump, 500); return; }
  if ((!last || (last[0] === '/' ? came(last) : [0, 2, 3].every((i) => came(`${last}_f${i}`))))) { last = rest.shift(); more(last); }
  if (rest.length) setTimeout(pump, 60); else clear = 0;
}
// 不急的图，一组一组悄悄下（怪转身中间那几张）：进了对战才开始，不挡着开打；一组全到了才算有（gotAll），不会用半套。旧手机等这种怪出来了才下（need）
const L0 = (L) => slow.find((q) => q[0] === L[0]); const slow = []; const asked = new Set(); let now1 = null;
export const gotAll = (L) => L.every((u) => spriteCache[u]?.came && !spriteCache[u].bad);
export function later(L, need = false) {
  if (!L.length || (lowMem && !need)) return;
  if (asked.has(L[0])) { const i = need ? slow.indexOf(L0(L)) : -1; if (i > 0) slow.unshift(...slow.splice(i, 1)); return; } // 已经出来了的排到最前面
  asked.add(L[0]); slow.push(L); if (slow.length === 1 && !now1) { now1 = []; setTimeout(pumpSlow, need ? 60 : 1200); }
}
function pumpSlow() {
  if (!covered() && now1.every(came)) { now1 = slow.shift() || null; if (!now1) return; now1.forEach((u) => sprite(u)); }
  setTimeout(pumpSlow, covered() ? 1000 : 60);
}
// 特效这一刻该画哪一格：u 是 0～1 的进度；那一格还没下好就用原名那张
const fxI = (name, i) => { if (FX4.has(name)) { if (!spriteCache[`${name}_f3`]) more(name); if (i === 1) return sprite(name); } return sprite(`${name}_f${i}`) || sprite(name); }; // 12-31 重画的那批：第 1 格就是原名那张，不多下一份
export const fxAt = (name, u) => (fxN(name) ? fxI(name, fxFrame(fxN(name), u)) : sprite(name));
// 12-31 飞着的子弹、一直在场上的东西：t 出现多久（毫秒）、dur 一共多久（不知道就不写）。刚出手第 0 格 → 飞着、待着第 1 格（云、光柱这些 1、2 格来回换）→ 快没了第 3 格；没重画的还是那一张
export function fxLive(name, t = 1e6, dur = 1e9) {
  if (!FX4.has(name)) return sprite(name);
  return fxI(name, t < 90 ? 0 : dur - t < 140 ? 3 : FX4_LOOP.has(name) && Math.floor(t / 170) % 2 ? 2 : 1);
}
export const spriteDone = (n) => { const i = spriteCache[n]; return !i || i.bad || (i.complete && i.width > 0); }; // 加载好了或失败了（不用再等）
// 12-13：对战底图解码后一张好几 MB，打完就放掉（下一局从手机缓存 / 浏览器缓存再读，很快）
export function dropSprite(name) { const img = spriteCache[name]; if (img) { img.onload = img.onerror = null; delete spriteCache[name]; } }
// 植物新图在 /sprites/plants/（art.js 的 PLANT_IMG 列着哪些有图），返回完整路径
export const plantSpriteName = (k) => plantImgUrl(k, S.skinOf(k));
// 觉醒了的卡到处都换成觉醒立绘（art.js 的 plantImgUrl 查这里）
setAwakeOf((k) => { try { return !!S.currentKid() && S.derive().awakened.has(k); } catch { return false; } });
export const BOSS_SPRITE = '/sprites/zombies/boss_king.webp'; // 每日对战的 Boss 用图鉴里的捣蛋大王
export const zombieSpriteName = (t) => (t === 'BOSS' ? BOSS_SPRITE : ZOMBIE_SPRITES.has(t) ? `zombie_${t}` : null);
// 面板里（选卡、选坑、卡组）的植物图：有新图用新图，和战场上一样
export function plantArt(k, size) {
  return plantSvg(k, size, false, S.skinOf(k));
}

export function svgImage(svg) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  return img;
}

// ---------- 开局前：今天的情况 + 选卡组 ----------

// 合作对战的信息（runBattle 用）：房间、同步器、对方是谁
function coopInfo(r, link) {
  const p = r.players?.[link.mate] || {};
  return { link, room: r, mate: link.mate, mateName: p.name || S.kidName(link.mate) || '兄弟', mateAvatar: p.avatar || S.profile(link.mate)?.avatar || 'pea' };
}

// join：被兄弟邀请时传进来的房间（选好卡组点「加入！」）；onDone：弹框关掉时（不管加没加入）
// 全部羁绊：10 种都列出来，这副卡组凑成的亮着，没凑成的写还差几张、要什么卡
function openBondList(deck) {
  const bs = deckBonds(deck);
  modal(`<div class="bm-head"><h3>卡组羁绊</h3></div>
    <div class="bd-intro">出战卡组里放特定的卡，开局就自动生效。卡片的元素在卡片详情和选卡格子上能看到。</div>
    <div class="bd-list">${bs.map((b) => `<div class="bd-row ${b.on ? 'on' : ''}">
      <span class="bd-ic">${bondIcon(b, 34)}</span>
      <div class="bd-main"><b>${esc(b.name)}</b><span>${esc(b.desc)}</span><small>需要：${esc(b.how)}</small></div>
      <em>${b.on ? '已激活' : `${b.have}/${b.need}`}</em></div>`).join('')}</div>`, { close: true, className: 'bm-modal' });
}

// 对战页的星期条点一下：那天的地图介绍（底图缩略图 + 特色 + 难度 + 双路）
// 难度按怪物血量倍数（maps.js 的 hp）分 4 档
const mapStars = (mp) => 1 + (mp.hp >= 1.15) + (mp.hp >= 1.3) + (mp.hp >= 1.6);
function openMapInfo(wd) {
  const mp = BATTLE_MAPS[MAP_ORDER[wd]];
  const isToday = wd === new Date().getDay();
  const n = mapStars(mp);
  modal(`<div class="bm-head"><h3>${mp.day} · ${esc(mp.name)}</h3></div>
    <div class="mi-body">
      <img class="mi-img" src="${SPRITE_DIR}${mp.bg}.webp" alt="${esc(mp.name)}的地图">
      <div class="mi-txt">
        <div class="mi-tags">${isToday ? '<span class="mi-today">今天</span>' : ''}<span class="mi-stars" aria-label="难度 ${n} 星">难度 ${starRow(n, 4, 12)}</span>${mp.dual ? `<span class="mi-dual">双路 奖励 ×${DUAL.reward}</span>` : ''}</div>
        <p>${esc(mp.intro || '')}</p>
        ${mp.mod ? `<div class="bt-mod"><i>${mp.mod.icon}</i><b>${esc(mp.mod.name)}</b><span>${esc(mp.mod.desc)}</span></div>` : ''}
      </div>
    </div>`, { close: true, className: 'mi-modal' });
}

export function openBattle({ join = null, onDone = null } = {}) {
  if (!enter('battle')) { onDone?.(); return; }
  const d = S.derive();
  const st = S.battleStatus(d);
  // 草根日（每周一）：只能带普通、稀有卡，阳光 ×2（被邀请加入合作局不限）
  const grassOn = st.grass && !join;
  const low = (k) => ['普通', '稀有'].includes(PLANTS[k]?.rarity);
  const pool = deckPool(d).filter((k) => !grassOn || low(k));
  let deck = defaultDeck(d).filter((k) => pool.includes(k));
  if (!deck.length) deck = pool.slice(0, BATTLE.deckSize);
  let fullHint = false; // 卡组满了还点下面的卡：提示一下
  let joined = false;
  const host = join ? join.players?.[join.host] || {} : null;
  // 家里有两个孩子：最上面切换「自己打 / 兄弟一起打」（被邀请加入时不用切）
  const mates = join ? [] : S.kids().filter((k) => k.id !== d.kid);
  let mode = 'solo';
  let mateId = mates[0]?.id || '';
  // 打不了的原因：一句短话放在标签里；按钮直接带孩子去做
  // 已经「先记下」、在等爸妈确认的：照实说，想马上打就去课堂过关一组（today.js）
  const ps = playState('battle', d);
  const soloLock = st.left ? null : ps.wait ? { chip: `已记下 ${ps.wait} 件，等爸妈确认就能打`, cta: ps.quick ? '学一组，马上能打' : '看看记了什么', go: ps.quick || ps.go }
    : ps.done ? { chip: S.playOver(d) ? '今天的游戏时间用完了' : '今天的对战打完了', cta: '明天再来', go: null }
      : { chip: ps.text, cta: !d.todayEarnings.length ? '去完成任务' : '去写作业', go: ps.go };
  const coopLock = (cs) => (cs.left ? null : cs.code === 'test' ? { chip: '测试数据不能一起打', cta: '不能一起打', go: null }
    : cs.code === 'homework' ? { chip: '作业写完才能一起打', cta: '去写作业', go: 'tasks:study' }
    : cs.code === 'mate' ? { chip: `等${S.kidName(mateId)}写完作业`, cta: '还不能一起打', go: null }
      : { chip: '今天已经一起打过了', cta: '明天再一起打', go: null });
  let lastPerks = []; let lastTogether = false;
  // 「?」：四步图解 + 今日战场 + 今天的加成 + 这周的地图，更细的规则在图解的「更多规则」里（learn/howto.js）
  const openHelp = () => {
    const best = !lastTogether && d.stats.bestWave ? d.stats.bestWave : 0;
    openHow(lastTogether ? 'coop' : 'battle', { extra: `${mp.mod ? `<div class="bt-help-h">今日战场：${esc(mp.name)}</div><p class="bt-help-mod"><b>${esc(mp.mod.name)}</b>：${esc(mp.mod.desc)}</p>` : ''}
      ${lastPerks.length || best ? `<div class="bt-help-h">今天的加成</div><div class="bt-perks">${lastPerks.map((x) => `<span class="${x.cls}">${uiIcon(x.ic, 16)} ${x.long}</span>`).join('')}${best ? `<span class="best">${uiIcon('medal', 16)} 最好 ${best} 波</span>` : ''}</div>` : ''}
      ${week ? `<div class="bt-help-h">这周的地图（点开看看）</div>${week}` : ''}`,
    onClick: (b) => { if (b.dataset.day) { sfx.tap(); openMapInfo(Number(b.dataset.day)); } } });
  };
  // 没打过的孩子第一次进来（或第一次切到「兄弟」）：自动看一遍四步图解，不带下面那些细的
  let shut = false;
  const firstHow = () => {
    const co = !!join || mode === 'coop';
    if (d.battles.some((x) => (co ? x.coop : !x.coop))) return;
    howOnce(co ? 'coop' : 'battle', () => !shut && co === (!!join || mode === 'coop'), true);
  };
  const curLock = () => (join ? null : mode === 'coop' ? coopLock(S.coopStatus(d, mateId)) : soloLock);
  // 今天的地图（被邀请时用房主那边的）
  const mk = BATTLE_MAPS[join?.map] ? join.map : st.map;
  const mp = mapOf(mk);
  // 一周的地图：周一到周日，今天亮起来，双路的标出来（放在今日战场卡片底部）
  const today = new Date().getDay();
  // 每一天都能点：看那天的地图长什么样、有什么特色（openMapInfo）
  const week = join ? '' : `<div class="bt-week">${[1, 2, 3, 4, 5, 6, 0].map((wd) => {
    const m2 = BATTLE_MAPS[MAP_ORDER[wd]];
    return `<button data-day="${wd}" class="${wd === today ? 'on' : ''}${m2.dual ? ' dual' : ''}" aria-label="${m2.day}：${esc(m2.name)}"><img src="${SPRITE_DIR}${m2.bg}.webp" alt="" draggable="false"><b>${'日一二三四五六'[wd]}</b></button>`;
  }).join('')}</div>`;
  const avatar = (k, size = 40) => `<span class="bt-av">${plantArt(k || 'pea', size)}</span>`;
  const me = S.profile() || {};
  // 今日战场：地图是主角，特色一句话，右边是今天还能打几局（合作时局数放到搭档卡里）
  // 2026-12-01：地图做成一张大图卡（底图当背景），特色一句话压在图上；星期条收进「今日加成」里
  const fieldCard = (status, tags = '') => `<div class="bt-field bt-field2">
    <img class="bt-field-bg" data-fill="cover" src="${SPRITE_DIR}${mp.bg}.webp" alt="" draggable="false">
    <div class="bt-field-top">
      <div class="bt-field-txt"><small>今日战场${mp.dual ? `<em>双路 奖励 ×${DUAL.reward}</em>` : ''}</small><b>${esc(mp.name)}</b></div>
      ${status}
    </div>
    ${tags}
  </div>`;
  // 搭档卡：有好几个兄弟时最上面先选人（每个人能不能一起打直接标在按钮上），下面是 我 🤝 兄弟 + 两行状态。
  // 状态固定两行（第二行永远是「不占自己的 2 局」），换人时卡片高度不变，按钮不会跳
  const pairCard = ({ mateAv, mateName, line, lock, picker = '', head = `和${esc(mateName)}一起守园` }) => `<div class="bt-pair ${lock ? 'locked' : ''}">
    ${picker}
    <div class="bt-pair-main">
      <div class="bt-duo">${avatar(me.avatar)}<i>${uiIcon('friends', 22)}</i>${avatar(mateAv)}</div>
      <div class="bt-pair-txt"><b>${head}</b><span>${line}</span><small>不占自己的 2 局</small></div>
    </div>
  </div>`;
  // 卡组的 5 个格子：主页面上点一下打开选卡面板；选卡面板里点一下把这张拿下来
  const slotsHtml = (attr) => `<div class="bt-slots v2"><img class="bt-tray-img" data-fill src="/sprites/ui/bt_deck_tray.webp" alt="" draggable="false">${Array.from({ length: BATTLE.deckSize }, (_, i) => (deck[i]
    ? cardTile(deck[i], d, { cls: 'bt-slot ck-mini', size: 40, attrs: attr === 'out' ? `data-out="${deck[i]}" aria-label="把${esc(PLANTS[deck[i]].name)}拿出卡组"` : attr })
    : emptyCard(attr === 'out' ? 'disabled' : attr, 'bt-slot ck-mini'))).join('')}</div>`;
  // 选卡格子：分工、元素、绝招一眼看到（凑羁绊要看元素）
  // 羁绊条：已经凑成的（亮）+ 只差 1 张的（灰），点「全部羁绊」看 10 种都怎么凑
  const bondsHtml = () => {
    // 12-15：只放图标（名字太长被截成「铜墙…」看不清），右下角小数字是凑了几张；凑成的亮金底，没凑成的灰一点；点开看全部羁绊详情
    const bs = deckBonds(deck).filter((b) => b.on || b.have > 0)
      .sort((a, b) => Number(b.on) - Number(a.on) || (a.need - a.have) - (b.need - b.have)).slice(0, 4);
    // 12-16 出战页简化：不再单占一块木板，放在「出战卡组 5/5」那一行右边
    return `<button class="bt-bonds v3 ic hd" data-a="bonds" aria-label="羁绊"><span class="bt-bonds-in">${bs.map((b) => `<span class="bd-i ${b.on ? 'on' : 'near'}" title="${esc(b.name)}">${bondIcon(b, 30)}${b.on ? '<em class="ok"><img src="/sprites/dungeon/mark_sel_v2.webp" alt="已凑成" draggable="false"></em>' : `<em>${b.have}/${b.need}</em>`}</span>`).join('') || '<span class="bd none">羁绊</span>'}</span><em class="bt-bonds-go">›</em></button>`;
  };
  // 选卡面板：上面是卡组，下面是能用的卡（等级高的在前）。以前整页铺开所有卡，出战页有六屏长
  // 选卡面板：上面是卡组，下面是能用的卡（等级高的在前）。以前整页铺开所有卡，出战页有六屏长
  // 第 12 轮：放进卡组的卡留在列表里打勾（以前直接消失，孩子找不到刚才那张）
  // 12-19 筛选和卡册同一套（famfilter.js：按类型，「更多」里还能按元素筛，凑羁绊用）；以前这里只按元素
  const pkSt = { fam: 'all', el: 'all' };
  // 12-19 选卡卡顿（卡全了 140 多张：一次铺 2800 多个元素、700 多张图；每点一张整个弹框重拼一遍）：
  //   打开 / 换元素只铺前 PK_N 张（等级高的在前），底下「再看 N 张」再接着铺；点一张卡只改那张卡和上面的卡组、羁绊、提示。
  //   不分批自动铺完：小程序里每次改动的耗时跟着页面上元素总数涨，卡全铺开后点一下还是要 60 毫秒
  const PK_N = 24;
  const openPicker = () => {
    let list = []; let shown = PK_N;
    const moreHtml = () => (list.length > shown ? `<button class="bt-pk-more" data-pkmore="1">再看 ${Math.min(PK_N, list.length - shown)} 张</button>` : '<i class="bt-pk-more none"></i>');
    const tile = (k) => { const on = deck.includes(k); const sub = `${roleText(k).name}${specialOf(k) ? `<span class="bt-traits"><em class="sp-tag">${esc(specialOf(k).name)}</em></span>` : ''}`;
      return cardTile(k, d, { cls: on ? 'in-deck' : '', attrs: on ? `data-out="${k}"` : `data-in="${k}"`, size: 52, mark: on, keepSt: true, sub }).replace(/>\s+</g, '><'); }; // 标签之间的空白在小程序里也是节点，去掉
    // 12-15：选中的卡只在卡底边正中打个小对号（不再加绿框、不盖住植物）；卡下面的字固定成星星一行 + 两行，没星、没绝招的也留位置，一排卡对齐
    const headHtml = () => `<div class="bm-head"><h3>选出战卡 ${deck.length}/${BATTLE.deckSize}</h3></div>`;
    const drawP = () => {
      list = pool.filter((k) => famPass(k, pkSt))
        .sort((a, b) => (d.plantLevels[b] || 1) - (d.plantLevels[a] || 1) || PLANTS[a].name.localeCompare(PLANTS[b].name, 'zh'));
      return `${headHtml()}
        ${slotsHtml('out')}
        ${bondsHtml()}
        ${famRow(pkSt)}
        ${list.length ? `<div class="bt-deck v3">${list.slice(0, shown).map(tile).join('')}</div>` : famEmpty()}
        ${moreHtml()}
        <div class="modal-foot"><button class="btn big block" data-p="ok">好了</button></div>`;
    };
    const pm = modal(drawP(), { wide: true, close: true, className: 'bt-pick', onClose: () => { fullHint = false; redraw(); } });
    // 12-17 长按卡片看详情（小程序：页面发的 longpress；网页：按住 0.45 秒不动）；松手那一下不算点
    let lpAt = 0;
    const lpKey = (el) => { const b = el?.closest?.('[data-in],[data-out]'); return b ? b.dataset.in || b.dataset.out : null; };
    const lpOpen = (k) => { if (!k) return false; if (Date.now() - lpAt < 800) return true; lpAt = Date.now(); sfx.tap(); openCard(k); return true; }; // 同一次长按只开一张（小程序里长按事件会来好几次）
    pm.el.addEventListener('longpress', (e) => { if (lpOpen(lpKey(e.target))) e.preventDefault?.(); });
    if (!isMini) {
      let t = 0; let p0 = null;
      pm.el.addEventListener('pointerdown', (e) => { const k = lpKey(e.target); clearTimeout(t); if (!k) return; p0 = { x: e.clientX, y: e.clientY }; t = setTimeout(() => { p0 = null; lpOpen(k); }, 450); });
      pm.el.addEventListener('pointermove', (e) => { if (p0 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 8) { clearTimeout(t); p0 = null; } });
      const stop = () => { clearTimeout(t); p0 = null; };
      pm.el.addEventListener('pointerup', stop); pm.el.addEventListener('pointercancel', stop); pm.el.addEventListener('pointerleave', stop);
      pm.el.addEventListener('contextmenu', (e) => { if (lpKey(e.target)) e.preventDefault(); }); // 手机浏览器长按不弹菜单
    }
    pm.el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (Date.now() - lpAt < 600) return; // 长按看完松手那一下不算点（不然把卡放进 / 拿出卡组）
      if (b.dataset.p === 'ok') { pm.close(); return; }
      if (b.dataset.a === 'bonds') { sfx.tap(); openBondList(deck); return; }
      if (famClick(b, pkSt, pool, () => { shown = PK_N; patchHtml(pm.el, drawP()); })) return;
      if (b.dataset.pkmore) {
        sfx.tap(); const from = shown; shown += PK_N;
        pm.el.querySelector('.bt-deck').insertAdjacentHTML('beforeend', deEmoji(list.slice(from, shown).map(tile).join('')));
        patchOne(b, moreHtml()); return;
      }
      let k = null;
      if (b.dataset.out) { k = b.dataset.out; deck = deck.filter((x) => x !== k); fullHint = false; sfx.tap(); }
      else if (b.dataset.in) {
        // 12-19：卡组满了不再在列表上面放一行字（往下滑就看不到了），浮出一句提示
        if (deck.length >= BATTLE.deckSize) { sfx.wrong(); toast('卡组满了：先点一张打勾的卡拿下来'); }
        else { k = b.dataset.in; deck = [...deck, k]; fullHint = false; sfx.tap(); }
      } else return;
      // 只改变了的几块（整块重建的话，小程序里卡片会先缩一下再弹回来；整个弹框重拼，卡多了每点一下都卡）
      const q = (sel) => pm.el.querySelector(sel);
      patchOne(q('.bm-head'), headHtml());
      patchOne(q('.bt-slots'), deEmoji(slotsHtml('out')));
      patchOne(q('.bt-bonds'), deEmoji(bondsHtml()));
      if (k) patchOne(q(`.bt-deck [data-in="${k}"], .bt-deck [data-out="${k}"]`), deEmoji(tile(k)));
    });
  };
  const draw = () => {
    const hearts = extraHearts(deck, d);
    const coop = mode === 'coop';
    const cs = coop ? S.coopStatus(d, mateId) : null;
    const lk = join ? null : coop ? coopLock(cs) : soloLock;
    const mate = coop ? mates.find((k) => k.id === mateId) || mates[0] : null;
    const pair = join
      ? pairCard({ mateAv: host.avatar, mateName: host.name || '兄弟', head: `${esc(host.name || '兄弟')}等你加入`, line: '合作局' })
      : coop ? pairCard({
        mateAv: mate.avatar, mateName: mate.nickname || '兄弟', lock: !!lk,
        line: lk ? `${esc(lk.chip)}` : `今天能一起打 <b>${cs.left}</b> 局`,
        picker: mates.length > 1 ? `<div class="bt-mates">${mates.map((k) => {
          const ok = S.coopStatus(d, k.id).left > 0;
          return `<button class="${k.id === mateId ? 'on' : ''} ${ok ? 'ok' : 'no'}" data-mate="${k.id}">${plantArt(k.avatar || 'pea', 24)}${esc(k.nickname || '兄弟')}<i>${ok ? '能打' : uiIcon('lock', 14)}</i></button>`;
        }).join('')}</div>` : '',
      }) : '';
    const status = join || coop ? ''
      : lk ? `<div class="bt-left lock">${uiIcon('lock', 18)}<span>${esc(lk.chip)}</span></div>`
        // 12-15：「99 局可打」改成圆木盘里只写个数字（图是对战底栏圆按钮那张）
        : `<div class="bt-left ring" title="今天还能打 ${st.left} 局" aria-label="今天还能打 ${st.left} 局"><img src="/sprites/ui/bt_q_btn_v2.webp" data-fill alt="" draggable="false"><b>${st.left}</b></div>`;
    // 这一局的加成：小标签一行；最好成绩放最右边
    const homeHearts = coop ? BATTLE.coopHearts + hearts : hearts;
    // 第 19 轮：加成在战场图底部只放短标签；整句说明、最好成绩、这周的地图、怎么玩都收进标题旁的「?」
    const pk = (on, cls, ic, short, long) => (on ? { cls, ic, short, long } : null);
    const trial = awTrial(d);
    const perks = [
      pk(st.night && !join, 'night', 'moon', `夜袭 ×${BATTLE.nightMult}`, `夜袭局：奖励 ×${BATTLE.nightMult}`),
      pk(st.bonusPicks && !join, 'gift', 'gift', `多选 ${st.bonusPicks} 次`, `开局多选 ${st.bonusPicks} 次`),
      pk(grassOn && !coop, 'grass', 'plants', '草根日', '草根日：只带普通、稀有卡，阳光 ×2'),
      pk(trial && !coop && !join, 'gift', 'spark', `今日觉醒 ${PLANTS[trial]?.name}`, `今天体验觉醒：带上${PLANTS[trial]?.name}，这局它就是觉醒的，能放大招`),
      pk(st.quizDone && !join, 'quiz', 'book', '答题 +1', '答题全对：开局多选 +1'),
      pk(homeHearts, 'heart', 'shield', `家 +${homeHearts} 心`, `家多 ${homeHearts} 颗心`),
      pk(st.assist < 1 && !coop && !join, 'assist', 'plants', '怪物好打一点', '助力：最近几局有点难，怪物的血会少一些'),
    ].filter(Boolean);
    lastPerks = perks; lastTogether = coop || !!join;
    const TAG_PILL = { night: 'yellow', grass: 'green', assist: 'green' };
    const tags = perks.length ? `<div class="bt-tags">${perks.map((x) => `<span class="${x.cls}">${pill3(TAG_PILL[x.cls] || 'cream', 'tg')}${uiIcon(x.ic, 14)}${x.short}</span>`).join('')}</div>` : '';
    const brief = `<div class="bt-brief">${pair}${fieldCard(status, tags)}</div>`;
    // 12-16 出战页简化（从 8 块减到 4 块）：答题、兄弟一起打变成「开始对战」两边的小圆钮；
    // 口算炮台皮肤变成左上角的小圆钮（和右上角 ✕ 对称，入口弱一点）；羁绊放进卡组标题行；地图特色一句话收进「?」
    const disc = (inner) => `<span class="bt-side-d"><img data-fill src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false">${inner}</span>`;
    const quizBtn = !join && S.mathOn()
      ? `<button class="bt-side ${st.quizDone ? 'done' : ''}" data-a="quiz" ${st.quizDone ? 'disabled' : ''} aria-label="${st.quizDone ? '今天的题答过了' : '答 3 道题，全对开局多选 1 次'}">${disc(`${uiIcon('book', 22)}${st.quizDone ? '<em class="ok"><img src="/sprites/dungeon/mark_sel_v2.webp" alt="" draggable="false"></em>' : '<em>+1</em>'}`)}<small>${st.quizDone ? '答过了' : '答题'}</small></button>` : '';
    const mateBtn = !join && mates.length
      ? `<button class="bt-side" data-a="mode" aria-label="${coop ? '换成自己打' : '和兄弟一起打'}">${disc(uiIcon(coop ? 'sword' : 'friends', 22))}<small>${coop ? '自己打' : '兄弟'}</small></button>` : '';
    // 12-16：口算炮台皮肤放在卡组上面那一行的左边（「出战卡组 5/5」删了：下面五个格子一看就知道），羁绊在右边
    const cskBtn = join ? '' : `<button class="bt-cskin2" data-a="cskin" aria-label="换口算炮台的样子：${esc(cannonSkin()[1])}"><span class="bt-cskin2-d"><img class="bt-cskin2-bg" data-fill src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><img class="bt-cskin2-ic" src="${cskinIcon(cannonSkin()[0])}" alt="" draggable="false"></span><small>口算炮</small></button>`;
    return `
    <h3 class="bt-title">${join ? `和${esc(host.name || '兄弟')}一起守园` : st.night ? '夜袭局' : '每日对战'}<button class="bt-q v2" data-a="help" aria-label="怎么玩"><img data-fill src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><b>?</b></button></h3>
    ${brief}
    <div class="bt-sec-head v2">${cskBtn}${bondsHtml()}</div>
    ${slotsHtml('data-a="pick"')}
    ${pool.length < BATTLE.deckSize ? '<div class="bt-pool-hint">去「我的伙伴」翻开更多卡，就能带更多植物上场</div>' : ''}
    <div class="modal-foot bt-foot">${quizBtn}<div class="bt-go">${join
    ? `<button class="btn big block" data-a="join" ${deck.length ? '' : 'disabled'}>${deck.length ? '加入！' : '先选一张卡'}</button>`
    : lk
    ? `<button class="btn big block ${lk.go ? 'sun' : ''}" data-a="lock" ${lk.go ? '' : 'disabled'}>${lk.cta}${lk.go ? ' →' : ''}</button>`
    : `<button class="btn big block" data-a="${coop ? 'invite' : 'go'}" ${deck.length ? '' : 'disabled'}>${!deck.length ? '先选一张卡' : coop ? '邀请一起打！' : '开始对战！'}</button>`}</div>${mateBtn}</div>`;
  };
  const m = modal(draw(), {
    wide: true, className: 'bt-intro', close: true,
    // 被邀请的一方没点「加入」就关掉了：告诉对方这次不来
    onClose: () => { shut = true; if (join && !joined) S.coopRequest('decline', { room: join.id }).catch(() => {}); onDone?.(); },
  });
  coverTill('battle');
  const redraw = () => {
    patchHtml(m.el, draw());
  };
  firstHow();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'x') { m.close(); return; }
    if (b.dataset.mode) { if (b.dataset.mode !== mode) { mode = b.dataset.mode; sfx.tap(); redraw(); firstHow(); } return; }
    if (b.dataset.a === 'mode') { mode = mode === 'coop' ? 'solo' : 'coop'; sfx.tap(); redraw(); firstHow(); return; }
    if (b.dataset.mate) { mateId = b.dataset.mate; sfx.tap(); redraw(); return; }
    if (b.dataset.day) { sfx.tap(); openMapInfo(Number(b.dataset.day)); return; }
    if (b.dataset.a === 'up') { openUpgradeList(redraw); return; }
    if (b.dataset.a === 'help') { sfx.tap(); openHelp(); return; }
    if (b.dataset.a === 'cskin') { sfx.tap(); withLoad('battle', () => require.async('../learn/lib/cannon.js'), { quiet: true }).then((x) => x.openCannonSkins(redraw), () => null); return; }
    if (b.dataset.a === 'bonds') { sfx.tap(); openBondList(deck); return; }
    if (b.dataset.a === 'quiz') { sfx.tap(); openBattleQuiz((r) => { if (r.correct >= 3) { m.close(); openBattle({ join, onDone }); } }); return; }
    if (b.dataset.a === 'pick') { sfx.tap(); openPicker(); return; }
    if (b.dataset.out) { deck = deck.filter((x) => x !== b.dataset.out); fullHint = false; sfx.tap(); redraw(); return; }
    if (b.dataset.in) {
      if (deck.length >= BATTLE.deckSize) { fullHint = true; sfx.wrong(); redraw(); return; }
      deck = [...deck, b.dataset.in]; fullHint = false; sfx.tap(); redraw(); return;
    }
    if (b.dataset.a === 'lock') {
      const go = curLock()?.go;
      m.close();
      if (go) goTab(go); // 以前去点底栏的按钮，「tasks:today」这种带子页的找不到按钮，点了没反应
      return;
    }
    const start = (r, link) => runBattle({ deck, st, coop: coopInfo(r, link) });
    if (b.dataset.a === 'invite') {
      S.setProfile({ battleDeck: deck });
      m.close();
      coopRun((m) => m.inviteMate({ mate: mateId, st, extra: extraHearts(deck, d), heartsBase: BASE_HEARTS + BATTLE.coopHearts, start }));
      return;
    }
    if (b.dataset.a === 'join') {
      joined = true;
      S.setProfile({ battleDeck: deck });
      m.close();
      coopRun((m) => m.joinRoom(join, { extra: extraHearts(deck, d), st, start }));
      return;
    }
    if (b.dataset.a === 'go') {
      S.setProfile({ battleDeck: deck });
      // 12-15：出战页先留着，等战场（底图、第一次选卡）摆好了再关，不然先露花园首页、再一点点冒出战场
      if (b.dataset.going) return;
      b.dataset.going = '1'; b.disabled = true;
      const ld = startLoad('battle'); // 12-18：马上盖一层加载页，以前按钮变灰干等、先露地图再冒出选卡
      runBattle({ deck, st, progress: ld.set }).then((r) => (r && r.ready) || null).finally(() => ld.done(() => m.close()));
    }
  });
}

// ---------- 对战 ----------

// 12-22 今天体验觉醒：每天（每个孩子不一样）从还没觉醒的传说、限定卡里挑一张，带上它，今天的对战里它就是觉醒的、能放大招
export function awTrial(d = S.derive()) {
  const all = [...d.unlockedPlants].filter((k) => PLANTS[k] && AWAKEN.rarity.includes(PLANTS[k].rarity) && !d.awakened.has(k) && AWAKEN_IMG.has(k)).sort();
  const good = all.filter((k) => AWAKEN2.has(k)); const l = good.length ? good : all; if (!l.length) return null; // 新样子做好了的先轮到
  let h = 7; for (const c of `${new Date().toDateString()}${S.currentKid()}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return l[h % l.length];
}
// coop：兄弟合作局（coopInfo 给的）；没有就是单人局。demo：只看某株的觉醒大招（不算局、不记成绩），看完叫 onEnd
// 对战本身在分包里（public/js/learn/arena.js，小程序主包快满了）：点「开始」时才加载
export function runBattle(opts) {
  // 单人局的加载页由出战页开（要等战场摆好才关掉出战页）；一起守、试放大招从这里开
  const ld = opts.progress ? null : startLoad('battle', opts.demo ? { sub: opts.sample ? '试穿新衣' : '看它放大招' } : {}); if (ld) opts.progress = ld.set;
  const r = withLoad('battle', () => require.async('../learn/lib/arena.js'), { quiet: true }).then((m) => { opts.progress?.(0.3); return m.runBattle(opts); }, () => undefined);
  if (ld) r.then((x) => x?.ready).finally(() => ld.done()); return r;
}
