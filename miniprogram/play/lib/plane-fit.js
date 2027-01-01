// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园飞行队的装备（12-26）：飞机、主炮、僚机、配件的名单。怎么得到、怎么升级在 gear.js（几个游戏共用），界面在 hangar.js，打的时候在 plane.js

// z up：这张图的格子比别的大（弹弓伸在机头前面），画的时候放大多少、往上挪多少，机身才和别的飞机一样大、在同一个地方；gun：每一级的弹弓口在哪（离飞机正中几点），子弹从那里出来
// hp 几颗心，rate 开火间隔的倍数，dmg 伤害倍数，body 身子多大（小的好躲），cost 几张图纸；bot 变形以后的样子（codex 画的 plane_bot<几> 到了就用它）和用哪种炮
export const PLANES = [
  { id: 'p0', n: '叶子号', art: 'plane_me_v2', z: 240 / 210, up: 20 / 210, gun: [[[0, -47]], [[-22, -25], [22, -25]], [[-32, -25], [-21, -25], [20, -25], [31, -25]]], hp: 4, rate: 1, dmg: 1, body: 1, skill: 'bang', say: '什么都会一点', sk: '樱桃大爆炸，炸掉满屏子弹', cost: 0, bot: { n: '豌豆机甲', img: 'mecha_pea', g: 'g0' } },
  { id: 'p1', n: '火焰号', art: 'plane_me1', hp: 4, rate: 0.84, dmg: 1, body: 1, skill: 'flame', say: '开火最快', sk: '一道火墙往前推', cost: 2, bot: { n: '烈焰战甲', img: 'dragon', g: 'g1' } },
  { id: 'p2', n: '坚果号', art: 'plane_me2', hp: 6, rate: 1.05, dmg: 1, body: 1.05, skill: 'tank', say: '最耐打，有六颗心', sk: '六秒打不坏，还能撞飞机', cost: 3, bot: { n: '城堡巨人', img: 'fortress', g: 'g9' } },
  { id: 'p3', n: '冰晶号', art: 'plane_me3', hp: 4, rate: 0.95, dmg: 1, body: 0.68, skill: 'freeze', say: '身子小，好躲', sk: '全场冻住四秒', cost: 3, bot: { n: '冰霜骑士', img: 'ice_dragon', g: 'g2' } },
  { id: 'p4', n: '闪电号', art: 'plane_me4', hp: 4, rate: 1, dmg: 1.05, body: 0.9, weak: 0.7, skill: 'bolt', say: '打弱点特别疼', sk: '闪电连劈六下', cost: 4, bot: { n: '雷霆战神', img: 'thunder_phoenix', g: 'g3' } },
  { id: 'p5', n: '星星号', art: 'plane_me5', hp: 5, rate: 0.92, dmg: 1.08, body: 0.9, lv0: 2, skill: 'stars', say: '一出场就是两级火力', sk: '下一场星星雨', cost: 5, bot: { n: '银河战士', img: 'cosmic_gatling', g: 'g4' } },
];
export const BOT_LV = 3; // 飞机几级学会变形
// 主炮：need 过了第几关得到。cd 几毫秒一发，d 每颗多疼，n 一到四级火力各几颗；gap 并排隔多远，fan 张开多少度
//   splash 炸一片，pierce 穿过几个，slow 减速，chain 跳到旁边，home 会追，split 打中了裂开，back 飞出去再回来，grow 越飞越大；len 激光（一段多长，用户定：不许一根线一直亮着），pulse 蓄力
export const GUNS = [
  { id: 'g0', n: '豌豆机枪', say: '又快又直', need: 0, cd: 130, d: 1, n4: [1, 2, 3, 4], gap: 15, v: 640, w: 30, r: 0 },
  { id: 'g1', n: '火球炮', say: '炸开一小片', need: 1, cd: 262, d: 1.9, n4: [1, 2, 3, 4], gap: 21, v: 560, w: 36, r: 4, splash: 48, hit: 'fx_el_fire_hit' },
  { id: 'g2', n: '冰锥炮', say: '穿过去，还会减速', need: 3, cd: 232, d: 1.6, n4: [1, 2, 3, 4], gap: 20, v: 640, w: 34, r: 2, pierce: 3, slow: 1500, hit: 'fx_el_ice_hit' },
  { id: 'g10', n: '激光炮', say: '一段一段的激光，全打穿', need: 5, cd: 250, d4: [2.3, 2.2, 3.3, 3], n4: [1, 2, 2, 3], gap: 26, v: 1150, w: 44, r: 7, len: 128, pierce: 9, hit: 'fx_el_ice_hit', cell: 10 },
  { id: 'g4', n: '星星散弹', say: '张开打一大片', need: 8, cd: 178, d: 0.8, n4: [3, 4, 6, 8], fan: 8, v: 560, w: 30, r: 1, hit: 'fx_star_hit' },
  { id: 'g3', n: '闪电球', say: '会跳到旁边那架', need: 11, cd: 222, d: 1.5, n4: [1, 2, 3, 4], gap: 22, v: 600, w: 34, r: 4, chain: 130, hit: 'fx_el_electric_hit' },
  { id: 'g5', n: '追踪火箭', say: '自己追着飞机打', need: 15, cd: 350, d: 2.2, n4: [1, 2, 3, 4], fan: 16, v: 430, w: 32, r: 4, home: 1, splash: 34, hit: 'fx_explosion' },
  { id: 'g8', n: '回旋香蕉', say: '飞出去再飞回来，打两遍', need: 19, cd: 330, d: 1.35, n4: [1, 2, 3, 4], fan: 9, gap: 18, v: 620, w: 34, r: 8, back: 1, pierce: 9 },
  { id: 'g6', n: '月牙刀', say: '又宽又能穿', need: 24, cd: 300, d4: [2.4, 4.2, 3.3, 4.5], n4: [1, 1, 2, 2], gap: 46, v: 560, w: 56, r: 16, pierce: 4, hit: 'fx_moonwitch_hit' },
  { id: 'g7', n: '葡萄炸裂弹', say: '打中了再裂成三颗', need: 29, cd: 262, d: 1.5, n4: [1, 2, 3, 4], gap: 22, v: 580, w: 34, r: 4, split: 3, hit: 'fx_el_poison_hit' },
  { id: 'g9', n: '音波炮', say: '越飞越大', need: 34, cd: 300, d4: [2.2, 4, 3.2, 4.3], n4: [1, 1, 2, 2], gap: 54, v: 480, w: 34, r: 8, pierce: 6, grow: 1, hit: 'fx_sound_hit' },
  { id: 'g11', n: '太阳炮', say: '攒一下，轰出一大道光', need: 40, pulse: 1150, d4: [8, 14, 21, 29], w4: [22, 28, 34, 42], cell: 11 },
];
// 僚机：左右各一架跟着飞；art 用哪架飞机的图
export const WINGS = [
  { id: 'w0', n: '豌豆僚机', art: 0, say: '跟着你一起开火', cost: 1 },
  { id: 'w1', n: '冰晶僚机', art: 3, say: '打中的都变慢', cost: 1 },
  { id: 'w2', n: '坚果僚机', art: 2, say: '绕着你转，帮你挡子弹', cost: 2 },
  { id: 'w3', n: '火箭僚机', art: 1, say: '放会追的小火箭', cost: 2 },
  { id: 'w4', n: '激光僚机', art: 4, say: '一段一段射激光，能打穿', cost: 3 },
  { id: 'w5', n: '爱心僚机', art: 5, say: '隔一阵送一颗心', cost: 3 },
];
// 配件：解锁了就一直装着
export const MODS = [
  { id: 'm0', n: '厚装甲', say: '多一颗心', cost: 1 },
  { id: 'm1', n: '吸风口', say: '零件和箱子自己飞过来', cost: 1 },
  { id: 'm2', n: '大炸弹舱', say: '绝招多带一个', cost: 2 },
  { id: 'm3', n: '开局护盾', say: '一上来就有护盾', cost: 2 },
  { id: 'm4', n: '瞄准镜', say: '打弱点更疼', cost: 3 },
  { id: 'm5', n: '强力引擎', say: '翻倍箱管得更久', cost: 3 },
];
export const ALL = Object.fromEntries([...PLANES, ...GUNS, ...WINGS, ...MODS].map((o) => [o.id, o]));
export const kindOf = (id) => id[0]; // p 飞机、g 主炮、w 僚机、m 配件
export const LVMAX = { p: 10, g: 6, w: 6 };
export const upCost = (id, lv) => ({ p: 6 + lv * 3, g: 6 + lv * 4, w: 5 + lv * 4 }[kindOf(id)]); // 从 lv 级升到下一级要几个零件
export const cellOf = (g) => g.cell ?? Number(g.id.slice(1)); // plane_shot 第几格

export const PLANE = {
  code: 'pl', name: '花园飞行队', room: '机库', start: { p: 'p0', g: 'g0', w: '' }, get: '造', part: '零件在打飞机的时候捡',
  kinds: [{ k: 'p', n: '飞机', list: PLANES, max: 10, up: (l) => upCost('p', l) }, { k: 'g', n: '主炮', list: GUNS, max: 6, up: (l) => upCost('g', l) }, { k: 'w', n: '僚机', list: WINGS, max: 6, up: (l) => upCost('w', l), none: true }, { k: 'm', n: '配件', list: MODS, once: true }],
  more: (o, l) => [`绝招：${o.sk}`, l >= BOT_LV ? `能变形：${o.bot.n}` : `升到 ${BOT_LV} 级会变形：${o.bot.n}`],
  std: (lv) => { const g = GUNS.filter((x) => x.need < lv).pop(); const p = lv < 26 ? 'p0' : 'p5'; const L = { [p]: Math.max(3, Math.min(9, 1 + Math.floor(lv / 6))), [g.id]: Math.min(6, 1 + Math.floor(lv / 9)), w0: Math.min(6, 1 + Math.floor(lv / 10)) }; return { fit: { p, g: g.id, w: lv > 2 ? 'w0' : '' }, own: [p, g.id, ...MODS.filter((_, i) => lv > 6 + i * 7).map((x) => x.id)], L }; },
};
