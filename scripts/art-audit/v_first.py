# 前三组：每日对战、首页花园、木剑传说
def fill(g,many,R,W,K):
    two='只有「平时、出招」两张图：走路、挨打、倒下全靠整张图平移、倾斜、压扁凑'
    g('A1',K,'12-27 自己设计的杂物变怪，造型统一、脸清楚、缩小也认得出',{
        'zombies/habit_sneak_game':(W,'出招那张人比平时小一圈，换图时会缩一下，要按同一个大小重新切'),
        'zombies/zombie_diver':(W,'出招那张人变小、位置往下掉，换图会跳，要对齐脚底和大小'),
        'battle/zombie_pole':(W,'撑杆出招那张身子缩小了，杆子占满整格，两张大小要对齐')},act=two+'。补走路 4 格、挨打 1 格、倒下 2 格')
    old='还是绿皮兽人、僵尸的老样子，偏大人、偏暗，和新的「杂物变怪」小怪站一起不是一家的'
    g('A2',R,old,{
        **many(K,'12-27 新设计的物件怪，造型好认、和小怪是一套','boss_bluemail boss_clipper boss_curlhorn boss_stonefist'),
        **many(R,'紫翅膀的吸血鬼、蝙蝠，和紫翼大王三个长得差不多，缩小后分不清','boss_bat boss_batking'),
        'zombies/boss_giant':(R,'光脚的绿皮兽人扛树根，只是头上长了草，看不出是草坪；脸凶、颜色闷'),
        'zombies/boss_mech':(R,'绿皮兽人塞在机甲里，脸只有一点点大，看不见表情；零件多又碎，和小怪不是一套'),
        'zombies/boss_phone':(R,'点子好，但还是绿皮兽人举着手机，手机才该是主角；衣服破烂、偏暗'),
        'zombies/boss_kraken':(R,'绿皮人身加章鱼脚，身子细、花纹碎，缩小后脸看不清；出招那张人缩小一截'),
        'zombies/boss_hanba':(R,'红皮牛角魔，像别的游戏里的恶魔，看不出和坏习惯、花园有什么关系'),
        'zombies/boss_houqing':(R,'跳跳僵尸，青脸长指甲，偏吓人，和现在「杂物变怪」的方向不合'),
        'zombies/boss_jiangchen':(R,'大胡子持长刀的武将，像历史人物，不是怪；和别的 Boss 不是一套'),
        'zombies/boss_yinggou':(R,'紫翅膀的吸血鬼，和暗夜大王、蝙蝠王三个长得差不多，缩小后分不清'),
        'zombies/boss_snail':(R,'蜗牛比别的好认，但长着兽人的手和绿皮脸，黏糊糊的，和小怪不是一套')},
        act=two+'。Boss 占半个屏幕，缺得最明显：补走路、蓄力、砸下去、收回、挨打、发怒、倒下')
    g('A3',K,'12-25/26 重画过的一套，脸清楚、描边粗细一致、缩到 52 像素还认得出',{
        'plants/company':(R,'两个光身子的粉娃娃抱在一起，像没穿衣服的婴儿，看不出是花生'),
        'plants/clay_nut':(R,'像一个橙色红薯，和土豆、红薯撞；出招那张突然长出一只巨手，比例怪'),
        'plants/comet':(R,'像蓝色地球拿两把枪，看不出是植物，也看不出是彗星'),
        'plants/duo_lotus_root':(R,'光膀子的肌肉人，看不出莲藕，和旁边圆滚滚的植物不是一套'),
        'plants/crown':(R,'两张几乎一样，出招时看不出在出招'),
        'plants/duo_pepper':(W,'花椒粒太碎，缩到手机大小脸看不清，脸要放大'),
        'plants/dandelion':(W,'整株太淡，放在浅色地面上看不见，绒毛要加深一点描边'),
        'plants/growth_flower':(W,'同一格里比别的瘦一圈，要放大到一样高'),
        'plants/tall_nut':(W,'同一格里比别的瘦一圈，要放大到一样高'),
        'plants/trampoline':(W,'出招那张弹起来的幅度太小，看不出弹了一下')},
        act='只有「平时、出招」两张。植物站着不走，两张勉强够，但蓄力和收回是把整张图弯一下凑的；常带的二十来株值得补蓄力、收回两张')
    g('A4',K,'觉醒后的新样子华丽、清楚，和平时那株对得上',{
        'awaken/cherry':(R,'两个大红鼻子挤在正中间，看着不雅；出招那张身子变形，像蜗牛'),
        'awaken/thunder_phoenix':(R,'出招那张变成圆头的胖鸟，像鱼，和平时那只凤凰不是同一只'),
        'awaken/duo_lychee':(R,'是一张卷发人脸，看不出荔枝'),
        'awaken/moon_flower':(W,'闭着眼、脸只占一小块，手机上看不到表情，脸要放大'),
        'awaken/star_dragon':(W,'觉醒前是深蓝，觉醒后变绿，看不出是同一条，颜色要调回蓝色'),
        'awaken/candy_castle':(W,'出招那张只是整座歪一下，要有门打开、开炮的样子'),
        'awaken/happy_home':(W,'出招那张只是整座歪一下，要有窗子亮、门打开的样子'),
        'awaken/shroom_castle':(W,'出招那张只是整座歪一下，要有喷孢子的样子'),
        'awaken/grape_gatling':(W,'葡萄和枪管挤成一团，缩小后分不清前后，颗粒要减少')},act='两张：平时、出招，中间靠整张图弯一下')
    g('A5',K,'大招图画得好、形状各不相同',{
        'awaken/ult_corn_s':(R,'只有 156×200，火焰上边被直直切断，四周一圈灰边'),
        'awaken/ult_duo_snow_pear':(W,'冰块四周抠图留下灰蓝脏边，浅色地面上很明显，要重新抠'),
        },act='每招一张静图，靠平移、放大、转圈撑一秒多；先给最常用的 20 株补成 4 格')
    g('A6',K,'路清楚、坑位好认、上下颜色协调',{
        **many(R,'两边的风景是程序把几样小东西一排排复制出来的，正中还有一道拼缝，平板上一眼看出是贴的','bg3_beach_side bg3_farm_side bg3_meadow_side bg3_mushroom_side bg3_orchard_side bg3_snow_side bg3_volcano_side'),
        'battle/bg3_farm':(R,'中间一大片空草地，几乎没有农场的东西，比旁边几张空'),
        'battle/bg3_volcano':(R,'大片平涂的棕红色，像没画完，岩浆只在边上'),
        **many(W,'第 1 版的画，路特别宽、东西特别大；现在只当图鉴的底图，换成 bg3 那一套就行，不用单画','bg_day bg_farm bg_night')})
    g('A7',K,'大字清楚、每条有自己的颜色和小图案',{
        'battle/bn_shield_break':(W,'右边碎冰圈太淡，和字挤在一起，圈要加深、离远一点'),
        'battle/bn_w_tank':(W,'灰字在深色地面上不清楚，要加一圈浅边'),
        'battle/bn_boss':(W,'深紫色字在夜里和蘑菇林那张地图上看不清，要加一圈浅边')})
    glue='12-12 的单张旧图：四周一圈黄光像贴纸，不会动，和现在四格的打击特效放一起很假'
    one='12-13 的单张旧图，整招只有一格，只能放大、淡掉，没有起手和散开'
    g('A8',K,'12-25/26 的四格特效：起手、炸开、散掉都有，边缘干净',{
        **many(R,glue,'fx_mf_gear fx_mf_lamp fx_mf_note fx_mf_paint fx_mf_pizza fx_mf_rune fx_mf_sauce fx_mf_spray'),
        **many(R,one,'fx_sk_breaker fx_sk_charge fx_sk_earthwall fx_sk_seed_boom fx_sk_sun_ring fx_sk_whirl_cut'),
        'battle/fx_sk_seed':(R,'160 像素，单张，像樱桃炸弹，看不出是种子'),
        'battle/fx_star_bolt':(R,'11-18 最早的图：星星背后伸出一根黑棍子，尾巴被切断，地下城、对战、突击队都还在用'),
        **many(W,'只是一团模糊的色光，13 种轮廓差不多，缩小后只剩颜色不同；底下加各自的小图案','fx_aura_crit fx_aura_frost fx_aura_goo fx_aura_heart fx_aura_power fx_aura_reach fx_aura_ring_frost fx_aura_ring_guard fx_aura_ring_haste fx_aura_ring_heal fx_aura_ring_veil fx_aura_sun fx_aura_zap')})
    low='只有 64～128 像素，放到手机上糊，边缘有锯齿'
    real='偏写实、没有深色描边，和旁边粗描边的特效不是一套'
    sing='单张不会动，只能放大、转圈、淡掉；要补成起手、最大、散开几格'
    g('A9',K,'形状一眼看懂、描边和植物一致',{
        'battle/cskin_frost_shot':(R,'冰球抠图抠破了，中间一个大洞，外圈剩几段黑线'),
        'battle/cskin_laser_shot':(R,'只是一条细光线，没有头尾，飞出去看不出是炮弹'),
        'battle/fx_jellyfish':(R,'水母头顶抠破一块、嘴旁边也是空的，能看到后面的地面'),
        'battle/fx_icicle':(R,'冰锥上半截抠出好几道直的裂口，边缘毛'),
        'battle/fx_wisp':(R,'鬼火两只眼睛被抠成透明的洞，透出后面的地面'),
        'battle/fx_alarm_ring':(R,'线太细、闹钟太小，手机上只剩一圈灰线'),
        **many(R,low,'fx_candy_scatter fx_charm_hearts fx_dirt_mound fx_fruit_apple fx_fruit_lime fx_fruit_orange fx_nut_wings fx_mini_rocket fx_peace_apple fx_pineapple_bomb fx_popcorn fx_xp_bubble fx_route_arrow'),
        **many(R,real,'fx_boulder fx_blizzard fx_earth_spike fx_ltn_scorch fx_dirt_mound fx_haw_needle fx_ice_lance fx_wheat_dart fx_elec_pillar fx_lightning_rod'),
        **many(R,sing,'fx_fire_tornado fx_fa_tornado fx_firework fx_rage fx_teleport fx_hex_mark fx_smoke fx_spore_cloud fx_stink_cloud fx_psn_cloud fx_sun_hit fx_sun_beam fx_muzzle_flash fx_cannon_boom fx_cherry_hit fx_grape_hit fx_bamboo_hit fx_candy_hit fx_popcorn_burst fx_gold_shatter fx_slow fx_dust fx_speed_lines fx_ult_meteor fx_ult_vines fx_camera_flash fx_regen cskin_fire_boom cskin_frost_boom cskin_laser_boom cskin_water_boom'),
        'battle/fx_pea_shot':(R,'全游戏最常见的一颗豆子还是 11-18 的图：尾巴像一坨橙色泥，描边比别的粗一倍'),
        'battle/fx_aw_rune':(R,'六芒星法阵圆片，主人说过觉醒不放法阵；现在当备用图，换成叶子花纹的'),
        'battle/fx_ult_holy_seal':(R,'淡黄色法阵，亮的地面上看不见，也和「不放法阵」冲突'),
        **many(W,'拖着黑底发亮的图，叠在白雪、沙滩上几乎看不见，要加一层深色边','fx_gl_arrow fx_gl_charge fx_gl_nova fx_gl_tracer fx_gl_vortex fx_ltn_arc1 fx_ltn_arc2 fx_ltn_arc3 fx_ltn_beam fx_ltn_impact fx_ltn_strike1 fx_ltn_strike2'),
        'battle/fx_banana':(W,'图没问题，但飞出去没有拖尾，看不出在转'),
        'battle/fx_duo_sugar':(W,'糖块太淡，雪地上看不见，描边加深'),
        'battle/fx_frost':(W,'雪花太白，雪地上看不见，描边加深'),
        'battle/fx_duo_seed':(W,'四周一圈黄光像贴纸，光要收小'),
        'battle/fx_duo_kumquat':(W,'四周一圈黄光像贴纸，光要收小'),
        'battle/cskin_bomber_bomb':(W,'98 像素，偏糊，用原图重新出大一点'),
        'battle/cskin_fire_shot':(W,'128 像素，偏糊，用原图重新出大一点'),
        'battle/cskin_water_shot':(W,'128 像素，偏糊，用原图重新出大一点')})
    g('A10',K,'形状清楚、和战场是一套',{
        'battle/slot_empty':(R,'11-18 的空坑：像一个高高的土盆，和现在从上往下看的地图对不上，而且满地都是，一直看得见'),
        'battle/slot_locked':(R,'11-18 的锁坑：木板和链条太碎，手机上看不出是锁着'),
        'battle/wall_vine_full':(R,'11-30 的藤墙：满是细叶子，手机上一团暗绿，正中那张脸看不清（现在只在新藤蔓图没下好时顶着）'),
        'battle/ui_xp_orb':(R,'11-18 的旧球：四周一圈毛边绿光，抠得不干净'),
        'battle/ui_chest':(W,'最普通的木箱是 11-18 的画法，和后来三只亮箱子描边粗细不一样，重出一只同款的'),
        'battle/skill_cannon_barrel':(W,'炮管花纹很细、偏写实，手机上糊成一片棕，花纹要减少'),
        'battle/skill_cannon_base':(W,'和炮管一样太细，减少花纹'),
        'battle/focus_ring':(W,'圈太细，草地上看不清，加粗'),
        **many(W,'第 2 版旧地图，只在图鉴、花园行动雪地里切零件用，换成 bg3 那一套','bg2_meadow bg2_snow'),
        **many(W,'三个升级徽章各画各的（圆、盾、带翅膀），不像一套，边框统一','up_badge_1 up_badge_2 up_badge_3')})
    g('H1',K,'画得好、孩子已经熟悉，颜色柔和',{
        'base/home_scene':(W,'画本身好，但房子、菜地、战场是画死的，不会动；拆出烟、旗子、水、灯几样单独动，别整张重画'),
        'base/home_scene_wide':(W,'同竖版：拆出会动的几样'),
        'base/home_night':(W,'同白天那张：窗子的灯、火把、萤火虫要会动'),
        'base/home_night_wide':(W,'同白天那张：窗子的灯、火把、萤火虫要会动'),
        'base/home_side':(R,'程序复制出来的一排排树，正中一道拼缝，河断成两截；竖着的平板天天看得到'),
        'base/home_night_side':(R,'由白天那张调暗的，一样有拼缝、河断开'),
        'base/bg_landscape':(R,'11-18 最早的画，草地发暗、东西大；现在当加载页的底图，和新画风差很多'),
        'base/bg_portrait':(R,'11-18 最早的画，路和天直接硬接；木剑传说的答题页还在用，和那里的水彩背景差很多')})
    g('H2',K,'立体、描边一致，和首页是一套',{
        'base/b_balloon':(R,'11-18 的旧气球，灰扑扑的；12-25 已经有新的气球码头，两只放一起差很多'),
        'base/b_shop':(W,'11-18 的摊子颜色偏暗，和 12-25 的四座新建筑比灰，调亮、加一点高光'),
        'base/b_tasks':(W,'11-18 的公告板颜色偏暗，调亮'),
        'base/b_diary':(W,'脚下影子离房子太远，像飘着，影子要挪上来'),
        'base/b_boss':(W,'右后面那只灰手半透明、边缘糊，锣下面多一小块影子，要清掉'),
        'base/b_podium':(W,'底下多一个孤零零的小黑影，要擦掉'),
        'base/b_fence':(W,'底下白灰色影子是抠图留下的，浅色地面上像一圈脏边'),
        'base/ui_flag':(R,'110 像素，布面平涂、旗杆糊，花园行动里插在地上看着像贴纸'),
        'base/ui_sign':(W,'偏小，边上两片叶子糊，用大牌子缩出来就行')})
    g('H3',K,'画法细、和花盆菜地是一套',{
        'garden/cal_habit':(R,'84 像素，边缘全是锯齿；月历里一格一格都是它'),
        'garden/cal_empty_day':(W,'东西太小、下面一条深土，格子里看着空，放大到占满')})
    g('H4',K,'五个地方各有样子，植物能站进去干活',{
        'growth/expedition_mine':(W,'线条比另外四张粗一倍、颜色最艳，要调成一样'),
        'growth/expedition_forest':(W,'11-30 的画，比 12-25 的天空岛暗、东西少，加亮一点')},act='')
    g('T1',K,'水彩味的背景，留出了打架的空地，八处各有样子',{
        **many(R,'单看不差，一放进真游戏就露馅：路和草是直直一刀切开的，没有毛边；树底下垫着一块块深绿方块。每处要补草边、路口转弯、树下的影子地','ground_cave ground_cloud ground_forest ground_market ground_sand ground_sea ground_snow'),
        'tale/ground_village':(R,'路和草直直一刀切开，树底下是深绿方块；黄绿色又太艳，和柔和的房子、树不搭。孩子一进游戏就是这里，最先换')})
    g('T2',K,'12 个大王造型、表情都很好，是全游戏里最整齐的一批',{},act='每个大王只有 1 张图：出招、挨打、认输都是这一张在平移、缩放、转。最该补的一组：每个补蓄力、出招、挨打、认输 4 张')
    g('T3',K,'图标饱满，48 像素也看得清',{
        **many(W,'只有 3 个方向、每个方向 3 格；现在平时用零件小人，这张只是没下好时顶着，留着就行','walk_boy walk_girl')})
    g('T4',K,'一套中式小镇，房子、树、石头描边和光都一致',{},act='')
