# 雾海传说：最近重画过的（武器、三个职业、大王、光环、强化光、宠物、称号）不评，只看更早画的
def fill(g,many,R,W,K):
    walk='身子拆成十几块，肩、膝、胯露着圆球，小腿和脚是一刀平切的，走起来像木偶；大王 12-27 就因为这个整套重画了，小怪还没换。'
    g('W1',R,walk,{
        'hue_grunt':(R,walk+'脸还是绿皮小鬼，和冒险、对战的老怪一个样'),
        'hue_z_grunt':(R,walk+'戴礼帽的绿脸僵尸，拿带锈的刀，给孩子看偏吓人'),
        'z_stump':(R,walk+'铁桶下面是绿脸僵尸，和每日对战的老铁桶怪撞了'),
        **many(R,walk+'光头尖耳、光着脚，五个地方只换了颜色和帽子，看不出是五种怪','shaman i_shaman s_shaman w_shaman z_shaman'),
        **many(W,'样子好看，五个地方各有特点；身子、翅膀、尾巴分开扇动说得过去，但扑过来、挨打那两下要补整张画的','bee i_bee s_bee w_bee z_bee')},act='走、出手前、出手、收回、挨打、倒下都是同一堆零件转出来的')
    g('W2',K,'12-30 主人选的调淡版：远、中、近三层分得开，人和怪站上去看得清',{
        'soft_z_front':(W,'墓碑那一样偏吓人，换成别的石头摆件；其余留用')},act='')
    g('W4',K,'镇上的人和海边房子是一套，线条清楚；铁匠炉 12-30 主人看过',{
        'map':(W,'世界地图还是 12-27 没调淡的颜色，比新镇子艳一大截，照新镇子收颜色')},act='镇上的人只有两张姿势，说话时来回换，补一张半路的')
    g('W5',K,'装备图标 12-30、技能图标 12-31 刚换过；材料、勋章放大看也干净',{
        **many(W,'金边、绿宝石、一道道反光，是 12-27 的老按钮；主人后来定了素面板，只剩几页还在用，照素的重出','ui_btn_0 ui_btn_1 ui_btn_2 ui_btn_3 ui_btn_4 ui_btn_5 ui_panel_0 ui_panel_1 ui_panel_2')},act='')
    five='四格是「大小不同的同一团」，中间没有卷起来、散开的过程；12-29 以后画的新招细得多，放一起差一档'
    g('W6',K,'一格一格有起手、炸开、散掉，每招颜色不同',{
        **many(R,five,'fx_ball fx_burst fx_burst2 fx_crack fx_evil fx_thrust fx_smash fx_whirl fx_bolt fx_mhit fx_palm fx_guard'),
        'fx_laser':(R,'光两头是一刀切平的，第二格最明显；枪手新激光早就换了，这张只剩别处借用，照新的画法重画'),
        'fx_missile':(W,'第二格弹头已经炸开了还是完整的，把这一格换掉'),
        **many(W,'粗黑边的老刀光，和现在软边的刀光放在一起偏硬，照新刀光重新出边','fx_slash2 fx_spin fx_spin2 fx_rslash fx_rspin'),
        'fx_moon':(W,'黑边偏硬，照新刀光收软'),
        **many(W,'水浪、冰块、树根是大王招式共用的，黑边比新大王的特效粗，跟着新大王的画法收细','fx_sea fx_root fx_quake fx_fquake'),
        **many(K,'剑客的幻影剑舞，主人 12-29 定稿「别动」，不评','fx_rift fx_vcrack fx_space fx_glass fx_plat fx_crystal')},act='')
