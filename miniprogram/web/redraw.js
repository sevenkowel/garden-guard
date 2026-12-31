// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画成自己角色的图从这里换上（2.34 原创版，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
//   小游戏的图（play/）只有一张，没有 _b
//   新图不盖旧图（线上的旧版还在用旧名字），存成 <原名>_own.webp、<原名>_own_b.webp；
//   切图脚本 python3 scripts/ship-own.py 切好一对就把名字写进下面这一行，全站跟着换；没写进来的照旧用老图
export const OWN_ART = new Set(['battle/zombie_balloon', 'battle/zombie_bat', 'battle/zombie_bucket', 'battle/zombie_cone', 'battle/zombie_normal', 'battle/zombie_pole', 'play/mush', 'play/mush_foe', 'play/mush_hero', 'play/mush_item', 'play/mush_tile', 'play/pac', 'play/pac_foe', 'play/pac_hero', 'play/pac_item', 'zombies/boss_bluemail', 'zombies/boss_clipper', 'zombies/boss_curlhorn', 'zombies/boss_stonefist', 'zombies/habit_criticized', 'zombies/habit_hw_missed', 'zombies/habit_lie', 'zombies/habit_sneak_game', 'zombies/habit_talk_back', 'zombies/habit_violence', 'zombies/zombie_clone', 'zombies/zombie_diver', 'zombies/zombie_duck']);
// 每日对战的子弹、招式特效（12-31 重画，python3 scripts/ship-fx1231.py 切的，切好一样就写进这里）：<名字>_v2 是最亮的那格，也就是第 1 格；_f0 出现、_f2 炸开、_f3 散掉。
//   只有每日对战用（battle.js 的 sprite / fxAt / fxLive）；别的游戏还用老图，所以老图不盖、不删。FX4_LOOP 是一直在场上的（云、光柱、龙卷风）：第 1、2 格来回换
export const FX4 = new Set('cskin_fire_boom cskin_frost_boom cskin_frost_shot cskin_laser_boom cskin_laser_shot cskin_water_boom fx_alarm_ring fx_aw_rune fx_bamboo_hit fx_blizzard fx_boulder fx_camera_flash fx_candy_hit fx_candy_scatter fx_cannon_boom fx_charm_hearts fx_cherry_hit fx_dirt_mound fx_dust fx_earth_spike fx_elec_pillar fx_fa_tornado fx_fire_tornado fx_firework fx_fruit_apple fx_fruit_lime fx_fruit_orange fx_gold_shatter fx_grape_hit fx_haw_needle fx_hex_mark fx_ice_lance fx_icicle fx_jellyfish fx_lightning_rod fx_ltn_scorch fx_mf_gear fx_mf_lamp fx_mf_note fx_mf_paint fx_mf_pizza fx_mf_rune fx_mf_sauce fx_mf_spray fx_mini_rocket fx_muzzle_flash fx_nut_wings fx_pea_shot fx_peace_apple fx_pineapple_bomb fx_popcorn fx_popcorn_burst fx_psn_cloud fx_rage fx_regen fx_route_arrow fx_sk_breaker fx_sk_charge fx_sk_earthwall fx_sk_seed fx_sk_seed_boom fx_sk_sun_ring fx_sk_whirl_cut fx_slow fx_smoke fx_speed_lines fx_spore_cloud fx_star_bolt fx_stink_cloud fx_sun_beam fx_sun_hit fx_teleport fx_ult_holy_seal fx_ult_meteor fx_ult_vines fx_wheat_dart fx_wisp fx_xp_bubble'.split(' '));
// 只换一张、不分格的（大字横幅）：<名字>_v2
export const FX4_ONE = new Set(['bn_boss', 'bn_shield_break', 'bn_w_tank']);
export const FX4_LOOP = new Set('fx_fa_tornado fx_fire_tornado fx_blizzard fx_elec_pillar fx_sun_beam fx_lightning_rod fx_psn_cloud fx_spore_cloud fx_stink_cloud fx_rage fx_teleport fx_hex_mark fx_mf_lamp fx_mf_rune fx_sk_charge fx_sk_sun_ring fx_ult_holy_seal fx_aw_rune fx_jellyfish fx_mf_note fx_speed_lines fx_wisp'.split(' '));
// 每日对战里没有、只有棋局和地下城在用的：那边（learn/cv-kit.js）也换成四格
export const FX4_DG = new Set(['fx_rage', 'fx_sk_breaker', 'fx_sk_sun_ring', 'fx_sk_whirl_cut']);
// 炸开那格中间是空的（脚本量的，别手改）：arena.js 在中间补一点余光，不然像闪了一下
export const FX4_CORE = new Set('cskin_fire_boom cskin_frost_boom cskin_laser_boom fx_bamboo_hit fx_camera_flash fx_candy_hit fx_cannon_boom fx_cherry_hit fx_firework fx_gold_shatter fx_grape_hit fx_popcorn_burst fx_sk_breaker fx_sk_seed_boom'.split(' '));
// 小游戏的背景、地面、墙（2027-01-01 重画，python3 scripts/ship-scene27.py）：叫 <名字>_v2，画布、加载页要图时在这里换；没下到会自己退回旧图（loading.js 的 oldPic）
const BG27 = /\/play\/(sky_[a-z_]+|track_far\dn?|(hill_far|jump_bg|pipe_bg|dig_bg)\d|(bomb|snake)_ground|jungle_board|(brick|bubble|mush|run|snow)_bg|pac_wall|ground|tower_(door|ladder|sky|stone|bg_[a-z]+))\.webp$/;
// 图的地址（/sprites/plants/pea.webp、plants/pea_b、对战里只写名字的 zombie_cone 都认）→ 有新图就换成新图的地址
export function ownArt(u) {
  if (!OWN_ART.size || typeof u !== 'string') return u; if (BG27.test(u)) return u.replace('.webp', '_v2.webp');
  const m = /^(.*?)(?:(plants|zombies|battle|play)\/)?([a-z0-9_]+?)(_b)?(\.webp)?$/.exec(u); if (!m) return u;
  return OWN_ART.has(`${m[2] || 'battle'}/${m[3]}`) ? `${m[1]}${m[2] ? `${m[2]}/` : ''}${m[3]}_own${m[4] || ''}${m[5] || ''}` : u;
}
