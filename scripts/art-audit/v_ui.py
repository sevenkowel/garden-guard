# 成就勋章、海报、加载页、登录、图标、按钮木框
def fill(g,many,R,W,K):
    zb='牌面还是绿脸僵尸、僵尸手，要换成 12-27 新画的花园怪，铜银金外框不动'
    g('M1',K,'12-24 一枚一张整画，铜银金分档清楚，是一套',{
        **many(R,zb,'boss1 boss12 boss_big zdex_adv zdex_boss'),
        'medal/dg_nohit':(W,'里面的小人只是一个黑剪影，像洗手间的标志，换成我们的小园丁')},act='')
    g('N1',K,'整张画的，主角清楚，标题那一角留了空',{
        'lobby/battle':(R,'孩子每天第一眼看到的海报，还是三只穿西装的老绿僵尸，和战场里的新怪不是一家'),
        'load/battle':(R,'从每日对战那张海报裁的，同样是老僵尸，跟着一起换'),
        'lobby/adv':(R,'被打飞的是老僵尸，跟着新怪一起换'),
        'lobby/tale':(R,'现成素材拼的：一条绿草加一个小人，没有故事感；加载页那张木剑传说好得多'),
        'load/workshop':(W,'清楚的木棚贴在糊掉的背景上，前后两种清晰度'),
        'load/bank':(W,'上面一大片天空是平的，画面偏空'),
        'load/sport':(W,'上面一大片天空是平的，画面偏空')},act='')
    how='12-23 用老素材拼的步骤图：老僵尸、老卡框、老豌豆，孩子照着找不到一样的东西'
    pk='11-23 的老画法，和 12-30 花园门口的新画放在一页，光和木头颜色都不一样'
    g('N2',K,'花园门口 12-30 整张新画，早中晚夜四套对得上',{
        **many(R,how,'battle1 battle2 battle3 battle4 chess1 chess2 chess3 chess4 coop1 coop2 coop3 coop4 adv1 adv3 adv4'),
        'howto/adv2':(R,'示范动作还是早就不用的「竹节人」，游戏里已经是小园丁'),
        **many(W,'是真截图，但字太小看不清，主角还是老的；等旧地下城换完图重拍','dgr1 dgr2 dgr3 dgr4'),
        'picker/btn_go':(R,pk),'picker/parent':(R,pk),
        'picker/stage':(W,pk),'picker/glow':(W,pk)},act='')
    dead='该挖空的地方留着一块死白，放在奶白卡片上看得出来，重新抠'
    g('O1',K,'看得懂，缩小也清楚。但 11-18 那批边浅色淡、12-25 那批边深色艳，要统一描边和明暗',{
        'task_eye_ex':(R,'两只大眼球加手指，有点吓人，看不出是眼保健操；画一个闭眼揉眼睛的孩子'),
        'task_calm':(R,'冰块里冻着一个头，吓人；画一个慢慢呼气的孩子'),
        'task_cook_together':(R,'带脸的锅里插着骨头和厨师帽，看不懂；画大人小孩一起搅锅'),
        'task_rubik':(R,'画的是拼图块，不是魔方'),
        'task_craft':(R,'剪刀和星星糊成一团，中间还留着白底'),
        'task_dishes':(R,'方盘子加筷子，像要吃饭，不像洗碗'),
        'task_money':(R,'只有一个手提包，看不出是管钱'),
        'task_egg':(R,'蛋壳外面画着蛋黄，不对'),
        'task_chess':(R,'棋子形状怪，看不出在下棋'),
        'task_clothes_ready':(R,'衣服和鞋叠在一起，衣架底下有白块'),
        'task_laundry':(R,'像一个音箱，不像洗衣机'),
        'task_admit':(R,'一根竖着的手指，边上一圈黄，看不出是「承认错误」'),
        'task_play_sibling':(R,'两个方块脸，看不出是兄弟一起玩'),
        'task_teach_back':(R,'一块空白板子，看不出是当小老师'),
        'task_make_bed':(W,'枕头后面留着「假透明」的灰白格子，重新抠'),
        **many(W,dead,'task_call_elders task_family_photo task_swim task_diary task_boardgame task_bath task_mental_math task_hw_all task_desk')},act='')
    g('O2',K,'圆牌是一套，缩小认得出；只有 128 像素，平板上稍软，重出时用大一倍的',{
        'node_boss':(R,'红脸魔王头，太凶，也不是我们的怪'),
        'node_elite':(R,'绿脸尖牙兽人，和新花园怪不是一家'),
        'affix_big':(R,'一条绿胳膊，像断下来的'),
        'bond_bounce':(R,'一颗星加三个白球，看不懂'),
        'node_shop':(W,'棚子里留着灰白格子，重新抠'),
        'node_camp':(W,'锅后面一块死白，重新抠'),
        'sskill_quest':(W,'中间一块死白，重新抠'),
        'skill_star':(W,'星星歪着，下边一块死白'),
        **many(W,'太暗，缩到按钮大小看不清，提亮、把轮廓画粗','bond_wall bond_grassroots mskill_stone'),
        'skill_spring':(W,'11-18 的浅描边，夹在新图标里发淡，补深描边')},act='')
    g('O3',K,'12-25、26 重画的，材料清楚，一眼认得出',{
        'set_frost_shoe':(R,'鞋面全是马赛克小方块'),
        'set_frost_hat':(R,'帽顶缺了一块，边上一圈碎渣'),
        'ex_weapon_comet_can':(R,'壶里面是「假透明」的灰白格子，水是一把碎渣'),
        'ex_weapon_vine_whip':(R,'像一个圈，不像鞭子，圈里还留着灰白格子'),
        'ex_weapon_thunder_rake':(R,'像断了齿的梳子'),
        'ex_weapon_sun_staff':(R,'又细又暗，传说武器还不如普通武器好看'),
        'ex_token_base':(R,'黄圈加蝴蝶结，中间一块死白，看不出是什么'),
        'set_seedheart_ring':(R,'戒圈是破的，爱心像要化掉'),
        'set_nut_cloth':(R,'像甲虫壳，看不出是衣服'),
        'set_scarecrow_hat':(W,'爱心和影子里留着灰白格子，重新抠'),
        'set_seedheart_neck':(W,'珠子之间留着白底，重新抠'),
        'eq_weapon_staff':(W,'宝石边上一圈绿晕被切成硬边'),
        'ex_weapon_frost_hoe':(W,'冰刃边上有碎渣'),
        **many(W,'11-30 的旧画法，夹在新装备里偏淡，补描边和明暗','eq_cloth_vest eq_hat_straw eq_neck_clover')},act='')
    pig='11-30 的老小猪，和阳光银行里的瓷器小猪不是同一只，换成新小猪'
    g('O4',K,'认得出、边缘干净',{
        'move_arms':(R,'向日葵长着人的胳膊，旁边两个动作是真孩子，不是一套'),
        'ui_vs':(R,'两个小孩牌子又细又小，看不清谁对谁'),
        **many(R,'形状歪、颜色平，没有明暗，像临时画的','ui_dungeon_key ui_key_study'),
        'world_tomb':(R,'灯笼外面一圈粉红色的抠图残边'),
        'reward_weekend_60':(R,'和 30 分钟那张不是一套，也看不出是 60 分钟'),
        'cat_life':(R,'牙刷插在肥皂里，乱，看不出是「生活」'),
        'pop_retry':(R,'豆芽长着肌肉胳膊，怪'),
        'pop_plan':(R,'箭是一块歪的棕色，看不懂'),
        'sport_walk_fast':(R,'光脚印加一只鞋，散，缩小看不清'),
        'sport_badminton':(R,'球和拍子叠成一团，网里有碎白'),
        'cat_star':(W,'杯子把手里留着灰白格子，重新抠'),
        **many(W,'盖子边上有碎渣，重新抠','chest_gold_open chest_silver_open'),
        **many(R,pig,'piggy_empty piggy_half piggy_full'),
        'sport_tennis':(W,'拍网里留着淡淡的格子，重新抠')},act='')
    g('O5',R,'12-24 已经有整张画的勋章，这几处还在用平涂粗描边的老牌子，直接换成新勋章的小图',{
        **many(K,'只用在 16 像素的小角落，看得清','badge_first_plant badge_streak3')},act='')
    soft='只有一百来像素，在现在的手机上发软、边缘有锯齿，用原图重新出大一倍'
    g('O6',K,'木头、羊皮纸、纸卡是一套，接缝对得上',{
        **many(R,'只有 64 像素，边缘被切平，绿拳头还是老怪的手','ui/zd_stat_hp ui/zd_stat_power ui/zd_stat_speed'),
        'ui/sport_head':(R,'淡黄淡绿加三个小豆芽，像另一个游戏'),
        'ui/zdex_head':(R,'远处走来一排黑影僵尸，和新怪不是一家'),
        'ui/gt_node':(R,'只有 80 像素，糊，底下还有一团影子'),
        'ui/lv_check':(R,'63 像素，四边被切平，换成新的钩'),
        'ui/ob_bg':(R,'12-06 的水彩底，淡、没有层次；别处已经换成花园门口'),
        'ui/tg_team':(R,'豌豆、向日葵、坚果还是老长相'),
        'ui/ui_lock_s':(W,'锁环里一块死白。全站的锁都是这一张，最该先修'),
        **many(W,'只有 128 像素，边缘碎，重新出大一倍','ui/btn_cannon ui/btn_cannon_bomber ui/btn_cannon_fire ui/btn_cannon_frost ui/btn_cannon_laser ui/btn_cannon_water'),
        'ui/bar_tab':(W,'两头叶子的下沿像撕破的'),
        **many(W,soft,'ui/st_atk ui/st_aura ui/st_crit ui/st_critdmg ui/st_def ui/st_dodge ui/st_heal ui/st_hp ui/st_range ui/st_spd ui/bt_q_btn ui/bag_slot ui/tier_bronze ui/tier_gold ui/tier_silver ui/week_rosette ui/wh_seal ui/ui_swap'),
        **many(W,'底下带着一团粉色的糊影，重新抠','ui/gx_growth ui/gx_praise ui/gx_sport'),
        **many(W,'水彩画法，颜色淡，夹在新页面里发虚','ui/news_head ui/week_head ui/wh_say_head ui/bag_head ui/boss_none ui/ob_parent'),
        'ui/ui_mvp_glow':(W,'光的四边被切成方的'),
        **many(W,'顶上的色块是纯平的，没有木头纹','ui/up_all ui/up_plant ui/up_power'),
        **many(W,'平涂，和旁边的金牌不是一套','ui/medal ui/medal_boss')},act='')
