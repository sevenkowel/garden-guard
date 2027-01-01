# 冒险
def fill(g,many,R,W,K):
    g('B1',K,'12-25 新画的，每只一个主意、出招和平时差别大，缩小也认得出',{
        **many(R,'又是绿皮小僵尸换一身衣服，和旁边的甲虫、螃蟹、陶罐比最没新意，也和「杂物变怪」的新方向不合','mon_diver_old mon_lantern mon_lava_zombie mon_lifeguard mon_mower mon_rain'),
        'zombies/boss_wolf_king':(R,'偏写实的大狼人，肌肉和毛画得太细，手机上一团灰，和别的圆脸大王不是一套'),
        'zombies/boss_core_mech':(W,'零件太碎，脸只有一点点，头要放大一点、胸前的花纹减少'),
        'zombies/boss_shark_captain':(W,'平时那张人缩得比别的小一圈，要按同样高度重新切'),
        'zombies/boss_sand_pharaoh':(W,'两张大小不一样，换图会缩一下，要对齐'),
        'zombies/boss_scarecrow_king':(W,'出招那张人小一圈，要对齐'),
        'zombies/mon_thorn_knight':(W,'整个又暗又绿，夜里的地图上看不见脸，眼睛和边缘提亮'),
        'zombies/mon_scarab':(W,'出招那张虫子比平时小一半，换图会跳')},act='只有「平时、出招」两张。补走路 2～4 格、挨打、倒下；大王再补蓄力、收回、发怒')
    old='11-19 最早的战场：中间一大片平涂的横条，两边的树、栅栏像贴上去的，比 12-25 新画的困难、噩梦地图差一截；普通难度偏偏是孩子看得最多的'
    rep='12-12 用竖版的东西一排排复制成的横版：同一棵树隔一段来一次，最上面一条颜色对不上，有一道横缝'
    g('B3',K,'有自己的光和颜色，中间留得出打怪的地方',{
        **many(R,old,'day_tall night_tall kaiju_tall'),**many(R,rep,'day_wide night_wide kaiju_wide tomb_wide'),
        'adventure/pool_wide':(R,'水面中间糊成一片，上下岸边是拼出来的，最底下还露出一条水'),
        **many(W,'竖版画得可以，但比新地图短一截，长屏手机上要拉大；按新尺寸往上补一段','pool_tall tomb_tall'),
        **many(W,'地面太暗，深色的怪站上去看不清，地面提亮两成','hard_night_tall hard_night_wide nm_night_tall nm_night_wide nm_kaiju_tall nm_kaiju_wide'),
        **many(W,'橙色太艳、铺满整屏，刺眼，也压住了橙色的怪和火，降鲜艳度','hard_tomb_tall hard_tomb_wide'),
        **many(W,'只有 90 像素高，难度按钮上放大就糊，用原图重新出 192 像素','mode_hard mode_nm mode_normal')})
    g('B4',K,'四格示范动作清楚，男孩女孩都有，脸和衣服一致',{
        'adventure/guide_stand':(W,'一条图里塞四样东西，手机上每样只有指甲盖大，拆成三张分开摆')},act='')
    ds='只有 128 像素，脚下影子连着一圈浅色毛边，深色地面上看得见'
    g('B5',K,'12-25 的三格特效有炸开有散掉；台子立体好认',{
        **many(W,ds,'deco_bush deco_deadtree deco_duck deco_flower deco_lilypad deco_moon deco_rock deco_tomb deco_tree deco_volcano'),
        'adventure/deco/deco_star':(R,'星星底下带着一团棕色脏影子，天上的星星不该有影子'),
        'adventure/deco/deco_lantern':(W,'灯笼左边和柱子顶贴着图边，像被切了一刀，重新切'),
        'adventure/lvpad_flag':(W,'红丝带是平涂的，和旁边石台、木桩的厚重画法不搭，补明暗和布纹')},act='')
