// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 重画成自己角色的图从这里换上（2.34 原创版，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
//   小游戏的图（play/）只有一张，没有 _b
//   新图不盖旧图（线上的旧版还在用旧名字），存成 <原名>_own.webp、<原名>_own_b.webp；
//   切图脚本 python3 scripts/ship-own.py 切好一对就把名字写进下面这一行，全站跟着换；没写进来的照旧用老图
export const OWN_ART = new Set(['plants/pea', 'plants/triple_pea', 'plants/ice_pea', 'battle/fx_pea_shot', 'battle/zombie_balloon', 'battle/zombie_bat', 'battle/zombie_bucket', 'battle/zombie_cone', 'battle/zombie_normal', 'battle/zombie_pole', 'dungeon/boss_castle', 'dungeon/boss_cellar', 'dungeon/boss_ice', 'dungeon/boss_lava', 'dungeon/boss_mush', 'dungeon/mob_castle_drummer', 'dungeon/mob_castle_jester', 'dungeon/mob_castle_knight', 'dungeon/mob_castle_mage', 'dungeon/mob_cellar_scarecrow', 'dungeon/mob_farm_cabbage', 'dungeon/mob_lava_chili', 'dungeon/mob_moon_lantern', 'dungeon/mob_mush_shaman', 'plants/bamboo_pea', 'plants/candy_pea', 'plants/clay_nut', 'plants/comet', 'plants/company', 'plants/crown', 'plants/dandelion', 'plants/double_pea', 'plants/duo_lotus_root', 'plants/duo_pepper', 'plants/fire_pea', 'plants/growth_flower', 'plants/iron_pea', 'plants/polite_pea', 'plants/scholar_pea', 'plants/solar_pea', 'plants/tall_nut', 'plants/timer_pea', 'plants/trampoline', 'play/mush', 'play/mush_foe', 'play/mush_hero', 'play/mush_item', 'play/mush_tile', 'play/pac', 'play/pac_foe', 'play/pac_hero', 'play/pac_item', 'zombies/boss_bat', 'zombies/boss_batking', 'zombies/boss_bluemail', 'zombies/boss_chips', 'zombies/boss_clipper', 'zombies/boss_curlhorn', 'zombies/boss_giant', 'zombies/boss_hanba', 'zombies/boss_houqing', 'zombies/boss_jiangchen', 'zombies/boss_king', 'zombies/boss_kraken', 'zombies/boss_mech', 'zombies/boss_nightcap', 'zombies/boss_phone', 'zombies/boss_pillow', 'zombies/boss_snail', 'zombies/boss_stonefist', 'zombies/boss_tv', 'zombies/boss_yinggou', 'zombies/habit_criticized', 'zombies/habit_hw_missed', 'zombies/habit_lie', 'zombies/habit_sneak_game', 'zombies/habit_talk_back', 'zombies/habit_violence', 'zombies/zombie_clone', 'zombies/zombie_diver', 'zombies/zombie_duck']);
// 圆管嘴去掉了的皮肤（弹弓小豆穿的、他亲戚穿的）：skins/<名字>_own_idle|breath|p0…p5
export const OWN_SKIN = new Set(['bamboo_hat_polite_pea', 'candymagic_candy_pea', 'dasheng_fire_pea', 'glacierbeast_ice_pea', 'ninja_timer_pea', 're_astronaut_pea', 're_bamboo_hat_pea', 're_bowtie_pea', 're_cape_pea', 're_dino_pea', 're_flower_crown_pea', 're_gold_pea', 're_headphones_pea', 're_ice_pea', 're_mini_crown_pea', 're_ninja_pea', 're_pirate_pea', 're_rainbow_pea', 're_santa_pea', 're_shades_pea', 're_shadow_pea', 're_swordsman_pea', 'sparkherald_polite_pea', 'starship_pea', 'timekeeper_timer_pea', 'twincowboy_double_pea', 'windshot_triple_pea']);
// 每日对战的子弹、招式特效（12-31 重画，python3 scripts/ship-fx1231.py 切的，切好一样就写进这里）：<名字>_v2 是最亮的那格，也就是第 1 格；_f0 出现、_f2 炸开、_f3 散掉。
//   每日对战走 battle.js 的 sprite / fxAt / fxLive；别的游戏（棋局、花园行动、地下城、小游戏）代码里照旧写老名字，由下面的 ownArt 换成最亮那格、fx4At 按进度换格（2027-01-01）。老图不盖、不删。FX4_LOOP 是一直在场上的（云、光柱、龙卷风）：第 1、2 格来回换
export const FX4 = new Set('cskin_bomber_bomb cskin_fire_boom cskin_fire_shot cskin_frost_boom cskin_frost_shot cskin_laser_boom cskin_laser_shot cskin_water_boom cskin_water_shot fx_alarm_ring fx_aw_rune fx_bamboo_hit fx_banana fx_blizzard fx_boulder fx_camera_flash fx_candy_hit fx_candy_scatter fx_cannon_boom fx_charm_hearts fx_cherry_hit fx_dirt_mound fx_duo_kumquat fx_duo_seed fx_duo_sugar fx_dust fx_earth_spike fx_elec_pillar fx_fa_tornado fx_fire_tornado fx_firework fx_frost fx_fruit_apple fx_fruit_lime fx_fruit_orange fx_gl_charge fx_gl_nova fx_gl_vortex fx_gold_shatter fx_grape_hit fx_haw_needle fx_hex_mark fx_ice_lance fx_icicle fx_jellyfish fx_lightning_rod fx_ltn_impact fx_ltn_scorch fx_mf_gear fx_mf_lamp fx_mf_note fx_mf_paint fx_mf_pizza fx_mf_rune fx_mf_sauce fx_mf_spray fx_mini_rocket fx_muzzle_flash fx_nut_wings fx_pea_shot fx_peace_apple fx_pineapple_bomb fx_popcorn fx_popcorn_burst fx_psn_cloud fx_rage fx_regen fx_route_arrow fx_sk_breaker fx_sk_charge fx_sk_earthwall fx_sk_seed fx_sk_seed_boom fx_sk_sun_ring fx_sk_whirl_cut fx_slow fx_smoke fx_speed_lines fx_spore_cloud fx_star_bolt fx_stink_cloud fx_sun_beam fx_sun_hit fx_teleport fx_ult_holy_seal fx_ult_meteor fx_ult_vines fx_wheat_dart fx_wisp fx_xp_bubble'.split(' '));
// 只换一张、不分格的（大字横幅）：<名字>_v2
export const FX4_ONE = new Set(['bn_boss', 'bn_shield_break', 'bn_w_tank', 'focus_ring', 'fx_aura_crit', 'fx_aura_frost', 'fx_aura_goo', 'fx_aura_heart', 'fx_aura_power', 'fx_aura_reach', 'fx_aura_ring_frost', 'fx_aura_ring_guard', 'fx_aura_ring_haste', 'fx_aura_ring_heal', 'fx_aura_ring_veil', 'fx_aura_sun', 'fx_aura_zap', 'fx_gl_arrow', 'fx_gl_tracer', 'fx_ltn_arc1', 'fx_ltn_arc2', 'fx_ltn_arc3', 'fx_ltn_beam', 'slot_empty', 'ui_xp_orb', 'wall_vine_full']);
// 2027-01-01 豌豆的子弹重新设计：代码里照旧写 fx_pea_shot，图是 fx_bean_*（python3 scripts/ship-pea.py shot）；打中放 fx_beanhit（六格）
export const fxFile = (n) => n.replace(/^fx_pea_shot(?=$|_f\d$)/, 'fx_bean');
export const FX4_LOOP = new Set('fx_fa_tornado fx_fire_tornado fx_blizzard fx_elec_pillar fx_sun_beam fx_lightning_rod fx_psn_cloud fx_spore_cloud fx_stink_cloud fx_rage fx_teleport fx_hex_mark fx_mf_lamp fx_mf_rune fx_sk_charge fx_sk_sun_ring fx_ult_holy_seal fx_aw_rune fx_jellyfish fx_mf_note fx_speed_lines fx_wisp'.split(' '));
// 炸开那格中间是空的（脚本量的，别手改）：arena.js 在中间补一点余光，不然像闪了一下
export const FX4_CORE = new Set('cskin_fire_boom cskin_frost_boom cskin_laser_boom fx_bamboo_hit fx_camera_flash fx_candy_hit fx_cannon_boom fx_cherry_hit fx_firework fx_gold_shatter fx_grape_hit fx_popcorn_burst fx_sk_breaker fx_sk_seed_boom'.split(' '));
// 小游戏的背景、地面、墙（2027-01-01 重画，python3 scripts/ship-scene27.py）：叫 <名字>_v2，画布、加载页要图时在这里换；没下到会自己退回旧图（loading.js 的 oldPic）
const BG27 = /\/play\/(sky_[a-z_]+|track_far\dn?|(hill_far|jump_bg|pipe_bg|dig_bg)\d|(bomb|snake)_ground|jungle_board|(brick|bubble|mush|run|snow)_bg|pac_wall|ground|tower_(door|ladder|sky|stone|bg_[a-z]+))\.webp$/;
// 小游戏的海报换成新主角、新豌豆的：存在 gd/poster_<游戏>（花园飞行队换过两次，是 plane_v2）
const POSTER = { tank: '', run: '', tower: '', snow: '', moto: '', plane: '_v2', bubble: '', duo: '', xq: '' };
export const playPoster = (g) => (g in POSTER ? `gd/poster_${g}${POSTER[g]}` : `play/${g}`);
// 冒险困难、噩梦的 30 种怪、10 个大王（2027-01-01 重画，python3 scripts/ship-hall.py mobs）：新图在 hall1/，画布、身高、脚底和旧图一样；小游戏里写的还是旧名字，在这里一起换
const MON27 = /\/zombies\/((?:mon|boss)_[a-z_]+_[ab]\.webp)$/;
// 图的地址（/sprites/plants/pea.webp、plants/pea_b、对战里只写名字的 zombie_cone 都认）→ 有新图就换成新图的地址
const FX27 = /\/battle\/([a-z0-9_]+)\.webp$/;
// 四格特效的一格：给老图的地址和进度 0～1，没重画的返回 null。ok(地址) 看下好没有，没下好先用最亮那张（ownArt 会把老地址换过去）
export function fx4At(u, t, ok = () => true) {
  const m = FX27.exec(u); if (!m || !FX4.has(m[1])) return null; const l = fx4Urls(u); const all = l.map((q) => ok(q)); const i = t < 0.14 ? 0 : t < 0.42 ? 1 : t < 0.72 ? 2 : 3; return all[i] ? l[i] : u;
}
export const fx4Urls = (u) => { const m = FX27.exec(u); return m && FX4.has(m[1]) ? ['_f0', '_v2', '_f2', '_f3'].map((q) => u.replace('.webp', `${q}.webp`)) : []; };
// 又重画过一遍的：_own 那张已经传上服务器、手机存过，新的叫 _own2
export const OWN2 = new Set(['plants/clay_nut', 'plants/comet']);
export function ownArt(u) {
  if (!OWN_ART.size || typeof u !== 'string') return u; const fx = FX27.exec(u)?.[1]; if (fx && (FX4.has(fx) || FX4_ONE.has(fx))) return u.replace('.webp', '_v2.webp'); if (BG27.test(u)) return u.replace('.webp', '_v2.webp'); if (MON27.test(u) && !/_own_b\.|boss_[a-z]+_b\./.test(u)) return u.replace(MON27, '/hall1/$1');
  const m = /^(.*?)(?:(plants|zombies|battle|play|dungeon)\/)?([a-z0-9_]+?)(_b)?(\.webp)?$/.exec(u); if (!m) return u;
  const q = `${m[2] || 'battle'}/${m[3]}`; return OWN2.has(q) || OWN_ART.has(q) ? `${m[1]}${m[2] ? `${m[2]}/` : ''}${m[3]}_own${OWN2.has(q) ? '2' : ''}${m[4] || ''}${m[5] || ''}` : u;
}
