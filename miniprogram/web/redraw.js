// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画成自己角色的图从这里换上（2.34 原创版，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
//   小游戏的图（play/）只有一张，没有 _b
//   新图不盖旧图（线上的旧版还在用旧名字），存成 <原名>_own.webp、<原名>_own_b.webp；
//   切图脚本 python3 scripts/ship-own.py 切好一对就把名字写进下面这一行，全站跟着换；没写进来的照旧用老图
export const OWN_ART = new Set(['battle/zombie_balloon', 'battle/zombie_bat', 'battle/zombie_bucket', 'battle/zombie_cone', 'battle/zombie_normal', 'battle/zombie_pole', 'dungeon/boss_castle', 'dungeon/boss_cellar', 'dungeon/boss_ice', 'dungeon/boss_lava', 'dungeon/boss_mush', 'play/mush', 'play/mush_foe', 'play/mush_hero', 'play/mush_item', 'play/mush_tile', 'play/pac', 'play/pac_foe', 'play/pac_hero', 'play/pac_item', 'zombies/boss_bat', 'zombies/boss_batking', 'zombies/boss_bluemail', 'zombies/boss_chips', 'zombies/boss_clipper', 'zombies/boss_curlhorn', 'zombies/boss_giant', 'zombies/boss_hanba', 'zombies/boss_houqing', 'zombies/boss_jiangchen', 'zombies/boss_king', 'zombies/boss_kraken', 'zombies/boss_mech', 'zombies/boss_nightcap', 'zombies/boss_phone', 'zombies/boss_pillow', 'zombies/boss_snail', 'zombies/boss_stonefist', 'zombies/boss_tv', 'zombies/boss_yinggou', 'zombies/habit_criticized', 'zombies/habit_hw_missed', 'zombies/habit_lie', 'zombies/habit_sneak_game', 'zombies/habit_talk_back', 'zombies/habit_violence', 'zombies/zombie_clone', 'zombies/zombie_diver', 'zombies/zombie_duck']);
// 图的地址（/sprites/plants/pea.webp、plants/pea_b、对战里只写名字的 zombie_cone 都认）→ 有新图就换成新图的地址
export function ownArt(u) {
  if (!OWN_ART.size || typeof u !== 'string') return u;
  const m = /^(.*?)(?:(plants|zombies|battle|play|dungeon)\/)?([a-z0-9_]+?)(_b)?(\.webp)?$/.exec(u); if (!m) return u;
  return OWN_ART.has(`${m[2] || 'battle'}/${m[3]}`) ? `${m[1]}${m[2] ? `${m[2]}/` : ''}${m[3]}_own${m[4] || ''}${m[5] || ''}` : u;
}
// 万象进化的「钻头大王」借的是铁甲大王的老图（12-31 铁甲大王换成了洗衣机，名字对不上）：它自己的新图来以前照旧用老图。五个地下城大王名字一样，跟着换
export const EVO_OLD = new Set(['/sprites/zombies/boss_mech.webp', '/sprites/zombies/boss_mech_b.webp']);
