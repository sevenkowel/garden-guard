// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { location } from '../dom/globals.js';
// 每日对战的 7 张地图：一周每天一张（按本地日期的星期几选），周六、周日是双路（两个出兵口）
// 路线 paths、坑 slots、开局开的坑 openFirst 在分包 learn/map-geo.js（12-19 挪过去省主包）；aspect：底图宽 / 高（不写 3:4）
// mod：这张图的小特色（battle.js 里生效）；intro：对战页点星期几时看到的一句介绍
// 难度微调（模拟跑出来的）：walk 怪物走完全程的时间倍数（越大越慢）；count 每波怪物数的倍数（不写：单路 1、双路 DUAL.count）；hp 怪物血量倍数
//   第 2 版（12-11）每张图自动打 10～20 局对过：强卡组 3 星五成上下、弱卡组胜率三四成，和第 1 版差不多；小河、蘑菇林路好守，血量调高，雪原调低
//   12-12 周三换成火山岩地，模拟 20 局：强卡组胜 17、3 星 11，弱卡组 15 局胜 5，和周一一样，血量 1.35
// ground / road / decor：底图还没出 / 没加载好时，程序自己画的草地颜色、土路颜色和装饰

const WALK3 = 1.6; // 第 3 版路长 1.6 倍，模拟和第 2 版难度相当
export const MAP_ORDER = ['mushroom', 'meadow', 'farm', 'river', 'orchard', 'beach', 'snow']; // 下标 = getDay()：周日 0、周一 1 …

export const BATTLE_MAPS = {
  // 周一：林间小道。12-19 第 3 版：9:16 竖版图、路来回 7 趟、18 个坑（scripts/trace_battle_maps3.py 描的）
  meadow: {
    name: '林间小道', icon: '🌳', day: '周一', bg: 'bg3_meadow', side: 'bg4_meadow_side', aspect: 0.5625, scale: 0.55, walk: WALK3,
    intro: '左右来回拐七趟的林间小路，最适合练手',
    mod: { icon: '☀️', name: '阳光小路', desc: '阳光冲击冷却快 20%', skillCd: 0.8 },
    ground: ['#7cc15a', '#5fa846'], road: ['#a2774a', '#d9b27c'], decor: 'forest',
  },
  // 周二：第 3 版（12-19）田埂往里绕一圈半，家在菜园正中间
  farm: {
    name: '菜园田埂', icon: '🥕', day: '周二', bg: 'bg4_farm', aspect: 0.5625, scale: 0.55, walk: 1.62, hp: 1.25,
    intro: '田埂往里绕一圈半，家在菜园正中间',
    mod: { icon: '🥕', name: '菜园丰收', desc: '打倒怪物的经验多 15%', xp: 1.15 },
    ground: ['#86c25c', '#6aad48'], road: ['#9a6a3c', '#c8955c'], decor: 'farm',
  },
  // 周三：第 3 版（12-19）石板路在火山岩上打两个圈，每个圈都从自己身上穿过
  river: {
    name: '火山岩地', icon: '🌋', day: '周三', bg: 'bg4_volcano', aspect: 0.5625, scale: 0.55, walk: 1.84, hp: 1.35,
    intro: '石板路在火山岩上打两个圈，每个圈都从自己身上穿过',
    mod: { icon: '🔥', name: '火山热浪', desc: '火元素植物烧伤的伤害 +50%', fireDot: 1.5 },
    ground: ['#a8563e', '#8e4532'], road: ['#b9b0a4', '#ddd5ca'], decor: 'volcano',
  },
  // 周四：第 3 版（12-19）小路左右来回，每趟都拱个弯绕过一棵小果树
  orchard: {
    name: '秋日果园', icon: '🍎', day: '周四', bg: 'bg3_orchard', side: 'bg4_orchard_side', aspect: 0.5625, scale: 0.55, walk: 1.75, hp: 1.15,
    intro: '小路左右来回，每趟都拱个弯绕过一棵小果树',
    mod: { icon: '🍎', name: '果园补给', desc: '打倒 Boss 回 1 颗心', bossHeal: 1 },
    ground: ['#a5b84e', '#8aa040'], road: ['#9a6a3c', '#d6a868'], decor: 'orchard',
  },
  // 周五：第 3 版（12-19）小路斜着来回，像一道道海浪往岸上涌
  beach: {
    name: '海边沙滩', icon: '🏖️', day: '周五', bg: 'bg3_beach', side: 'bg4_beach_side', aspect: 0.5625, scale: 0.55, walk: 1.3, hp: 1.15,
    intro: '小路斜着来回，像一道道海浪往岸上涌',
    mod: { icon: '🌬️', name: '海风', desc: '所有植物射程 +10%', range: 1.1 },
    ground: ['#f2dc9b', '#e6c97c'], road: ['#b98a52', '#e9cf95'], decor: 'beach',
  },
  // 周六：第 3 版（12-19）左右两个出兵口，各自弯弯折折下来，到家门口才汇合
  snow: {
    name: '雪原', icon: '❄️', day: '周六', bg: 'bg3_snow', side: 'bg4_snow_side', aspect: 0.5625, scale: 0.55, walk: 1.55, dual: true, hp: 1.25,
    intro: '左右两个出兵口，各自弯弯折折下来，到家门口才汇合',
    mod: { icon: '❄️', name: '雪地难走', desc: '怪物走路慢 10%', zSpeed: 0.9 },
    ground: ['#eef6fb', '#d6e7f2'], road: ['#9fb6c8', '#c9d9e6'], decor: 'snow',
  },
  // 周日：第 3 版（12-19）两条石板路像辫子一样来回交叉，交叉口的坑两边都能打
  mushroom: {
    name: '月光蘑菇林', icon: '🍄', day: '周日', bg: 'bg3_mushroom', side: 'bg4_mushroom_side', aspect: 0.5625, scale: 0.55, walk: 1.5, dual: true, hp: 1.85,
    intro: '两条石板路像辫子一样来回交叉，交叉口的坑两边都能打',
    mod: { icon: '🍄', name: '月光蘑菇', desc: '打倒怪物的经验多 10%', xp: 1.1 },
    ground: ['#5d7f6e', '#46685a'], road: ['#5e4a6e', '#9a84a8'], decor: 'mushroom',
  },
};

// 双路图：每波多 25% 的怪物，交替走两条路；守住的阳光 ×1.3
export const DUAL = { count: 1.25, reward: 1.3 };

// 今天（或者某一天）是哪张图；测试模式可以在网址里加 ?map=snow 指定
export function mapKeyFor(date = new Date()) {
  const q = typeof location !== 'undefined' && /[?&]nosync/.test(location.search) && (location.search.match(/[?&]map=(\w+)/) || [])[1];
  if (q && BATTLE_MAPS[q]) return q;
  return MAP_ORDER[date.getDay()];
}
export const mapOf = (key) => BATTLE_MAPS[key] || BATTLE_MAPS.meadow;
