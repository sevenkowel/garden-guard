// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说：人物、东西、装备的总表，和写剧情用的几个小工具。故事、人物、台词、地图都是自己编的
//   一段剧情是一串步骤：'谁:说的话'（没有冒号就是旁白）、{ set } 记一件事、{ get } 拿东西、{ fight, then } 开打、{ ask, opts } 选一个、
//   { pick } / { order } 小机关、{ join } / { leave } 伙伴来去、{ go } 换地方、{ ch } 第几章；也可以是函数 g => 步骤
const P = 'plants/'; const D = 'dungeon/';
export const CAST = {
  我: ['', ''], 宠: ['', ''], 谷雨: ['谷雨', `${P}sakura`], 惊蛰: ['惊蛰', `${P}thunder_bunny`], 老树: ['记事树', 'tale/tree_lost'], 雾: ['雾', 'tale/boss_fog'],
  村长: ['丝瓜村长', `${P}gp_sudoku`], 豆婆婆: ['豆婆婆', `${P}cozy_nut`], 阿木: ['木匠阿木', `${P}gp_box`], 小棉: ['小棉', `${P}sprout`], 磨坊: ['磨坊大叔', `${P}corn`], 掌勺: ['掌勺大娘', `${P}chef`], 蛤蟆: ['报信蛤蟆', 'tale/boss_toad'],
  草帽: ['草帽队长', 'tale/boss_straw'], 风婶: ['风婶', `${P}broom`], 放羊: ['放羊的阿牧', `${P}panda_bamboo`], 雪婆婆: ['雪婆婆', 'tale/boss_snow'], 冰匠: ['冰匠老白', `${D}mob_ice_penguin`], 茶铺: ['茶铺老板', `${P}lotus`],
  灯匠: ['灯匠', `${P}wizard`], 鲶老大: ['鲶老大', 'tale/boss_cat'], 船娘: ['船娘', `${P}gp_bubble2`], 睡帽: ['大睡帽', 'tale/boss_cap'], 皮影: ['演皮影的', `${P}archmage`],
  将军: ['仙人掌将军', 'tale/boss_cact'], 驼队: ['驼队领头', `${P}nut`], 井王: ['井底王', 'tale/boss_well'], 花匠: ['沙地花匠', `${P}love_flower`],
  铁钟: ['敲钟铁人', 'tale/boss_clock'], 云嫂: ['云嫂', `${P}moon_rabbit`], 修表: ['修表匠', `${P}timer_pea`], 学徒: ['小学徒', `${P}scholar_pea`], 大章鱼: ['八只手邮差', 'tale/boss_octo'], 灯塔: ['守灯塔的', `${P}kindbell`], 海鸥: ['海鸥队长', 'tale/boss_gull'],
  小狗: ['小雪狗', `${D}mob_snow_husky`], 鸭子: ['小黄鸭', 'adventure/deco/deco_duck'], 老头: ['下棋老头', `${P}gp_xq`], 说书: ['说书先生', `${P}wisdom_star`], 货郎: ['挑担货郎', `${P}picnic_shroom`], 石像: ['会说话的石头', 'adventure/deco/deco_rock'], 月兔: ['月兔', `${P}moon_rabbit`], 花仙: ['花仙子', `${P}sakura_samurai`], 乌龟: ['老乌龟', `${D}mob_volcano_turtle`], 熊猫: ['竹林侠客', `${P}panda_bamboo`], 信差: ['迷路的邮差', `${P}gp_plane`], 糖人: ['吹糖人的', `${P}candy_pea`], 雪人: ['小雪人', `${D}mob_ice_snowman`], 松鼠: ['松鼠', `${D}mob_meadow_squirrel`], 画师: ['画师', `${P}brush`], 乐师: ['吹喇叭的', `${P}melody_shroom`], 萤火虫: ['萤火虫', 'battle/fx_firefly'],
};
// 装备：who 谁能用，w 兵器 / a 衣服；atk 多打几成，hp 多多少血
export const GEAR = {
  木剑: ['me', 'w', 0, 0, 'ui/st_atk_v2'], 竹叶剑穗: ['me', 'w', 0.08, 0, 'icons/eq_weapon_sword'], 风铃剑穗: ['me', 'w', 0.18, 0, 'icons/eq_weapon_knight'], 惊雷剑穗: ['me', 'w', 0.28, 6, 'icons/ex_weapon_sun_staff'],
  布衣: ['me', 'a', 0, 5, 'icons/eq_cloth_vest'], 蓑衣: ['me', 'a', 0, 9, 'icons/eq_cloth_cloak'], 棉袄: ['me', 'a', 0, 14, 'icons/set_frost_cloth'], 铜扣甲: ['me', 'a', 0, 22, 'icons/eq_pants_armor'],
  油纸伞: ['yu', 'w', 0.12, 3, 'icons/eq_weapon_staff'], 荷叶裙: ['yu', 'a', 0, 9, 'icons/set_clover_neck'], 彩虹伞: ['yu', 'w', 0.24, 6, 'icons/ex_weapon_thunder_rake'], 云朵裙: ['yu', 'a', 0, 18, 'icons/set_frost_cloth'],
  小鼓槌: ['zhe', 'w', 0.12, 0, 'icons/eq_weapon_slingshot'], 雷纹袄: ['zhe', 'a', 0, 14, 'icons/set_nut_cloth'], 响雷槌: ['zhe', 'w', 0.26, 0, 'icons/ex_weapon_frost_hoe'],
};
// 带着就管用的宝贝
export const CHARM = { 顺风鞋: ['走路快一截', 'icons/eq_shoe_sneaker'], 草鞋: ['走路快一点', 'icons/eq_shoe_sandal'], 萤火灯: ['中毒只疼一下', 'adventure/deco/deco_lantern'], 看雾镜: ['藏在雾里的招也看得见', 'icons/skill_star'], 清醒铃: ['谁也迷不住我们', 'icons/eq_neck_clover'], 暖手炉: ['大家血更厚', 'icons/trait_ignite'], 蒲公英: ['去过的地方，吹一口就到', 'icons/eq_neck_seed'], 好人缘: ['换东西少给一样', 'icons/eq_ring_seed'], 红头绳: ['大家多一点血', 'icons/eq_hat_flower'] };
export const THING = { // 其他东西：一句话和图
  小石子: ['扔出去打 14', 'adventure/deco/deco_rock'], 大松果: ['扔出去打 34', 'icons/eq_weapon_shovel'], 月亮镖: ['扔出去打 62', 'adventure/deco/deco_moon'], 流星石: ['扔出去打 110', 'adventure/deco/deco_star'], 樱桃雷: ['炸全部，每只 26', 'plants/cherry'],
  绿草药: ['一个人回血', 'icons/task_grow_plant'], 烤红薯: ['一个人回一点血', 'icons/task_egg'], 大肉包: ['一个人回很多血', 'icons/reward_burger'], 晨露: ['劲头 +4', 'icons/task_water'], 薄荷叶: ['解毒，叫醒迷糊的', 'ui/st_heal'], 百花蜜: ['大家全回满，倒下的站起来', 'ui/st_aura'],
  蘑菇: ['能换东西', 'icons/skill_mushroom'], 松脂: ['能换东西', 'icons/task_help_elder'], 铜扣子: ['能换东西', 'icons/ui_coin_game'],
  磨坊钥匙: ['磨坊大叔找了三天', 'icons/ui_key_study'], 热水壶: ['还烫着呢', 'icons/task_water'], 鱼灯: ['一条会亮的红鲤鱼', 'adventure/deco/deco_lantern'], 水瓢: ['舀得起井底的水', 'icons/task_water_plants'], 大齿轮: ['钟楼上掉下来的', 'icons/ui_gear'], 中齿轮: ['钟楼上掉下来的', 'icons/ui_gear'], 小齿轮: ['钟楼上掉下来的', 'icons/ui_gear'], 给豆婆婆的信: ['信封上有股海味', 'ui/wh_letter'], 给雪婆婆的信: ['凉凉的', 'ui/wh_letter'], 给将军的信: ['里面夹着一粒种子', 'ui/wh_letter'],
};
// 2027-01-01 每样东西自己的图（tale/it_*）；没下到时还用上面写的那张顶着（altOf）
const IT = { 竹叶剑穗: 'tassel_leaf', 风铃剑穗: 'tassel_bell', 惊雷剑穗: 'tassel_bolt', 蓑衣: 'cape', 棉袄: 'cotton', 铜扣甲: 'copper', 油纸伞: 'umbrella', 荷叶裙: 'lotus', 彩虹伞: 'rainbow', 云朵裙: 'cloud', 小鼓槌: 'stick', 雷纹袄: 'jacket', 响雷槌: 'mallet',
  顺风鞋: 'windshoe', 草鞋: 'sandal', 萤火灯: 'firefly', 看雾镜: 'lens', 清醒铃: 'bell', 暖手炉: 'warmer', 蒲公英: 'dandelion', 好人缘: 'friend', 红头绳: 'string', 小石子: 'pebble', 大松果: 'cone', 月亮镖: 'moon', 流星石: 'meteor',
  绿草药: 'herb', 烤红薯: 'potato', 大肉包: 'bun', 晨露: 'dew', 薄荷叶: 'mint', 百花蜜: 'honey', 松脂: 'resin', 铜扣子: 'button', 磨坊钥匙: 'millkey', 热水壶: 'kettle', 鱼灯: 'fishlamp', 水瓢: 'ladle', 大齿轮: 'gear', 中齿轮: 'gear', 小齿轮: 'gear', 给豆婆婆的信: 'letter', 给雪婆婆的信: 'letter', 给将军的信: 'letter' };
const ALT = {}; export const altOf = (s) => ALT[s]; export const iconOf = (k) => { const old = oldIcon(k); if (!IT[k]) return old; const s = `tale/it_${IT[k]}`; ALT[s] = old; return s; };
const oldIcon = (k) => (GEAR[k] ? GEAR[k][4] : CHARM[k] ? CHARM[k][1] : THING[k]?.[1] || 'icons/task_bag'); export const noteOf = (k) => (GEAR[k] ? [GEAR[k][2] ? `打人多 ${Math.round(GEAR[k][2] * 100)}%` : '', GEAR[k][3] ? `血 ${GEAR[k][3] > 0 ? '+' : ''}${GEAR[k][3]}` : ''].filter(Boolean).join('，') || '刻着八片叶子的印子' : (CHARM[k] || THING[k] || [''])[0]);
// ---- 摆东西 ----
const wideOf = (img) => (/^base\/|raid\/sn_|raid\/st_/.test(img) ? 1 : 0);
export const N = (id, who, x, y, act, o) => ({ t: 'npc', id, who, img: CAST[who][1], w: 60, x, y, act, ...o });
export const B = (id, img, x, y, bw, bh, act, o) => ({ t: 'house', id, img, x, y, bw, bh, act, ...o, big: wideOf(img) });
export const C = (x, y, get, o) => ({ t: 'chest', id: `c${x}_${y}`, x, y, get, ...o });
export const X = (id, img, x, y, act, o) => ({ t: 'prop', id, img, w: 52, x, y, act, ...o });
export const F = (x, y, foes, r = 1) => ({ t: 'foe', id: `f${x}_${y}`, x, y, foes, r });
export const E = (id, to, x, y, text, need, no) => ({ t: 'exit', id, to, x, y, text, need, no });
export const G = (id, x, y, need, act, o) => ({ t: 'gate', id, x, y, need, act, ...o });
// 以物换物：[要的东西, 几个, 给什么, 几个]。有好人缘少给一样
export const trade = (who, hi, rows) => (g) => {
  const less = g.has('好人缘') ? 1 : 0; const l = rows.map(([a, n, b, m]) => [a, Math.max(1, n - less), b, m]);
  return [`${who}:${hi}`, { shop: l, who }];
};
export const pickOne = (...l) => l[Math.floor(Math.random() * l.length)];
// 诗石：四句诗打乱了，照顺序点回去（古诗，课本里都有）。藏起来的东西算一处秘密
export const poem = (id, x, y, title, ans, mix, get) => X(id, 'raid/sn_board_v2', x, y, (g) => (g.f[id] ? [`石头上刻着《${title}》，字都亮着。`] : ['一块石头，上面的诗句全乱了。', { order: { title: `《${title}》，按顺序点四句`, pool: mix.map((i) => ans[i]), ans, hint: '不对，从第一句再想想' }, then: [{ set: id }, '诗句一行一行亮了起来！', { get }, { secret: `诗石《${title}》` }] }]));
export const hid = (id, img, x, y, name, say, get, w = 40) => X(id, img, x, y, (g) => (g.f[id] ? ['这儿已经看过了。'] : [...say, { set: id }, { get }, { secret: name }]), { w });
