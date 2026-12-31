// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城主角技能树（12-13）：守护 / 力量 / 自然三条路，每条 5 格，从上往下学
// 技能点：主角每升 2 级给 1 点（满级 50 一共 25 点），三条路全点满要 39 点，所以只能主攻一两条；随时免费重置
// 学会的技能永远留着。专属武器的技能不算在这里：穿着武器才有，换掉武器就没了（gear.js 的 EXCLUSIVES，照旧）
// 纯数据 + 计算，不碰页面、不碰存储（dgrun.js 在 node 里调数值时也要用）
export const BRANCHES = [
  { key: 'guard', name: '守护', color: '#2e7d32' },
  { key: 'power', name: '力量', color: '#c62828' },
  { key: 'nature', name: '自然', color: '#ef8f00' },
];
// kind：up 加强已有的技能；passive 学了就一直有效；active 新法术，要「带上」才能在战斗里放（最多带 2 个）
// cd：法术冷却几秒（和 dgrun.js 的 slotMax 一致）；one：要先点一只怪；short：法术圆盘上的一行小字
const I = (n) => `icons/${n}`;
export const NODES = {
  healUp: { br: 'guard', tier: 1, max: 3, kind: 'up', name: '苹果更甜', img: I('bskill_heal'), desc: (l) => `吃苹果回血 35% → ${35 + 5 * l}%` },
  counter: { br: 'guard', tier: 2, max: 2, kind: 'passive', name: '防御反击', img: I('mskill_guard'), desc: (l) => `挨打时炸开身边一圈（攻击的 ${[80, 120][l - 1]}%）` },
  regen: { br: 'guard', tier: 3, max: 3, kind: 'passive', name: '回春', img: I('perk_killheal'), desc: (l) => `每进一间房回 ${l + 1}% 血` },
  seedShield: { br: 'guard', tier: 4, max: 3, kind: 'active', cd: 15, name: '种子护盾', img: I('perk_shield'), short: '加一层护盾', desc: (l) => `给自己加一层护盾（最大血量的 ${[25, 32, 40][l - 1]}%），冷却 15 秒${l === 3 ? '。地下城满级效果 · 同时清掉飞弹' : ''}` },
  earthWall: { br: 'guard', tier: 5, max: 2, kind: 'active', cd: 20, name: '大地屏障', img: I('bond_wall_v2'), short: '7 秒少挨打', desc: (l) => `接下来 7 秒挨打少 ${[50, 60][l - 1]}%，冷却 20 秒${l === 2 ? '。地下城满级效果 · 立即恢复闪避' : ''}` },

  smashUp: { br: 'power', tier: 1, max: 3, kind: 'up', name: '重击加强', img: I('bskill_slam'), desc: (l) => `重击 ×4 → ×${(4 + 0.4 * l).toFixed(1)}（穿专属武器时换成武器的技能，这个不算）` },
  sharp: { br: 'power', tier: 2, max: 3, kind: 'passive', name: '锋利', img: I('perk_execute'), desc: (l) => `暴击 +${4 * l}%` },
  combo: { br: 'power', tier: 3, max: 2, kind: 'passive', name: '连击', img: I('perk_double'), desc: (l) => `普攻有 ${[10, 18][l - 1]}% 机会多打一下` },
  whirl: { br: 'power', tier: 4, max: 3, kind: 'active', cd: 11, name: '旋风斩', img: I('skill_whirl'), short: '吸过来一起砍', desc: (l) => `转 2 秒，把怪吸过来一直砍（每下攻击的 ${[45, 55, 65][l - 1]}%），这时打不着你；最后一下全甩飞。冷却 11 秒${l === 3 ? '。地下城满级效果 · 收招后普攻直接出第三击' : ''}` },
  breaker: { br: 'power', tier: 5, max: 2, kind: 'active', cd: 15, one: true, name: '破甲一击', img: I('ui_shield_break'), short: '打一只，破防', desc: (l) => `打最近的怪 ×${[6, 8][l - 1]}，不管它的防御、硬皮、举盾和护盾，冷却 15 秒${l === 2 ? '。地下城满级效果 · 接下来 4 秒它多受 25% 伤害' : ''}` },

  bond: { br: 'nature', tier: 1, max: 3, kind: 'passive', name: '跟班加成', img: I('eq_ring_leaf'), desc: (l) => `跟班伤害 +${6 * l}%` },
  magic: { br: 'nature', tier: 2, max: 3, kind: 'passive', name: '法术强化', img: I('cat_skill'), desc: (l) => `所有法术伤害 +${8 * l}%` },
  root: { br: 'nature', tier: 3, max: 2, kind: 'passive', name: '缠根', img: I('skill_flower'), desc: (l) => `普攻有 ${[8, 14][l - 1]}% 机会让怪晕 1 秒` },
  seedBomb: { br: 'nature', tier: 4, max: 3, kind: 'active', cd: 14, name: '种子炸弹', img: I('skill_cherry'), short: '打全部 + 烧', desc: (l) => `炸开身边一大圈（攻击的 ×${[1.6, 1.9, 2.2][l - 1]}），怪再烧 3 秒，冷却 14 秒${l === 3 ? '。地下城满级效果 · 范围内的怪晕 1.2 秒，Boss 时间较短' : ''}` },
  sunBeam: { br: 'nature', tier: 5, max: 2, kind: 'active', cd: 18, name: '太阳花光柱', img: I('res_sun'), short: '打全部 + 回血', desc: (l) => `光柱打所有怪（攻击的 ×${[2.2, 2.8][l - 1]}），自己回 ${[15, 20][l - 1]}% 血，冷却 18 秒${l === 2 ? '。地下城满级效果 · 同时清掉飞弹' : ''}` },
};
export const NODE_KEYS = Object.keys(NODES);
export const SLOT_N = 2; // 最多带 2 个法术
export const TIER_NEED = (tier) => (tier - 1) * 2; // 第几格要这条路先花够几点（第 5 格要 8 点）

export const treePoints = (heroLv) => Math.floor((heroLv || 1) / 2);
export const spentOf = (lv, br = null) => NODE_KEYS.reduce((a, k) => a + (!br || NODES[k].br === br ? lv?.[k] || 0 : 0), 0);
// 这一格现在能不能学：前面的格子这条路花够点、没满级、还有点
export function canLearn(lv, heroLv, k) {
  const n = NODES[k]; const cur = lv?.[k] || 0;
  if (!n || cur >= n.max) return false;
  if (spentOf(lv, n.br) < TIER_NEED(n.tier)) return false;
  return spentOf(lv) < treePoints(heroLv);
}
// 带上的法术：只留学会了的主动技能，最多 2 个
export const cleanSlots = (lv, slots) => (slots || []).filter((k, i, a) => NODES[k]?.kind === 'active' && (lv?.[k] || 0) > 0 && a.indexOf(k) === i).slice(0, SLOT_N);

// 把技能树加到主角身上：返回新的主角（不改传进来的），tr 是战斗里要用的数
export function withTree(hero, tree) {
  const lv = tree?.lv || {};
  const L = (k) => Math.min(NODES[k].max, lv[k] || 0);
  const tr = {
    lv: Object.fromEntries(NODE_KEYS.map((k) => [k, L(k)])),
    slots: cleanSlots(lv, tree?.slots),
    heal: 0.05 * L('healUp'), counter: [0, 0.8, 1.2][L('counter')], regen: L('regen') ? (L('regen') + 1) / 100 : 0,
    smash: 0.4 * L('smashUp'), magic: 0.08 * L('magic'), root: [0, 0.08, 0.14][L('root')],
  };
  const perk = { ...(hero.perk || {}) };
  if (L('combo')) perk.double = Math.min(0.6, (perk.double || 0) + [0, 0.1, 0.18][L('combo')]);
  return { ...hero, perk, crit: (hero.crit || 0) + 0.04 * L('sharp'), aura: (hero.aura || 0) + 0.06 * L('bond'), tr };
}
