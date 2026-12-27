// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 公共怪物库（2026-12-01）：地下城、爬塔、棋局的小怪和 Boss 统一登记，每日对战 / 夜袭也从这里换样子，收藏页的图鉴也读这里
// 纯数据（不碰页面、不碰存储），store.js 和画面都能用
import { THEMES } from './dgcore.js';
import { mobKeyOf, ART_PENDING, artReady, ownName } from './foes.js';

// 地下城 / 棋局的小怪：key 是图名去掉 mob_（/sprites/dungeon/mob_{key}.webp）
// arch：在每日对战里像哪类怪物 —— walk 普通（normal）、tough 硬壳（cone / bucket）、fast 快跑（pole）、fly 会飞（balloon / bat）
const ARCH = {
  cellar_potato: 'walk', cellar_rat: 'fast', mush_spore: 'walk', mush_bat: 'fly', ice_penguin: 'fast',
  ice_snowman: 'tough', lava_cactus: 'tough', lava_chili: 'fast', castle_knight: 'tough', castle_jester: 'walk',
  // 12-13 新怪
  cellar_pumpkin: 'tough', cellar_worm: 'fast', cellar_scarecrow: 'walk', cellar_crow: 'fly',
  mush_jelly: 'fly', mush_snail: 'tough', mush_toad: 'walk', mush_shaman: 'walk',
  ice_hedgehog: 'walk', ice_snowball: 'fast', ice_sprite: 'fly', ice_walrus: 'tough',
  lava_slime: 'walk', lava_lizard: 'fast', lava_golem: 'tough', lava_moth: 'fly',
  castle_hound: 'fast', castle_mage: 'walk', castle_gargoyle: 'fly', castle_drummer: 'walk',
  meadow_squirrel: 'fast', meadow_stump: 'tough', farm_mole: 'fast', farm_cabbage: 'tough', volcano_ember: 'fly', volcano_turtle: 'tough',
  orchard_worm: 'walk', orchard_hornet: 'fly', beach_crab: 'tough', beach_gull: 'fly', snow_husky: 'fast', snow_yeti: 'tough',
  moon_owl: 'fly', moon_lantern: 'walk',
};
// 12-13：每日对战每张地图的 2 只「地头怪」（只在这张图出）。lane：地上走的走第几条路（会飞的不管路，从天上来）
// 图在 /sprites/dungeon/mob_{key}.webp；没到之前不出场（allmobs 测试时借一张旧图）
export const LOCAL_MOBS = {
  meadow: [['meadow_squirrel', '松鼠怪'], ['meadow_stump', '树桩怪']],
  farm: [['farm_mole', '偷菜鼹鼠'], ['farm_cabbage', '卷心菜头']],
  river: [['volcano_ember', '火苗精'], ['volcano_turtle', '熔岩龟']],
  orchard: [['orchard_worm', '苹果虫'], ['orchard_hornet', '大马蜂']],
  beach: [['beach_crab', '寄居蟹'], ['beach_gull', '抢食海鸥']],
  snow: [['snow_husky', '雪橇狗'], ['snow_yeti', '小雪人怪']],
  mushroom: [['moon_owl', '夜猫头鹰'], ['moon_lantern', '鬼火灯笼']],
};
// 地头怪走哪条路（两条路的图）：海边的寄居蟹走靠海那条、雪原的雪橇狗走冰面那条……（看 maps.js 的路，0 / 1）
export const LOCAL_LANE = { beach_crab: 1, snow_husky: 0, farm_mole: 0, volcano_turtle: 1, meadow_stump: 0, moon_lantern: 1, orchard_worm: 0, farm_cabbage: 1, snow_yeti: 1, meadow_squirrel: 1 };
const TEST_IMG = '/sprites/dungeon/mob_cellar_potato.webp';
const localImg = (key) => (ART_PENDING.has(key) ? `${TEST_IMG}?as=${key}` : `/sprites/dungeon/mob_${key}.webp`);
export const MOBS = Object.fromEntries([
  ...THEMES.flatMap((t) => t.mobs.map(([name, img]) => {
    const key = mobKeyOf(img);
    return [key, { key, name: ownName(name), img, theme: t.key, arch: ARCH[key] || 'walk' }];
  })),
  ...Object.entries(LOCAL_MOBS).flatMap(([map, list]) => list.filter(([key]) => artReady(key)).map(([key, name]) => [key, { key, name, img: localImg(key), map, arch: ARCH[key] || 'walk' }])),
]);
// 5 个地下城 Boss（棋局最后一回合的怪物皇帝就是王城的 Boss）
export const MOB_BOSSES = Object.fromEntries(THEMES.map((t) => [t.key, { key: t.key, name: ownName(t.boss[0]), img: t.boss[1], theme: t.key, themeName: ownName(t.name) }]));

// 每日对战的怪物类型 → 类别
// 冒险里的游泳圈 / 潜水 / 分身也在这里登记（打击感按类别走路，feel.js）
export const ZARCH = { normal: 'walk', cone: 'tough', bucket: 'tough', pole: 'fast', balloon: 'fly', bat: 'fly', duck: 'walk', diver: 'tough', clone: 'fly' };

// 每张对战地图混进哪些地下城怪（按地图的样子挑）；night 是夜袭局（19 点以后），用王城的骑士、小丑和洞穴蝙蝠
// 12-13：每张图多了几只新怪（图到了才出场）；地头怪在 LOCAL_MOBS
const MAP_MOBS0 = {
  meadow: ['cellar_potato', 'cellar_rat', 'castle_jester', 'cellar_scarecrow', 'cellar_crow', 'mush_toad'],
  farm: ['cellar_potato', 'cellar_rat', 'lava_cactus', 'cellar_pumpkin', 'cellar_worm', 'cellar_scarecrow'],
  river: ['mush_spore', 'ice_penguin', 'mush_bat', 'lava_slime', 'lava_lizard', 'lava_golem', 'lava_moth'],
  orchard: ['lava_chili', 'lava_cactus', 'castle_jester', 'cellar_pumpkin', 'cellar_crow', 'mush_snail'],
  beach: ['ice_penguin', 'castle_jester', 'lava_chili', 'mush_jelly', 'ice_walrus', 'lava_slime'],
  snow: ['ice_penguin', 'ice_snowman', 'mush_bat', 'ice_hedgehog', 'ice_snowball', 'ice_sprite', 'ice_walrus'],
  mushroom: ['mush_spore', 'mush_bat', 'cellar_rat', 'mush_jelly', 'mush_snail', 'mush_toad', 'mush_shaman'],
  night: ['castle_knight', 'castle_jester', 'mush_bat', 'castle_hound', 'castle_mage', 'castle_gargoyle', 'castle_drummer'],
};
export const MAP_MOBS = Object.fromEntries(Object.entries(MAP_MOBS0).map(([k, l]) => [k, [...l.filter((m) => MOBS[m]), ...(LOCAL_MOBS[k] || []).map(([m]) => m).filter((m) => MOBS[m])]]));
// 每张地图的 Boss 样子（没写的用原来的捣蛋大王）
// 12-13：蘑菇地图原来写成 'mush'，和 THEMES 的 key（mushroom）对不上，Boss 没有名字和自己的图
export const MAP_BOSS = { farm: 'cellar', mushroom: 'mushroom', snow: 'ice', orchard: 'lava', night: 'castle' };

// 这只怪物长什么样：有一半机会换成这张图的主题怪（同一类，比如快跑的蹦高怪换成偷萝卜鼠）；返回小怪 key 或 null（用原来的样子）
// 12-13：地头怪（LOCAL_LANE 里写了路的）只在自己那条路出；pi 是这只要走的路，np 是这张图有几条路
export function lookFor(map, type, rnd = Math.random, pi = 0, np = 1) {
  const arch = ZARCH[type];
  const pool = (MAP_MOBS[map] || []).filter((k) => MOBS[k]?.arch === arch && (np < 2 || LOCAL_LANE[k] == null || arch === 'fly' || LOCAL_LANE[k] === pi));
  if (!pool.length || rnd() < 0.45) return null;
  return pool[Math.floor(rnd() * pool.length)];
}

// 棋局第 r 回合打的怪物是哪个地下城主题的（chesscore.js 的 zombieWave 同一个算法）
export const chessThemeIdx = (round) => Math.min(THEMES.length - 1, Math.floor((round - 1) / 2));
// 爬塔第 f 层是哪个主题（learn/dgrun.js 同一个算法）
export const towerThemeIdx = (floor) => Math.min(THEMES.length - 1, Math.floor((floor - 1) / 20));

// 怪物词缀和技能：数据在 foes.js（棋局、爬塔的核心也要用，放这里会循环引用）
export * from './foes.js';
