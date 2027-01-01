// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 怪物词缀 / 技能 / 特性给孩子看的文字、徽章图，和 12-13 新技能在每日对战里的数（2026-12-13 从 foes.js 挪进分包，主包快满了）
// 只有分包里的每日对战、棋局、地下城战斗、图鉴大卡用；主包里的 foes.js 只留抽签和出怪要的
import { AFFIXES } from '../../web/foes.js';

// 主题怪自带的技能（紫边徽章）：每种怪一个，按它的样子来
export const MOB_SKILLS = {
  hide: { name: '硬皮', ch: '硬', color: '#8d6e63', desc: '土豆皮很硬，小伤害打上去会少一截' },
  dash: { name: '冲刺', ch: '冲', color: '#ef6c00', desc: '地上亮红箭头时，它马上要往前冲一段' },
  spore: { name: '孢子', ch: '眠', color: '#9575cd', desc: '被打倒时喷出孢子，旁边的植物会睡 2 秒' },
  dive: { name: '俯冲', ch: '扑', color: '#5c6bc0', desc: '时不时突然往前扑一下' },
  slide: { name: '滑行', ch: '滑', color: '#4fc3f7', desc: '一会儿没挨打就滑得越来越快，打它一下就停' },
  freeze: { name: '冻结', ch: '冻', color: '#81d4fa', desc: '会把旁边的植物冻住几秒' },
  thorns: { name: '反伤', ch: '刺', color: '#7cb342', desc: '身上有刺，打它的植物有时会被扎得停一下' },
  blast: { name: '爆炸', ch: '爆', color: '#e53935', desc: '被打倒时会爆炸，旁边的植物被烧得停一下' },
  guard: { name: '举盾', ch: '挡', color: '#78909c', desc: '挨打的时候举起盾牌，举盾时伤害少很多' },
  blink: { name: '瞬移', ch: '闪', color: '#ab47bc', desc: '血少了会突然瞬移，往前跳一大段' },
  // 12-13 怪物精修：34 只新怪带的新技能（出图提示词 docs/design/2026-12-13-怪物精修出图提示词.md 第 6.1 节）
  shell: { name: '缩壳', ch: '壳', color: '#a1887f', desc: '连着挨几下就缩进壳里，缩着的时候几乎不掉血' },
  burrow: { name: '钻地', ch: '钻', color: '#795548', desc: '钻进土里一会儿，打不到它；冒出来时已经往前一大段' },
  caller: { name: '招鸦', ch: '招', color: '#5d4037', desc: '隔一会儿叫出一只乌鸦来帮忙' },
  slime: { name: '黏液', ch: '黏', color: '#7cb342', desc: '走过的地方留下黏液，旁边的植物被黏住，出手变慢' },
  leap: { name: '跳跃', ch: '跳', color: '#66bb6a', desc: '隔一会儿跳一大步，跳在空中时打不到' },
  hex: { name: '诅咒', ch: '咒', color: '#7e57c2', desc: '让最近的一株植物一会儿不能出手' },
  spikes: { name: '冰刺', ch: '冰', color: '#4fc3f7', desc: '身上的冰刺会扎打它的植物，被扎的植物冻住一下' },
  roll: { name: '滚大', ch: '滚', color: '#90caf9', desc: '一会儿没挨打就越滚越大、越滚越快，打它一下就变回去' },
  puddle: { name: '岩浆坑', ch: '坑', color: '#ff7043', desc: '被打倒时留下一个岩浆坑，后面的怪踩上去跑得更快' },
  firebreath: { name: '喷火', ch: '喷', color: '#f4511e', desc: '停下来朝最近的植物喷火，被烧的植物停一会儿' },
  crust: { name: '熔岩壳', ch: '熔', color: '#bf360c', desc: '血掉到一半外壳裂开，跑得更快' },
  ward: { name: '护盾术', ch: '术', color: '#5c6bc0', desc: '隔一会儿给旁边的怪套上护盾，挡掉 2 下' },
  stone: { name: '石化', ch: '石', color: '#78909c', desc: '血掉到一半变成石头一会儿，不动也不掉血' },
  throw: { name: '扔橡果', ch: '扔', color: '#8d6e63', desc: '隔一会儿扔橡果，砸晕最近的一株植物' },
  root: { name: '扎根', ch: '根', color: '#6d4c41', desc: '挨打后停下来扎根，一边站着一边回血' },
  peel: { name: '剥叶', ch: '剥', color: '#9ccc65', desc: '每掉三分之一的血就剥掉一层叶子，变小、跑得更快' },
  cocoon: { name: '结茧', ch: '茧', color: '#fbc02d', desc: '血少了会结茧，一会儿后变成会飞的蛾，还回一些血' },
  sidestep: { name: '横走', ch: '躲', color: '#ffb74d', desc: '挨打时有机会横着一闪，躲开这一下' },
  snowball: { name: '扔雪球', ch: '雪', color: '#81d4fa', desc: '隔一会儿扔雪球，冻住远处的一株植物' },
  wisp: { name: '鬼火', ch: '魂', color: '#26a69a', desc: '被打倒后留下一团鬼火，一会儿变成会飞的小鬼火' },
};
// 12-13 怪物特性（绿松石边徽章）：一直带着的本事，大多是给身边的怪的光环
export const MOB_TRAITS = {
  pack: { name: '成群', ch: '群', color: '#ff8f00', desc: '身边的同伴越多，跑得越快' },
  scare: { name: '吓唬', ch: '吓', color: '#c0ca33', desc: '旁边的植物被它吓到，出手变慢' },
  healAura: { name: '治愈光环', ch: '疗', color: '#26a69a', desc: '旁边的怪会慢慢回血' },
  frostAura: { name: '寒气光环', ch: '寒', color: '#4dd0e1', desc: '旁边的植物被冻得出手变慢' },
  guardAura: { name: '守护光环', ch: '护', color: '#90a4ae', desc: '旁边的怪挨打时少掉一些血' },
  smoke: { name: '烟幕', ch: '烟', color: '#9e9e9e', desc: '旁边的怪有机会躲开子弹' },
  shroud: { name: '夜幕', ch: '夜', color: '#5e35b1', desc: '旁边的怪有机会躲开子弹' },
  drum: { name: '战鼓', ch: '鼓', color: '#e53935', desc: '旁边的怪跟着鼓点跑得更快' },
  ignite: { name: '点燃', ch: '燃', color: '#ff6d00', desc: '旁边的怪身上着了火，不怕冰' },
  swarm: { name: '蜂群', ch: '蜂', color: '#fdd835', desc: '被打倒时飞出两只小蜂' },
};
export const BADGE_PENDING = new Set([
  // 12-13 下午：20 个新技能、10 个新特性的徽章图都到了，名单清空
]);
// Boss 的阶段技能（红边徽章）
export const BOSS_SKILLS = {
  enrage: { name: '暴怒', ch: '怒', color: '#c62828', desc: 'Boss 血掉到一半会暴怒：跺地震晕一大圈植物，之后跑得更快、技能放得更勤' },
  summon: { name: '召唤', ch: '召', color: '#6a1b9a', desc: 'Boss 血掉到三分之二、三分之一时，各叫出一群小弟' },
  // 12-12：每日对战的 Boss 不再只会走路
  slam: { name: '震地', ch: '震', color: '#8d4a1f', desc: 'Boss 停下来、脚下亮红圈，接着一跺脚，圈里的植物会被震晕 2.5 秒' },
  charge: { name: '冲锋', ch: '冲', color: '#d84315', desc: '地上亮红箭头时，Boss 要往前猛冲一大段，路边的植物会被撞晕，快集中火力打它' },
};
// 徽章信息：key 可能是词缀、怪物技能或 Boss 技能
// 棋局、爬塔里同一个词缀 / 技能的效果按玩法改了一点，给孩子看的话也跟着换（没写的用上面通用的）
const MODE_DESC = {
  chess: {
    big: '个子大一圈，血量多很多', fast: '出手、走路都特别快', rage: '血掉到一半会发狂，出手更快', coldproof: '不怕冰，减速对它没用',
    dash: '时不时一下往前冲两格', spore: '被打倒时喷出孢子，旁边的卡会睡 2 秒', dive: '会扑到血最少的卡旁边，狠狠咬一口',
    slide: '一会儿没挨打就走得越来越快', freeze: '会把旁边的卡冻住一会儿', thorns: '身上有刺，打它的卡有时会被扎得停一下',
    blast: '被打倒时会爆炸，炸伤旁边的卡', blink: '血少了会突然瞬移到后排，去咬后面的卡', enrage: 'Boss 血掉到一半会暴怒，出手更快更疼',
    summon: 'Boss 血不多时会叫出几只小弟',
    shell: '挨打时会缩壳一会儿，几乎不掉血', burrow: '钻进土里往前钻几格，钻着时打不到', caller: '会叫乌鸦来帮忙（最多 2 只）',
    slime: '吐黏液，旁边的卡出手变慢', leap: '一下跳到卡的身边', hex: '诅咒一张卡，让它一会儿不能动', spikes: '打它的卡有时会被冰刺冻住',
    roll: '一会儿没挨打就越来越快', puddle: '被打倒时留下岩浆坑，旁边的怪跑得更快', firebreath: '对着身边的卡喷火，又疼又让它停一下',
    crust: '血掉到一半外壳裂开，出手更快更疼', ward: '给旁边的同伴套护盾', stone: '血掉到一半变成石头一会儿，打不动也不动',
    throw: '扔橡果砸晕 3 格内的卡', root: '受伤后扎根回血', peel: '每掉三分之一的血剥一层叶子，出手更疼', cocoon: '血少了结茧一会儿，破茧后回血',
    sidestep: '有机会躲开攻击', snowball: '扔雪球冻住远处的卡', wisp: '被打倒后留下一团小鬼火',
    pack: '身边同伴越多越快', scare: '身边 2 格的卡出手变慢', healAura: '身边 2 格的同伴慢慢回血', frostAura: '身边 2 格的卡被冻得出手变慢',
    guardAura: '身边 2 格的同伴挨打少掉血', smoke: '身边的同伴有机会躲开攻击', shroud: '身边的同伴有机会躲开攻击', drum: '身边 2 格的同伴更快',
    ignite: '身边的同伴不怕冰', swarm: '被打倒时飞出两只小蜂',
  },
};
// 徽章图（2026-12-06 第 22 轮出图，/sprites/icons/）：金边 affix_*、紫边 mskill_*、红边 bskill_*（土豆的硬皮是补图）
const BADGE_IMG = {
  ...Object.fromEntries(Object.keys(AFFIXES).map((k) => [k, `/sprites/icons/affix_${k}.webp`])),
  ...Object.fromEntries(Object.keys(MOB_SKILLS).map((k) => [k, `/sprites/icons/mskill_${k}.webp`])),
  big: '/sprites/icons/affix_big_v2.webp', stone: '/sprites/icons/mskill_stone_v2.webp', // 2027-01-01 重画
  enrage: '/sprites/icons/bskill_enrage.webp', summon: '/sprites/icons/bskill_summon.webp',
  slam: '/sprites/icons/bskill_slam.webp', charge: '/sprites/icons/mskill_dash.webp',
  // 特性图名和 key 不完全一样（出图文档里叫 trait_heal / frost / guard）
  healAura: '/sprites/icons/trait_heal.webp', frostAura: '/sprites/icons/trait_frost.webp', guardAura: '/sprites/icons/trait_guard.webp',
};
export const foeBadge = (key, mode) => {
  const b = AFFIXES[key] ? { ...AFFIXES[key], kind: 'affix' } : MOB_SKILLS[key] ? { ...MOB_SKILLS[key], kind: 'skill' } : BOSS_SKILLS[key] ? { ...BOSS_SKILLS[key], kind: 'boss' }
    : MOB_TRAITS[key] ? { ...MOB_TRAITS[key], kind: 'trait' } : null;
  if (b && MODE_DESC[mode]?.[key]) b.desc = MODE_DESC[mode][key];
  if (b && !BADGE_PENDING.has(key)) b.img = BADGE_IMG[key] || (MOB_TRAITS[key] ? `/sprites/icons/trait_${key}.webp` : undefined);
  if (b && !b.img) delete b.img;
  return b;
};
export const BADGE_RIM = { affix: '#ffd23f', skill: '#b388ff', boss: '#ff5252', trait: '#4dd0c8' };
// 12-13 新技能、新特性在每日对战里的数（arena.js 合进 FOE_TUNE 用；棋局在自己的 CFOE 里；地下城、爬塔在 dgrun.js）
export const FOE_TUNE2 = {
  shell: { hits: 3, ms: 1800, k: 0.15, cd: 4000 }, burrow: { cd: 5500, ms: 1500, far: 0.14 }, caller: { cd: 7000, hp: 0.35, max: 3 },
  slime: { r: 0.2, k: 1.35, ms: 2500 }, leap: { cd: 4200, ms: 650, far: 0.1 }, hex: { cd: 8000, warn: 600, ms: 2000, r: 0.4 },
  spikes: { chance: 0.25, ms: 900 }, roll: { wait: 1200, grow: 0.25, max: 1.6 }, puddle: { ms: 4000, r: 0.12, k: 1.5 },
  firebreath: { cd: 6000, warn: 700, ms: 2000, r: 0.24 }, crust: { at: 0.5, k: 1.5 }, ward: { cd: 6500, r: 0.28, n: 2, ab: 2 },
  stone: { at: 0.5, ms: 2600 }, throw: { cd: 5000, ms: 1100, r: 0.45 }, root: { cd: 6000, ms: 1800, pct: 0.08 },
  peel: { steps: [0.67, 0.34], size: 0.88, k: 1.25 }, cocoon: { at: 0.3, ms: 2200, heal: 0.4 }, sidestep: { chance: 0.28 },
  snowball: { cd: 6500, warn: 600, ms: 1600, r: 0.55 }, wisp: { ms: 2200, hp: 0.3 },
  aura: { r: 0.26 }, pack: { per: 0.1, max: 0.4 }, scare: 0.82, healAura: 0.03, frostAura: 0.78, guardAura: 0.7, veil: 0.22, drum: 1.25,
  swarm: { n: 2, hp: 0.25, size: 0.6 },
};
