// 自动生成（scripts/ship-sprites.py）：还没发布、和线上同名的新图，手机开发版去 /sprites/_next/ 拿；空的就是没有
const L = {
  'battle': 'fx_ground_ring fx_mf_bolt fx_mf_crack fx_mf_sweep fx_mf_wave fx_poof fx_slash fx_slash_crit',
  'dig': 'mb_deep.png mb_land.png mb_sky.png',
  'dun': 'boss btn f_jar f_mush face fx_boom fx_dust fx_hit fx_slash fx_slash2 fx_smash fx_spin fx_thrust fx_wave gun i_lava i_twin i_yeti mage poster s_clock s_king s_wing sword swordkey turn w_crab w_fish w_sea z_bell z_gate z_king',
  'evo': 'blade1 blade2 blade3 blade4 blade4a blade4b fam1 fam2 fam3 fam4 fam4a fam4b fire1 fire2 fire3 fire4 fire4a fire4b hd_blade hd_fam hd_fire hd_ice hd_mush hd_nut hd_pea hd_star hd_sun ice1 ice2 ice3 ice4 ice4a ice4b mush1 mush2 mush3 mush4 mush4a mush4b nut1 nut2 nut3 nut4 nut4a nut4b pea1 pea2 pea3 pea4 pea4a pea4b pl_0 pl_1 pl_2 pl_3 poster2 poster_w rig_blade1 rig_blade2 rig_blade3 rig_blade4 rig_blade4a rig_blade4b rig_fam1 rig_fam2 rig_fam3 rig_fam4 rig_fam4a rig_fam4b rig_fire1 rig_fire2 rig_fire3 rig_fire4 rig_fire4a rig_fire4b rig_ice1 rig_ice2 rig_ice3 rig_ice4 rig_ice4a rig_ice4b rig_mush1 rig_mush2 rig_mush3 rig_mush4 rig_mush4a rig_mush4b rig_nut1 rig_nut2 rig_nut3 rig_nut4 rig_nut4a rig_nut4b rig_pea1 rig_pea2 rig_pea3 rig_pea4 rig_pea4a rig_pea4b rig_seed1 rig_star1 rig_star2 rig_star3 rig_star4 rig_star4a rig_star4b rig_sun1 rig_sun2 rig_sun3 rig_sun4 rig_sun4a rig_sun4b seed1 star1 star2 star3 star4 star4a star4b sun1 sun2 sun3 sun4 sun4a sun4b',
  'icons': 'eq_cloth_cloak eq_hat_flower eq_neck_acorn eq_neck_seed eq_ring_flower eq_ring_leaf eq_ring_seed eq_shoe_boots eq_weapon_can eq_weapon_slingshot',
  'medal': 'mg_brg20 mg_brg3s mg_brg5',
  'skins': 'fireworkblade_duo_kumquat_breath fireworkblade_duo_kumquat_idle',
};
export const NEXT = new Set(Object.keys(L).flatMap((d) => L[d].split(' ').map((n) => `${d}/${n}${n.includes('.') ? '' : '.webp'}`)));
