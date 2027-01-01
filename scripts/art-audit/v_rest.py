# 课堂、商店和皮肤、卡片和收藏（成就、海报在 v_ui.py）
def fill(g,many,R,W,K):
    soft='12-03 第一批，水彩画法，细线、颜色淡、四周化成白边；和 12-25 以后描边清楚的单元封面排在一起像两个游戏'
    empty='画面空、没有主角，图小，看不出这一单元学什么；'+'又是 12-03 那批淡淡的画法'
    ps='现成素材拼的海报：人物贴在背景上，光、大小、边缘都对不上'
    g('J1',K,'描边清楚、有主角、一眼看出学什么',{
        **many(R,empty,'m_chart m_count c_measure c_pair e_sport m_weight m_time'),
        **many(R,soft,'c_char c_idiom c_look c_pinyin c_poem c_poly c_word e_abc e_animal e_body e_clothes e_color e_family e_food e_home e_nature e_place e_school e_time e_weather m_add m_angle m_big m_decimal m_div m_fraction m_length m_money m_mul m_shape'),
        'study/hall_boss':(R,'绿脸大块头贴在旧背景上：怪和新花园怪不是一家，又是拼的'),
        **many(R,ps,'study/hall_arena study/hall_sprint study/hall_review study/hall_ask study/hall_wrong'),
        'study/learn_head_math':(R,'一条浅色花边，中间空白，打开数学先看见一片空'),
        'study/cover/q_spoon_ask':(W,'裁得不对：勺子只剩一根柄，看不出是勺子，换裁法'),
        'study/cover/q_egg_ask':(W,'鸡蛋被切掉一边，换裁法'),
        'study/ic_review':(W,'只有 128 像素，边上一圈灰，重新切大一号')},act='猫头鹰老师有平时、开心、想一想、讲解四张，够用；讲课时嘴不动，可以补一张张嘴的')
    an='只有一个头，还是斗兽棋的棋子图：大象戴宝石、狼脸上有疤；旁边的牛、马、羊却是整只的'
    g('J2',K,'单词图统一、干净，教室和江面画得好',{
        **many(R,an,'w_cat w_dog w_elephant w_lion w_tiger w_wolf')},act='')
    g('K1',K,'银行这一套是请 Codex 整张画的，花盆、小猪的光都对',{
        **many(R,ps,'shop/hall_coupon shop/hall_money_top shop/hall_reward shop/hall_wish shop/hall_skin'),
        **many(W,'图太小，放大发软，用原图重新出大一倍','shop/cash_10 shop/coupon_wait shop/coupon_head shop/coupon_stamp shop/wish_pin')},act='')
    g('K2',K,'每件一个主意，植物还是它自己，两张大小对得上',{},act='只有「平时、出手」两张，抬手和收回是跳过去的；补蓄力、收住，和植物本身一起补')
    old='11-19 的贴纸式小件，平涂没有明暗，直接贴在植物上，转头、出手时不跟着动'
    mor='12-11 把植物连衣服整张重画：脚下带着一团土、背后的光画死，光边被切成硬线；和现在植物的画法不同'
    g('K3',K,'12-23 重画的，植物还是它自己，三个姿势都有',{
        **many(R,'偏写实的黑衣拿枪的人，不是植物，和小园丁完全不是一套；12-27 用户已经把这类下架','delta_ace delta_assault delta_captain delta_engineer delta_medic delta_radio delta_rookie delta_scout delta_shield delta_smoke'),
        **many(R,old,'skins/astronaut skins/bamboo_hat skins/bowtie skins/cape skins/dino skins/flower_crown skins/gold skins/headphones skins/ice skins/mini_crown skins/ninja skins/pirate skins/rainbow skins/santa skins/shades skins/shadow skins/swordsman'),
        **many(R,mor,' '.join(f'skin_{s}_{b}' for s in 'astronaut bowtie cape flower_crown gold headphones ice mini_crown pirate rainbow santa shades shadow'.split() for b in 'flower mushroom nut pea'.split())+' skin_bamboo_hat_pea skin_dino_pea skin_ninja_pea skin_swordsman_pea'),
        'skins/wardrobe_bg':(R,'旧画法的试衣间，四周毛边，和 151 株新舞台放一起最旧；没穿皮肤的孩子天天看到')},act='')
    g('K4',K,'主题一眼看得出，徽章和小兵干净',{
        **many(R,'11 月最早的子弹，发软、边上一圈白，也没有飞和散的过程；有的旧皮肤还在用','fx_basic_shot fx_basic_hit fx_delta_shot fx_delta_hit fx_delta_drop fx_dino_shot fx_dino_hit fx_ninja_shot fx_ninja_hit fx_quest_shot fx_quest_hit fx_quest_wave fx_bamboo_hat_shot fx_bamboo_hat_hit'),
        **many(W,'人物好，天空一大片平涂，标题以外的地方空；加远景','theme_mech theme_sea theme_magic theme_dino theme_swat')},act='小兵只有平时、出手两张，走路是平移')
    g('K5',K,'一件一个主意，描边和光统一，缩到手机大小还认得出',{},act='只有「平时、出手」两张；补蓄力、收住')
    ill='画的是「这个本事的说明图」，不是飞出去的东西：一张图里好几样，缩到 44 像素看不清；打中时还是同一张'
    one='东西对，但只有一格，飞的时候不变、打中也用同一张；照它补飞行 3 格、打中 3 格'
    shot='bobablaster cloudhammer curveknight emberdragon featherknight gearsmith glacierbeast guanyu jadesword berrytea luckypost mintfan lycheemage popcornship railgunner sakurablade shadeblade snowpilot snowbunny sodabubble starship stormdoctor sunblade sunwing threeskewers wishkite zhangliao wheatguard fireqilin moonprobe orrery petalfan voidpilot pearwindmill lanternspirit cloudcaptain desertbell taroroll whitetiger zhangfei zhouyu sailpilot starlines'.split()
    allk='acrobat auroraweaver bamboomage bellconductor berrytea bifang bigwheel bobablaster boltdash cactusmine cameraring candytower caramelchef cellarlord claymolder cloudcaptain cloudhammer cloudparasol clown coalwalker conecannon confettibean crochunter crossrail curveknight dawnpage deepdrill desertbell dianwei discowboy dozer dreamcount drumrider electropiano elephant emberdragon featherknight finale fireqilin fireworkblade flagmarshal forklift frostfairy gearshift gearsmith glacierbeast goldcart goldmayor gridmaster guanyu harmony heartpost hippopicnic huangzhong icewatch jadesword kangaroo koalacuddle lanternspirit lavaengine lavatwins lotusduo lowrider luckypost lunarblades lunarpod lycheemage magmachef marigoldlord midnightbell mintfan mirrorqueen mistbutler mistcourier moonprobe moonrabbit narwhal nineplume octostar onioncrater orbitmusic orrery otterpair pancakeboard peacock peakqueen pearwindmill pegmarshal pelicanchef pepperband petalfan pipefit popcornship potionmaster prismwing pulseace pumpkinlance railgunner rainbowpost ribbonartist ringchamp riverdragon rockstar sailpilot sakurablade seedspy shadeblade skymason skytramp sledpost snowbunny snowpilot sodabubble sparkherald sparkstudent sparktrident spinball sporerider starlines starloom starship stormdoctor stormshade sunballoon sunblade sunchaser sunrise sunwing taotie taroroll templecannon threeskewers tigertroop timeferry timekeeper tortoisemount towerknight twincowboy twinforge ufocap vineharp voidpilot wallchief wheatguard whitetiger windshot wishkite yamthrower yinchild yueying zhangfei zhangliao zhouyu zhugeliang'.split()
    g('K6',K,'三格都不一样，飞得有尾巴、打中有散开',{
        **many(W,one,' '.join('fx_sample_'+k for k in shot)),
        **many(R,ill,' '.join('fx_sample_'+k for k in allk if k not in shot))},act='专属皮肤的 154 张都只有一格，飞行和打中共用')
    crop='从海报的一个角裁出来的：只剩半截船帆、一片黄天、一根柱子，植物站上去像站在空地'
    g('L1',K,'新的细框、镂空框一套，品质颜色清楚',{
        **many(R,crop,'stage_th_sea stage_th_swat stage_th_mech th_sea_sr th_sea_ssr th_sea_sr_s th_sea_ssr_s th_swat_r th_swat_r_s th_swat_sr th_swat_sr_s th_swat_ssr th_swat_ssr_s th_mech_r th_mech_r_s th_mech_sr th_mech_sr_s'),
        **many(W,'五张只是同一张换颜色，火、冰、雷看着是一种光；形状也要各不一样','aw_burst aw_burst_earth aw_burst_fire aw_burst_ice aw_burst_light aw_pedestal aw_pedestal_earth aw_pedestal_fire aw_pedestal_ice aw_pedestal_light'),
        **many(W,'12-03 的 128 像素小图，发软，和旁边的新卡框一比旧了；重新画线、出大一倍','role_bomb role_heal role_shield role_shot role_stun el_earth el_fire el_ice el_light el_poison el_thunder'),
        'cards/card_star_off':(W,'边上一圈糊的灰，重新切')},act='')
    g('L2',K,'每件皮肤一个自己的地方，中间留好站人的空地，光统一',{},act='')
    lab='旧的暗房间画法，和 12-26 新的明亮坩埚房不是一间屋子'
    g('L3',K,'12-26 的坩埚房一套，锅、火、屋子的光一致',{
        **many(R,lab,'lab/lab_stage lab/lab_stage_n lab/lab_stage_e lab/lab_stage_duo lab/lab_stage_shiny'),
        **many(R,'12-01 的种子罐：星星那罐四周有白渣和锯齿，坚果那罐形状和别的都不同；五个罐子一起重画','lab_jar_pea lab_jar_nut lab_jar_star lab_jar_broom lab_jar_sunflower'),
        **many(R,'光柱边缘像撕开的，灰蒙蒙，和新台子不搭','lab_pedestal lab_pedestal_on'),
        **many(W,'发灰发糊，边缘不干净，重新切或提亮','lab_puff lab_rune_ring lab_secret_done lab_ing_plus lab_egg lab_egg_crack')},act='')
    g('L4',K,'背景和三样大物件一套，留白够',{
        'room/dex':(W,'图鉴架上贴的是绿脸僵尸头像，换成新花园怪')},act='')
