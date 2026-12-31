// 生成植物、Boss、新怪物（12-14）台词的语音（2026-12-13 第二版：豆包语音合成 3.0，云端）
// 台词在 public/js/learn/lines.js；输出 public/sprites/voice/line/<key>_<场合><序号>.mp3（Boss 是 b_<key>_…），和读题语音一样要传服务器
// 密钥：火山引擎控制台「API 管理」建的 API Key，存在 garden-guard/.tts-key（只放这一串，已在 .gitignore 里，不进仓库）
// 每株植物按性格分一类声音（ROLE），同一类里按名字挑音色、微调音高和语速，听起来互相不一样；大招、胜利再加语气说明
// 改过的台词 / 声音才重新生成（index.json 记着每个文件的配置）。只发台词文字给豆包，不发别的
// 用法：node scripts/gen-voice-lines.mjs [--only pea,cherry] [--dry]（--dry 只打印要生成什么、多少字）
// 接口：https://docs.volcengine.com/docs/doubao-voice/seed-tts-3-0-http-streaming
import fs from 'node:fs';
import path from 'node:path';
import { root, billChars, yuan, runAll, voiceId } from './doubao-tts.mjs';
const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const ONLY = (args[args.indexOf('--only') + 1] || '').split(',').filter((x) => args.includes('--only') && x);
// lines.js 引了 sound.js、platform.js（要浏览器），这里只要数据：去掉 import 再加载
const src = fs.readFileSync(path.join(root, 'public/js/learn/lines.js'), 'utf8').replace(/^import .*$/mg, '');
const { SKIN_LINES } = await import('../public/js/learn/skin-lines.js');
const { PLANT_LINES, BOSS_LINES, MOB_LINES, voiceFile } = await import(`data:text/javascript,${encodeURIComponent(src)}`);

// ---------- 声音：每一类给 1～3 个豆包 3.0 官方音色（音色列表：docs.volcengine.com/docs/doubao-voice/voice-list-3-0-1；没用模仿动画角色的音色），speed / pitch 是这一类的基准 ----------
// instr：给豆包的语气说明（voice_settings.instructions）
const ROLES = {
  boy: { ids: ['multi_male_kailangdidi_v3_uranus_bigtts', 'multi_male_liangsangmengzai_v3_uranus_bigtts'], speed: 1.08, pitch: 0, instr: '活泼调皮的小男孩，元气满满' },
  girl: { ids: ['multi_female_huoliyingxiao_nv_v3_uranus_bigtts', 'multi_female_qiaopinv_v3_uranus_bigtts', 'multi_female_tuanzi_v3_uranus_bigtts'], speed: 1.05, pitch: 0, instr: '开朗可爱的小女孩，声音甜' },
  cute: { ids: ['multi_female_xiaoxue_v3_uranus_bigtts', 'multi_male_lanyinmianbao_v3_uranus_bigtts', 'multi_female_tuanzi_v3_uranus_bigtts'], speed: 1.0, pitch: 1, instr: '软萌的卡通小精灵，奶声奶气' },
  teen_m: { ids: ['multi_male_yangguangqingnian_v3_uranus_bigtts', 'multi_male_taocheng_v3_uranus_bigtts', 'multi_male_m191_v3_uranus_bigtts'], speed: 1.05, pitch: 0, instr: '自信的阳光少年，干脆利落' },
  teen_f: { ids: ['multi_female_wenrouxiaoya_v3_uranus_bigtts', 'multi_female_xiaohe_taiwan_v3_uranus_bigtts'], speed: 0.95, pitch: 0, instr: '灵动的少女，清亮温柔' },
  gentle_f: { ids: ['multi_female_wenroushunv_v3_uranus_bigtts', 'multi_female_shaoergushi_v3_uranus_bigtts', 'multi_female_zhixingnv_v3_uranus_bigtts'], speed: 0.95, pitch: 0, instr: '温柔的大姐姐，暖暖的，慢一点' },
  uncle: { ids: ['multi_male_youyoujunzi_v3_uranus_bigtts', 'multi_male_ruyayichen_v3_uranus_bigtts'], speed: 0.95, pitch: 0, instr: '憨厚可靠的大叔，稳稳的' },
  hero: { ids: ['multi_male_qingcang_v3_uranus_bigtts', 'multi_male_yizhipiannan_v3_uranus_bigtts'], speed: 1.0, pitch: 0, instr: '热血的英雄，正气、有力量' },
  deep: { ids: ['multi_male_xuanyijieshuo_v3_uranus_bigtts', 'multi_male_qingcang_v3_uranus_bigtts'], speed: 0.92, pitch: -1, instr: '低沉霸气的巨龙，威风' },
  sage: { ids: ['multi_male_shenyeboke_v3_uranus_bigtts', 'multi_male_ruyayichen_v3_uranus_bigtts'], speed: 0.92, pitch: 0, instr: '神秘的老法师，慢条斯理，有点得意' },
  villain: { ids: ['multi_male_xuanyijieshuo_v3_uranus_bigtts', 'multi_male_qingcang_v3_uranus_bigtts'], speed: 0.95, pitch: -1, instr: '凶巴巴的反派大魔王，嚣张' },
  sly: { ids: ['multi_male_yizhipiannan_v3_uranus_bigtts', 'multi_male_m191_v3_uranus_bigtts'], speed: 1.0, pitch: 0, instr: '阴阳怪气的狡猾反派，坏笑' },
  comic: { ids: ['multi_male_lanyinmianbao_v3_uranus_bigtts', 'multi_male_liangsangmengzai_v3_uranus_bigtts'], speed: 1.0, pitch: 0, instr: '搞笑的反派，有点怂，夸张' },
  boss: { ids: [], speed: 1, pitch: 0, instr: '' },
};
// 每株植物是哪一类（没写到的按名字猜：豌豆男孩、坚果大叔、花女孩、蘑菇软萌、星星少年）
const ROLE_OF = {
  boy: 'pea fire_pea spring hug_pea paint_pea double_pea star_pea sun_pea triple_pea comet blaze_pea candy_pea bamboo_pea shroom_rocket rocket cherry_pea popcorn grape_gatling bamboo_rocket trampoline',
  girl: 'sunflower kindbell smile_flower dawn_flower twin_sun big_sun love_flower bubble_flower dandelion windmill_flower sakura candy_castle',
  cute: 'peace_apple brush star bunny_grass moon_rabbit unicorn_grass jelly_shroom puff_nut picnic_shroom magic_shroom giant_shroom glow_shroom wish_star cherry honey_hive popcorn_dragon pizza_shroom pitcher_plant',
  teen_m: 'scholar_pea timer_pea iron_pea spore_pea toxic_pea galaxy_pea cannon_shroom solar_pea sakura_samurai thunder_bunny lemon_battery mecha_pea space_rocket cosmic_gatling steam_pea inventor_shroom genius_star muse_star focus_star super_star star_nut thunder_shroom bomb_nut rainbow_pea polite_pea',
  teen_f: 'heart clockflower sprout melody_shroom rainbow_flower aurora angel_star growth_flower crystal_shroom hourglass_flower ice_pea masterpiece moon_flower',
  gentle_f: 'company family_sun harmony_bell lotus lantern happy_home butter_sun gold',
  uncle: 'nut broom chef cozy_nut calm_nut clay_nut coach_nut guard_nut sun_nut mush_nut tall_nut family_chef panda_bamboo bounce_nut cactus_nut golden_nut shield corn fruit_cannon lava_coconut pineapple_bomb',
  hero: 'tank_pea wall_nut meteor_nut frost_nut fortress guardian pumpkin_knight dragon dragon_fire phoenix thunder_phoenix sun_king sun_god crown',
  deep: 'volcano_nut ice_dragon star_dragon shroom_castle',
  sage: 'wizard archmage wisdom_star midas',
  villain: '', sly: '', comic: '',
  boss: '', // Boss 不归类，见 BOSS_CAST
};
// 12-14 新怪物（MOB_LINES，m:key）：小怪按性格分
// 12-19 双生植物
for (const [r, ks] of Object.entries({ boy: 'duo_lychee duo_pepper', uncle: 'duo_lotus_root duo_roast_yam', girl: 'duo_haw_stick duo_kumquat', teen_f: 'duo_mint duo_snow_apple', cute: 'duo_konjac', gentle_f: 'duo_snow_pear', teen_m: 'duo_passion', hero: 'duo_wheat' })) ROLE_OF[r] += ' ' + ks;
// 12-26 小游戏限定
for (const [r, ks] of Object.entries({ boy: 'run mush five snow match2 moto jump', girl: 'match bubble bubble2 duo', cute: 'go link pac', teen_m: 'slice plane brick2 plane2 race', teen_f: 'snow2', gentle_f: 'all', uncle: 'tank gold box road mush2 bomb2 hill pipe high', hero: 'tank2 jungle bomb', sage: 'xq sudoku', comic: 'pac2 run2 snake dig' })) ROLE_OF[r] += ' ' + ks.split(' ').map((k) => `gp_${k}`).join(' ');
const MOB_ROLE = {
  comic: 'cellar_pumpkin mush_toad farm_cabbage beach_crab',
  cute: 'cellar_worm mush_jelly ice_snowball lava_slime orchard_worm snow_yeti',
  sly: 'cellar_scarecrow cellar_crow lava_lizard farm_mole orchard_hornet moon_lantern',
  uncle: 'mush_snail ice_walrus meadow_stump volcano_turtle',
  sage: 'mush_shaman moon_owl',
  boy: 'ice_hedgehog castle_hound meadow_squirrel beach_gull snow_husky',
  teen_f: 'ice_sprite',
  girl: 'lava_moth volcano_ember',
  deep: 'lava_golem',
  villain: 'castle_gargoyle',
  teen_m: 'castle_mage',
  hero: 'castle_drummer',
};
// 12-24 冒险困难 / 噩梦的新怪
for (const [r, ks] of Object.entries({ comic: 'rain mower crab jackbox diver_old', cute: 'pumpkin pillow_ghost jar rocketbug', sly: 'scorpion mantis eel', uncle: 'mudsnail scarab lobster', boy: 'armadillo mole flyfish meteor', girl: 'centipede', teen_m: 'lifeguard beetle', hero: 'thorn_knight terracotta', deep: 'lava_zombie croc stone_guard', sage: 'mummy', villain: 'drill' })) MOB_ROLE[r] += ' ' + ks.split(' ').map((k) => `adv_${k}`).join(' ');
MOB_ROLE.uncle += ' adv_lantern';
for (const [r, ks] of Object.entries(MOB_ROLE)) ROLE_OF[r] += ' ' + ks.split(' ').map((k) => `m:${k}`).join(' ');
const roleMap = Object.fromEntries(Object.entries(ROLE_OF).flatMap(([r, s]) => s.split(' ').map((k) => [k, r])));
const guess = (k) => (/pea|gatling/.test(k) ? 'boy' : /nut/.test(k) ? 'uncle' : /flower|sun/.test(k) ? 'girl' : /shroom/.test(k) ? 'cute' : 'teen_m');
// 个别角色的语气（盖在类别的说明前面）
const MOOD = {
  polite_pea: '彬彬有礼，客客气气', calm_nut: '慢悠悠，一点都不急', volcano_nut: '脾气暴躁，憋着火', 
  timer_pea: '干脆利落，像报时', coach_nut: '像体育老师喊口号', guard_nut: '坚定，不为所动', clockflower: '急急忙忙，像闹钟',
  spore_pea: '调皮，憋着坏笑', thunder_shroom: '气鼓鼓的', bomb_nut: '暴躁，噼里啪啦', mecha_pea: '像机器人，一板一眼',
  'm:mush_snail': '慢吞吞，拖着长音', 'm:adv_mudsnail': '慢吞吞，拖着长音', 'm:adv_lantern': '胆小，声音有点发抖', 'm:adv_mummy': '刚睡醒，迷迷糊糊', 'm:adv_jackbox': '神神秘秘又爱笑', 'm:adv_pillow_ghost': '委屈巴巴，幽幽的', 'm:adv_drill': '像机器人，一板一眼', 'm:adv_scorpion': '压低声音，不怀好意',
  'm:lava_golem': '笨重，一个字一个字地说', 'm:castle_drummer': '像喊口号，有节奏',
  'm:castle_mage': '有点紧张又想显摆的小学徒', 'm:moon_owl': '慢悠悠，神秘', 'm:moon_lantern': '幽幽的，有点吓人又有点调皮',
  'm:farm_mole': '压低声音，鬼鬼祟祟', 'm:cellar_crow': '尖声尖气', 'm:orchard_hornet': '气呼呼的',
};
// 12-24 用户：Boss 的声音都一样 → 35 个 Boss 一个一个定：嗓子、音高、语速、性格、音效（FX）、开口前的小动作（豆包的情感标签，docs 6561/2841631）
// 加新 Boss 就在这里加一行，别和同一张地图的撞；跑完用 python3 scripts/check-boss-voice.py 看有没有听着像的
const LOUD = 'loudnorm=I=-16:TP=-1.5'; const BIG = 'aresample=24000,asetrate=19200,aresample=24000,atempo=1.18,bass=g=4'; const HALL = 'aecho=0.8:0.75:70|140:0.35|0.2';
const ROBOT = "aresample=24000,afftfilt=real='hypot(re,im)':imag='0':win_size=512:overlap=0.75,chorus=0.7:0.9:40:0.4:0.25:2";
const FX = { none: '', big: BIG, hall: HALL, bighall: `${BIG},${HALL}`, cave: 'aecho=0.8:0.7:120|260:0.35|0.2', robot: ROBOT, robohall: `${ROBOT},${HALL}`, radio: 'highpass=f=420,lowpass=f=3300,acrusher=bits=9:mix=0.4',
  twin: 'aresample=24000,asplit[a][b];[b]asetrate=18000,aresample=24000,atempo=1.3333,adelay=45[c];[a][c]amix=inputs=2:normalize=0', ghost: 'aresample=24000,chorus=0.6:0.9:50|65:0.4|0.3:0.3|0.4:2|1.5,aecho=0.8:0.7:180|320:0.3|0.18', water: 'aresample=24000,lowpass=f=2600,vibrato=f=5:d=0.25,aecho=0.8:0.7:45:0.4' };
const BOSS_CAST = { // [嗓子, 音高, 语速, 音效, 开口前, 性格]
  cellar: ['male_ruyayichen', -6, 0.84, 'cave', 'scoffs', '沙哑的怪老头，阴阳怪气，酸溜溜地挖苦人'],
  mushroom: ['male_yizhipiannan', 2, 0.88, 'ghost', 'chuckles', '尖细苍老的老巫师，念咒一样，阴森地怪笑'],
  ice: ['male_shenyeboke', -1, 0.8, 'hall', 'exhales sharply', '冷得没有一点感情，慢慢地、轻轻地说，寒气逼人'],
  lava: ['male_yangguangqingnian', -6, 0.98, 'big', 'shouting', '脾气火爆，憋不住火，吼着说话'],
  castle: ['male_qingcang', -3, 0.84, 'hall', '', '高高在上的皇帝，威严庄重，不怒自威，一字一顿'],
  giant: ['male_youyoujunzi', -8, 0.8, 'big', 'groans', '又笨又重的巨人，一个字一个字往外砸'],
  batking: ['male_xuanyijieshuo', 1, 0.94, 'ghost', 'chuckles', '优雅又阴森的吸血鬼贵族，冷笑'],
  kraken: ['male_ruyayichen', -3, 0.86, 'water', 'inhales deeply', '从深海里慢慢浮上来的怪物，声音湿漉漉的，阴沉'],
  houqing: ['male_shenyeboke', -4, 1.0, 'none', 'laughs', '爱捣乱的盖章狂魔，闹腾、得意、大声嚷嚷，一边盖章一边坏笑'], // 2027-01-01 从「贴着耳朵小声说」（whispering，0.82）换过来，那一版的文件是 …b.mp3
  hanba: ['male_yizhipiannan', -2, 1.08, 'none', 'shouting', '热浪里走出来的魔将，暴躁傲慢，看不起所有人'],
  yinggou: ['male_m191', -5, 0.95, 'big', 'laughs', '好战的古代武将，狂妄豪横，越打越兴奋'],
  jiangchen: ['male_yizhipiannan', -6, 0.78, 'cave', 'sighs', '活了几万年的老祖宗，苍老浑厚，慢条斯理'],
  stonefist: ['male_taocheng', -8, 1.0, 'big', 'shouting', '粗野的岩石怪兽，扯着嗓子吼'],
  clipper: ['male_taocheng', 2, 1.04, 'robot', 'laughs', '拿着大钳子的坏蛋，得意地大笑'],
  curlhorn: ['male_yangguangqingnian', -4, 1.05, 'cave', 'exhales sharply', '莽撞冲动，像公牛一样喘着粗气'],
  bluemail: ['male_xuanyijieshuo', -7, 0.8, 'ghost', '', '没有感情的蓝甲大王，每个字都像判决'],
  nightcap: ['male_shenyeboke', 1, 0.76, 'ghost', 'yawns', '像在催眠，越说越慢，迷迷糊糊又让人发毛'],
  snail: ['male_youyoujunzi', -3, 0.72, 'none', 'sighs', '懒洋洋地拖长音，什么都不急，暗暗得意'],
  pillow: ['male_ruyayichen', -1, 0.82, 'none', 'yawns', '慵懒软绵绵的大叔，哄人睡觉，温柔里藏着坏'],
  phone: ['male_m191', -1, 1.0, 'radio', 'chuckles', '油嘴滑舌的推销员，压着嗓子一步一步引诱人'],
  tv: ['male_yangguangqingnian', 1, 1.1, 'radio', 'excited', '停不下来的电视购物主持人，亢奋夸张'],
  chips: ['male_lanyinmianbao', -5, 0.95, 'big', 'chuckles', '贪吃的大胖子，嘴里塞满零食，嘟嘟囔囔'],
  king: ['male_xuanyijieshuo', -4, 0.82, 'bighall', 'laughs', '所有坏习惯的老大，最终大魔王，低沉浑厚，压迫感最强'],
  bat: ['male_m191', 3, 1.0, 'cave', 'chuckles', '深夜不睡的坏家伙，尖声尖气，阴笑'],
  mech: ['male_taocheng', -3, 0.95, 'robot', '', '冰冷的机甲，报告一样一板一眼'],
  scarecrow_king: ['male_ruyayichen', 2, 1.04, 'hall', 'laughs', '雷雨里发疯的稻草王，沙哑，疯疯癫癫'],
  wolf_king: ['male_qingcang', 1, 0.96, 'big', 'exhales sharply', '野性十足的狼王，压着嗓子低吼'],
  shark_captain: ['male_m191', -2, 1.02, 'water', 'laughs', '豪爽粗犷的海盗船长，嗓门大'],
  sand_pharaoh: ['male_shenyeboke', -7, 0.76, 'hall', 'inhales deeply', '沉睡了三千年的法老，干哑，像念古老的咒语'],
  twin_dragon: ['male_yizhipiannan', -1, 1.0, 'twin', 'shouting', '两个脑袋抢着一起吼，凶巴巴'],
  thorn_queen: ['female_zhixingnv', -2, 0.88, 'hall', 'scoffs', '高傲冷艳的女王，谁都不放在眼里'],
  nightmare_horse: ['female_xinlingjitang', -3, 0.8, 'ghost', 'whispering', '噩梦里飘来的女声，幽幽的，又轻又近'],
  angler_king: ['male_lanyinmianbao', -2, 0.8, 'water', 'chuckles', '深海里提灯钓人的大胖鱼，慢悠悠，坏心眼'],
  jade_dragon: ['male_qingcang', -8, 0.74, 'bighall', 'groans', '石头做的万年老龙，沉得像山在说话'],
  core_mech: ['male_qingcang', -4, 0.9, 'robohall', '', '来自外星的机甲之王，冷漠地宣布命令'],
};
// 单独定了音色的（12-13 用户从候选里挑的）：盖掉类别的音色、语速和说明
const PICK = {
  ice_pea: { vid: 'multi_male_yangguangqingnian_v3_uranus_bigtts', speed: 0.88, pitch: 0, instr: '冷静、酷酷的少年感，说话不紧不慢，声音自然放松，像在雪地里轻声说话，不要播音腔' },
  wizard: { vid: 'multi_male_yizhipiannan_v3_uranus_bigtts', speed: 0.95, pitch: 0, instr: '神秘又有点调皮得意的老魔法师，声音稍低但有起伏，抑扬顿挫像在念咒语，带一点坏笑，有戏剧感，不要平淡' },
  archmage: { vid: 'multi_male_yizhipiannan_v3_uranus_bigtts', speed: 0.95, pitch: 0, instr: '神秘又有点调皮得意的大法师，提着灯笼，声音稍低但有起伏，抑扬顿挫像在念咒语，有戏剧感，不要平淡' },
  panda_bamboo: { vid: 'multi_male_lanyinmianbao_v3_uranus_bigtts', speed: 0.85, pitch: 0, instr: '慵懒、懒洋洋的，像刚睡醒，慢吞吞拖着长音，有点憨，嘴里还嚼着竹子，自然不做作' },
};
// 12-26 新皮肤（SKIN_LINES）：一件一个声音 —— [哪一类, 性格]，和它原来那株的声音不一样，听得出换了人
const SKIN_CAST = {
  dasheng: ['teen_m', '机灵神气的猴王，天不怕地不怕，尾音上扬'], nezha: ['boy', '脚踩火轮的小英雄，急性子，脆生生'], erlang: ['hero', '冷静威严的神将，说话利落'], dragonking: ['deep', '摆架子的海龙王，慢悠悠，有点傲'], ironfan: ['gentle_f', '优雅又有点小脾气的公主'], bullking: ['uncle', '粗声粗气的大力士，豪爽大笑'],
  trex: ['boy', '装凶的小恐龙，其实很可爱'], trice: ['hero', '倔脾气的三角龙，一根筋'], stego: ['uncle', '慢吞吞、憨憨的，不慌不忙'], ptero: ['teen_f', '爱飞的飞行员，轻快'], ankylo: ['deep', '闷声闷气的大铁锤，沉稳'], hatch: ['cute', '刚出壳的小宝宝，奶声奶气，又想逞强'],
  mthunder: ['teen_m', '机甲驾驶员，像在播报，带电的兴奋'], mfalcon: ['teen_f', '干练的女飞行员，冷静'], mshield: ['uncle', '可靠的守门人，踏实'], mdrill: ['boy', '爱钻研的小工程师，劲头十足'], mbee: ['girl', '小蜜蜂一样，又快又尖，俏皮'], mpolar: ['sage', '冷静的极地队员，声音低，不紧不慢'],
  sassault: ['boy', '冲在最前面的小队员，热血'], smedic: ['gentle_f', '温柔的医疗兵，让人安心'], sscout: ['teen_f', '压低声音，悄悄话一样'], sbomber: ['teen_m', '急脾气的爆破手，噼里啪啦'], sguard: ['hero', '一板一眼的哨兵，铿锵有力'], scaptain: ['uncle', '有威信的队长，喊口令'],
  pcaptain: ['hero', '豪爽的老船长，大嗓门'], poctopus: ['girl', '手忙脚乱又能干的大副，说话快'], pshark: ['boy', '嘴馋的小鲨鱼，坏笑'], pmermaid: ['gentle_f', '唱歌一样，柔柔的'], pmimic: ['sage', '守财的宝箱，贼兮兮，得意'], pdiver: ['uncle', '闷在头盔里说话，慢慢的'],
  moonwitch: ['girl', '调皮的小魔女，神神秘秘'], icequeen: ['teen_f', '高冷的女王，轻声，字字清楚'], roseprincess: ['girl', '骄傲又甜的公主'], rainbowknight: ['hero', '守信用的骑士，真诚坚定'], candymagic: ['cute', '爱变魔术的小机灵鬼，夸张'], moondancer: ['gentle_f', '月光下跳舞，轻轻的，像说晚安'],
};
const KIND_MOOD = { in: '', ult: '大声喊出来，充满气势', win: '开心得意', half: '被激怒了，愤怒地咆哮，气势变得更强', sk: '得意，调皮地喊出来' };
// 同一类里按名字挑音色，音高 / 语速再各偏一点，名字不同听起来就不一样
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function voiceOf(id, kind) {
  if (id.startsWith('b:')) {
    const c = BOSS_CAST[id.slice(2)]; if (!c) throw new Error(`${id} 还没定声音：在 BOSS_CAST 里加一行`);
    return { role: 'boss', vid: voiceId(c[0]), pitch: c[1], speed: c[2], instr: [c[5], '动画片里的反派 Boss，有压迫感，有戏，不要播音腔', KIND_MOOD[kind]].filter(Boolean).join('，'), af: [FX[c[3]], LOUD].filter(Boolean).join(','), tag: c[4] ? `[${c[4]}]` : '' };
  }
  const SC = id.startsWith('s:') ? SKIN_CAST[id.slice(2)] : null; if (id.startsWith('s:') && !SC) throw new Error(`${id} 还没定声音：在 SKIN_CAST 里加一个`);
  const r = SC?.[0] || roleMap[id] || guess(id); const R = ROLES[r]; const h = hash(id);
  const P = PICK[id];
  if (P) return { role: r, vid: P.vid, pitch: P.pitch, speed: P.speed, instr: [P.instr, KIND_MOOD[kind]].filter(Boolean).join('，') };
  const vid = R.ids.length ? R.ids[h % R.ids.length] : null;
  const pitch = Math.max(-12, Math.min(12, R.pitch + (r === 'boss' ? -((h >>> 4) % 3) : ((h >>> 4) % 5) - 2)));
  const speed = +(R.speed + (((h >>> 8) % 5) - 2) * 0.03).toFixed(2);
  const instr = [SC ? SC[1] : MOOD[id], R.instr, KIND_MOOD[kind]].filter(Boolean).join('，');
  return { role: r, vid, pitch, speed, instr };
}

const jobs = [];
for (const [k, L] of Object.entries(PLANT_LINES)) for (const kind of ['in', 'ult', 'win']) (L[kind] || []).forEach((t, i) => jobs.push({ name: `${k}_${kind}${i}`, id: k, kind, text: t }));
for (const [k, L] of Object.entries(SKIN_LINES)) for (const kind of ['in', 'sk', 'win']) L[kind].forEach((t, i) => jobs.push({ name: `s_${k}_${kind}${i}`, id: `s:${k}`, kind: kind === 'sk' ? 'ult' : kind, text: t }));
for (const [k, L] of Object.entries(MOB_LINES)) for (const kind of ['in', 'sk']) (L[kind] || []).forEach((t, i) => jobs.push({ name: `m_${k}_${kind}${i}`, id: `m:${k}`, kind, text: t }));
for (const [k, L] of Object.entries(BOSS_LINES)) for (const kind of ['in', 'half']) (L[kind] || []).forEach((t, i) => jobs.push({ name: `b_${k}_${kind}${i}`, id: `b:${k}`, kind, text: t }));

for (const j of jobs) j.name = voiceFile(j.name); // 换了声音要换文件名：在 lines.js 的 NEW_VOICE 里写一行
const out = path.join(root, 'public/sprites/voice/line');
fs.mkdirSync(out, { recursive: true });
const idxFile = path.join(out, 'index.json');
const done = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
const keep = {}; const todo = [];
for (const j of jobs) {
  const v = voiceOf(j.id, j.kind);
  j.v = v; if (v.tag) j.text = v.tag + j.text; j.sig = `${v.vid}|${v.pitch}|${v.speed}|${v.instr}|${j.text}${v.af ? `|${v.af}` : ''}`;
  keep[j.name] = j.sig;
  const want = !ONLY.length || ONLY.includes(j.id.replace(/^[bms]:/, ''));
  if (want && !(done[j.name] === j.sig && fs.existsSync(path.join(out, `${j.name}.mp3`)))) todo.push(j);
}
const bill = todo.reduce((a, j) => a + billChars(j.text), 0);
console.log(`要生成 ${todo.length} 句（一共 ${jobs.length} 句），约 ${bill} 计费字符，约 ${yuan(bill)} 元`);
const noVoice = [...new Set(todo.filter((j) => !j.v.vid).map((j) => j.v.role))];
if (DRY || noVoice.length) {
  if (noVoice.length) console.log(`这些类别还没填音色（ROLES[...].ids）：${noVoice.join(' ')}`);
  for (const j of todo.slice(0, 12)) console.log(j.name, j.v.role, j.v.vid, `pitch ${j.v.pitch} speed ${j.v.speed}`, j.v.instr, '|', j.text);
  process.exit(0);
}
for (const j of todo) j.dst = path.join(out, `${j.name}.mp3`);
let saved = 0;
const { ok, fail } = await runAll(todo, { workers: 4, kbps: 32, done: (j) => { done[j.name] = j.sig; if (++saved % 50 === 0) fs.writeFileSync(idxFile, JSON.stringify(done)); } });
// 台词删掉了的、旧版的文件（m4a）也删掉；只补录几句（--only）时不动别的文件
for (const f of ONLY.length ? [] : fs.readdirSync(out)) {
  if (f === 'index.json') continue;
  const name = f.replace(/\.mp3$/, '');
  if (!f.endsWith('.mp3') || !keep[name]) fs.unlinkSync(path.join(out, f));
}
fs.writeFileSync(idxFile, JSON.stringify(Object.fromEntries(Object.entries(done).filter(([k]) => keep[k]))));
console.log(`豆包语音：成功 ${ok} 句，失败 ${fail} 句`);
