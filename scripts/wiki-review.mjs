// 素材库的评审结论（scripts/wiki.mjs 读）。st：redo 要重画 / fix 改代码或调一下 / maybe 可画可不画 / dead 没人用 / 没写到的都是「可以用」
// 一条是 [路径正则（public/sprites/ 后面那段）, st, 第几批, 为什么]，从上往下先中先算。改完跑一遍 node scripts/wiki.mjs
export const RULES = [
  [/^icons\/badge_(?!(streak3|first_plant|boss1|boss_big|upgrade5|gift_brothers)\.)/, 'dead', 0, '旧勋章小图标，已经换成 medal 整图'],
  [/^awaken\/(?!ult_).*(?<!_[ab])\.webp$/, 'dead', 0, '旧觉醒图，已经换成 _a、_b 两张；代码里只剩备用'],
  [/^battle\/bg_(beach|mushroom|orchard|river|snow)\./, 'dead', 0, '第 1 版对战地图，现在用 bg3_*'],
  [/^battle\/bg2_(?!snow|meadow)/, 'dead', 0, '第 2 版对战地图，现在用 bg3_*'],
  [/^battle\/bg3_(farm|volcano|mushroom|\w+_side)\./, 'dead', 0, '2026-12-31 重画了，现在用 bg4_*'],
  // 旧系列皮肤的小人（isCharSkin）由 wiki.mjs 标成没人用

  // 12-26 逐张看过：真要画的 18 张在任务单 54（另外还有 3 张青青世界地图底图）；没写进来的都不画
  [/^battle\/fx_(poof|slash|slash_crit|ground_ring|mf_crack|mf_sweep|mf_bolt|mf_wave)\./, 'redo', 2, '只有一张静止的图，画成 4 格会动的（任务单 54）'],
  [/^icons\/eq_(cloth_cloak|hat_flower|neck_seed|neck_acorn|ring_leaf|ring_seed|ring_flower|shoe_boots|weapon_can|weapon_slingshot)\./, 'redo', 5, '太平，或者空的地方没抠干净（任务单 54）'],
];
// 单独一条动效的评语：atk_<植物> / ult_<植物> / 别的动效 id → [st, 第几批, 为什么]
export const CLIPS = { crown: ['fix', 0, '全场植物戴上王冠一起猛打，场上植物少的时候几乎看不出放了大招，可以补一个打在怪身上的效果'] };
// 各批的名字，待重画页按这个分组
export const BATCH = { 2: '还在用的旧特效', 5: '装备图标' };
// 各批要 codex 出几张新图（和旧图张数不一定一样：一张新图里可以有好几格）
export const PLAN = {};
