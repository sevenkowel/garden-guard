# 只有英文名的图，按单词配中文，给报告和总览图看（认不全的词原样留着，跑本文件会列出来）
import re,os
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
SK=dict(re.findall(r'"key":"(\w+)","plant":"\w+","name":"([^"]+)"',open(R+'/public/js/cls/wardrobe.js').read()))
W=dict(l.split('=') for l in '''
beach=海滩 farm=农场 meadow=草地 mushroom=蘑菇 orchard=果园 snow=雪地 volcano=火山 day=白天 night=夜里 side=两边 wide=横图 tall=竖图 portrait=竖图 landscape=横图 river=小河
boss=大王 shield=护盾 break=打破 tank=坦克 aura=光环 crit=暴击 frost=冰霜 goo=黏液 heart=爱心 power=力量 reach=射程 ring=圈 guard=守护 haste=加速 heal=治疗 veil=面纱 sun=太阳 zap=电 gear=齿轮 lamp=灯 note=音符 paint=颜料 pizza=披萨 rune=符文 sauce=酱汁 spray=喷雾 breaker=破甲 earthwall=土墙 seed=种子 boom=爆开 whirl=旋风 cut=斩 star=星星 bolt=闪电箭
bomber=轰炸 bomb=炸弹 fire=火焰 shot=子弹 laser=激光 water=水 hit=打中 alarm=警报 aw=觉醒 bamboo=竹子 banana=香蕉 blizzard=暴风雪 boulder=大石头 camera=相机 flash=闪光 candy=糖果 scatter=散开 cannon=大炮 charm=迷惑 hearts=爱心 cherry=樱桃 dirt=泥土 mound=土堆 duo=双生 kumquat=金桔 sugar=糖 dust=尘土 earth=大地 spike=尖刺 elec=电 pillar=柱 fa=花 tornado=龙卷风 firework=烟花 fruit=水果 apple=苹果 lime=青柠 orange=橙子 gl=光 arrow=箭头 nova=新星 tracer=光线 vortex=漩涡 gold=金色 shatter=碎开 grape=葡萄 haw=山楂 needle=针 hex=咒印 mark=记号 ice=冰 lance=长枪 icicle=冰锥 jellyfish=水母 lightning=避雷 rod=针 ltn=雷 arc1=电弧1 arc2=电弧2 arc3=电弧3 beam=光束 impact=落点 scorch=焦痕 strike1=劈下1 strike2=劈下2 mini=小 rocket=火箭 muzzle=枪口 nut=坚果 wings=翅膀 pea=豌豆 peace=平安 pineapple=菠萝 popcorn=爆米花 burst=爆光 psn=毒 cloud=云 rage=发怒 regen=回血 route=路线 slow=减速 smoke=烟 speed=速度 lines=线 spore=孢子 stink=臭气 teleport=传送 ult=大招 holy=圣光 seal=印章 meteor=流星 vines=藤蔓 wheat=麦子 dart=飞镖 wisp=小光点 xp=经验 bubble=泡泡 corn=玉米
focus=瞄准 skill=技能 barrel=炮管 base=底座 slot=格子 empty=空 locked=锁着 chest=宝箱 orb=光球 up=升级 charge=蓄力 3b=3 own=自家版 mfoe=摩托怪 bm=炸弹怪 bp=豆豆怪 bt=坦克怪 badge=徽章 wall=墙 vine=藤 full=满 home=首页 scene=画面 balloon=热气球 diary=日记 fence=篱笆 podium=领奖台 shop=商店 tasks=任务 flag=旗子 sign=木牌 cal=日历 habit=习惯 expedition=派遣 forest=森林 mine=矿洞 ground=地面 cave=洞穴 market=集市 sand=沙地 sea=海 village=村子 walk=走路图 boy=男孩 girl=女孩
core=熔心 mech=机甲 pharaoh=法老 scarecrow=稻草人 king=王 shark=鲨鱼 captain=船长 wolf=狼 hard=困难 nm=噩梦 normal=普通 tomb=墓地 kaiju=巨兽 pool=泳池 mode=难度牌 guide=站位 stand=站好 deco=装饰 bush=灌木 deadtree=枯树 duck=鸭子 flower=花 lantern=灯笼 lilypad=荷叶 moon=月亮 rock=石头 tree=树 lvpad=关卡牌
castle=城堡 knight=骑士 sprite=精灵 mob=怪 mt=材料 iron=铁 powder=火药 wood=木头 pond=池塘 sn=雪地版 bench=工作台 board=告示牌 dead=枯树 gate=大门 green=绿树 med=医疗 pine=松树 range=靶场 sled=雪橇 sled2=雪橇2 store=仓库 tower=塔 ice2=冰2 back=返回 far=拉远 near=拉近 jump=跳 lock=锁 unlock=开锁 map=地图 paw=爪印 say=读一读 board6=棋盘 ft=战场 glow=光 pad=台子 tag=牌子
hero=主角 bow=弓 can=水壶 comet=彗星 hoe=锄头 hammer=锤子 set=套装 flame=烈焰 slingshot=弹弓 staff=法杖 sword=剑 thunder=雷 rake=钉耙 whip=鞭子 bag=背包 bg=背景 dg=地下城 arena=擂台 fight=战斗 plus=加号 all=全部 sel=选中 wear=穿着 pup=小角色 chick=小鸡 mush=蘑菇跑跑 foe=怪 pac=吃豆豆 e1=小怪1 e2=小怪2 run=突击队 me=自己 plane=飞机 elite=精英 item=道具 sky=天空 bomb=炸弹 road=马路 car=车 snake=贪吃蛇 brick=砖块 gun=枪 miner=矿工 jungle=斗兽棋 race=赛车 track=赛道 hill=越野 dig=挖洞 pipe=水管 door=门 ladder=梯子 stone=石头 cellar=地窖 lava=岩浆
card=卡牌 duel=对战 hall=海报 lesson=课 level=关卡 skin=皮肤 t=格子 pit=坑 bean=豆子 c=语文 e=英语 m=数学 char=生字 idiom=成语 look=看图 measure=量词 pair=词语 pinyin=拼音 poem=古诗 poly=多音字 word=词 abc=字母 animal=动物 body=身体 clothes=衣服 color=颜色 family=家人 food=食物 nature=自然 place=地点 school=学校 sport=运动 time=时间 weather=天气 add=加减 angle=角 big=大 chart=统计图 count=数数 decimal=小数 div=除法 fraction=分数 length=长度 money=钱 mul=乘法 shape=图形 weight=重量 q=好奇屋 egg=蛋 spoon=勺子 ask=提问 review=复习 sprint=口算 wrong=错题 ic=图标 learn=课堂 head=顶图 math=数学 w=单词图 cat=猫 dog=狗 elephant=大象 lion=狮子 tiger=老虎
cash=零花钱 coupon=奖励券 stamp=盖章 wait=等待 top=顶图 reward=奖励 wish=心愿 pin=图钉 astronaut=宇航员 hat=帽子 bowtie=领结 cape=披风 delta=特战 ace=王牌 assault=突击手 engineer=工程师 medic=医疗兵 radio=通讯兵 rookie=新兵 scout=侦察兵 dino=恐龙 crown=皇冠 headphones=耳机 ninja=忍者 pirate=海盗 rainbow=彩虹 santa=圣诞 shades=墨镜 shadow=影子 swordsman=剑客 wardrobe=衣橱 basic=普通 drop=空投 quest=任务 wave=波 theme=主题 magic=魔法 swat=特战 fx=特效
pedestal=底座 light=光 off=没亮 el=属性 poison=毒 role=定位 stun=眩晕 stage=舞台 th=主题卡框 r=蓝品质 sr=紫品质 ssr=金品质 s=小卡 lab=实验室 crack=裂开 ing=材料 jar=罐子 broom=扫把 sunflower=向日葵 on=亮着 puff=冒烟 secret=秘境 done=完成 n=普通 shiny=闪光 dex=图鉴 bank=银行 battle=对战 workshop=工坊 adv=冒险 tale=木剑传说 chess=棋局 coop=一起守 dgr=地下城 btn=按钮 go=出发 parent=家长
task=任务 admit=承认错误 bath=洗澡 boardgame=桌游 call=问候 elders=长辈 calm=冷静 ready=准备好 cook=做饭 together=一起 craft=手工 desk=书桌 dishes=洗碗 eye=眼保 photo=照片 hw=作业 laundry=洗衣 make=整理 bed=床 mental=口算 play=玩 sibling=兄弟 rubik=魔方 swim=游泳 teach=当小老师 affix=词缀 bond=羁绊 bounce=弹跳 grassroots=草根 mskill=怪技能 node=地图点 camp=营地 spring=弹簧 sskill=套装技能 eq=装备 cloth=衣服 vest=背心 straw=草帽 neck=项链 clover=四叶草 weapon=武器 token=信物 shoe=鞋 seedheart=种子心
life=生活 silver=银色 open=打开 move=动作 arms=手臂 piggy=存钱罐 half=半满 pop=弹框 plan=计划 retry=再来 weekend=周末 60=60分钟 badminton=羽毛球 tennis=网球 fast=快走 ui=界面 dungeon=地下城 key=钥匙 study=学习 vs=对阵 world=世界 boss1=大王1 gift=礼物 brothers=兄弟 honest=诚实 upgrade5=升级5 bar=底栏 tab=页签 none=没有 gt=天赋树 gx=成长 growth=成长 praise=夸奖 lv=等级 check=打勾 medal=奖牌 news=更新 ob=建档 st=属性 atk=攻击 critdmg=暴伤 def=防御 dodge=闪避 hp=血量 spd=速度 tg=标签 team=队伍 tier=段位 bronze=铜 mvp=最佳 swap=交换 plant=植物 week=周报 rosette=花结 wh=大喇叭 zd=怪物详情 stat=数值 zdex=怪物图鉴
soft=战斗背景 front=近景 z=大雾之城 panel=板子 ball=光球 crack=裂缝 evil=邪光 fquake=火震 mhit=魔法打中 missile=飞弹 palm=掌 quake=地震 root=树根 rslash=红刀光 rspin=红旋风 slash2=刀光2 smash=重击 spin=旋转 spin2=旋转2 thrust=突刺 burst2=爆光2 sk=技能特效 mf=怪的招 bn=大字 b=建筑 track=赛道'''.split())
FULL=dict(l.split('=') for l in '''task_eye_ex=眼保健操 bt_q_btn=答题按钮 bn_w_tank=大字·坦克波 bn_shield_break=大字·破盾 cal_empty_day=日历·没做的一天 fx_fa_tornado=花旋风 e_home=英语·家里 m_big=数学·大数 c_look=语文·形近字 c_pair=语文·反义词 lab_stage_e=实验室·舞台·史诗 st_range=属性·射程 cat_life=分类·生活 cat_star=分类·星星 sport_walk_fast=运动·快走 gx_growth=成长记录 set_seedheart_ring=套装·种子心·戒指 jungle_board=斗兽棋·棋盘 gold_miner=黄金矿工 fx_hex_mark=咒印 fx_lightning_rod=避雷针 fx_ltn_arc1=电弧1 fx_ltn_arc2=电弧2 fx_ltn_arc3=电弧3 boss_core_mech=大王·机甲核心 boss_sand_pharaoh=大王·沙漠法老 boss_scarecrow_king=大王·稻草人王 boss_shark_captain=大王·鲨鱼船长 boss_wolf_king=大王·狼王 lab_egg_crack=实验室·蛋裂开 star_rock=流星石 fx_gl_nova=光爆开 bg_landscape=老背景（横图） bg_portrait=老背景（竖图） guide_stand=怎么站 deco_tomb=装饰·墓碑 sn_tomb=雪地版·墓碑 th_mech_r=主题卡框·机甲·蓝品质 th_swat_r=主题卡框·特战·蓝品质 bag_slot=背包格子 focus_ring=瞄准圈 ui_xp_orb=经验光球 mode_normal=难度牌·普通 bg_day=菜地背景（白天） bg_farm=老农场地图 bg_night=老夜里地图 bag_bg=背包背景 bag_all=背包全部 pop_plan=弹框：计划 fruit=水果 ground=地面 boss=大王 shaman=巫师 stump=树桩'''.split())
FOE={'grunt':dict(f='尖帽小鬼',s='齿轮小兵',w='小海盗',i='雪地小妖',z='骷髅小兵'),'stump':dict(f='树桩守卫',s='石像守卫',w='龟壳卫士',i='熔岩石人',z='黑甲卫兵'),'shaman':dict(f='蘑菇巫师',s='钟楼法师',w='水母巫师',i='霜火法师',z='墓地巫师'),'bee':dict(f='刺刺蜂',s='发条鸟',w='飞鱼',i='冰晶蝠',z='幽灵灯')}
TASK=dict(re.findall(r"key: '(\w+)', label: '([^']+)', cat:",open(R+'/public/js/data.js').read()))
OLD=dict(bamboo_hat='竹斗笠',flower_crown='花环',mini_crown='小皇冠',bowtie='领结',cape='披风',gold='金色装扮',ice='冰雪装扮',shades='墨镜',shadow='影子装扮',rainbow='彩虹装扮',santa='圣诞装扮',astronaut='宇航员',headphones='耳机',pirate='海盗',ninja='忍者',dino='恐龙',swordsman='剑客',delta_ace='特战·王牌',delta_captain='特战·队长',delta_smoke='特战·烟雾兵')
def cn(n,path='',left=None):
    if path=='zombies/boss_bat': return '暗夜大王' # 和小怪扑翅怪的代号都叫 bat
    if re.search('[\u4e00-\u9fff]',n): return n
    if '/dun/' in '/'+path:
        m=re.fullmatch(r'(?:hue_)?(?:([swiz])_)?(grunt|stump|shaman|bee)',n)
        if m: return FOE[m[2]][m[1] or 'f']
    if n in FULL: return FULL[n]
    if n.startswith('task_') and n[5:] in TASK: return '任务·'+TASK[n[5:]]
    if n.startswith('skin_') and n.count('_')>=2:
        a,b=n[5:].rsplit('_',1)
        if a in OLD: return OLD[a]+'·'+W.get(b,b)
    if n in OLD: return OLD[n]
    n0=n
    if '/play/' in '/'+path:
        n=re.sub('^(track|hill)_far',lambda m:m[1]+'_远景',n)
        for a,b in(('snow_','雪球兄弟_'),('bomb_','炸弹人_'),('jump_','往上跳_'),('tower_','闯塔_'),('road_','过马路_'),('brick_','打砖块_'),('bubble_','泡泡_'),('tank_','花盆守卫队_')):
            if n.startswith(a): n=b+n[len(a):]
    m=re.match(r'fx_sample_(\w+)',n)
    if m: return SK.get(m[1],m[1])+'的子弹和打中'
    s=re.sub(r'^bg\d?_','战场_',n) if n[:2]=='bg' else n
    s=re.sub(r'^(fx|task|skin|hero|cskin|ex)_',{'fx_':'','task_':'','skin_':'','hero_':'主角_','ex_':'远征装备_','cskin_':'炮台皮肤_'}.get(re.match(r'\w+?_',s)[0],'') if re.match(r'(fx|task|skin|hero|cskin|ex)_',s) else '',s)
    o=[]
    for t in s.split('_'):
        if re.search('[\u4e00-\u9fff]',t) or t.isdigit(): o.append(re.sub(r'(\d)n$',r'\1（夜里）',t));continue
        m=re.fullmatch(r'([a-z]+)(\d*)(n?)',t); w=W.get(t) or (m and m[1] in W and W[m[1]]+m[2]+('夜' if m[3] else '')) or None
        if not w:
            if left is not None: left.setdefault(t,n)
            return n0
        o.append(w)
    return '·'.join(o) if o else n
if __name__=='__main__':
    import json,sys;sys.path.insert(0,os.path.dirname(__file__))
    import groups; V=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/verdicts.json')); L={};k=0
    for g in groups.build():
        if g['id'] in('W9','Z1'): continue
        for i in g['items']:
            if i['id'] in V and V[i['id']][0]!='留用': k+=1; cn(i['id'].split('/')[-1] if not re.search('[\u4e00-\u9fff]',i['name']) else i['name'],i['id'],L)
    print(k,'件；没认出的词',len(L),L)
