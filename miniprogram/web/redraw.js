// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画成自己角色的图从这里换上（2.34 原创版，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
//   小游戏的图（play/）只有一张，没有 _b
//   新图不盖旧图（线上的旧版还在用旧名字），存成 <原名>_own.webp、<原名>_own_b.webp；
//   切图脚本 python3 scripts/ship-own.py 切好一对就把名字写进下面这一行，全站跟着换；没写进来的照旧用老图
export const OWN_ART = new Set(['battle/zombie_balloon', 'battle/zombie_bat', 'battle/zombie_bucket', 'battle/zombie_cone', 'battle/zombie_normal', 'battle/zombie_pole', 'play/mush', 'play/mush_foe', 'play/mush_hero', 'play/mush_item', 'play/mush_tile', 'play/pac', 'play/pac_foe', 'play/pac_hero', 'play/pac_item', 'zombies/boss_bluemail', 'zombies/boss_clipper', 'zombies/boss_curlhorn', 'zombies/boss_stonefist', 'zombies/habit_criticized', 'zombies/habit_hw_missed', 'zombies/habit_lie', 'zombies/habit_sneak_game', 'zombies/habit_talk_back', 'zombies/habit_violence', 'zombies/zombie_clone', 'zombies/zombie_diver', 'zombies/zombie_duck']);
// 小游戏的背景、地面、墙（2027-01-01 重画，python3 scripts/ship-scene27.py）：叫 <名字>_v2，画布、加载页要图时在这里换；没下到会自己退回旧图（loading.js 的 oldPic）
const BG27 = /\/play\/(sky_[a-z_]+|track_far\dn?|(hill_far|jump_bg|pipe_bg|dig_bg)\d|(bomb|snake)_ground|jungle_board|(brick|bubble|mush|run|snow)_bg|pac_wall|ground|tower_(door|ladder|sky|stone|bg_[a-z]+))\.webp$/;
// 图的地址（/sprites/plants/pea.webp、plants/pea_b、对战里只写名字的 zombie_cone 都认）→ 有新图就换成新图的地址
export function ownArt(u) {
  if (!OWN_ART.size || typeof u !== 'string') return u; if (BG27.test(u)) return u.replace('.webp', '_v2.webp');
  const m = /^(.*?)(?:(plants|zombies|battle|play)\/)?([a-z0-9_]+?)(_b)?(\.webp)?$/.exec(u); if (!m) return u;
  return OWN_ART.has(`${m[2] || 'battle'}/${m[3]}`) ? `${m[1]}${m[2] ? `${m[2]}/` : ''}${m[3]}_own${m[4] || ''}${m[5] || ''}` : u;
}
