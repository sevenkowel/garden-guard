# 素材盘点：每组收哪些图（正则，先中先算）；DEAD 是查过代码、没人用的
OWN='normal|cone|bucket|balloon|pole|bat'
DEAD=[
 (r'^raid/walk_zombie_(normal|cone|bucket|pole|bat)\.','老绿皮怪的走路图；这五只换了新样子以后不用了（新样子还没有走路图）'),
 (r'^chess/(board[2-5]?|referee)\.','旧棋盘和裁判，现在用 board6'),
 (r'^adventure/(lock_cloud|pose_(arms|jack|squat))\.','12-24 换成小园丁四格示范图；锁住的云改版后没有了'),
 (r'^battle/wall_vine_(hurt|broken)\.','藤墙坏掉的样子，代码里没有了'),
 (r'^dungeon/tower_fight\.','旧回合制爬塔的背景，动作版用 tower_arena'),
 (r'^skins/series_(basic|dbz|delta|gourd|light|mecha|medal|quest|soul)\.|^shop/cash_5\.|/w_(leopard|mouse|pineapple)\.','代码里没有'),
 (r'^battle/zombie_(normal|cone|bucket|balloon|pole|bat)(_b)?\.','换成了自己设计的 _own（redraw.js）'),
 (r'^zombies/(boss_(bluemail|clipper|curlhorn|stonefist)|habit_\w+?|zombie_(clone|diver|duck))(?<!_own)(?<!_own_b)(_b)?\.webp$(?<!_own\.webp)(?<!_own_b\.webp)','换成了自己设计的 _own（redraw.js）'),
 (r'^awaken/(?!ult_).*(?<!_[ab])\.webp$','旧觉醒图，换成了 _a、_b 两张'),
 (r'^battle/bg_(beach|mushroom|orchard|river|snow)\.','第 1 版对战地图，现在用 bg3_*'),
 (r'^battle/bg2_(?!snow|meadow)','第 2 版对战地图，现在用 bg3_*'),
 (r'^battle/fx_(sk_seedshield|sk_sunbeam|route_arrow_double|aw_cocoon)\.|^battle/bn_gold_zombie\.','代码里没有'),
 (r'^zombies/boss_(baltan|gomora|redking|zetton)','名字和造型像别人的怪兽，已经不出场'),
 (r'^base/bg_home','第 1 版首页的地图，现在用 home_scene'),
 (r'^garden/cal_zombie\.','月历里的僵尸手，换成了 cal_habit'),
 (r'^picker/bg_','选孩子的旧背景，12-30 换成花园门口；线上旧版还在用，先别删'),
 (r'^ui/(arena_stage|bar_top|cat_row|fb_board_head|fb_podium|fb_win|goal_balance|goal_clean|goal_heart|goal_house|lv_reward_tag|lv_road_bg|me_card_bg|me_shelf|ob_name_sign|qz_opt|seg_groove_|shop_series|title_plate\.|wd_head|zcard_frame_boss|zcard_frame_elite)','改版后代码里没有了'),
 (r'^icons/badge_(?!boss1\.|boss_big|first_plant|gift_brothers|honest|streak3\.|upgrade5)','旧成就牌，12-24 换成整张勋章 medal/'),
 (r'^icons/(sskill_dbz|sskill_gourd|ui_knowledge_shield|ui_mistake_book|ui_star_up)\.','代码里没有'),
 (r'^study/(learn_head_cn|learn_head_en|qz_board|hall_eng_top)','改版后代码里没有了'),
 (r'^shop/(hall_pig_top|wish_star_wait)\.','改版后代码里没有了'),
 (r'^chess/star_glow_3\.','换成了 star_glow_3b'),
 (r'^cards/(card_lv_|card_sr\.|card_ssr\.|info_row|lv_sign)','旧卡框、旧等级牌，改版后没有了'),
 (r'^lab/(badge_brothers|bg_el_|card_duo|card_secret|card_shiny|fx_duo_clash|fx_shiny_burst|fx_secret_motes|lab_bg|lab_cauldron|lab_seed_gift|lab_tab_)','实验室 12-26 改成坩埚房以后不用了'),
 (r'^raid/(gun_(98k|aa12|ak47|awm|barrett|m249|m4a1|m870|mp5|qbz95|tommy|uzi)|face_(cap|eng|knight|radio))\.','没接进游戏；真枪的名字和样子也不该用'),
 (r'^play/(mush|mush_foe|mush_hero|mush_item|mush_tile|pac|pac_foe|pac_hero|pac_item)\.','换成了自己设计的 _own（redraw.js）'),
 (r'^cards/(card_ur|card_r|corner_ribbon|info_stats|lv_tag|role_area)\.|^skins/(series_banner|skill_badge)\.|^study/arena_card\.','改版后只剩样式里的一句注释，页面上没有了'),
 (r'^shop/(hall_pig|hall_money|cash_1)\.','存钱罐、零花钱 12-26 合成阳光银行，海报换成 hall_bank'),
 (r'^dun/([swiz]\d_(far|mid|road)|bg_\w+|[swiz]_(boss|door|props|front)|front|props|gate)\.','游戏里显示的是调淡的那份 soft_*；这些是底稿，soft-dun.py 要用，别删'),
 (r'^dun/([sz]_)?grunt\.','游戏里显示的是换过颜色的 hue_*；这三张是底稿'),
 (r'^dun/(z_gate|t_(far|mid1|mid2|road)|loot|mage|mage_icon|fx_(orb1|mote))\.','旧镇子、旧大王零件、没放出来的术士、旧掉落图标；代码里没有或孩子碰不到'),
 (r'^dun/fx_(bcol2?|bglow2?|bground2?|brock|bsplash2?|flame|fpuff|fulla|gfist|iceorb|ipuff2?|lavaf|lmuz|mfan|mflash|mtrace2?|nfire|pburst|pfoot|q_boom|q_spear|q_start|shot|skypillar|wu|wuf|k_kick_arc|k_king_(boom|ember|slash))\.','招式改过以后代码里没有了'),
 (r'^dun/ic_(base|f|s|w|i|z)\.','12-30 整套换成 ig_*；线上旧版还在用，先别删'),
 (r'^howto/dg[1-4]\.|^picker/(front|title)\.','地下城的怎么玩现在用 dgr1～4；选孩子只剩 glow、btn_go、stage、parent 四张'),
 (r'^ui/(cat_done|ob_boy|ob_girl|ob_welcome|page_grass_wide)\.','改版后代码里没有了'),
]
def rules(add):
    B='每日对战'
    add('A1',B+' · 花园怪和坏习惯怪',r'^(battle/zombie_|zombies/(zombie_|habit_))',B,size=(46,46))
    add('A2',B+' · Boss（每周、每日、大 Boss）',r'^zombies/boss_(bat|chips|king|mech|nightcap|phone|pillow|snail|tv|batking|giant|hanba|houqing|jiangchen|kraken|yinggou|bluemail_own|clipper_own|curlhorn_own|stonefist_own)(_own)?(_b)?\.',B,size=(90,90))
    add('A3',B+' · 植物（平时、出招）',r'^plants/',B,size=(52,52))
    add('A4',B+' · 觉醒的样子',r'^awaken/(?!ult_)',B,size=(60,60))
    add('A5',B+' · 觉醒大招图',r'^awaken/ult_',B,size=(120,120))
    add('A6',B+' · 战场地图',r'^battle/bg3?_',B,size=(390,693),big=True,cols=4,cell=(393,520),per=8)
    add('A7',B+' · 大字横幅',r'^battle/bn_',B,size=(300,100),cell=(393,190),cols=4)
    add('A8',B+' · 打击和属性特效',r'^battle/fx_(el_|aura|hit|impact|explosion|ko|shock|slash|ground|poof|petal|earth_crack|sky_bolt|wash|sk_|mf_|shield|spring|star|sound|glove)',B,size=(60,60))
    add('A9',B+' · 植物子弹和招式特效',r'^battle/(fx_(?!sample_|theme_|(dasheng|erlang|ironfan|dragonking|hatch|ankylo|ptero|mbee|mfalcon|mshield|mthunder|sassault|scaptain|smedic|sscout|pcaptain|pmermaid|poctopus|pshark|candymagic|icequeen|moondancer|moonwitch|rainbowknight|roseprincess)_)|cskin_)',B,size=(44,44))
    add('A10',B+' · 战场上的小东西和界面图',r'^battle/(?!fx_)',B,size=(40,40))
    H='首页和花园'
    add('H1',H+' · 场景',r'^base/(home_|bg_)',H,big=True,cols=4,cell=(393,520),per=8,size=(390,844))
    add('H2',H+' · 建筑和牌子',r'^base/',H,size=(90,90))
    add('H3',H+' · 日历、菜地',r'^garden/',H,size=(60,60))
    add('H4',H+' · 派遣地点',r'^growth/',H,big=True,cols=4,cell=(393,320),per=8)
    T='木剑传说'
    add('T1',T+' · 战斗背景和地面',r'^tale/(battle_|ground_|poster)',T,big=True,cols=4,cell=(393,320),per=12)
    add('T2',T+' · 大王',r'^tale/boss_',T,size=(150,150))
    add('T3',T+' · 主角走路、招式图标',r'^tale/(walk_|mv_)',T,size=(48,48))
    add('T4',T+' · 地图上的房子、树、东西',r'^tale/',T,size=(90,90))

    A='冒险'
    add('B1',A+' · 关卡里的怪和大王（困难、噩梦专用）',r'^zombies/(mon_|boss_)',A,size=(70,70))
    add('B3',A+' · 地图和背景',r'^adventure/\w*(_tall|_wide|_head|head_\w+|train_banner|mode_\w+|pk_stage)\.',A,big=True,cols=4,cell=(393,320),per=12,size=(390,220))
    add('B4',A+' · 示范动作、表情、家门口',r'^adventure/(pose_|mood_|house_|guide_|cam_|score_|clock_)',A,size=(110,110))
    add('B5',A+' · 打击特效、关卡牌子、小装饰',r'^adventure/',A,size=(60,60))
    R_='花园行动'
    add('C1',R_+' · 干员和怪的走路图',r'^raid/walk_',R_,size=(330,55),cell=(520,150),cols=3,per=27)
    add('C2',R_+' · 干员拿枪的立绘',r'^raid/op_',R_,size=(110,140))
    add('C3',R_+' · 枪、配件、装备、材料',r'^raid/(gun_|mod_|tune_|eq_|nade|mt_|dept_|mode_|vault)',R_,size=(70,46))
    add('C4',R_+' · 营地搭建、雪地、特勤处',r'^raid/',R_,size=(90,90))
    G_='青青世界'
    add('E1',G_+' · 方块、地标、地图底图、按钮',r'^dig/',G_,size=(80,80))
    Q='棋局'
    add('F1',Q+' · 棋盘、段位、宝箱、光效',r'^chess/',Q,size=(90,90))
    D='地下城和爬塔（旧）'
    pose=[r'_(attack|cutin|hurt|idle|skill|strike|win|windup)$']+[r'_f\d+$',r'_(a|b)$']
    add('D1',D+' · 主角整张姿势（8 个姿势一件）',r'^dungeon/(hero/)?hero_',D,suf=pose,size=(84,84))
    add('D2',D+' · 主角转圈图',r'^dungeon/hero/spin_',D,size=(280,70),cell=(393,150),cols=4)
    add('D3',D+' · 小怪（对战、爬塔、花园行动也用）',r'^dungeon/mob_',D,size=(60,60))
    add('D4',D+' · 大王、战场、封面',r'^dungeon/(boss_|dg_|tower_|eq_room|token_|bag_bg)',D,big=True,cols=4,cell=(393,360),per=12,size=(390,300))
    add('D5',D+' · 特效、装备格子、界面',r'^dungeon/',D,size=(80,80))
    add('D6',D+' · 主角零件（闯塔、地下城、木剑传说共用）',r'^hero/',D,size=(120,120))
    P='小游戏屋'
    for i,(n,t,r) in enumerate([
      ('蘑菇跑跑、吃豆豆','mush|pac','(mush|pac)(_|\\.)'),
      ('花盆守卫队、花园突击队','tank','((tank|run|pot|water|bush|ice|ground|boss)(_|\\.)|e\\d|t\\d|p_)'),
      ('飞机大战','plane','(plane|sky_)'),
      ('雪球兄弟、炸弹人、贪吃蛇、过马路','snow','(snow|bomb|snake|road)(_|\\.)'),
      ('打砖块、泡泡、黄金矿工、推箱子、切水果、消消乐、连连看','brick','(brick2?|bubble|gold|box|fruit|slice|match|link)(_|\\.)'),
      ('棋类和数独','go','(go|five|xq|jungle|sudoku|board)(_|\\.)'),
      ('摩托、赛车','moto','(moto|mbike|mboss|mfoe|race|rcar|track)'),
      ('越野车、冰火兄弟','hill','(hill|duo)'),
      ('挖洞、水管、往上跳、盖高楼','dig','(dig|pipe|jump|high)'),
      ('用心闯塔、造桥、公用按键','tower','')],1):
        add(f'G{i}',P+' · '+n,'^play/'+r,P,size=(70,70))
    M='我的创作'
    add('I1',M+' · 全部',r'^make/',M,size=(60,60))
    S='课堂'
    add('J1',S+' · 大厅海报、单元封面',r'^study/',S,size=(180,110),cell=(327,220),cols=6)
    add('J2',S+' · 小节课、好奇屋、单词图',r'^cls/',S,size=(90,90))
    X='商店和皮肤'
    add('K1',X+' · 商店大厅、银行、奖励券',r'^(shop|bank)/',X,size=(110,110))
    add('K2',X+' · 主题皮肤（在卖的 36 件）',r'^skins/(dasheng|nezha|erlang|dragonking|ironfan|bullking|trex|trice|stego|ptero|ankylo|hatch|mthunder|mfalcon|mshield|mdrill|mbee|mpolar|sassault|smedic|sscout|sbomber|sguard|scaptain|pcaptain|poctopus|pshark|pmermaid|pmimic|pdiver|moonwitch|icequeen|roseprincess|rainbowknight|candymagic|moondancer)_',X,size=(60,60))
    add('K3',X+' · 旧皮肤和日常装扮（已下架，拥有的还能穿）',r'^skins/(delta|dino|ninja|swordsman|skin_|astronaut|bamboo_hat|bowtie|cape|gold\.|headphones|ice\.|pirate|rainbow\.|santa|shades|shadow|flower|mini|skill|series|hanger|wardrobe)',X,size=(60,60))
    add('K4',X+' · 主题海报、徽章、小兵、主题特效',r'^skins/(theme_|badge_|fx_|kid_)|^battle/fx_theme_',X,size=(120,120))
    add('K5',X+' · 植物专属皮肤（154 件）',r'^skins/',X,size=(60,60))
    add('K6',X+' · 皮肤的子弹和打中',r'^battle/fx_',X,size=(44,44))
    C='卡片和收藏'
    add('L1',C+' · 卡框、舞台、觉醒',r'^cards/(?!stage_sample_)',C,size=(110,146))
    add('L2',C+' · 专属皮肤的舞台场景',r'^cards/stage_sample_',C,size=(180,110),cell=(327,220),cols=6)
    add('L3',C+' · 实验室',r'^lab/',C,size=(80,80))
    add('L4',C+' · 收藏屋',r'^room/',C,size=(120,120))
    N='成就'
    add('M1',N+' · 勋章',r'^medal/',N,size=(60,60))
    U='海报、加载页、登录'
    add('N1',U+' · 大厅海报、加载页',r'^(lobby|tasks|me|rank|load)/',U,big=True,cols=4,cell=(393,320),per=12,size=(360,150))
    add('N2',U+' · 登录、选孩子、怎么玩',r'^(login|picker|howto)/',U,big=True,cols=5,cell=(393,320),per=15,size=(200,133))
    Y='图标和界面'
    add('O1',Y+' · 任务图标',r'^icons/task_',Y,size=(44,44))
    add('O2',Y+' · 技能、词缀、羁绊、天赋图标',r'^icons/(mskill|bskill|sskill|skill|affix|bond|trait|perk|node)_',Y,size=(40,40))
    add('O3',Y+' · 装备、套装图标',r'^icons/(eq|ex|set)_',Y,size=(48,48))
    add('O4',Y+' · 奖励、运动、分类、弹框图标',r'^icons/(?!badge_)',Y,size=(48,48))
    add('O5',Y+' · 旧成就牌（还有几处当图标用）',r'^icons/badge_',Y,size=(48,48))
    add('O6',Y+' · 按钮、木框、纸卡、弹框',r'^ui/',Y,size=(120,60))
    W_='雾海传说（只看没重画过的）'
    add('W9',W_+' · 最近重画过的（不评，只数个数）',r'^dun/s[04]_',W_,size=(100,100),skip=True)
    add('W1',W_+' · 小怪',r'^dun/(\w_)?(bee|grunt|stump|shaman)\.|^dun/hue_',W_,size=(150,75),cell=(393,240),cols=4,per=20)
    add('W2',W_+' · 战斗背景（调淡的那份）',r'^dun/soft_',W_,big=True,cols=4,cell=(393,260),per=16,size=(667,375))
    add('W3',W_+' · 战斗背景（原图）、门、近景、摆件',r'^dun/((\w\d?_)?(far|mid|mid1|mid2|road|front2?|gate|door|props|town)|\w\d_\w+|bg_\w+)\.',W_,big=True,cols=4,cell=(393,260),per=16,size=(667,375))
    add('W4',W_+' · 镇上：房子、人、铺子',r'^dun/(th_|t_|npc_|pg_|fg_|face|town_ic|map)',W_,size=(110,150))
    add('W5',W_+' · 装备、技能、按钮图标',r'^dun/(ic_|ig_|fi_|sk_|btn|ui_|loot|gc_|\w+_icon\d?\.)',W_,size=(48,48))
    add('W6',W_+' · 招式和打击特效',r'^dun/fx_',W_,size=(200,110),cell=(393,200),cols=5,per=30)
    add('W9',W_+' · 最近重画过的（不评，只数个数）',r'^dun/',W_,size=(100,100),skip=True)
    add('Z1','万象进化（另一组在做，不评）',r'^evo/','万象进化',size=(60,60),skip=True)
