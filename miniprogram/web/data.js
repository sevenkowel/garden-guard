// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { screen } from '../dom/globals.js';
// 游戏配置：任务、僵尸事件、商店、植物、徽章、等级
// 阳光数值是默认值，家长可以在「家长中心 → 设置」里改

// plant：完成这类任务在草坪上长出的植物；seed：给哪种融合种子（种子只有 5 种）
// 对象的顺序就是任务页的显示顺序
export const CATEGORIES = {
  study: { name: '学习', plant: 'pea', seed: 'pea', color: '#4caf50' },
  family: { name: '亲子陪伴', plant: 'company', seed: 'sunflower', color: '#ff7a9c' },
  sport: { name: '运动', plant: 'nut', seed: 'nut', color: '#c98a3c' },
  life: { name: '生活', plant: 'sunflower', seed: 'sunflower', color: '#f5b400' },
  chore: { name: '家务', plant: 'broom', seed: 'broom', color: '#8e6bd6' },
  character: { name: '品格与情绪', plant: 'kindbell', seed: 'star', color: '#3b9ad9' },
  hobby: { name: '兴趣与创造', plant: 'brush', seed: 'broom', color: '#e25fd0' },
  skill: { name: '学新技能', plant: 'sprout', seed: 'pea', color: '#16a085' },
  screen: { name: '屏幕自律', plant: 'clockflower', seed: 'nut', color: '#607d8b' },
  star: { name: '荣誉', plant: 'star', seed: 'star', color: '#ff7a45' },
};

// 任务库：家长在「家长中心 → 任务库」里勾选启用哪些；off: true = 默认不启用
// freq：day 每天（默认）/ week 每周 / once 一次性挑战（学会了就完成）
// max：每个周期最多记几次；key 为 hw_all 的任务是「作业门槛」和连胜的依据
export const FREQ_NAME = { day: '每天', week: '每周', once: '挑战' };
export const TASKS = [
  { key: 'hw_start', label: '按约好的时间坐下开始写作业', cat: 'study', sun: 5, max: 1, icon: '🪑', hint: '最难的就是开始！', process: true },
  { key: 'hw_chinese', label: '语文作业写完', cat: 'study', sun: 10, max: 1, icon: '📝' },
  { key: 'hw_math', label: '数学作业写完', cat: 'study', sun: 10, max: 1, icon: '🔢' },
  { key: 'hw_english', label: '英语作业写完', cat: 'study', sun: 10, max: 1, icon: '🔤' },
  { key: 'hw_all', label: '今天作业全部写完', cat: 'study', sun: 25, max: 1, icon: '🏁', gold: true, hint: '写完解锁今天全部游戏时间，还能续连胜；分科打卡的话，几科都打完会自动记上' },
  { key: 'correction', label: '订正完错题', cat: 'study', sun: 10, max: 1, icon: '✏️', process: true },
  { key: 'reading', label: '阅读 20 分钟', cat: 'study', sun: 10, max: 2, icon: '📖', grad: true },
  { key: 'praise', label: '收到老师表扬', cat: 'star', sun: 25, max: 3, icon: '🌟' },
  { key: 'exam_up', label: '考试有进步', cat: 'star', sun: 40, max: 1, icon: '📈' },
  { key: 'outdoor', label: '户外活动 30 分钟', cat: 'sport', sun: 20, max: 1, icon: '🚴', hint: '骑车、球类、散步都算', grad: true },
  { key: 'wake', label: '按时起床', cat: 'life', sun: 5, max: 1, icon: '⏰', grad: true },
  { key: 'bag', label: '整理书包', cat: 'life', sun: 5, max: 1, icon: '🎒', grad: true },
  { key: 'sleep', label: '按时睡觉', cat: 'life', sun: 10, max: 1, icon: '🌙', hint: '可以第二天早上补记', grad: true },
  { key: 'dishes', label: '摆碗筷或洗碗', cat: 'chore', sun: 10, max: 2, icon: '🍽️', grad: true },
  { key: 'trash', label: '倒垃圾', cat: 'chore', sun: 5, max: 1, icon: '🗑️', grad: true },
  { key: 'room', label: '整理自己房间', cat: 'chore', sun: 10, max: 1, icon: '🧸', grad: true },
  { key: 'cook', label: '帮忙做饭', cat: 'chore', sun: 15, max: 1, icon: '🍳', grad: true },

  // ---- 学习（扩充）----
  { key: 'preview', label: '预习明天的课', cat: 'study', sun: 10, max: 1, icon: '🔍', grad: true, off: true },
  { key: 'writing', label: '练字 15 分钟', cat: 'study', sun: 10, max: 1, icon: '🖌️', grad: true, off: true },
  { key: 'mental_math', label: '口算 10 分钟', cat: 'study', sun: 10, max: 1, icon: '🧮', grad: true, off: true },
  { key: 'recite', label: '背诵或默写', cat: 'study', sun: 10, max: 1, icon: '🗣️', off: true },
  { key: 'english_read', label: '读英语 10 分钟', cat: 'study', sun: 10, max: 1, icon: '🇬🇧', grad: true },
  { key: 'teach_back', label: '把今天学的讲给家人听', cat: 'study', sun: 10, max: 1, icon: '👨‍🏫', hint: '能讲清楚，才是真的学会', off: true },
  { key: 'book_done', label: '读完一本课外书', cat: 'study', sun: 30, max: 1, freq: 'week', icon: '📚', off: true },

  // ---- 亲子陪伴 ----
  { key: 'walk', label: '陪爸爸妈妈散步 20 分钟', cat: 'family', sun: 15, max: 1, icon: '🚶', hint: '边走边聊聊天' },
  { key: 'school_talk', label: '给爸妈讲讲今天学校的事', cat: 'family', sun: 5, max: 1, icon: '💬' },
  { key: 'cook_together', label: '和家人一起做一顿饭', cat: 'family', sun: 20, max: 1, icon: '👨‍👩‍👦', off: true },
  { key: 'boardgame', label: '一起玩桌游或下棋', cat: 'family', sun: 10, max: 1, icon: '🎲' },
  { key: 'read_together', label: '和家人一起读书或看一部电影', cat: 'family', sun: 10, max: 1, icon: '🎬', off: true },
  { key: 'call_elders', label: '给爷爷奶奶 / 外公外婆打电话', cat: 'family', sun: 10, max: 1, icon: '📞', off: true },
  { key: 'help_elder', label: '帮长辈做一件事', cat: 'family', sun: 10, max: 1, icon: '🤝' },
  { key: 'family_trip', label: '周末家庭出游', cat: 'family', sun: 30, max: 1, freq: 'week', icon: '🏞️', off: true },

  // ---- 运动（扩充）----
  { key: 'rope', label: '跳绳 300 下', cat: 'sport', sun: 15, max: 1, icon: '🪢', grad: true },
  { key: 'stretch', label: '拉伸 5 分钟', cat: 'sport', sun: 5, max: 1, icon: '🧘', grad: true, off: true },
  { key: 'ball', label: '球类运动 30 分钟', cat: 'sport', sun: 20, max: 1, icon: '⚽' },
  { key: 'stairs', label: '爬楼梯 5 层', cat: 'sport', sun: 5, max: 2, icon: '🪜', off: true },
  { key: 'swim', label: '游泳', cat: 'sport', sun: 30, max: 2, freq: 'week', icon: '🏊', off: true },

  // ---- 生活（扩充）----
  { key: 'teeth', label: '早晚各刷一次牙', cat: 'life', sun: 5, max: 1, icon: '🪥', grad: true },
  { key: 'bath', label: '自己洗澡', cat: 'life', sun: 5, max: 1, icon: '🛁', grad: true, off: true },
  { key: 'clothes_ready', label: '准备好明天要穿的衣服', cat: 'life', sun: 5, max: 1, icon: '👕', grad: true },
  { key: 'desk', label: '整理书桌', cat: 'life', sun: 5, max: 1, icon: '🗂️', grad: true, off: true },
  { key: 'no_picky', label: '吃饭不挑食', cat: 'life', sun: 5, max: 1, icon: '🥦', grad: true, off: true },
  { key: 'water', label: '喝够 6 杯水', cat: 'life', sun: 5, max: 1, icon: '💧', grad: true, off: true },

  // ---- 家务（扩充）----
  { key: 'fold', label: '叠衣服或晾衣服', cat: 'chore', sun: 10, max: 1, icon: '🧺', grad: true, off: true },
  { key: 'sweep', label: '扫地或拖地', cat: 'chore', sun: 15, max: 1, icon: '🧹', grad: true },
  { key: 'water_plants', label: '浇花', cat: 'chore', sun: 5, max: 1, icon: '🪴', grad: true, off: true },
  { key: 'pet', label: '喂宠物', cat: 'chore', sun: 5, max: 2, icon: '🐶', grad: true, off: true },
  { key: 'socks', label: '洗自己的袜子', cat: 'chore', sun: 10, max: 1, icon: '🧦', grad: true, off: true },
  { key: 'shoes', label: '整理鞋柜', cat: 'chore', sun: 5, max: 1, icon: '👟', grad: true, off: true },

  // ---- 品格与情绪 ----
  { key: 'thanks', label: '主动说谢谢或对不起', cat: 'character', sun: 5, max: 2, icon: '🙏' },
  { key: 'help_friend', label: '帮助了同学或朋友', cat: 'character', sun: 10, max: 1, icon: '🫶' },
  { key: 'calm', label: '生气时控制住了自己', cat: 'character', sun: 15, max: 1, icon: '🧊', hint: '深呼吸、数到十、离开一下都算' },
  { key: 'share_joy', label: '分享一件开心的事', cat: 'character', sun: 5, max: 1, icon: '😄', off: true },
  { key: 'greet', label: '主动跟家人道早安、晚安', cat: 'character', sun: 5, max: 1, icon: '🌅', grad: true, off: true },

  // ---- 兴趣与创造 ----
  { key: 'practice', label: '练琴或画画 20 分钟', cat: 'hobby', sun: 10, max: 1, icon: '🎹', grad: true },
  { key: 'craft', label: '做一个手工', cat: 'hobby', sun: 15, max: 1, icon: '✂️', off: true },
  { key: 'diary', label: '写日记或画日记', cat: 'hobby', sun: 10, max: 1, icon: '📔', grad: true },
  { key: 'create', label: '做一个小作品（编程、搭积木、写故事）', cat: 'hobby', sun: 20, max: 1, icon: '🧩', off: true },

  // ---- 学新技能（一次性挑战，学会了就完成）----
  { key: 'ride_bike', label: '学会骑自行车', cat: 'skill', sun: 50, max: 1, freq: 'once', icon: '🚲', off: true },
  { key: 'swim_learn', label: '学会游泳', cat: 'skill', sun: 80, max: 1, freq: 'once', icon: '🏊', off: true },
  { key: 'cook_dish', label: '学会自己做一道菜', cat: 'skill', sun: 40, max: 1, freq: 'once', icon: '🍳', off: true },
  { key: 'laundry', label: '学会用洗衣机洗衣服', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '🫧', off: true },
  { key: 'rubik', label: '学会还原魔方', cat: 'skill', sun: 50, max: 1, freq: 'once', icon: '🧊', off: true },
  { key: 'rope_trick', label: '学会一种跳绳花样', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '🪢', off: true },
  { key: 'new_song', label: '学会一首新歌或一段曲子', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '🎵', off: true },
  { key: 'pc_skill', label: '学会一个电脑技能（打字、做 PPT、编程）', cat: 'skill', sun: 40, max: 1, freq: 'once', icon: '💻', off: true },
  { key: 'tie_shoe', label: '学会自己系鞋带、叠被子', cat: 'skill', sun: 20, max: 1, freq: 'once', icon: '🎀' },

  // ---- 屏幕自律 ----
  { key: 'game_stop', label: '游戏时间到了自己主动关', cat: 'screen', sun: 15, max: 1, icon: '⏹️', hint: '不用大人催，到点就关' },
  { key: 'no_screen_bed', label: '睡前 30 分钟不看屏幕', cat: 'screen', sun: 10, max: 1, icon: '📵', grad: true },
  { key: 'phone_free_day', label: '一整天不碰手机和游戏', cat: 'screen', sun: 40, max: 1, freq: 'week', icon: '🌿', off: true },
  // ---- 重过程：奖励「怎么学」，不只是「写完没有」 ----
  { key: 'focus25', label: '专注 25 分钟没走神', cat: 'study', sun: 10, max: 3, icon: '🍅', hint: '定个 25 分钟闹钟，中间不玩、不跑、不看手机', process: true, grad: true },
  { key: 'plan_hw', label: '写作业前先列好要做的事', cat: 'study', sun: 5, max: 1, icon: '🗒️', hint: '列出来，一项项打勾', process: true, grad: true },
  { key: 'think_first', label: '难题先自己想 10 分钟，再问人', cat: 'study', sun: 10, max: 2, icon: '🤔', process: true },
  { key: 'self_check', label: '写完自己检查一遍再交', cat: 'study', sun: 10, max: 1, icon: '🔎', process: true, grad: true },
  { key: 'find_reason', label: '错题自己找出错在哪里', cat: 'study', sun: 10, max: 1, icon: '🧠', hint: '是没看清、没想到，还是算错了？', process: true },
  { key: 'stick_hard', label: '遇到难题没放弃，坚持做完', cat: 'study', sun: 15, max: 1, icon: '🧗', process: true },
  { key: 'neat_writing', label: '作业字写得工整', cat: 'study', sun: 5, max: 1, icon: '✍️', process: true, off: true },

  // ---- 第二批扩充 ----
  { key: 'dictation', label: '听写或默写全对', cat: 'study', sun: 15, max: 1, icon: '💯' },
  { key: 'ask_q', label: '上课主动举手回答问题', cat: 'study', sun: 10, max: 1, icon: '🙋' },
  { key: 'poem', label: '背会一首古诗', cat: 'study', sun: 10, max: 1, icon: '📜' },
  { key: 'math_extra', label: '多做一页练习题', cat: 'study', sun: 10, max: 1, icon: '📄', off: true },
  { key: 'mistake_book', label: '整理一周的错题本', cat: 'study', sun: 15, max: 1, freq: 'week', icon: '📒', off: true },
  { key: 'science_talk', label: '和家人聊一个科普小知识', cat: 'study', sun: 10, max: 1, icon: '🔬', off: true },
  { key: 'award', label: '获得奖状或证书', cat: 'star', sun: 50, max: 1, freq: 'week', icon: '🏅' },
  { key: 'class_duty', label: '值日生或班干部工作做得好', cat: 'star', sun: 15, max: 1, icon: '🧹' },
  { key: 'contest', label: '参加一次比赛（不管名次）', cat: 'star', sun: 30, max: 1, freq: 'week', icon: '🎯', hint: '敢参加就值得夸' },
  { key: 'jog', label: '慢跑 15 分钟', cat: 'sport', sun: 15, max: 1, icon: '🏃', grad: true },
  { key: 'situps', label: '仰卧起坐 30 个', cat: 'sport', sun: 10, max: 1, icon: '💪', grad: true },
  { key: 'pushup', label: '俯卧撑 10 个', cat: 'sport', sun: 10, max: 1, icon: '🤸', off: true },
  { key: 'badminton', label: '打羽毛球 30 分钟', cat: 'sport', sun: 20, max: 1, icon: '🏸', off: true },
  { key: 'hike', label: '爬山或徒步', cat: 'sport', sun: 30, max: 1, freq: 'week', icon: '⛰️', off: true },
  { key: 'breakfast', label: '好好吃完早餐', cat: 'life', sun: 5, max: 1, icon: '🥣', grad: true },
  { key: 'eye_ex', label: '做眼保健操或远眺 5 分钟', cat: 'life', sun: 5, max: 1, icon: '👀', grad: true },
  { key: 'fruit', label: '吃一份水果和蔬菜', cat: 'life', sun: 5, max: 1, icon: '🍎', grad: true },
  { key: 'nails', label: '自己剪指甲', cat: 'life', sun: 5, max: 1, freq: 'week', icon: '💅', off: true },
  { key: 'pack_out', label: '出门前自己收拾好东西', cat: 'life', sun: 5, max: 1, icon: '🎒', grad: true, off: true },
  { key: 'table', label: '饭后擦桌子', cat: 'chore', sun: 5, max: 1, icon: '🧽', grad: true },
  { key: 'make_bed', label: '自己叠被子', cat: 'chore', sun: 5, max: 1, icon: '🛏️', grad: true },
  { key: 'grocery', label: '陪家人买菜、帮忙拎东西', cat: 'chore', sun: 10, max: 1, icon: '🛒', off: true },
  { key: 'bathroom', label: '帮忙打扫卫生间', cat: 'chore', sun: 15, max: 1, freq: 'week', icon: '🚽', off: true },
  { key: 'windows', label: '帮忙擦窗户或洗车', cat: 'chore', sun: 15, max: 1, freq: 'week', icon: '🪟', off: true },
  { key: 'hug', label: '给家人一个拥抱，说「我爱你」', cat: 'family', sun: 5, max: 1, icon: '🤗' },
  { key: 'massage', label: '给爸爸妈妈捶背 5 分钟', cat: 'family', sun: 10, max: 1, icon: '💆' },
  { key: 'play_sibling', label: '陪兄弟一起玩 20 分钟', cat: 'family', sun: 10, max: 1, icon: '🧒', hint: '不吵架、一起玩' },
  { key: 'plan_weekend', label: '和家人一起计划周末去哪玩', cat: 'family', sun: 10, max: 1, freq: 'week', icon: '🗺️', off: true },
  { key: 'family_photo', label: '和家人拍一张合影', cat: 'family', sun: 5, max: 1, icon: '📸', off: true },
  { key: 'admit', label: '做错事主动承认', cat: 'character', sun: 15, max: 1, icon: '🙋‍♂️', hint: '比做对还难，值得表扬', off: true },
  { key: 'share_toy', label: '和兄弟分享玩具或零食', cat: 'character', sun: 10, max: 1, icon: '🍬' },
  { key: 'kind_words', label: '鼓励了别人一句', cat: 'character', sun: 5, max: 1, icon: '💐' },
  { key: 'keep_promise', label: '说到做到一件事', cat: 'character', sun: 10, max: 1, icon: '🤙' },
  { key: 'patience', label: '排队或等待时很有耐心', cat: 'character', sun: 5, max: 1, icon: '⏳', off: true },
  { key: 'no_complain', label: '一整天没有抱怨', cat: 'character', sun: 10, max: 1, icon: '😊', off: true },
  { key: 'lego', label: '搭积木或拼图 30 分钟', cat: 'hobby', sun: 10, max: 1, icon: '🧱' },
  { key: 'experiment', label: '做一个科学小实验', cat: 'hobby', sun: 20, max: 1, freq: 'week', icon: '🧪', off: true },
  { key: 'chess', label: '下一盘棋', cat: 'hobby', sun: 10, max: 1, icon: '♟️', off: true },
  { key: 'sing', label: '学唱一首新歌', cat: 'hobby', sun: 10, max: 1, icon: '🎤', off: true },
  { key: 'grow_plant', label: '种一盆植物并照顾它', cat: 'hobby', sun: 15, max: 1, freq: 'week', icon: '🌱', off: true },
  { key: 'phone_no', label: '背会爸妈电话和家庭住址', cat: 'skill', sun: 20, max: 1, freq: 'once', icon: '☎️' },
  { key: 'safety', label: '学会安全知识（过马路、着火、走丢怎么办）', cat: 'skill', sun: 20, max: 1, freq: 'once', icon: '🚸' },
  { key: 'egg', label: '学会煮鸡蛋', cat: 'skill', sun: 20, max: 1, freq: 'once', icon: '🥚' },
  { key: 'clock', label: '学会看钟表', cat: 'skill', sun: 20, max: 1, freq: 'once', icon: '🕰️', off: true },
  { key: 'money', label: '学会买东西、算找零', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '💰', off: true },
  { key: 'rope100', label: '一分钟跳绳 100 下', cat: 'skill', sun: 40, max: 1, freq: 'once', icon: '🪢', off: true },
  { key: 'roll', label: '学会前滚翻或倒立', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '🤸‍♂️', off: true },
  { key: 'map_read', label: '学会看地图、认回家的路', cat: 'skill', sun: 30, max: 1, freq: 'once', icon: '🧭', off: true },
  { key: 'hw_no_phone', label: '写作业时不碰手机和平板', cat: 'screen', sun: 10, max: 1, icon: '📴', grad: true },
  { key: 'timer_set', label: '玩游戏前自己定好闹钟', cat: 'screen', sun: 5, max: 1, icon: '⏲️', grad: true },
  { key: 'outdoor_swap', label: '用户外活动换掉一次游戏', cat: 'screen', sun: 15, max: 1, icon: '🌳', off: true },
  { key: 'video_limit', label: '看视频没超过约定时间', cat: 'screen', sun: 10, max: 1, icon: '📺', grad: true, off: true },
];

// 每日惊喜：每天从已启用的「每天」任务里随机挑一个，完成得双倍阳光
export const SURPRISE_MULT = 2;
// 每周主攻习惯：家长每周给每个孩子选 1 个，这周它的阳光翻倍、在任务页置顶（和今日惊喜不叠加）
export const FOCUS_MULT = 2;

// 任务毕业：grad 为 true 的任务，最近 GRAD_WINDOW 天里完成满 GRAD_DAYS 天就可以毕业
// 毕业后变成「好习惯」：自己一键打卡，不用家长密码，每次 HABIT_SUN 阳光
// 作业类不毕业（作业门槛和连胜要靠它）
export const GRAD_WINDOW = 28;
export const GRAD_DAYS = 20;
export const HABIT_SUN = 2;

// 心愿：孩子自己提，家长定价，同时最多 WISH_MAX 个
export const WISH_MAX = 3;

// 每周 Boss：每周一（或这周第一次打开时）自己挑一个，从挑的那天开始算
// sport：运动关卡（开合跳 / 深蹲）和户外活动都算；heal：家长每记一只僵尸，Boss 回血要多运动 1 次
// 2026 圣诞限定（12-19）：活动这几天里，作业全写完或今日计划达成的那天得 1 只圣诞袜，集齐 need 只解锁 plant（store.js 的 xmas）
export const XMAS = { from: '2026-12-20', to: '2026-12-26', need: 3, plant: 'peace_apple' };
export const BOSSES = [
  { key: 'small', name: '瞌睡巨尸', hw: 4, sport: 0, sun: 20, plant: 'cherry', desc: '作业全部写完 4 天' },
  { key: 'mid', name: '手机巨尸', hw: 5, sport: 3, sun: 40, plant: 'corn', desc: '作业全部写完 5 天 + 运动 3 次' },
  { key: 'big', name: '终极僵尸王', hw: 5, sport: 5, sun: 70, plant: 'dragon', heal: true, desc: '作业全部写完 5 天 + 运动 5 次，每只僵尸让它回血（多运动 1 次）' },
];

// 运动关卡：摄像头计数，打完一波自动发阳光
// 难度按累计次数分三档，第一次一定能打赢
export const EXERCISES = {
  jack: { key: 'jack', label: '开合跳关卡', icon: '🦘', max: 2, hint: '双手举过头、双脚打开，再收回 = 1 次' },
  squat: { key: 'squat', label: '深蹲关卡', icon: '🏋️', max: 2, hint: '屁股往下坐，再站起来 = 1 次' },
  mini: { key: 'mini', label: '起来动 2 分钟', icon: '🙆', max: 3, hint: '10 个开合跳，把瞌睡僵尸赶走', counter: 'jack' },
};

const TIERS = {
  jack: [
    { upTo: 100, name: '新手', zombies: 4, hp: 5, sun: 10 },
    { upTo: 400, name: '熟练', zombies: 6, hp: 5, sun: 12 },
    { upTo: Infinity, name: '高手', zombies: 8, hp: 5, sun: 15 },
  ],
  squat: [
    { upTo: 50, name: '新手', zombies: 5, hp: 2, sun: 8 },
    { upTo: 200, name: '熟练', zombies: 5, hp: 3, sun: 9 },
    { upTo: Infinity, name: '高手', zombies: 5, hp: 4, sun: 10 },
  ],
  mini: [{ upTo: Infinity, name: '', zombies: 2, hp: 5, sun: 3 }],
};

// totals：{ jack, squat } 累计次数
export function exerciseTier(mode, totals) {
  const tiers = TIERS[mode];
  const total = mode === 'squat' ? totals.squat : totals.jack;
  const i = tiers.findIndex((t) => total < t.upTo);
  const t = tiers[i];
  return { ...t, index: i, reps: t.zombies * t.hp, lenient: mode !== 'squat' ? total < 100 : total < 50, next: tiers[i + 1] ? t.upTo - total : null };
}

// sun：家长记录时扣的阳光；孩子自己坦白的不扣
export const ZOMBIES = [
  { key: 'criticized', label: '老师反映了问题', zombie: '批评僵尸', sun: 10, redeem: '和爸爸妈妈说清楚发生了什么，想想下次怎么做' },
  { key: 'hw_missed', label: '作业没完成', zombie: '拖延僵尸', sun: 5, redeem: '把没写完的作业补完' },
  { key: 'lie', label: '撒谎', zombie: '匹诺曹僵尸', sun: 15, redeem: '说出实话并道歉' },
  { key: 'sneak_game', label: '偷偷玩游戏 / 超时', zombie: '手机僵尸', sun: 20, redeem: '交出设备，第二天按约定时间玩' },
  { key: 'violence', label: '打人、骂人、摔东西', zombie: '暴躁僵尸', sun: 20, redeem: '冷静下来后真诚道歉' },
  { key: 'talk_back', label: '顶嘴发脾气', zombie: '吵闹僵尸', sun: 10, redeem: '平静下来后好好说一遍' },
];

export const ZOMBIE_DAYS = 3; // 僵尸几天后自动离开（离开后拿不回阳光）

// 商店奖励：cat 分类；off: true 默认不上架。家长可以在「家长中心 → 🛒 商店」开关、改价、加自定义奖励
export const REWARD_CATS = {
  game: { name: '游戏特权', icon: '🎮' },
  food: { name: '美食', icon: '🍦' },
  toy: { name: '玩具文具', icon: '🎁' },
  outing: { name: '外出体验', icon: '🎡' },
  family: { name: '家庭特权', icon: '👑' },
};
// 奖励按价格分三档（商店里的筛选和卡片外框）
export const REWARD_TIERS = [
  { key: 'small', name: '小确幸', max: 100 },
  { key: 'mid', name: '小目标', max: 400 },
  { key: 'big', name: '大梦想', max: Infinity },
];
export const rewardTier = (price) => REWARD_TIERS.find((t) => price <= t.max);
// ico = 手绘图标名（art.js 的 uiIcon），自定义奖励没有就用 emoji；family = 兄弟俩可以一起凑阳光合买
export const REWARDS = [
  { key: 'weekend_30', ico: 'timer', cat: 'game', label: '周末多 30 分钟游戏时间', sun: 200, icon: '⏱️', hint: '不占每天的上限' },
  { key: 'weekend_60', ico: 'timer', cat: 'game', label: '周末多 60 分钟游戏时间', sun: 380, icon: '⏰', hint: '不占每天的上限', off: true },
  { key: 'new_level', ico: 'gamepad', cat: 'game', label: '选一个新游戏 / 新关卡包', sun: 600, icon: '🕹️', hint: '内容由爸爸妈妈把关', off: true },
  { key: 'snack', ico: 'candy', cat: 'food', label: '挑一样喜欢的零食', sun: 50, icon: '🍬' },
  { key: 'icecream', ico: 'icecream', cat: 'food', label: '吃一个冰淇淋', sun: 60, icon: '🍦' },
  { key: 'drink', ico: 'boba', cat: 'food', label: '一杯果汁或奶茶', sun: 80, icon: '🧋', off: true },
  { key: 'pick_dinner', ico: 'noodle', cat: 'food', label: '自己选一顿晚饭', sun: 150, icon: '🍜' },
  { key: 'burger', ico: 'burger', cat: 'food', label: '吃一次汉堡或披萨', sun: 250, icon: '🍔' },
  { key: 'bake', ico: 'cupcake', family: true, cat: 'food', label: '和家人一起做甜点', sun: 120, icon: '🧁', off: true },
  { key: 'sticker', ico: 'sticker', cat: 'toy', label: '一包贴纸或卡片', sun: 80, icon: '✨' },
  { key: 'stationery', ico: 'pencil', cat: 'toy', label: '一件喜欢的文具', sun: 120, icon: '✏️' },
  { key: 'book', ico: 'book', cat: 'toy', label: '买一本想看的书', sun: 200, icon: '📕' },
  { key: 'lego', ico: 'brick', cat: 'toy', label: '一个小积木或模型', sun: 600, icon: '🧱', off: true },
  { key: 'toy', ico: 'gift', cat: 'toy', label: '一个小玩具或游戏内购', sun: 800, icon: '🎁' },
  { key: 'big_toy', ico: 'heli', cat: 'toy', label: '一个大玩具（要攒很久哦）', sun: 2000, icon: '🚁', off: true },
  { key: 'friend', ico: 'friends', cat: 'outing', label: '邀请好朋友来家里玩', sun: 300, icon: '🧑‍🤝‍🧑' },
  { key: 'movie', ico: 'film', family: true, cat: 'outing', label: '去电影院看一场电影', sun: 400, icon: '🎬' },
  { key: 'trip', ico: 'map', family: true, cat: 'outing', label: '周末去一个想去的地方', sun: 500, icon: '🗺️' },
  { key: 'zoo', ico: 'lion', family: true, cat: 'outing', label: '去动物园或水族馆', sun: 700, icon: '🦁', off: true },
  { key: 'park', ico: 'coaster', family: true, cat: 'outing', label: '去游乐场玩一天', sun: 900, icon: '🎢', off: true },
  { key: 'camping', ico: 'tent', family: true, cat: 'outing', label: '全家去露营一次', sun: 1000, icon: '⛺', off: true },
  { key: 'music', ico: 'music', cat: 'family', label: '车上放我选的歌', sun: 40, icon: '🎵' },
  { key: 'skip_chore', ico: 'sofa', cat: 'family', label: '免做一次家务', sun: 80, icon: '🛋️' },
  { key: 'late_15', ico: 'moon', cat: 'family', label: '周末晚睡 15 分钟', sun: 100, icon: '🌛' },
  { key: 'pick_weekend', ico: 'compass', cat: 'family', label: '决定这个周末去哪玩', sun: 200, icon: '🧭' },
  { key: 'captain', ico: 'medal', cat: 'family', label: '当一天家庭小队长（安排晚饭和活动）', sun: 250, icon: '🎖️' },
  { key: 'pajama', ico: 'pillow', family: true, cat: 'family', label: '睡衣派对之夜', sun: 300, icon: '🛌', off: true },
];

// 运动打卡：按数量算阳光。rate = 每 1 个单位给多少阳光；cap = 每种运动每天最多给多少阳光（超过照样记里程）
export const SPORTS = [
  { key: 'run', name: '跑步', icon: '🏃', unit: 'km', quick: [1, 2, 3, 5, 10], rate: 10, cap: 60, step: 0.5 },
  { key: 'walk_fast', name: '健走', icon: '🚶', unit: 'km', quick: [2, 3, 5, 8], rate: 4, cap: 40, step: 0.5 },
  { key: 'hike', name: '徒步登山', icon: '🥾', unit: 'km', quick: [3, 5, 10, 15], rate: 6, cap: 80, step: 0.5 },
  { key: 'bike', name: '骑自行车', icon: '🚴', unit: 'km', quick: [3, 5, 10, 20], rate: 3, cap: 60, step: 1 },
  { key: 'swim', name: '游泳', icon: '🏊', unit: '米', quick: [100, 200, 500, 1000], rate: 0.08, cap: 80, step: 25 },
  { key: 'rope', name: '跳绳', icon: '🪢', unit: '下', quick: [200, 500, 1000, 2000], rate: 0.04, cap: 50, step: 50 },
  { key: 'badminton', name: '羽毛球', icon: '🏸', unit: '分钟', quick: [20, 30, 60, 90], rate: 0.5, cap: 45, step: 5 },
  { key: 'basketball', name: '篮球', icon: '🏀', unit: '分钟', quick: [20, 30, 60, 90], rate: 0.5, cap: 45, step: 5 },
  { key: 'football', name: '足球', icon: '⚽', unit: '分钟', quick: [20, 30, 60, 90], rate: 0.5, cap: 45, step: 5 },
  { key: 'pingpong', name: '乒乓球', icon: '🏓', unit: '分钟', quick: [20, 30, 60], rate: 0.5, cap: 40, step: 5 },
  { key: 'tennis', name: '网球', icon: '🎾', unit: '分钟', quick: [30, 60, 90], rate: 0.5, cap: 45, step: 5 },
  { key: 'skate', name: '轮滑 / 滑板', icon: '🛼', unit: '分钟', quick: [20, 30, 60], rate: 0.5, cap: 40, step: 5 },
  { key: 'dance', name: '跳舞 / 体操', icon: '💃', unit: '分钟', quick: [20, 30, 60], rate: 0.5, cap: 40, step: 5 },
  { key: 'martial', name: '武术 / 跆拳道', icon: '🥋', unit: '分钟', quick: [30, 60, 90], rate: 0.5, cap: 45, step: 5 },
];
export const sportSun = (sp, amount) => Math.max(0, Math.round(amount * sp.rate));

// 植物皮肤：用阳光在皮肤商店买，买一次所有植物都能穿。type: acc 加配件 / paint 换颜色
export const SKINS = [
  { key: 'shades', name: '街头飞板手', type: 'acc', price: 120, rarity: '普通' },
  { key: 'bowtie', name: '小魔术师', type: 'acc', price: 120, rarity: '普通' },
  { key: 'headphones', name: '电音 DJ', type: 'acc', price: 180, rarity: '普通' },
  { key: 'flower_crown', name: '花仙子', type: 'acc', price: 180, rarity: '普通' },
  { key: 'santa', name: '圣诞老人', type: 'acc', price: 220, rarity: '稀有' },
  { key: 'pirate', name: '海盗船长', type: 'acc', price: 260, rarity: '稀有' },
  { key: 'cape', name: '超级英雄', type: 'acc', price: 260, rarity: '稀有' },
  { key: 'astronaut', name: '星际宇航员', type: 'acc', price: 360, rarity: '史诗' },
  { key: 'mini_crown', name: '王者国王', type: 'acc', price: 360, rarity: '史诗' },
  { key: 'ice', name: '冰雪法师', type: 'paint', price: 300, rarity: '史诗', color: '#9fe3ff' },
  { key: 'shadow', name: '星夜魔法师', type: 'paint', price: 300, rarity: '史诗', color: '#5b4a8e' },
  { key: 'gold', name: '黄金战神', type: 'paint', price: 500, rarity: '传说', color: '#ffcc33' },
  { key: 'rainbow', name: '彩虹独角兽', type: 'paint', price: 600, rarity: '传说', color: '#ff7ab8', anim: true },

  // 联动系列（家庭内部自用；造型是自己画的植物版本，不用官方图片）
  { key: 'ring100', series: 'soul', name: '唐三·百年魂环', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#1565c0', bottom: '#0d47a1', belt: '#37474f', shoes: '#37474f', parts: ['ring100'] }, price: 240, rarity: '稀有', desc: '两道金色魂环环绕全身' },
  { key: 'ring1000', series: 'soul', name: '唐三·千年魂环', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#1565c0', bottom: '#0d47a1', belt: '#37474f', shoes: '#37474f', parts: ['ring1000'] }, price: 420, rarity: '史诗', desc: '金色 + 紫色，四道魂环' },
  { key: 'ring10000', series: 'soul', name: '唐三·万年魂环', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#1565c0', bottom: '#0d47a1', belt: '#37474f', shoes: '#37474f', parts: ['ring10000'], fierce: true }, price: 650, rarity: '传说', desc: '出现了黑色魂环！' },
  { key: 'ring100000', series: 'soul', name: '唐三·十万年魂环', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#1565c0', bottom: '#0d47a1', belt: '#37474f', shoes: '#37474f', parts: ['ring100000'], fierce: true, aura: '#ff8a80' }, price: 900, rarity: '传说', desc: '最顶端是一道红色魂环' },
  { key: 'lanyin', series: 'soul', name: '唐三·蓝银草', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#1565c0', bottom: '#0d47a1', belt: '#37474f', shoes: '#37474f', parts: ['vines'] }, price: 460, rarity: '史诗', desc: '身上缠着蓝银草' },
  { key: 'haotian', series: 'soul', name: '唐三·昊天锤', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#263238', bottom: '#212121', belt: '#b71c1c', shoes: '#212121', parts: ['haotian'], fierce: true }, price: 880, rarity: '传说', desc: '黑衣唐三，手握昊天锤' },
  { key: 'qibao', series: 'soul', name: '宁荣荣·七宝琉璃塔', type: 'kid', kid: { hair: 'long', hairC: '#c8a165', wear: 'dress', top: '#f8bbd0', bottom: '#f48fb1', shoes: '#ec407a', ornament: '#ffd54f', parts: ['qibao_tower'] }, price: 820, rarity: '传说', desc: '身边飘着七彩宝塔' },
  { key: 'bazhu', series: 'soul', name: '唐三·八蛛矛', type: 'kid', kid: { hair: 'neat', hairC: '#263238', wear: 'douluo', top: '#4a148c', bottom: '#311b92', belt: '#212121', shoes: '#212121', parts: ['spider_spears'], fierce: true }, price: 720, rarity: '传说', desc: '背后伸出八根紫色蛛矛' },
  { key: 'landian', series: 'soul', name: '玉天恒·蓝电霸王龙', type: 'kid', kid: { hair: 'goku', hairC: '#1e88e5', wear: 'douluo', top: '#0d47a1', bottom: '#0d47a1', belt: '#fdd835', shoes: '#212121', parts: ['dragon_horns', 'bolts'], fierce: true }, price: 760, rarity: '传说', desc: '蓝发、龙角，身边闪电环绕' },
  { key: 'rougu', series: 'soul', name: '小舞·柔骨兔', type: 'kid', kid: { hair: 'long', hairC: '#3e2723', braid: true, wear: 'dress', top: '#f48fb1', bottom: '#f06292', shoes: '#ec407a', parts: ['rabbit_ears'] }, price: 420, rarity: '史诗', desc: '粉衣服、长辫子、一对兔耳朵' },
  { key: 'baihu', series: 'soul', name: '戴沐白·白虎', type: 'kid', kid: { hair: 'gohan', hairC: '#fdd835', wear: 'douluo', top: '#eceff1', bottom: '#455a64', belt: '#212121', shoes: '#212121', parts: ['tiger_stripes'], fierce: true }, price: 560, rarity: '史诗', desc: '金发白衣，额头一个「王」字' },
  { key: 'fenghuang', series: 'soul', name: '马红俊·凤凰', type: 'kid', kid: { hair: 'gohan', hairC: '#e64a19', top: '#ff7043', bottom: '#d84315', chubby: true, shoes: '#5d4037', parts: ['phoenix_wings'] }, price: 780, rarity: '传说', desc: '胖胖的，背后一对火焰翅膀' },
  { key: 'sishen', series: 'soul', name: '死神镰刀', type: 'kid', kid: { hair: 'hood', hairC: '#311b92', top: '#212121', bottom: '#1a1a1a', shoes: '#1a1a1a', eyeC: '#7c4dff', parts: ['death_scythe'], fierce: true }, price: 640, rarity: '史诗', desc: '黑色兜帽，手握大镰刀' },
  { key: 'jiuxin', series: 'soul', name: '叶泠泠·九心海棠', type: 'kid', kid: { hair: 'long', hairC: '#f8bbd0', wear: 'dress', top: '#fafafa', bottom: '#fce4ec', shoes: '#f48fb1', ornament: '#ff7aa8', parts: ['nine_heart'] }, price: 480, rarity: '史诗', desc: '头边环绕九朵粉色海棠' },
  { key: 'light_eyes', series: 'light', name: '奥特之眼', type: 'hero', hero: { c: '#b8c3cd', c2: '#e53935', crest: 'fin', chest: 'stripe', eyes: 'big' }, price: 220, rarity: '稀有', desc: '银色战士，一双特别大的发光眼睛' },
  { key: 'color_timer', series: 'light', name: '彩色计时器', type: 'hero', hero: { c: '#e53935', crest: 'fin', chest: 'shoulders', timer: 'big' }, price: 240, rarity: '稀有', desc: '胸前超大的计时器，会从蓝色闪成红色' },
  { key: 'light_crest', series: 'light', name: '奥特头冠', type: 'hero', hero: { c: '#f2b51d', crest: 'fin', chest: 'protector', gem: '#fff59d' }, price: 320, rarity: '史诗', desc: '金色战士，头冠和胸甲闪闪发光' },
  { key: 'light_warrior', series: 'light', name: '初代奥特曼', type: 'hero', hero: { c: '#e53935', crest: 'fin', chest: 'stripe' }, price: 820, rarity: '传说', desc: '红银战甲 + 奥特之眼 + 头冠 + 彩色计时器' },
  { key: 'tiga_sky', series: 'light', name: '迪迦·紫色天空型', type: 'hero', hero: { c: '#7b4bd6', crest: 'tiga', chest: 'protector', gem: '#bfefff' }, price: 860, rarity: '传说', desc: '紫色涂装 + 额头水晶 + 彩色计时器' },
  { key: 'zero_slugger', series: 'light', name: '赛罗·双头镖', type: 'hero', hero: { c: '#e53935', c2: '#1e63d6', crest: 'zero', eyes: 'sharp', chest: 'stripe', hands: 'sluggers' }, price: 480, rarity: '史诗', desc: '红蓝赛罗，双手各拿一把双头镖' },
  { key: 'zero_full', series: 'light', name: '赛罗奥特曼', type: 'hero', hero: { c: '#1e63d6', c2: '#e53935', helmet: '#1e63d6', crest: 'zero', eyes: 'sharp', chest: 'shoulders' }, price: 900, rarity: '传说', desc: '红蓝身体 + 双头镖 + 彩色计时器' },
  { key: 'seven', series: 'light', name: '赛文奥特曼', type: 'hero', hero: { c: '#e53935', helmet: '#e53935', crest: 'seven', chest: 'shoulders', timer: 'none', gem: '#69f0ae' }, price: 820, rarity: '传说', desc: '头上的头镖 + 额头的绿色光灯' },
  { key: 'taro', series: 'light', name: '泰罗奥特曼', type: 'hero', hero: { c: '#e53935', helmet: '#e53935', crest: 'taro', chest: 'shoulders' }, price: 860, rarity: '传说', desc: '一对银色大角' },
  { key: 'tiga_multi', series: 'light', name: '迪迦·复合型', type: 'hero', hero: { c: '#e53935', c2: '#7b4bd6', crest: 'tiga', chest: 'protector', gem: '#bfefff' }, price: 880, rarity: '传说', desc: '红紫相间 + 额头水晶' },
  { key: 'tiga_power', series: 'light', name: '迪迦·强力型', type: 'hero', hero: { c: '#d32f2f', crest: 'tiga', chest: 'protector', gem: '#bfefff' }, price: 860, rarity: '传说', desc: '红色力量形态 + 额头水晶' },
  { key: 'dyna', series: 'light', name: '戴拿奥特曼', type: 'hero', hero: { c: '#e53935', c2: '#1e63d6', crest: 'fin', chest: 'protector', gem: '#ffd54f' }, price: 820, rarity: '传说', desc: '红蓝配色 + 额头蓝宝石' },
  { key: 'gaia', series: 'light', name: '盖亚奥特曼', type: 'hero', hero: { c: '#d32f2f', c2: '#26222b', crest: 'gaia', chest: 'stripe', timer: 'diamond' }, price: 820, rarity: '传说', desc: '宽大的银色头冠' },
  { key: 'ginga', series: 'light', name: '银河奥特曼', type: 'hero', hero: { c: '#e53935', crest: 'fin', chest: 'stripe', timer: 'crystal', gem: '#7fdcff' }, price: 860, rarity: '传说', desc: '头上和胸前闪着蓝色水晶' },
  { key: 'orb', series: 'light', name: '欧布奥特曼', type: 'hero', hero: { c: '#d32f2f', c2: '#26222b', crest: 'fin', chest: 'stripe', timer: 'ring' }, price: 820, rarity: '传说', desc: '圆环形的彩色计时器' },
  { key: 'geed', series: 'light', name: '捷德奥特曼', type: 'hero', hero: { c: '#c62828', crest: 'fin', eyes: 'geed', chest: 'geed' }, price: 860, rarity: '传说', desc: '红黑配色 + 尖尖的眼睛' },
  { key: 'zeta', series: 'light', name: '泽塔奥特曼', type: 'hero', hero: { c: '#1e63d6', c2: '#e53935', crest: 'z', chest: 'shoulders' }, price: 860, rarity: '传说', desc: '蓝色身体 + 带 Z 字的头冠' },
  { key: 'trigger', series: 'light', name: '特利迦奥特曼', type: 'hero', hero: { c: '#e53935', c2: '#7b4bd6', crest: 'trigger', chest: 'protector' }, price: 880, rarity: '传说', desc: '紫红身体 + 紫色水晶头冠' },
  { key: 'mecha_helmet', series: 'mecha', name: '机甲头盔', type: 'mech', mech: { c: '#b0bec5', c2: '#78909c', c3: '#546e7a', head: 'visor', eyes: 'visor', eye: '#ff4d4d', chest: 'core' }, price: 380, rarity: '史诗', desc: '银色小机器人，护目镜红光扫描' },
  { key: 'optimus', series: 'mecha', name: '擎天柱', type: 'mech', mech: { c: '#d32f2f', c2: '#1e4fd8', c3: '#90a4ae', head: 'prime', eyes: 'bar', eye: '#40c4ff', chest: 'windows', arm: 'axe' }, price: 880, rarity: '传说', desc: '汽车人领袖，胸口两扇车窗，手拿能量斧' },
  { key: 'bumblebee', series: 'mecha', name: '大黄蜂', type: 'mech', mech: { c: '#fdd835', c2: '#424242', c3: '#212121', head: 'bee', eyes: 'round', eye: '#40c4ff', chest: 'hood' }, price: 640, rarity: '史诗', desc: '黄色跑车变的，两条黑色赛车纹' },
  { key: 'megatron', series: 'mecha', name: '威震天', type: 'mech', mech: { c: '#9e9e9e', c2: '#616161', c3: '#424242', head: 'mega', eyes: 'slant', eye: '#ff1744', chest: 'mega', arm: 'cannon' }, price: 860, rarity: '传说', desc: '霸天虎首领，右手融合炮' },
  { key: 'gundam', series: 'mecha', name: '高达', type: 'mech', mech: { c: '#fafafa', c2: '#1e4fd8', c3: '#e53935', head: 'gundam', eyes: 'slant', eye: '#69f0ae', chest: 'vents', arm: 'saber' }, price: 880, rarity: '传说', desc: '金色 V 字天线，手握光束剑' },
  { key: 'ironman', series: 'mecha', name: '钢铁侠', type: 'mech', mech: { c: '#c62828', c2: '#b71c1c', c3: '#fbc02d', head: 'iron', eyes: 'slit', eye: '#e1f5fe', chest: 'reactor' }, price: 820, rarity: '传说', desc: '红金战甲，胸口反应堆会发光' },
  { key: 'eva01', series: 'mecha', name: 'EVA 初号机', type: 'mech', mech: { c: '#6a1b9a', c2: '#76ff03', c3: '#4a148c', head: 'eva', eyes: 'slit', eye: '#ffee58', chest: 'eva' }, price: 760, rarity: '传说', desc: '紫色机体，额头一根长角' },
  { key: 'mecha_full', series: 'mecha', name: '机甲战士·全套', type: 'mech', mech: { c: '#607d8b', c2: '#37474f', c3: '#ffb300', head: 'visor', eyes: 'visor', eye: '#40c4ff', chest: 'core' }, price: 700, rarity: '传说', desc: '重型钢甲，蓝色护目镜' },
  { key: 'ninja', series: 'quest', name: '忍者头带', type: 'acc', price: 260, rarity: '稀有', desc: '飘着两根带子' },
  { key: 'dino', series: 'quest', name: '恐龙背刺', type: 'acc', price: 280, rarity: '稀有', desc: '头顶一排恐龙刺，还有小角' },
  { key: 'bamboo_hat', series: 'quest', name: '侠客斗笠', type: 'acc', price: 260, rarity: '稀有', desc: '行走江湖的竹斗笠' },
  { key: 'swordsman', series: 'quest', name: '剑客·全套', type: 'combo', parts: ['sword', 'bamboo_hat'], price: 520, rarity: '史诗', desc: '斗笠 + 背后一把长剑' },
  { key: 'hulu1', series: 'gourd', name: '大娃·力大无穷', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#e53935', bottom: '#e53935', shorts: true, gourd: '#e53935', extra: 'strong' }, price: 380, rarity: '稀有', desc: '红葫芦娃，拳头特别大' },
  { key: 'hulu2', series: 'gourd', name: '二娃·千里眼顺风耳', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#fb8c00', bottom: '#fb8c00', shorts: true, gourd: '#fb8c00', extra: 'ears' }, price: 380, rarity: '稀有', desc: '大耳朵，什么都听得见' },
  { key: 'hulu3', series: 'gourd', name: '三娃·铜头铁臂', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#fdd835', bottom: '#fdd835', shorts: true, gourd: '#fdd835', extra: 'iron' }, price: 420, rarity: '史诗', desc: '全身闪着金属光，刀枪不入' },
  { key: 'hulu4', series: 'gourd', name: '四娃·喷火', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#43a047', bottom: '#43a047', shorts: true, gourd: '#43a047', extra: 'fire', leaf: '#1b5e20' }, price: 460, rarity: '史诗', desc: '张嘴就喷出一团火' },
  { key: 'hulu5', series: 'gourd', name: '五娃·吐水', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#00acc1', bottom: '#00acc1', shorts: true, gourd: '#00acc1', extra: 'water' }, price: 460, rarity: '史诗', desc: '张嘴吐出一道水柱' },
  { key: 'hulu6', series: 'gourd', name: '六娃·隐身', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#1e88e5', bottom: '#1e88e5', shorts: true, gourd: '#1e88e5', extra: 'invisible' }, price: 520, rarity: '史诗', desc: '半透明的身体，一闪一闪' },
  { key: 'hulu7', series: 'gourd', name: '七娃·宝葫芦', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#8e24aa', bottom: '#8e24aa', shorts: true, gourd: '#8e24aa', extra: 'calabash' }, price: 680, rarity: '传说', desc: '手里捧着会吸东西的宝葫芦' },
  { key: 'hulu_king', series: 'gourd', name: '葫芦小金刚', type: 'kid', kid: { hair: 'gourd', wear: 'gourd', top: '#ffc107', bottom: '#ffa000', shorts: true, gourd: '#ffd54f', leaf: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa'], aura: '#ffd54f', extra: 'iron' }, price: 980, rarity: '传说', desc: '七兄弟合体！金光闪闪，七色叶子' },
  { key: 'grandpa', series: 'gourd', name: '爷爷', type: 'kid', kid: { hair: 'grandpa', wear: 'grandpa', top: '#78909c', bottom: '#546e7a', belt: '#8d6e63', shoes: '#5d4037' }, price: 300, rarity: '稀有', desc: '种出七个葫芦的老爷爷，扛着锄头' },
  { key: 'pangolin', series: 'gourd', name: '穿山甲', type: 'kid', kid: { skin: '#bcaaa4', hair: 'pangolin', hairC: '#8d6e63', wear: 'pangolin', top: '#a1887f', bottom: '#8d6e63', shorts: true }, price: 320, rarity: '稀有', desc: '浑身鳞甲，会打洞的好朋友' },
  { key: 'snake', series: 'gourd', name: '蛇精', type: 'kid', kid: { skin: '#f8e1d0', hair: 'snake', hairC: '#1b1b1b', wear: 'snake', top: '#2e7d32', bottom: '#43a047', legs: 'tail', extra: 'ruyi', eyeC: '#1b5e20', fierce: true }, price: 880, rarity: '传说', desc: '下半身是蛇尾巴，手拿如意' },
  { key: 'scorpion', series: 'gourd', name: '蝎子精', type: 'kid', kid: { skin: '#c5b3a4', hair: 'scorpion', wear: 'scorpion', top: '#6d4c41', bottom: '#4e342e', fists: 'pincer', shoes: '#3e2723', eyeC: '#b71c1c', fierce: true }, price: 860, rarity: '传说', desc: '头上弯着蝎子尾，两只大钳子' },
  { key: 'centipede', series: 'gourd', name: '蜈蚣精', type: 'kid', kid: { skin: '#ffcc80', hair: 'centipede', wear: 'centipede', top: '#d84315', bottom: '#bf360c', shoes: '#3e2723', eyeC: '#b71c1c', fierce: true }, price: 540, rarity: '史诗', desc: '两边好多条腿，一对长触须' },
  { key: 'toad', series: 'gourd', name: '蛤蟆精', type: 'kid', kid: { skin: '#8bc34a', face: 'toad', wear: 'toad', top: '#7cb342', bottom: '#558b2f', chubby: true, shorts: true, extra: 'warts' }, price: 500, rarity: '史诗', desc: '鼓鼓的大眼睛，一张大嘴' },
  { key: 'goku', series: 'dbz', name: '孙悟空', type: 'kid', kid: { hair: 'goku', wear: 'goku', top: '#ff8a1c', bottom: '#ff8a1c', belt: '#1e4fd8', bands: '#1e4fd8', shoes: '#1e4fd8' }, price: 560, rarity: '史诗', desc: '橙色道服，刺猬头' },
  { key: 'goku_ssj', series: 'dbz', name: '超级赛亚人悟空', type: 'kid', kid: { hair: 'ssj', hairC: '#ffd600', wear: 'goku', top: '#ff8a1c', bottom: '#ff8a1c', belt: '#1e4fd8', bands: '#1e4fd8', shoes: '#1e4fd8', aura: '#ffe082', eyeC: '#00897b', fierce: true }, price: 960, rarity: '传说', desc: '金色头发竖起来，全身金色气场' },
  { key: 'vegeta', series: 'dbz', name: '贝吉塔', type: 'kid', kid: { hair: 'vegeta', wear: 'vegeta', top: '#1e3fa8', bottom: '#1e3fa8', gloves: '#fafafa', shoes: '#fafafa', fierce: true }, price: 600, rarity: '史诗', desc: '赛亚人王子，白色战斗服' },
  { key: 'gohan', series: 'dbz', name: '孙悟饭', type: 'kid', kid: { hair: 'gohan', top: '#6a3fa0', bottom: '#6a3fa0', belt: '#d32f2f', bands: '#d32f2f', shoes: '#6d4c41' }, price: 420, rarity: '稀有', desc: '紫色道服，红腰带' },
  { key: 'piccolo', series: 'dbz', name: '比克', type: 'kid', kid: { skin: '#8bc96f', hair: 'piccolo', wear: 'piccolo', top: '#5e35b1', bottom: '#5e35b1', belt: '#1e88e5', shoes: '#6d4c41', fierce: true }, price: 620, rarity: '史诗', desc: '绿皮肤，白头巾，大披风' },
  { key: 'frieza', series: 'dbz', name: '弗利萨', type: 'kid', kid: { skin: '#f5f0ff', hair: 'frieza', wear: 'frieza', top: '#f5f0ff', bottom: '#f5f0ff', eyeC: '#b71c1c', fierce: true }, price: 820, rarity: '传说', desc: '宇宙帝王，紫色头壳，还有尾巴' },
  { key: 'goku_blue', series: 'dbz', name: '超蓝悟空', type: 'kid', kid: { hair: 'ssj', hairC: '#29b6f6', wear: 'goku', top: '#ff8a1c', bottom: '#ff8a1c', belt: '#1e4fd8', bands: '#1e4fd8', shoes: '#1e4fd8', aura: '#81d4fa', eyeC: '#0277bd', fierce: true }, price: 1200, rarity: '传说', desc: '神之赛亚人，蓝色头发和蓝色气场' },
  { key: 'vegeta_ssj', series: 'dbz', name: '超级赛亚人贝吉塔', type: 'kid', kid: { hair: 'vegeta', hairC: '#ffd600', wear: 'vegeta', top: '#1e3fa8', bottom: '#1e3fa8', gloves: '#fafafa', shoes: '#fafafa', aura: '#ffe082', eyeC: '#00897b', fierce: true }, price: 980, rarity: '传说', desc: '金色火焰头 + 金色气场' },
  { key: 'trunks', series: 'dbz', name: '特兰克斯', type: 'kid', kid: { hair: 'trunks', hairC: '#b39ddb', wear: 'trunks', top: '#1e63d6', bottom: '#455a64', shoes: '#fdd835', sleeve: '#1e63d6' }, price: 640, rarity: '史诗', desc: '淡紫色头发，背后一把剑' },
  { key: 'krillin', series: 'dbz', name: '小林', type: 'kid', kid: { hair: 'bald', wear: 'turtle', top: '#ff8a1c', bottom: '#ff8a1c', belt: '#1e4fd8', bands: '#1e4fd8', shoes: '#1e4fd8' }, price: 380, rarity: '稀有', desc: '光头和六个戒疤，悟空最好的朋友' },
  { key: 'roshi', series: 'dbz', name: '龟仙人', type: 'kid', kid: { hair: 'roshi', wear: 'roshi', top: '#ff7043', bottom: '#ffcc80', shorts: true }, price: 520, rarity: '史诗', desc: '墨镜、白胡子，背着大龟壳' },
  { key: 'bulma', series: 'dbz', name: '布尔玛', type: 'kid', kid: { hair: 'bulma', hairC: '#26c6da', wear: 'bulma', top: '#f06292', bottom: '#f06292', shoes: '#e91e63' }, price: 420, rarity: '稀有', desc: '蓝头发的天才科学家' },
  { key: 'buu', series: 'dbz', name: '魔人布欧', type: 'kid', kid: { skin: '#ffb3d1', hair: 'buu', wear: 'buu', top: '#ffb3d1', bottom: '#fafafa', chubby: true, gloves: '#fafafa', shoes: '#fdd835' }, price: 760, rarity: '传说', desc: '粉红胖胖，头上一根触角' },
  { key: 'cell', series: 'dbz', name: '沙鲁', type: 'kid', kid: { skin: '#9ccc65', hair: 'cell', wear: 'cell', top: '#9ccc65', bottom: '#9ccc65', eyeC: '#ad1457', fierce: true, shoes: '#fafafa' }, price: 860, rarity: '传说', desc: '绿色带斑点，头上两只黑冠' },
  // 三角洲特战队（第 26 轮，2026-12-06）：原创的 Q 版特战小队，图在 sprites/skins/delta_*.webp
  { key: 'delta_rookie', series: 'delta', name: '新兵小队员', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#6b7f3a', bottom: '#55652e', belt: '#3e2723', shoes: '#3e2723' }, price: 240, rarity: '稀有', desc: '橄榄绿头盔、额头上的大护目镜，敬礼' },
  { key: 'delta_radio', series: 'delta', name: '通讯兵', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#c9b48a', bottom: '#a8946a', belt: '#3e2723', shoes: '#3e2723' }, price: 260, rarity: '稀有', desc: '背着大电台，手拿对讲机' },
  { key: 'delta_assault', series: 'delta', name: '突击手', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#5d7a3a', bottom: '#4b6330', belt: '#3e2723', shoes: '#3e2723' }, price: 520, rarity: '史诗', desc: '绿迷彩、战术背心，抱着豌豆突击枪' },
  { key: 'delta_medic', series: 'delta', name: '医疗兵', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#f5f7f2', bottom: '#e8efe6', belt: '#3e2723', shoes: '#3e2723' }, price: 480, rarity: '史诗', desc: '白绿衣服、绿叶十字，背着大药箱' },
  { key: 'delta_scout', series: 'delta', name: '侦察兵', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#6f8f3e', bottom: '#5a7633', belt: '#3e2723', shoes: '#3e2723' }, price: 520, rarity: '史诗', desc: '草叶伪装服、望远镜，肩上一架小无人机' },
  { key: 'delta_engineer', series: 'delta', name: '工程兵', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#f57c00', bottom: '#55652e', belt: '#3e2723', shoes: '#3e2723' }, price: 480, rarity: '史诗', desc: '黄色安全帽、工具腰带，扛着大扳手' },
  { key: 'delta_shield', series: 'delta', name: '重装盾卫', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#546e7a', bottom: '#455a64', belt: '#3e2723', shoes: '#3e2723' }, price: 760, rarity: '传说', desc: '厚重盔甲，举着一面大盾牌' },
  { key: 'delta_smoke', series: 'delta', name: '烟雾专家', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#1f5f5b', bottom: '#1a4f4c', belt: '#3e2723', shoes: '#3e2723' }, price: 780, rarity: '传说', desc: '腰上一排彩色烟雾罐，身边飘着彩烟' },
  { key: 'delta_captain', series: 'delta', name: '特战队长', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#212121', bottom: '#1a1a1a', belt: '#3e2723', shoes: '#3e2723' }, price: 900, rarity: '传说', desc: '红贝雷帽、金叶子帽徽，指挥全队' },
  { key: 'delta_ace', series: 'delta', name: '王牌特战', type: 'kid', kid: { hair: 'neat', hairC: '#3e2723', top: '#1c1c1c', bottom: '#141414', belt: '#3e2723', shoes: '#3e2723', fierce: true }, price: 1100, rarity: '传说', desc: '黑金夜战服、夜视仪发绿光，头顶一架小直升机' },
  // 12-26 皮肤重做（方案 docs/design/2026-12-26-皮肤重做方案.md）：theme 是主题（SKIN_THEMES）。不分品质、不加暴击和伤害，rarity 只是跟着主人用同一种卡框
  // 一行一件：主题 主人 代号 名字 价格 主人的品质 说明（每个主题两件 800、四件 360）；art.js 的 SKIN_OWNER 从这里取主人
  ...`west fire_pea dasheng 齐天大圣 800 稀有 长叶子翎子、金箍长棍
west duo_lotus_root nezha 哪吒 800 传说 脚踩两个大火轮，小兵也踩着火轮
west focus_star erlang 二郎神 360 史诗 第三只眼、三尖枪，还带着小猎犬
west ice_dragon dragonking 东海龙王 360 传说 坐在浪云上，扔大龙珠
west windmill_flower ironfan 铁扇公主 360 史诗 芭蕉扇比自己还大，扇出小旋风
west golden_nut bullking 牛魔王 360 史诗 一对大牛角，小兵也长着角
dino nut trex 霸王龙 360 普通 大嘴头盔、粗尾巴，派出去的小坚果也变成小恐龙
dino wall_nut trice 三角龙 360 史诗 三只大角、大颈盾，小兵用角顶
dino cactus_nut stego 剑龙 360 史诗 背上一排大骨板，尾巴带刺
dino rocket ptero 翼龙 800 传说 一对大翅膀，投会飞的恐龙蛋
dino tank_pea ankylo 甲龙 800 史诗 大锤子尾巴，发射大石球
dino sprout hatch 破壳小龙 360 稀有 坐在大蛋壳里，扔弹跳的小蛋
mech lemon_battery mthunder 雷霆机甲 800 史诗 背着两座电塔，发射雷球
mech bamboo_rocket mfalcon 猎鹰机甲 800 史诗 喷气大翅膀，发射小飞弹
mech shield mshield 巨盾机甲 360 稀有 两边展开光盾，发射小光盾
mech tall_nut mdrill 钻头机甲 360 稀有 下半身是大钻头，小兵戴钻头帽
mech honey_hive mbee 蜂刺机甲 360 史诗 背着一队小蜜蜂无人机
mech frost_nut mpolar 极地机甲 360 史诗 雪地履带、两门冰炮，小兵踩滑雪板
swat paint_pea sassault 突击手 800 稀有 超大号颜料喷枪
swat love_flower smedic 医疗兵 360 史诗 背着大医疗箱，发射小爱心
swat lantern sscout 侦察兵 360 史诗 草叶披风、望远镜，扔发光飞镖
swat bomb_nut sbomber 爆破手 360 传说 背着三桶炸药，小兵抱着大鞭炮
swat guard_nut sguard 盾卫 360 稀有 比自己还高的防暴盾，小兵也有盾
swat sun_king scaptain 队长 800 史诗 红贝雷帽、信号枪，打出信号弹
sea grape_gatling pcaptain 海盗船长 800 传说 背着大船舵，三门铜炮
sea jelly_shroom poctopus 章鱼大副 360 史诗 八只手八把弯刀
sea fruit_cannon pshark 鲨鱼炮手 360 传说 炮口是大鲨鱼头，发射小鲨鱼
sea bubble_flower pmermaid 珍珠人鱼 360 史诗 坐在贝壳王座里，扔大珍珠
sea fortress pmimic 宝箱怪 800 传说 一张大嘴全是金币，小兵抱着大金币
sea puff_nut pdiver 潜水员 360 史诗 老式铜头盔，小兵穿着大脚蹼
magic archmage moonwitch 星月魔女 800 传说 坐着飞天扫帚，扔小月牙
magic crystal_shroom icequeen 冰雪女王 800 史诗 坐着冰王座，扔大雪花
magic crown roseprincess 玫瑰公主 360 传说 五层花瓣大裙子，扔玫瑰
magic unicorn_grass rainbowknight 彩虹骑士 360 传说 彩虹翅膀、彩虹长枪
magic candy_pea candymagic 糖果魔术师 360 史诗 礼帽里装满糖，发射糖果
magic moon_flower moondancer 月光舞者 360 传说 长长的丝带，甩出星光环`.split('\n').map((l) => { const [theme, own, key, name, price, rarity, desc] = l.split(' '); return { key, series: theme, theme, own, name, type: 'v3', price: +price, rarity, desc }; }),
];

// 稀有度的卡牌字母标记（和中文稀有度并排显示，只是标签，不涉及抽卡）
export const RARITY_TAG = { 普通: 'N', 稀有: 'R', 史诗: 'SR', 传说: 'SSR', 限定: 'UR' };

// ---------- 植物卡技能（卡册里翻开过的卡才有；只对出战植物有效） ----------
// 按植物长相分三类，稀有度越高 n 越大；加成都很小，不让卡牌盖过「做好习惯」
const N_SMALL = { 普通: 1, 稀有: 1, 史诗: 2, 限定: 2, 传说: 2 };
export const CARD_SKILLS = {
  atk: { icon: 'sword', type: '进攻型', name: '开场连击', n: { 普通: 1, 稀有: 2, 史诗: 3, 限定: 4, 传说: 5 }, desc: (n) => `冒险每关前 ${n} 发必定暴击（伤害 +1）` },
  def: { icon: 'shield', type: '防守型', name: '坚守', n: N_SMALL, desc: (n) => `每日对战：卡组里带上它，家多 ${n} 颗心` },
  sup: { icon: 'heart', type: '辅助型', name: '守护叶', n: N_SMALL, desc: (n) => `冒险每关挡下前 ${n} 次被咬，不掉心` },
};
export const CARD_SKILL_OF_BODY = { pea: 'atk', cherry: 'atk', dragon: 'atk', rocket: 'atk', corn: 'atk', nut: 'def', mushroom: 'def' }; // 其他（花、星星、弹簧）是辅助型

// ---------- 皮肤的战斗效果（只在冒险和每日对战里起作用，不影响阳光和游戏时间） ----------
// 稀有度：冒险里每发有几率暴击（多 1 点伤害）；raid 每 1 点 = 每日对战里这株植物伤害 +10%
export const SKIN_RARITY_PERK = {
  普通: { crit: 0, raid: 0 }, 稀有: { crit: 0.1, raid: 1 }, 史诗: { crit: 0.2, raid: 2 }, 传说: { crit: 0.3, raid: 3 },
};
// 系列专属技能（每关最多触发一次）
// short：卡上、招牌上那句短的效果；desc：点开看的完整说明
export const SKIN_SKILLS = {
  light: { icon: '⚡', name: '彩色计时器', short: '快输时回 1 颗心', desc: '冒险里快输时（只剩 1 颗心），自动回 1 颗心' },
  soul: { icon: '🔮', name: '魂环之力', short: '对战伤害 +20%', desc: '每日对战伤害额外 +20%；魂环皮肤按魂环算：百年 +10%、千年 +20%、万年 +30%、十万年 +40%' },
  mecha: { icon: '🛡️', name: '能量护盾', short: '挡 1 次僵尸咬', desc: '冒险里挡下第一次被僵尸咬，不掉心' },
  quest: { icon: '🗡️', name: '剑气', short: '开局消灭 1 只', desc: '冒险开局一道剑气，直接消灭一只僵尸' },
  gourd: { icon: '🎃', name: '葫芦护体', short: '对战伤害 +30%', desc: '每日对战伤害额外 +30%' },
  dbz: { icon: '🔥', name: '龟派气功', short: '打倒冲到家的那只', desc: '冒险里第一只快冲到房子的僵尸，被一发气功打倒' },
  delta: { icon: '🪂', name: '呼叫空投', short: '空投炸掉 2 只', desc: '冒险里第一次同时有 3 只僵尸在场时，空投一枚炸弹，炸掉离房子最近的 2 只（Boss 只掉血）' },
};
export const SOUL_POWER = { ring100: 1, ring1000: 2, ring10000: 3, ring100000: 4 };

// 商店里皮肤按系列分组
// 12-26 新皮肤的主题：同一个主题的皮肤共用一个看得见的本事，每日对战（learn/arena-skin.js）和冒险（learn/adv-run.js）都会放，强弱一样大
export const SKIN_THEMES = {
  west: { name: '西游神话', title: '腾云行者', skill: '变分身', short: '变出一个分身，一起打' },
  dino: { name: '恐龙乐园', title: '恐龙队长', skill: '大吼一声', short: '把前面的怪吼回去' },
  magic: { name: '魔法舞会', title: '舞会之星', skill: '星星雨', short: '怪一起变慢' },
  mech: { name: '机甲战队', title: '机甲驾驶员', skill: '护盾弹飞', short: '把离家最近的怪弹回去' },
  swat: { name: '特战小队', title: '小队指挥官', skill: '空投炸弹', short: '怪一多，就投下一个炸弹' },
  sea: { name: '深海海盗', title: '远航船长', skill: '船炮齐射', short: '打倒 10 只怪，就开一轮炮' },
};
export const SKIN_V3 = new Set(SKINS.filter((s) => s.theme).map((s) => s.key));
// 坚果类不发子弹，派小兵：第二张图是小兵 skins/kid_<代号>（.webp 平时、_b 出招），别的是子弹 battle/fx_<代号>_shot、_hit
export const SKIN_V3_KIDS = new Set('trex nezha bullking trice stego mdrill mpolar sbomber sguard pmimic pdiver'.split(' '));
// 图到齐了的才写进来（scripts/ship-skin3.py 会告诉你）；没写进来的商店里不出现、孩子看不到
export const SKIN_V3_READY = new Set(SKIN_V3);
export const SKIN_SERIES = [
  { key: 'basic', name: '🎀 日常装扮', desc: '' },
  { key: 'soul', name: '🔮 斗罗大陆', desc: '魂环越多越强：百年 → 千年 → 万年 → 十万年' },
  { key: 'light', name: '⚡ 奥特曼', desc: '可以一件件买，也可以直接买全套' },
  { key: 'mecha', name: '🤖 机甲战队', desc: '擎天柱、大黄蜂、高达、钢铁侠……' },
  { key: 'quest', name: '🗡️ 江湖冒险', desc: '' },
  { key: 'gourd', name: '🎃 葫芦娃', desc: '七兄弟各有本领，还有爷爷、穿山甲和妖精们' },
  { key: 'dbz', name: '🐉 七龙珠', desc: '悟空、贝吉塔、比克、布欧、沙鲁……还有超级赛亚人和超蓝！' },
  { key: 'delta', name: '🪖 三角洲', desc: '突击、医疗、侦察、工程……组一支自己的小队' },
];

export const DEFAULT_SETTINGS = {
  rate: 2, // 多少阳光换 1 分钟游戏
  dailyCap: 60, // 作业写完后每天最多兑换几分钟
  preGateCap: 20, // 作业写完前最多兑换几分钟
  hwEarlyHour: 0, // 早写完奖励：几点前「今天作业全部写完」多给阳光（0 = 不设）
  hwEarlySun: 10, // 早写完多给多少阳光
  moneyRate: 100, // 零花钱：多少阳光换 1 元（家长按实物商品的人民币价格定价也按它换算）
  moneyWeekCap: 5, // 每周最多换多少元零花钱（0 = 不开零花钱；2026-12-06 从 20 降到 5）；没换的留到下周，最多攒 4 周
  piggyRate: 2, piggyCap: 20, // 老存钱罐的每周利息：只用来算 bank.js 的 BANK_FROM 以前的
  bankOn: true, // 阳光银行开不开（关了：不能再存、再种，已经存着的照样拿得出来）
  bankDay: 1, bankDayCap: 3, // 小猪每天长百分之几、一天最多几个
  bank3: 5, bank7: 15, bank14: 40, bankMax: 500, // 花盆种 3 / 7 / 14 天多百分之几（0 = 不给选），三盆一共最多种多少
  mathClass: null, // 数学小课堂（四年级内容）：null = 按年级自动（四年级以上开），true / false = 家长手动开关
  penaltyCap: 30, // 每天最多扣多少阳光
  familyNight: 5, // 家庭游戏夜：0=周日 … 6=周六，-1=不设
  zombieCapCut: 10, // 草坪上每只没赶走的僵尸，让当天能换的游戏时间少几分钟（0 = 不减）
  zombieCutMax: 20, // 因为僵尸，每天最多少换几分钟（不管来了几只）
  zombieBlockShop: true, // 草坪上有没赶走的僵尸时，商店里的奖励、皮肤、心愿都不能兑换（阳光照常攒）
  taskSun: {}, // 家长自定义：{ taskKey: 阳光 }
  teamGoal: 0, // 兄弟合力目标：每周全家一起完成几个任务（0 = 按孩子数，每人 TEAM_GOAL.perKid 个）
  // App 里每天玩多久（12-28）：和上面「阳光换游戏时间」分开算；只管整屏游戏（PLAYS），课堂、任务、日常运动不算
  appCapOn: true, appCap: 40, appCapRest: 60, // 上学的日子、周末和休息日各几分钟
  gameSun: 100, // 游戏里发的阳光按百分之几给（0～200）
  rankOff: false, // 这个孩子不参加排行榜
  playOff: {}, // 关掉的玩法：{ 玩法: true }，名单是 PLAYS
  miniSet: {}, // 小游戏屋单独开、关过的：{ 游戏: true / false }，没写的按 MINI_SHOW
  pinHash: null,
};
// 整屏游戏的名单（12-28）：计时、每天上限、玩法开关都用它。加新的整屏游戏：这里加一行，进游戏前过一下 playtime.js 的 enter()
export const PLAYS = [
  { key: 'battle', name: '每日对战', pic: 'lobby/battle' }, { key: 'dig', name: '青青世界', pic: 'lobby/dig' }, { key: 'adventure', name: '冒险', pic: 'lobby/adv' }, { key: 'raid', name: '花园行动', pic: 'lobby/raid' },
  { key: 'dungeon', name: '地下城', pic: 'lobby/dg' }, { key: 'chess', name: '棋局', pic: 'lobby/chess' }, { key: 'tale', name: '木剑传说', pic: 'tale/poster' }, { key: 'evo', name: '小芽大进化', pic: 'evo/poster' }, { key: 'mini', name: '小游戏屋', pic: 'play/hall' },
];
// 小游戏屋默认露出来的 12 个：动脑的 8 个 + 最经典的 4 个；别的由家长打开。已经解锁、玩过的一直在（play/rules.js 的 miniOn）
export const MINI_SHOW = ['sudoku', 'box', 'bridge', 'pipe', 'xq', 'go', 'five', 'jungle', 'link', 'tank', 'pac', 'snake'];

export const STARTER_GIFT = 20;
export const GIFT_DAILY = 5; // 每天最多送出几颗种子
// 实验室（2026-12-01）：坩埚真融合、灵感和线索、种子换种子、送种子的心愿和回礼
// insp：每试一个新组合（没配方的）得几点灵感，每天最多 inspDaily 点（2026-12-03 从 8 降到 3：灵感主要靠课堂答题拿）；hintCost：揭开配方书一个原料要几点灵感，hiddenHint：揭开隐藏植物一个原料
// swapRate：几颗换 1 颗，每天最多换 swapDaily 次；thanks：收到「谢谢」送礼的人拿回几颗（送的是对方心愿的翻倍）
// 2026-12-11 起每人每天只有第一份礼物有回礼（防两兄弟互送刷种子），之后送的是纯心意
// tryCost：坩埚试一次，每株原料按稀有度花几颗它那一类的种子（撞上配方书里的配方不花；撞上隐藏植物花掉，直接长出来；失败花掉，一半变成万能碎片）
export const LAB = { insp: 1, inspDaily: 3, hintCost: 5, hiddenHint: 8, swapRate: 3, swapDaily: 5, thanks: 2,
  tryCost: { 普通: 2, 稀有: 3, 史诗: 5, 传说: 8, 限定: 8 }, wildRate: 0.5,
  // 本周神秘配方（2026-12-11）：这周在坩埚里试出来，额外给几点灵感、几个万能碎片（不占每天的灵感上限）
  mystery: { insp: 5, wild: 10 },
  // 闪光变异（2026-12-11，第三期）：已经有的融合植物 / 隐藏植物再融合一次（照常花种子），chance 的机会长出闪光版；
  // 没出就和试错一样，一半种子变万能碎片；同一株连着 pity 次没出，下一次一定出。闪光版对战里伤害 ×dmg
  shiny: { chance: 0.1, pity: 9, dmg: 1.05 } };
// 一株植物属于哪一类种子（按身体）：坩埚试组合时花这两类种子
export const BODY_SEED = { pea: 'pea', nut: 'nut', flower: 'sunflower', mushroom: 'broom', star: 'star', spring: 'nut', rocket: 'pea', corn: 'sunflower', dragon: 'nut', cherry: 'pea' };
// 刚开始就知道的配方：5 株基础植物两两组合（看名字就猜得到），别的要自己试出来
export const KNOWN_FUSIONS = new Set(['iron_pea', 'sun_pea', 'spore_pea', 'star_pea', 'sun_nut', 'mush_nut', 'star_nut', 'glow_shroom', 'twin_sun', 'magic_shroom', 'double_pea', 'tall_nut', 'big_sun', 'giant_shroom', 'super_star']);
// 隐藏植物（2026-12-01；12-11 第二批 12 株要三株原料）：只能在坩埚里探索出来（抽卡、商店、Boss、勋章都不给，也不算进图鉴百分比）
// need：两株原料（都是中高阶植物）；clue：隐藏植物页上的两个关键词；body / c / petal：身体和颜色（出图前的矢量图、战斗定位、种子类别）
// el：元素；sp：专属绝招（和 traits.js 的 SPECIALS 同一套字段）
const hp = (key, name, rarity, need, clue, body, el, c, desc, sp, petal) => ({ key, name, rarity, need, clue, body, el, c, desc, sp, ...(petal ? { petal } : {}) });
export const HIDDEN_PLANTS = [
  hp('thunder_shroom', '雷云菇', '史诗', ['magic_shroom', 'sun_pea'], ['魔法', '阳光'], 'mushroom', 'thunder', '#7e8cc9', '头顶飘着一朵小雷云，一生气就打雷。', { name: '雷阵', desc: '打得更快 +30%', mod: { rate: 1.3 } }),
  hp('candy_pea', '糖果豆', '史诗', ['double_pea', 'love_flower'], ['连发', '爱心'], 'pea', 'light', '#ff8fc8', '射出去的是一颗颗彩色糖豆。', { name: '糖豆雨', desc: '每次多发 1 枚糖豆', mod: { multi: 1 } }),
  hp('bubble_flower', '泡泡花', '史诗', ['puff_nut', 'twin_sun'], ['泡泡', '双子'], 'flower', 'ice', '#6fc8f0', '吹出大泡泡，把僵尸裹在里面。', { name: '泡泡光环', desc: '光环里的僵尸走得很慢', mod: { auraSlow: 0.3 } }, '#bde9ff'),
  hp('cactus_nut', '仙人掌球', '史诗', ['tall_nut', 'spore_pea'], ['高高的', '孢子'], 'nut', 'earth', '#5bb85a', '浑身是刺的圆球，谁啃谁疼。', { name: '尖刺兵', desc: '被小坚果拦住的僵尸被扎得很疼', mod: { thorn: 1 } }),
  hp('pumpkin_knight', '南瓜骑士', '传说', ['lantern', 'wall_nut'], ['灯笼', '城墙'], 'nut', 'fire', '#ff9a3c', '戴着南瓜头盔，守夜从不打瞌睡。', { name: '南瓜骑士团', desc: '小坚果血量多一倍半，派得快一倍', mod: { wallHp: 2.5, regen: 2 } }),
  hp('dandelion', '蒲公英', '史诗', ['big_sun', 'super_star'], ['聚光', '星星'], 'flower', 'none', '#f5f0d8', '一吹就飘出好多绒毛小伞。', { name: '飘絮', desc: '光环范围 +40%', mod: { range: 1.4 } }, '#ffffff'),
  hp('sakura', '樱花精灵', '传说', ['heart', 'aurora'], ['爱心', '极光'], 'star', 'none', '#ffb3d1', '粉色花瓣做成的小精灵，走到哪花瓣飘到哪。', { name: '花瓣雨', desc: '多弹 2 只，每弹一次伤害 +20%', mod: { bounce: 2, ramp: 0.2 } }),
  hp('bamboo_pea', '竹节豆', '史诗', ['iron_pea', 'sun_nut'], ['铁甲', '向日'], 'pea', 'earth', '#8bc34a', '竹子做的豆子炮，一节一节往外打。', { name: '竹节穿透', desc: '豌豆能打穿 2 只僵尸', mod: { pierce: 2 } }),
  hp('lava_coconut', '熔岩椰子', '传说', ['fire_pea', 'golden_nut'], ['火焰', '黄金'], 'nut', 'fire', '#8d4a2a', '剖开的毛椰子壳里，装着冒泡的岩浆。', { name: '熔岩兵', desc: '小坚果倒下时炸一大圈，还会烫伤拦住的僵尸', mod: { wallBoom: 4, thorn: 0.6 } }),
  hp('moon_flower', '月亮花', '传说', ['sun_king', 'wizard'], ['芒果王', '巫师'], 'flower', 'light', '#4a4f9c', '夜里才开，花心是一弯会发光的月牙。', { name: '月光', desc: '光环里的植物伤害 +30%', mod: { auraDmg: 1.3 } }, '#fff3b0'),
  hp('crystal_shroom', '水晶菇', '史诗', ['ice_pea', 'giant_shroom'], ['冰霜', '大蘑菇'], 'mushroom', 'ice', '#9be7ff', '冰晶长成的蘑菇，亮晶晶的。', { name: '水晶冻', desc: '每打 4 下，把范围里的僵尸冻住', mod: { freeze: 4 } }),
  hp('rainbow_pea', '彩虹豆荚', '传说', ['galaxy_pea', 'rainbow_flower'], ['银河', '彩虹'], 'pea', 'light', '#b48cff', '一条豆荚里七颗豆，正好是彩虹七种颜色。', { name: '彩虹连射', desc: '每次多发 2 枚，打中会再弹 1 只', mod: { multi: 2, bounce: 1 } }),
  hp('windmill_flower', '风车花', '史诗', ['twin_sun', 'spring'], ['双子', '弹簧'], 'flower', 'none', '#7ccfa0', '花瓣像风车一样呼呼转。', { name: '大风车', desc: '身边的植物打得更快 +25%', mod: { haste: 0.25 } }, '#e8fff2'),
  hp('bunny_grass', '雪萝卜兔', '史诗', ['frost_nut', 'love_flower'], ['冰霜', '爱心'], 'spring', 'ice', '#f2f7ff', '白萝卜身子，萝卜叶长成了兔耳朵。', { name: '雪地蹦蹦', desc: '把僵尸弹得更远', mod: { knock: 1.6 } }),
  hp('pitcher_plant', '猪笼草', '史诗', ['toxic_pea', 'chef'], ['毒雾', '厨师'], 'mushroom', 'poison', '#9ccc65', '大肚子里装着酸酸的汤，把僵尸吸进去。', { name: '酸汤', desc: '伤害 +30%', mod: { dmg: 1.3 } }),
  hp('pineapple_bomb', '菠萝炸弹', '传说', ['cherry', 'golden_nut'], ['樱桃', '黄金'], 'cherry', 'fire', '#ffc83d', '菠萝形状的炸弹，炸开香喷喷的。', { name: '菠萝大爆炸', desc: '爆炸范围 +50%', mod: { splash: 1.5 } }),
  hp('grape_gatling', '葡萄连发', '传说', ['triple_pea', 'toxic_pea'], ['三连发', '毒雾'], 'pea', 'poison', '#7b3fb0', '一串紫葡萄，一颗接一颗射出去。', { name: '葡萄机枪', desc: '每次多发 2 枚，打中炸开毒雾', mod: { multi: 2, burst: 1 } }),
  hp('bamboo_rocket', '竹笋火箭', '史诗', ['rocket', 'tall_nut'], ['火箭', '高高的'], 'rocket', 'fire', '#a5c94a', '竹笋从土里一下子冲上天。', { name: '冲天笋', desc: '每次多发 1 枚火箭', mod: { multi: 1 } }),
  hp('lotus', '瞌睡白菜', '史诗', ['aurora', 'calm_nut'], ['极光', '冷静'], 'flower', 'ice', '#9ccc65', '外面几片叶子裹成被窝，结着霜在打呼噜。', { name: '白菜被窝', desc: '光环里的植物伤害 +20%，僵尸走得更慢', mod: { auraDmg: 1.2, auraSlow: 0.15 } }, '#ffd6e8'),
  hp('lemon_battery', '柠檬电池', '史诗', ['sun_nut', 'magic_shroom'], ['向日', '魔法'], 'star', 'thunder', '#ffe14d', '插着两根电线的柠檬，酸得冒电火花。', { name: '酸电', desc: '打得更快 +25%，多弹 1 只', mod: { rate: 1.25, bounce: 1 } }),
  hp('shroom_castle', '蘑菇城堡', '传说', ['cannon_shroom', 'fortress'], ['加农炮', '要塞'], 'nut', 'earth', '#c98a5a', '一座蘑菇盖成的小城堡，城头还有炮。', { name: '城堡卫兵', desc: '小坚果血量翻两倍，还会扎疼拦住的僵尸', mod: { wallHp: 3, thorn: 0.5 } }),
  hp('star_dragon', '星座龙', '传说', ['dragon', 'galaxy_pea'], ['火龙果', '银河'], 'dragon', 'light', '#3b3f8f', '身上的花纹是一个个星座，喷的是星星火。', { name: '星火', desc: '喷火范围 +30%、伤害 +30%', mod: { range: 1.3, dmg: 1.3 } }),
  hp('hourglass_flower', '沙漏葫芦', '史诗', ['clockflower', 'sun_king'], ['闹钟', '芒果王'], 'flower', 'thunder', '#e0b060', '两节的葫芦就是一个沙漏，金沙往上倒着流。', { name: '慢时光', desc: '光环里的僵尸走得很慢', mod: { auraSlow: 0.35 } }, '#fff0c2'),
  hp('unicorn_grass', '独角兽草', '传说', ['super_star', 'rainbow_flower'], ['超新星', '彩虹'], 'star', 'light', '#f6f0ff', '头上长着一只彩虹角的小草。', { name: '彩虹角', desc: '多弹 2 只，打 Boss 伤害 +40%', mod: { bounce: 2, boss: 1.4 } }),
  // 第二批（2026-12-11，实验室第三期）：要三株一起放进坩埚，每个配方里都有一株第一批的隐藏植物（先探索第一批才碰得到）
  hp('mecha_pea', '机甲豆', '传说', ['tank_pea', 'lemon_battery', 'iron_pea'], ['坦克', '电池', '铁甲'], 'pea', 'earth', '#6b8e3a', '穿着一身小机甲的豆子，背后的柠檬电池一闪一闪。', { name: '机甲重炮', desc: '伤害 +40%，豌豆能打穿 1 只僵尸', mod: { dmg: 1.4, pierce: 1 } }),
  hp('volcano_nut', '火山洋葱', '传说', ['lava_coconut', 'meteor_nut', 'fire_pea'], ['岩浆', '流星', '火焰'], 'nut', 'fire', '#8d5a3b', '尖尖的洋葱顶是一座小火山，生气了就喷岩浆。', { name: '火山喷发', desc: '拦住的僵尸被烫伤，小坚果倒下时喷一大圈熔岩', mod: { thorn: 1, wallBoom: 3 } }),
  hp('ice_dragon', '冰晶龙', '传说', ['star_dragon', 'crystal_shroom', 'frost_nut'], ['星座', '水晶', '冰霜'], 'dragon', 'ice', '#9fd8f5', '冰晶做的小龙，打个喷嚏就下雪。', { name: '冰龙吐息', desc: '吐冰范围 +20%，每吐一会儿把吐到的僵尸冻住', mod: { range: 1.2, freeze: 10 } }),
  hp('jelly_shroom', '水母菇', '史诗', ['bubble_flower', 'glow_shroom', 'aurora'], ['泡泡', '荧光', '极光'], 'mushroom', 'thunder', '#f6a8d6', '像水母一样飘在半空的蘑菇，触须会发光。', { name: '水母光环', desc: '范围 +15%，范围里的僵尸走得很慢', mod: { range: 1.15, auraSlow: 0.3 } }),
  hp('thunder_bunny', '闪电兔', '史诗', ['bunny_grass', 'lemon_battery', 'spring'], ['兔子', '电池', '弹簧'], 'spring', 'thunder', '#ffd23f', '一蹦就带出一道闪电的兔子草。', { name: '闪电跳', desc: '弹到的僵尸再连着弹 2 只，弹得更远', mod: { bounce: 2, knock: 1.3 } }),
  hp('candy_castle', '糖果城堡', '传说', ['shroom_castle', 'candy_pea', 'fortress'], ['城堡', '糖果', '要塞'], 'nut', 'light', '#f7a8c8', '饼干墙、棒棒糖塔，香得僵尸舍不得啃。', { name: '甜蜜卫兵', desc: '小坚果血量翻两倍，打到的僵尸被黏住走得更慢', mod: { wallHp: 3, slowK: 0.2 } }),
  hp('panda_bamboo', '熊猫竹', '史诗', ['bamboo_pea', 'cozy_nut', 'hug_pea'], ['竹子', '暖暖', '抱抱'], 'nut', 'earth', '#f2f2f2', '抱着一根竹子的熊猫坚果，憨憨的。', { name: '熊猫抱抱', desc: '小坚果血量翻倍，派得快一倍', mod: { wallHp: 2, regen: 2 } }),
  hp('sakura_samurai', '樱花武士', '史诗', ['sakura', 'iron_pea', 'blaze_pea'], ['樱花', '铁甲', '烈焰'], 'star', 'none', '#ffc1d9', '戴着小头盔的樱花剑士，一挥剑花瓣满天飞。', { name: '花瓣斩', desc: '伤害 +30%，打得更远', mod: { dmg: 1.3, range: 1.2 } }),
  hp('shroom_rocket', '蘑菇火箭', '史诗', ['bamboo_rocket', 'giant_shroom', 'space_rocket'], ['火箭', '大喷', '太空'], 'rocket', 'fire', '#e53935', '屁股喷火的蘑菇，随时准备冲上天。', { name: '蘑菇冲天', desc: '每次多发 1 枚，爆炸范围 +30%', mod: { multi: 1, splash: 1.3 } }),
  hp('moon_rabbit', '月兔', '传说', ['moon_flower', 'bunny_grass', 'wish_star'], ['月亮', '兔子', '心愿'], 'spring', 'light', '#fff6d6', '坐在一弯月牙上的白兔草，会许愿。', { name: '月光祝福', desc: '打得更快 +30%，多弹 1 只，弹得更远', mod: { rate: 1.3, bounce: 1, knock: 1.3 } }),
  hp('honey_hive', '蜂蜜蜂巢', '史诗', ['dandelion', 'butter_sun', 'corn'], ['绒毛', '黄油', '玉米'], 'corn', 'earth', '#f5b82e', '一个甜甜的蜂巢，滴下来的蜂蜜黏住僵尸。', { name: '蜂蜜黏黏', desc: '爆炸范围 +40%，每打 5 下把炸到的僵尸黏住', mod: { splash: 1.4, freeze: 5 } }),
  hp('thunder_phoenix', '雷光凤凰', '传说', ['thunder_shroom', 'phoenix', 'comet'], ['雷云', '凤凰', '彗星'], 'star', 'thunder', '#ffc83d', '带着闪电羽毛的小凤凰，飞到哪亮到哪。', { name: '雷鸣羽', desc: '每次多发 2 枚，多弹 1 只', mod: { multi: 2, bounce: 1 } }),
];
// 第一批 24 株两株原料、第二批 12 株三株原料
export const isHidden2 = (h) => h.need.length === 3;
// 12-19 双生植物：两个元素、主打法 + 副招（副招在 arena.js 的 duoAlt）；实验室「双生」书签里，两株原料都到 10 级 2 星才能融合（lab.js）
const dp = (key, name, duo, body, el, c, desc) => ({ ...hp(key, name, '传说', [], [], body, el, c, desc), duo }); // 副招说明在 learn/lab.js 的 DUO_SP
HIDDEN_PLANTS.push(
  dp('duo_lychee', '冰火荔枝', ['fire_pea', 'frost_nut'], 'pea', ['fire', 'ice'], '#e53950', '荔枝小拳手，左一拳火，右一拳冰。'),
  dp('duo_lotus_root', '雷电莲藕', ['wall_nut', 'thunder_shroom'], 'nut', ['thunder', 'earth'], '#f2c6cf', '藕孔里闪着电光的莲藕。'),
  dp('duo_haw_stick', '酸酸糖葫芦', ['star', 'toxic_pea'], 'star', ['poison', 'light'], '#d81b3c', '背着一身糖葫芦的草靶子，酸得僵尸直咧嘴。'),
  dp('duo_roast_yam', '烤红薯', ['corn', 'meteor_nut'], 'corn', ['fire', 'earth'], '#a0425a', '烤得裂开、冒热气的红薯。'),
  dp('duo_mint', '冰电薄荷', ['aurora', 'genius_star'], 'mushroom', ['ice', 'thunder'], '#7fd6b0', '结霜的薄荷，叶脉里跑着电。'),
  dp('duo_pepper', '麻辣花椒', ['rocket', 'scholar_pea'], 'rocket', ['thunder', 'fire'], '#e0402a', '又麻又辣的一枝红花椒。'),
  dp('duo_snow_apple', '白雪毒苹果', ['giant_shroom', 'bunny_grass'], 'mushroom', ['poison', 'ice'], '#c8203a', '苹果掏空做成的小坩埚，咕嘟咕嘟熬着紫色毒药。'),
  dp('duo_kumquat', '金桔爆竹', ['lantern', 'popcorn'], 'cherry', ['light', 'fire'], '#ffa726', '挂满金桔和鞭炮的小树。'),
  dp('duo_konjac', '臭臭魔芋', ['cactus_nut', 'spore_pea'], 'nut', ['earth', 'poison'], '#8e3b5f', '开着大臭花的魔芋。'),
  dp('duo_snow_pear', '冰糖雪梨', ['gold', 'lotus'], 'flower', ['ice', 'light'], '#f3ecc8', '挂着冰糖块的大雪梨。'),
  dp('duo_passion', '雷毒百香果', ['paint_pea', 'muse_star'], 'pea', ['poison', 'thunder'], '#6a3d8f', '戴着百香果花的小毒蛙，吐出带电的籽。'),
  dp('duo_wheat', '金麦穗', ['trampoline', 'midas'], 'spring', ['earth', 'light'], '#f0c040', '一束金灿灿的发光麦穗。'),
);
// 游戏限定植物（12-26，方案见 docs/design/2026-12-26-小游戏限定植物方案.md）：只在小游戏屋里拿，不算进图鉴百分比
// 每行：游戏|名字|品质|身体|元素|颜色|过到第几关|或者玩满几局|一句话|绝招名|绝招说明|绝招加成。游戏名后面带 2 的是这个游戏的第 2 株，all 是所有游戏加起来的局数
// 卡的 key 是 gp_<游戏>；打法在 learn/arena-game.js，第 2 株和 all 能觉醒（大招在 learn/arena-ultg.js）；all 拿到手就是觉醒的
export const GAME_PLANTS = `all|四叶草掌柜|限定|star|light|#3fae55|0|1000|好运连连|伤害 +35%，一次多扔 1 片|dmg:1.35,multi:1
tank|板栗工兵|史诗|spring|earth|#8a5230|12|10|老师傅|砖墙站得久一半|wallHp:1.5
run|辣椒突击手|史诗|pea|fire|#e0402a|15|15|弹药充足|每梭多打 1 发|multi:1
snow|棉花雪人|史诗|spring|ice|#f4f7fb|20|15|越滚越大|推得更远|knock:1.4
bomb|蒜头爆破手|史诗|cherry|fire|#efe6f2|20|12|火苗加长|爆炸范围大三成|splash:1.3
pac|开心果大嘴|史诗|mushroom|earth|#c9b27a|15|12|胃口真好|打得更快 +25%|rate:1.25
mush|金针菇跑酷手|史诗|mushroom|light|#f6e7b8|15|15|飞毛腿|打得更快 +25%|rate:1.25
plane|枫叶飞行员|史诗|rocket|fire|#d9532c|15|12|空中王牌|打飞的伤害翻倍|fly:2
bubble|桂圆泡泡手|史诗|pea|ice|#c89a5e|12|10|泡泡水加浓|炸开时范围大三成|splash:1.3
gold|姜块矿工|史诗|spring|earth|#d9a441|15|10|铁钩子|伤害 +30%|dmg:1.3
brick2|荷叶接球手|史诗|star|ice|#5fae5a|12|10|弹性好|球多弹 2 次|bounce:2
slice|茄子忍者|史诗|star|thunder|#5b3a8a|15|10|刀更快|打得更快 +25%|rate:1.25
snake|丝瓜长龙|史诗|pea|poison|#6fae3c|12|10|长得快|伤害 +25%|dmg:1.25
road|柿子交警|史诗|mushroom|light|#f08a2c|12|10|哨子响亮|管的路更长|range:1.25
box|白萝卜搬运工|史诗|spring|earth|#f3f6ee|15|10|大力气|推得更远|knock:1.4
link|牵牛花连线员|史诗|star|thunder|#6a6fd8|12|10|藤蔓结实|多连 1 只|bounce:1
match|三色堇|史诗|cherry|light|#8a5fc0|12|10|三连高手|打得更快 +25%|rate:1.25
sudoku|银杏小博士|史诗|star|light|#f0c63a|12|10|算得快|数得更快 +25%|rate:1.25
xq|莲蓬炮将|史诗|corn|earth|#7a9a4a|2|10|隔山打牛|伤害 +25%|dmg:1.25
go|黑豆棋手|史诗|mushroom|earth|#34363f|2|10|落子有声|打得更快 +20%|rate:1.2
five|毛豆五兄弟|史诗|pea|poison|#7fb84a|2|10|兄弟齐心|伤害 +25%|dmg:1.25
jungle|虎皮椒大王|史诗|spring|fire|#5f9a3a|2|10|乘胜追击|打 Boss 伤害 +40%|boss:1.4
tank2|山竹重炮|限定|corn|earth|#5a2342|40|0|穿甲重弹|伤害 +25%|dmg:1.25
run2|八角爆破手|限定|cherry|fire|#8a4a2a|30|0|火药加量|爆炸范围大三成|splash:1.3
snow2|雪莲雪崩王|限定|mushroom|ice|#dff1fb|40|0|万年雪|范围 +20%|range:1.2
bomb2|荸荠地雷兵|限定|cherry|earth|#5b3038|40|0|埋得快|打得更快 +25%|rate:1.25
pac2|捕蝇草大胃王|限定|mushroom|poison|#7ab648|40|0|消化好|打得更快 +25%|rate:1.25
mush2|牛肝菌大力士|限定|spring|earth|#a0622e|40|0|重量级|伤害 +25%|dmg:1.25
plane2|木瓜轰炸机|限定|rocket|fire|#f2a03c|40|0|满舱炸弹|爆炸范围大三成|splash:1.3
bubble2|杨梅吹泡大王|限定|pea|ice|#a01f45|60|0|泡泡更多|多破 2 个|bounce:2
match2|彩椒三兄弟|限定|star|light|#e8452f|60|0|三色齐全|伤害 +25%|dmg:1.25
moto|橄榄骑手|史诗|spring|thunder|#7d9a3a|15|12|后劲十足|冲得更远|range:1.25
race|圣女果车手|史诗|star|fire|#e8432e|15|12|轮胎真烫|伤害 +25%|dmg:1.25
hill|牛油果越野王|史诗|corn|earth|#6b8f3a|15|10|大轮胎|压过的范围大三成|splash:1.3
duo|冰火双子莲|史诗|star|ice|#7fb4ea|12|10|心有灵犀|炸开时范围大三成|splash:1.3
dig|菱角挖洞工|史诗|mushroom|earth|#7a4a5e|15|10|坑挖得深|多困 1 只|multi:1
pipe|苦瓜水管工|史诗|pea|ice|#5faf6a|20|10|水压加大|冲得更远|knock:1.4
jump|跳跳提子|史诗|spring|light|#8e6bd0|10|10|弹簧脚|多踩 2 只|bounce:2
high|芦笋盖楼匠|史诗|corn|earth|#8ab84a|10|10|砖更结实|伤害 +25%|dmg:1.25`.split('\n').map((l) => { const [g, name, rarity, body, el, c, lv, n, sn, sd, mod] = l.split('|');
  return { key: `gp_${g}`, game: g.replace(/2$/, '') === 'brick' ? 'brick2' : g.replace(/2$/, ''), second: g !== 'brick2' && /2$/.test(g), name, rarity, body, el, c, lv: +lv, n: +n, sp: { name: sn, desc: sd, mod: Object.fromEntries(mod.split(',').map((m) => { const [k, v] = m.split(':'); return [k, +v]; })) } }; });
export const GAME_PLANT = Object.fromEntries(GAME_PLANTS.map((g) => [g.key, g]));
export const GP_SHARD = { every: 10, n: 5 }; // 拿到这个游戏的第 1 株以后，每多过 10 关送它 5 个碎片
export const HIDDEN = new Set(HIDDEN_PLANTS.map((h) => h.key));
// 可以给每个孩子单独设置的项（年龄不同，规则可以不同）
export const KID_FIELDS = ['rate', 'dailyCap', 'preGateCap', 'hwEarlyHour', 'hwEarlySun', 'moneyRate', 'moneyWeekCap', 'piggyRate', 'piggyCap', 'bankOn', 'bankDay', 'bankDayCap', 'bank3', 'bank7', 'bank14', 'bankMax', 'mathClass', 'studyAt', 'penaltyCap', 'zombieCapCut', 'zombieCutMax', 'zombieBlockShop', 'enabledTasks', 'taskSun', 'appCapOn', 'appCap', 'appCapRest', 'gameSun', 'rankOff', 'playOff', 'miniSet'];
export const MAP_FIELDS = ['taskSun', 'enabledTasks', 'playOff', 'miniSet']; // 这几项是一张表，孩子单独调的只盖住动过的那几格
export const PLAN_BONUS = 10;
export const PLAN_SIZE = 3;

// 植物：基础 5 种（做任务得种子）+ 徽章 / Boss 奖励 + 融合出来的 43 种，共 60 种
// rarity：普通 < 稀有 < 史诗 < 传说；限定 = 每周 Boss 奖励
export const PLANTS = {
  pea: { name: '豆豆炮手', desc: '写作业长出来的。每颗豆子都是你认真的一分钟。', rarity: '普通' },
  nut: { name: '坚果卫士', desc: '运动长出来的。身体越结实，它越硬。', rarity: '普通' },
  sunflower: { name: '阳光花', desc: '好习惯长出来的。每天都在给花园发光。', rarity: '普通' },
  broom: { name: '扫帚菇', desc: '做家务长出来的。家里干净，花园也干净。', rarity: '普通' },
  star: { name: '星光果', desc: '被表扬、有进步才会长。很难得！', rarity: '稀有' },
  fire_pea: { name: '火焰豆', desc: '连续 7 天写完作业解锁。', rarity: '稀有' },
  ice_pea: { name: '冰霜豆', desc: '连续 30 天写完作业解锁。', rarity: '传说' },
  spring: { name: '弹簧草', desc: '累计开合跳 500 次解锁。', rarity: '稀有' },
  rocket: { name: '火箭椰', desc: '累计开合跳 5000 次解锁。', rarity: '传说' },
  shield: { name: '护盾花', desc: '一周没有僵尸来解锁。', rarity: '稀有' },
  chef: { name: '厨师菇', desc: '帮忙做饭 5 次解锁。', rarity: '稀有' },
  heart: { name: '心心草', desc: '主动坦白或赶走僵尸解锁。', rarity: '稀有' },
  gold: { name: '金好习惯花', desc: '第一个任务毕业、变成好习惯时解锁。', rarity: '稀有' },
  cherry: { name: '樱桃弹弹', desc: '打倒每周 Boss「瞌睡巨尸」解锁。', rarity: '限定' },
  corn: { name: '玉米炮台', desc: '打倒每周 Boss「手机巨尸」解锁。', rarity: '限定' },
  dragon: { name: '火龙果卫士', desc: '打倒每周 Boss「终极僵尸王」解锁。', rarity: '限定' },
  peace_apple: { name: '极品平安果', desc: '圣诞限定：12-20～12-26 集齐 3 只圣诞袜解锁（作业全写完、或今日计划达成的那天得 1 只）。', rarity: '限定' },
  crown: { name: '王冠花', desc: '伙伴收集到 100% 解锁。花园之王！', rarity: '传说' },
  company: { name: '陪伴花生', desc: '一个壳里两颗花生，手拉手，谁也不丢下谁。', rarity: '普通' },
  kindbell: { name: '善良铃', desc: '有礼貌、会控制情绪时长出来的，轻轻摇会响。', rarity: '普通' },
  brush: { name: '彩笔菇', desc: '画画、弹琴、做手工长出来的，五颜六色。', rarity: '普通' },
  sprout: { name: '技能芽', desc: '学会一项新本领就冒出一棵。', rarity: '稀有' },
  clockflower: { name: '闹钟花', desc: '到点自己关掉游戏长出来的，最守时。', rarity: '稀有' },
  // ---- 第三批融合：新类别植物的组合 ----
  hug_pea: { name: '抱抱豆', desc: '发射的不是豆子，是一个个拥抱。', rarity: '稀有' },
  cozy_nut: { name: '暖暖芋头', desc: '毛茸茸的芋头，捧着热牛奶，暖得僵尸想睡觉。', rarity: '稀有' },
  family_sun: { name: '全家福石榴', desc: '每一粒石榴籽都是一个家人，挤在一起拍照。', rarity: '史诗' },
  picnic_shroom: { name: '野餐菇', desc: '周末最喜欢跟着全家去野餐。', rarity: '稀有' },
  wish_star: { name: '许愿蓝莓', desc: '每颗蓝莓头顶都长着一颗小星星。', rarity: '史诗' },
  polite_pea: { name: '礼貌豆', desc: '每次发射前都会先说「请」。', rarity: '稀有' },
  calm_nut: { name: '冷静黄瓜', desc: '像黄瓜一样冷静，被咬了也不生气。', rarity: '稀有' },
  smile_flower: { name: '微笑花', desc: '看到它的人都会忍不住笑。', rarity: '稀有' },
  angel_star: { name: '天使星', desc: '总在帮助别人的星星。', rarity: '史诗' },
  harmony_bell: { name: '和睦铃', desc: '轻轻一摇，吵架的人就和好了。', rarity: '史诗' },
  paint_pea: { name: '颜料豆', desc: '打到哪里，哪里就变成彩色。', rarity: '稀有' },
  rainbow_flower: { name: '彩虹花', desc: '雨后才会开的彩色花。', rarity: '史诗' },
  muse_star: { name: '灵感星', desc: '头顶会冒出好点子。', rarity: '史诗' },
  clay_nut: { name: '黏土坚果', desc: '可以捏成任何形状。', rarity: '稀有' },
  melody_shroom: { name: '旋律菇', desc: '会唱歌的蘑菇，五音很准。', rarity: '稀有' },
  scholar_pea: { name: '学霸豆', desc: '戴着护目镜认真研究每一道题。', rarity: '稀有' },
  coach_nut: { name: '教练西兰花', desc: '鼓着肌肉的西兰花教练，越打越壮。', rarity: '稀有' },
  growth_flower: { name: '长高莴笋', desc: '一节一节往上蹿的莴笋，越打越高。', rarity: '史诗' },
  inventor_shroom: { name: '发明菇', desc: '脑子里装满了奇思妙想。', rarity: '史诗' },
  genius_star: { name: '天才星', desc: '亮得像一颗智慧宝石。', rarity: '史诗' },
  timer_pea: { name: '计时豆', desc: '到点就停，从不拖延。', rarity: '稀有' },
  guard_nut: { name: '站岗冬瓜', desc: '能放一整个冬天的大冬瓜，站岗最久。', rarity: '稀有' },
  dawn_flower: { name: '打鸣鸡冠花', desc: '长得像公鸡鸡冠的花，天一亮就打鸣。', rarity: '稀有' },
  focus_star: { name: '雷枪秋葵', desc: '端着像长枪的秋葵，切面是一颗五角星。', rarity: '史诗' },
  // ---- Boss 植物特殊组合 ----
  fruit_cannon: { name: '西瓜大炮', desc: '切开一块当炮口，一次抛出三块西瓜。', rarity: '传说' },
  popcorn_dragon: { name: '爆米花龙', desc: '全身爆米花堆成的小胖龙，喷的也是爆米花。', rarity: '传说' },
  trampoline: { name: '蹦床草', desc: '一碰就把僵尸弹到天上。', rarity: '史诗' },
  space_rocket: { name: '太空火箭', desc: '目标是星辰大海。', rarity: '传说' },
  family_chef: { name: '香菇砂锅', desc: '泡在砂锅里的香菇，炖了一锅热汤。', rarity: '史诗' },
  // ---- 第三阶：两株史诗植物合成的传说 ----
  cosmic_gatling: { name: '宇宙机枪豆', desc: '三个银河脑袋，火力覆盖整个宇宙。', rarity: '传说' },
  fortress: { name: '核桃要塞', desc: '最硬的核桃壳砌成城墙，城门里出小兵。', rarity: '传说' },
  sun_god: { name: '太阳神花', desc: '芒果国王和极光合体，光芒万丈。', rarity: '传说' },
  archmage: { name: '大法师菇', desc: '提着灯笼的大巫师，法力无边。', rarity: '传说' },
  phoenix: { name: '凤凰果', desc: '浴火重生的火龙。', rarity: '传说' },
  happy_home: { name: '草莓小屋', desc: '大草莓做的小房子，烟囱冒出爱心泡泡。', rarity: '传说' },
  wisdom_star: { name: '智慧之星', desc: '学霸和天才合体，无所不知。', rarity: '传说' },
  masterpiece: { name: '杰作花', desc: '每一片花瓣都是一件艺术品。', rarity: '传说' },
  // 融合一阶
  iron_pea: { name: '铁甲豆', desc: '豆豆炮手戴上了坚果头盔，又能打又能扛。', rarity: '稀有' },
  sun_pea: { name: '阳光豆', desc: '一边发射豆子一边发光。', rarity: '稀有' },
  spore_pea: { name: '孢子几维鸟', desc: '毛茸茸的小鸟，长嘴巴一吹，喷出一团孢子。', rarity: '稀有' },
  star_pea: { name: '星星豆', desc: '豆子里藏着一颗小星星。', rarity: '稀有' },
  sun_nut: { name: '向日坚果', desc: '头顶长出嫩叶的坚果，晒太阳就开心。', rarity: '稀有' },
  mush_nut: { name: '蘑菇坚果', desc: '身上会冒出小孢子的坚果。', rarity: '稀有' },
  star_nut: { name: '星盾坚果', desc: '额头镶着宝石，闪闪发亮。', rarity: '稀有' },
  glow_shroom: { name: '荧光菇', desc: '晚上也能照亮整片草坪。', rarity: '稀有' },
  twin_sun: { name: '双子香蕉', desc: '一把两根的香蕉兄弟，扔出去像回旋镖，还会自己飞回来。', rarity: '稀有' },
  magic_shroom: { name: '灵芝小仙', desc: '菌盖上的年轮发着蓝光，像一个法阵。', rarity: '稀有' },
  double_pea: { name: '双发豆', desc: '两个脑袋，一次两颗豆子！', rarity: '稀有' },
  tall_nut: { name: '高个胡萝卜', desc: '又高又直的胡萝卜，连天上飞的都拦得住。', rarity: '稀有' },
  big_sun: { name: '聚光橙', desc: '橙子小侦探，举着放大镜，把阳光聚成一点。', rarity: '稀有' },
  giant_shroom: { name: '大喷菇', desc: '一口气吐出一串泡泡。', rarity: '稀有' },
  super_star: { name: '超新星', desc: '亮得像要爆炸一样的星星。', rarity: '稀有' },
  // 融合二阶
  triple_pea: { name: '三发豆', desc: '三个脑袋，火力全开！', rarity: '史诗' },
  tank_pea: { name: '菠萝蜜坦克', desc: '最重的水果做成的坦克，装甲疙疙瘩瘩。', rarity: '史诗' },
  solar_pea: { name: '太阳炮', desc: '发射的是一颗颗小太阳。', rarity: '史诗' },
  toxic_pea: { name: '毒雾豆', desc: '豆子带着一团紫色毒雾。', rarity: '史诗' },
  galaxy_pea: { name: '银河豆', desc: '打出去的豆子像流星雨。', rarity: '史诗' },
  wall_nut: { name: '城墙坚果', desc: '戴着铁盔的松果，是最强的城墙。', rarity: '史诗' },
  golden_nut: { name: '黄金榴莲', desc: '全身金灿灿带刺的榴莲，僵尸咬不动。', rarity: '史诗' },
  puff_nut: { name: '泡泡坚果', desc: '被咬一口就喷出一堆泡泡。', rarity: '史诗' },
  meteor_nut: { name: '流星番茄', desc: '拖着火尾巴从天上砸下来的番茄。', rarity: '史诗' },
  sun_king: { name: '芒果国王', desc: '红黄渐变的大芒果，权杖会放电。', rarity: '史诗' },
  aurora: { name: '极光花', desc: '花瓣会发出绿色的极光。', rarity: '史诗' },
  lantern: { name: '灯笼菇', desc: '像灯笼一样暖暖地发光。', rarity: '史诗' },
  cannon_shroom: { name: '加农菇', desc: '戴着护目镜，瞄得特别准。', rarity: '史诗' },
  wizard: { name: '羊肚菌巫师', desc: '尖尖的羊肚菌盖当巫师帽，会把僵尸变青蛙。', rarity: '史诗' },
  comet: { name: '彗星射手', desc: '拖着火焰尾巴的豆子。', rarity: '史诗' },
  // 特殊组合
  steam_pea: { name: '冰火双子', desc: '一个喷火一个吐冰，冒着白汽。', rarity: '传说' },
  blaze_pea: { name: '烈焰双发', desc: '两个火焰脑袋！', rarity: '史诗' },
  frost_nut: { name: '冰霜坚果', desc: '冻得僵尸牙都打颤。', rarity: '史诗' },
  cherry_pea: { name: '樱桃炸豆', desc: '豆子打中就会砰地炸开。', rarity: '传说' },
  bomb_nut: { name: '爆炸坚果', desc: '被咬急了会放电！', rarity: '传说' },
  popcorn: { name: '爆米花桶', desc: '红白条纹的纸桶，爆米花一颗颗往外蹦。', rarity: '传说' },
  butter_sun: { name: '黄油土豆', desc: '烤开口的土豆夹着一块黄油，化了流一地。', rarity: '传说' },
  dragon_fire: { name: '火龙', desc: '火龙果鳞片的长身子小龙，一口长火。', rarity: '传说' },
  bounce_nut: { name: '蹦蹦哈密瓜', desc: '冰镇哈密瓜坐在弹簧上，蹦到僵尸头上踩。', rarity: '史诗' },
  pizza_shroom: { name: '披萨菇', desc: '厨师菇的拿手菜。', rarity: '史诗' },
  love_flower: { name: '爱心花', desc: '谁看到它都会笑。', rarity: '史诗' },
  guardian: { name: '守护者', desc: '盾牌加头盔，守护整个花园。', rarity: '传说' },
  midas: { name: '点金花', desc: '摸到什么，什么就变成金子。', rarity: '传说' },
};

for (const h of HIDDEN_PLANTS) PLANTS[h.key] = { name: h.name, desc: h.desc, rarity: h.rarity, hidden: true };
for (const g of GAME_PLANTS) PLANTS[g.key] = { name: g.name, rarity: g.rarity, gp: true }; // 一句介绍在 learn/mv-text.js（省主包）

// 融合配方：need = 需要已经拥有的植物；cost = 消耗的种子（种子只有 5 种基础植物的）
// 种子来源：每完成一个任务 / 运动，得到 1 颗对应类别的种子
export const SEED_TYPES = ['pea', 'nut', 'sunflower', 'broom', 'star'];
const pair = (a, b, result) => ({ result, need: [a, b], cost: a === b ? { [a]: 10 } : { [a]: 5, [b]: 5 } });
const up = (a, base, result, n = 8) => ({ result, need: [a, base], cost: { [base]: n } });
export const FUSIONS = [
  pair('pea', 'nut', 'iron_pea'), pair('pea', 'sunflower', 'sun_pea'), pair('pea', 'broom', 'spore_pea'), pair('pea', 'star', 'star_pea'),
  pair('nut', 'sunflower', 'sun_nut'), pair('nut', 'broom', 'mush_nut'), pair('nut', 'star', 'star_nut'),
  pair('sunflower', 'broom', 'glow_shroom'), pair('sunflower', 'star', 'twin_sun'), pair('broom', 'star', 'magic_shroom'),
  pair('pea', 'pea', 'double_pea'), pair('nut', 'nut', 'tall_nut'), pair('sunflower', 'sunflower', 'big_sun'), pair('broom', 'broom', 'giant_shroom'), pair('star', 'star', 'super_star'),
  up('double_pea', 'pea', 'triple_pea'), up('iron_pea', 'nut', 'tank_pea'), up('sun_pea', 'sunflower', 'solar_pea'), up('spore_pea', 'broom', 'toxic_pea'), up('star_pea', 'star', 'galaxy_pea'),
  up('tall_nut', 'nut', 'wall_nut'), up('sun_nut', 'sunflower', 'golden_nut'), up('mush_nut', 'broom', 'puff_nut'), up('star_nut', 'star', 'meteor_nut'),
  up('big_sun', 'sunflower', 'sun_king'), up('twin_sun', 'star', 'aurora'), up('glow_shroom', 'broom', 'lantern'), up('giant_shroom', 'pea', 'cannon_shroom'), up('magic_shroom', 'star', 'wizard'), up('super_star', 'pea', 'comet'),
  { result: 'steam_pea', need: ['fire_pea', 'ice_pea'], cost: { pea: 10 } },
  up('fire_pea', 'pea', 'blaze_pea', 10), up('ice_pea', 'nut', 'frost_nut', 10), up('cherry', 'pea', 'cherry_pea', 10), up('cherry', 'nut', 'bomb_nut', 10),
  up('corn', 'pea', 'popcorn', 10), up('corn', 'sunflower', 'butter_sun', 10), { result: 'dragon_fire', need: ['dragon', 'fire_pea'], cost: { nut: 10 } },
  up('spring', 'nut', 'bounce_nut', 10), up('chef', 'broom', 'pizza_shroom', 10), up('heart', 'sunflower', 'love_flower', 10),
  up('shield', 'nut', 'guardian', 10), up('gold', 'sunflower', 'midas', 10),
  // 新类别植物 × 基础植物（陪伴花给阳光花种子、善良铃给星光果种子…，见 CATEGORIES 的 seed）
  ...[
    ['company', 'sunflower', [['pea', 'hug_pea'], ['nut', 'cozy_nut'], ['sunflower', 'family_sun'], ['broom', 'picnic_shroom'], ['star', 'wish_star']]],
    ['kindbell', 'star', [['pea', 'polite_pea'], ['nut', 'calm_nut'], ['sunflower', 'smile_flower'], ['star', 'angel_star']]],
    ['brush', 'broom', [['pea', 'paint_pea'], ['sunflower', 'rainbow_flower'], ['star', 'muse_star'], ['nut', 'clay_nut']]],
    ['sprout', 'pea', [['pea', 'scholar_pea'], ['nut', 'coach_nut'], ['sunflower', 'growth_flower'], ['broom', 'inventor_shroom'], ['star', 'genius_star']]],
    ['clockflower', 'nut', [['pea', 'timer_pea'], ['nut', 'guard_nut'], ['sunflower', 'dawn_flower'], ['star', 'focus_star']]],
  ].flatMap(([a, seedA, list]) => list.map(([b, result]) => ({ result, need: [a, b], cost: seedA === b ? { [b]: 10 } : { [seedA]: 5, [b]: 5 } }))),
  { result: 'harmony_bell', need: ['kindbell', 'company'], cost: { star: 6, sunflower: 6 } },
  { result: 'melody_shroom', need: ['brush', 'kindbell'], cost: { broom: 6, star: 6 } },
  // Boss 植物特殊组合
  { result: 'fruit_cannon', need: ['cherry', 'corn'], cost: { pea: 10, sunflower: 10 } },
  { result: 'popcorn_dragon', need: ['corn', 'dragon'], cost: { nut: 10, sunflower: 10 } },
  { result: 'trampoline', need: ['spring', 'sprout'], cost: { nut: 8, pea: 8 } },
  { result: 'space_rocket', need: ['rocket', 'sprout'], cost: { pea: 12, star: 6 } },
  { result: 'family_chef', need: ['chef', 'company'], cost: { broom: 8, sunflower: 8 } },
  // 第三阶：两株史诗 → 传说
  { result: 'cosmic_gatling', need: ['triple_pea', 'galaxy_pea'], cost: { pea: 15, star: 8 } },
  { result: 'fortress', need: ['wall_nut', 'guardian'], cost: { nut: 15, star: 8 } },
  { result: 'sun_god', need: ['sun_king', 'aurora'], cost: { sunflower: 15, star: 8 } },
  { result: 'archmage', need: ['wizard', 'lantern'], cost: { broom: 15, star: 8 } },
  { result: 'phoenix', need: ['dragon_fire', 'comet'], cost: { pea: 10, nut: 10, star: 8 } },
  { result: 'happy_home', need: ['family_sun', 'harmony_bell'], cost: { sunflower: 12, star: 10 } },
  { result: 'wisdom_star', need: ['genius_star', 'scholar_pea'], cost: { pea: 12, star: 10 } },
  { result: 'masterpiece', need: ['rainbow_flower', 'muse_star'], cost: { broom: 12, star: 10 } },
];

export const LEVEL_TITLES = [
  { from: 1, title: '园丁学徒' },
  { from: 3, title: '小小园丁' },
  { from: 6, title: '草坪卫士' },
  { from: 8, title: '护花骑士' },
  { from: 11, title: '花园指挥官' },
  { from: 15, title: '草坪大将' },
  { from: 21, title: '传奇园丁' },
  { from: 30, title: '花园守护神' },
  { from: 40, title: '园艺宗师' },
  { from: 50, title: '传说之花' },
];

// 等级奖励（2026-12-06，docs/design/2026-12-06-等级奖励方案.md）：不给阳光、不给钥匙、不锁玩法
// 每升 1 级一个小礼包（随等级变多），每 5 级加一个宝箱（5、15、25… 银；10、20、30… 金），每 10 级一个年轮头像框（LV_FRAMES，够级自动拿到）
export const LV_PACKS = [ // [到这一级为止, 万能碎片, 种子, 灵感, 强化石]
  [10, 2, 3, 0, 0],
  [20, 3, 4, 1, 0],
  [30, 4, 5, 1, 3],
  [Infinity, 5, 6, 2, 5],
];
export const LV_CHESTS = {
  silver: { name: '银宝箱', wild: 8, stones: 8, insp: 3, seedsEach: 0 },
  gold: { name: '金宝箱', wild: 15, stones: 15, insp: 5, seedsEach: 4 },
};
// 补发：上线时已经 ≥ 这一级的孩子，第一次领的时候把以前的等级合成一个礼包（当前等级小礼包 ×5 + 金宝箱），不一级一级全补
export const LV_RETRO = { min: 5, packs: 5, chest: 'gold' };
export function levelPack(level) {
  if (level < 2) return null;
  const [, wild, seedN, insp, stones] = LV_PACKS.find(([to]) => level <= to);
  const chest = level % 10 === 0 ? 'gold' : level % 5 === 0 ? 'silver' : null;
  const frame = level % 10 === 0 ? LV_FRAMES.find((f) => f.lv === level)?.key || null : null;
  return { wild, seedN, insp, stones, chest, frame };
}
// 年轮头像框：只能靠等级拿到（和按徽章数解锁的 FRAMES 分开）。art：出了图就填 ui/ 里的文件名（档案页大头像用它代替 me_portrait）
export const LV_FRAMES = [
  { key: 'ring10', name: '小树年轮', lv: 10, tier: 'n' },
  { key: 'ring20', name: '大树年轮', lv: 20, tier: 'r' },
  { key: 'ring30', name: '古树年轮', lv: 30, tier: 'e' },
  { key: 'ring40', name: '金色年轮', lv: 40, tier: 'l' },
  { key: 'ring50', name: '彩虹年轮', lv: 50, tier: 'l' },
];

// 升到 L 级需要累计 50*L*(L-1) 阳光：L2=100, L5=1000, L10=4500, L20=19000
export function levelInfo(totalEarned) {
  let level = 1;
  while (50 * (level + 1) * level <= totalEarned) level++;
  const cur = 50 * level * (level - 1);
  const next = 50 * (level + 1) * level;
  const title = [...LEVEL_TITLES].reverse().find((t) => level >= t.from).title;
  return { level, title, cur, next, progress: (totalEarned - cur) / (next - cur) };
}

// 徽章：tier 为 铜 / 银 / 金；check(stats) 返回 true 即解锁；plant 为解锁的稀有植物；goal(stats) 返回 [当前, 目标] 用来显示进度
// target 可以是函数：用到后面才定义的数据（比如冒险关卡）时，等用的时候再算
const B = (key, icon, name, desc, tier, val, target, extra = {}) => {
  const t = (s) => (typeof target === 'function' ? target(s) : target); // 目标可以按孩子的数据算（比如本年级有几个单元）
  return { key, icon, name, desc, tier, check: (s) => val(s) >= t(s), goal: (s) => [val(s), t(s)], ...extra };
};
const flag = (key, icon, name, desc, tier, test, extra = {}) => ({ key, icon, name, desc, tier, check: test, ...extra });
const cnt = (k) => (s) => s.counts[k] || 0;
export const BADGES = [
  // 任务
  B('first_plant', '🌱', '第一株植物', '完成第一个任务', '铜', (s) => s.tasksDone, 1),
  B('tasks50', '🌿', '勤劳园丁', '累计完成 50 次任务', '铜', (s) => s.tasksDone, 50),
  B('tasks300', '🌳', '园艺大师', '累计完成 300 次任务', '银', (s) => s.tasksDone, 300),
  B('tasks1000', '🏞️', '千株花园', '累计完成 1000 次任务', '金', (s) => s.tasksDone, 1000),
  B('sun500', '☀️', '小太阳', '累计赚到 500 阳光', '铜', (s) => s.totalEarned, 500),
  B('sun3000', '🌞', '阳光满满', '累计赚到 3000 阳光', '银', (s) => s.totalEarned, 3000),
  B('sun10000', '🌅', '太阳之子', '累计赚到 10000 阳光', '金', (s) => s.totalEarned, 10000),
  flag('first_exchange', '🎮', '第一次兑换', '第一次用阳光换游戏时间', '铜', (s) => s.exchanges >= 1),
  // 作业连胜
  B('streak3', '🔥', '三连胜', '连续 3 天作业全部写完', '铜', (s) => s.bestStreak, 3),
  B('streak7', '🔥', '一周不断', '连续 7 天作业全部写完', '银', (s) => s.bestStreak, 7, { plant: 'fire_pea' }),
  B('streak14', '☄️', '两周不断', '连续 14 天作业全部写完', '银', (s) => s.bestStreak, 14),
  B('streak30', '💎', '钢铁意志', '连续 30 天作业全部写完', '金', (s) => s.bestStreak, 30, { plant: 'ice_pea' }),
  // 学习
  B('reader', '📖', '小书虫', '阅读 10 次', '铜', cnt('reading'), 10),
  B('reader30', '📚', '书虫进阶', '阅读 30 次', '银', cnt('reading'), 30),
  B('reader100', '🦉', '阅读之王', '阅读 100 次', '金', cnt('reading'), 100),
  B('praise3', '⭐', '老师夸夸', '被老师表扬 3 次', '铜', cnt('praise'), 3),
  B('praise10', '🌟', '老师的骄傲', '被老师表扬 10 次', '金', cnt('praise'), 10),
  B('exam_up', '📈', '进步之星', '考试有进步', '铜', cnt('exam_up'), 1),
  B('exam3', '🎓', '学霸养成', '考试进步 3 次', '金', cnt('exam_up'), 3),
  // 运动
  B('jack100', '🐸', '跳跳虎', '累计开合跳 100 次', '铜', (s) => s.jackTotal, 100),
  B('jack500', '🦘', '弹跳新星', '累计开合跳 500 次', '铜', (s) => s.jackTotal, 500, { plant: 'spring' }),
  B('jack2000', '🦘', '弹跳达人', '累计开合跳 2000 次', '银', (s) => s.jackTotal, 2000),
  B('jack5000', '🚀', '弹跳传说', '累计开合跳 5000 次', '金', (s) => s.jackTotal, 5000, { plant: 'rocket' }),
  B('squat50', '🐻', '小蹲蹲', '累计深蹲 50 次', '铜', (s) => s.squatTotal, 50),
  B('squat300', '🏋️', '大力士', '累计深蹲 300 次', '银', (s) => s.squatTotal, 300),
  B('squat1000', '🦿', '钢铁腿', '累计深蹲 1000 次', '金', (s) => s.squatTotal, 1000),
  flag('outdoor_week', '🏃', '户外小子', '一周内户外活动 3 次', '铜', (s) => s.bestOutdoorWeek >= 3),
  B('outdoor20', '🧭', '户外探险家', '户外活动 20 次', '银', cnt('outdoor'), 20),
  B('outdoor60', '🏕️', '野外之王', '户外活动 60 次', '金', cnt('outdoor'), 60),
  // 家务
  B('chores20', '🧹', '家务小能手', '做家务 20 次', '铜', (s) => s.choreTotal, 20),
  B('chores100', '🧽', '家务达人', '做家务 100 次', '银', (s) => s.choreTotal, 100),
  B('chores300', '🏠', '家里的顶梁柱', '做家务 300 次', '金', (s) => s.choreTotal, 300),
  B('chef5', '👨‍🍳', '小厨师', '帮忙做饭 5 次', '铜', cnt('cook'), 5, { plant: 'chef' }),
  B('chef20', '🍲', '小大厨', '帮忙做饭 20 次', '银', cnt('cook'), 20),
  // 计划 / Boss
  B('plan1', '🎯', '说到做到', '完成一次今日计划', '铜', (s) => s.plansDone, 1),
  B('plan10', '🎯', '计划达人', '完成 10 次今日计划', '银', (s) => s.plansDone, 10),
  B('plan50', '🏹', '计划之王', '完成 50 次今日计划', '金', (s) => s.plansDone, 50),
  B('boss1', '⚔️', 'Boss 猎人', '第一次打倒每周 Boss', '铜', (s) => s.bossesDefeated, 1),
  B('boss4', '🗡️', '月度英雄', '累计打倒 4 个每周 Boss', '银', (s) => s.bossesDefeated, 4),
  B('boss12', '🛡️', '僵尸克星', '累计打倒 12 个每周 Boss', '金', (s) => s.bossesDefeated, 12),
  flag('boss_big', '👹', '屠龙勇士', '打倒终极僵尸王', '金', (s) => s.bigBossDefeated),
  // 融合 / 图鉴
  B('fuse1', '🧪', '第一次融合', '完成第一次植物融合', '铜', (s) => s.fusions, 1),
  B('fuse10', '⚗️', '融合学徒', '完成 10 次融合', '银', (s) => s.fusions, 10),
  B('fuse30', '🔮', '融合大师', '完成 30 次融合', '金', (s) => s.fusions, 30),
  flag('fuse_legend', '🌈', '传说诞生', '融合出一株传说植物', '金', (s) => s.legendFused),
  B('dex25', '📗', '植物新手', '伙伴收集到 25%', '铜', (s) => Math.floor(s.dexRatio * 100), 25),
  B('dex50', '📘', '植物过半', '伙伴收集到 50%', '银', (s) => Math.floor(s.dexRatio * 100), 50),
  B('dex75', '📙', '植物专家', '伙伴收集到 75%', '银', (s) => Math.floor(s.dexRatio * 100), 75),
  B('dex100', '👑', '植物大师', '伙伴收集到 100%', '金', (s) => Math.floor(s.dexRatio * 100 + 1e-6), 100, { plant: 'crown' }),
  // 品格
  B('clean_week', '🛡️', '零僵尸周', '连续 7 天没有僵尸来', '铜', (s) => s.bestClean, 7, { plant: 'shield' }),
  B('clean14', '🕊️', '两周和平', '连续 14 天没有僵尸来', '银', (s) => s.bestClean, 14),
  B('clean30', '🌈', '和平花园', '连续 30 天没有僵尸来', '金', (s) => s.bestClean, 30),
  flag('honest', '🙋', '诚实勇士', '自己主动坦白一次', '银', (s) => s.confessions >= 1, { plant: 'heart' }),
  flag('redeemed', '🙏', '知错能改', '赶走一只僵尸', '铜', (s) => s.redeems >= 1, { plant: 'heart' }),
  B('card1', '💌', '被夸啦', '收到第一张夸夸卡', '铜', (s) => s.cardsReceived, 1),
  B('card10', '💝', '夸夸收集家', '收到 10 张夸夸卡', '银', (s) => s.cardsReceived, 10),
  B('card30', '✨', '闪闪发光', '收到 30 张夸夸卡', '金', (s) => s.cardsReceived, 30),
  // 冒险
  B('adv1', '🗺️', '踏上冒险', '通过冒险第 1 关', '铜', (s) => s.advCleared, 1),
  B('adv10', '☀️', '草坪守护者', '通过白天草坪全部 10 关', '银', (s) => s.worldCleared.day ? 1 : 0, 1),
  B('adv20', '🌙', '月夜骑士', '通过月光夜晚全部 10 关', '银', (s) => s.worldCleared.night ? 1 : 0, 1),
  B('adv30', '🏊', '泳池霸主', '通过后院泳池全部 10 关', '金', (s) => s.worldCleared.pool ? 1 : 0, 1),
  B('star30', '⭐', '星星收集者', '冒险累计 30 颗星', '铜', (s) => s.advStars, 30),
  B('star90', '🌠', '三星大师', '冒险累计 90 颗星', '金', (s) => s.advStars, 90),
  B('arms100', '🙌', '举手小将', '累计举手挥臂 100 次', '铜', (s) => s.armsTotal, 100),
  B('arms1000', '🤸', '挥臂达人', '累计举手挥臂 1000 次', '银', (s) => s.armsTotal, 1000),
  B('upgrade5', '⬆️', '满级植物', '把一株植物升到 5 级', '银', (s) => s.maxPlantLevel, 5),
  B('raid7', '🌃', '守夜人', '夜袭 / 每日对战通关 7 次', '银', (s) => s.raidsWon, 7),
  B('raid30', '🏰', '不夜城', '夜袭 / 每日对战通关 30 次', '金', (s) => s.raidsWon, 30),
  // 每日对战（统计在 store.js derive 的 stats 里；一起打的局也算）
  B('bt_first', '🛡️', '初守家园', '第一次在每日对战守住全部 10 波', '铜', (s) => s.battlesWon || 0, 1),
  B('bt_play20', '⚔️', '对战常客', '每日对战上场 20 局', '铜', (s) => s.battlesPlayed || 0, 20),
  B('bt_night10', '🌙', '夜袭专家', '夜袭局守住 10 次', '银', (s) => s.nightWins || 0, 10),
  B('bt_dual5', '🔀', '两线作战', '双路地图（周六、周日）守住 5 次', '银', (s) => s.dualWins || 0, 5),
  B('bt_maps7', '🗺️', '走遍七张图', '一周七张对战地图都守住过', '银', (s) => s.mapsWon || 0, 7),
  B('bt_mushroom3', '🍄', '蘑菇林征服者', '守住最难的月光蘑菇林 3 次', '金', (s) => s.mushroomWins || 0, 3),
  B('bt_streak7', '📅', '全勤守卫', '连续 7 天每天都守住一次每日对战', '金', (s) => s.bestWinDays || 0, 7),
  B('bond_first', '🧩', '默契搭档', '每日对战里第一次凑成羁绊', '铜', (s) => s.bondsSeen || 0, 1),
  B('bond_five', '🔗', '羁绊达人', '凑成过 5 种不同的羁绊', '银', (s) => s.bondsSeen || 0, 5),
  B('bond_all', '🌈', '羁绊大师', '10 种羁绊全部凑成过', '金', (s) => s.bondsSeen || 0, 10),
  // 卡牌成长（2.0）
  B('star_first', '⭐', '升星新手', '第一次给卡升星', '铜', (s) => s.starsTotal || 0, 1),
  B('star5', '🌟', '五星卡', '把一张卡升到 5 星', '银', (s) => s.maxStar || 0, 5),
  B('awaken1', '✨', '觉醒', '第一次觉醒一张卡', '金', (s) => s.awakenedN || 0, 1),
  B('exp10', '🧭', '打工小队', '派遣打工回来 10 次', '铜', (s) => s.expeditionsDone || 0, 10),
  B('kill1000', '🗡️', '千斩王', '一张卡在每日对战里打倒 1000 只僵尸', '金', (s) => s.maxKills || 0, 1000),
  // 零花钱、阳光银行（2.0）
  B('money1', '🪙', '第一笔零花钱', '第一次用阳光换零花钱', '铜', (s) => s.moneyYuan || 0, 1),
  B('piggy500', '🐷', '存钱小能手', '阳光银行里存到 500 阳光', '银', (s) => s.piggyBal || 0, 500),
  B('interest100', '📈', '钱生钱', '存着的阳光一共长出 100', '金', (s) => s.piggyInterest || 0, 100),
  B('bank_take', '🌼', '第一次收获', '阳光银行的花盆第一次长好收下来', '铜', (s) => s.bankTakes || 0, 1),
  B('bank_again', '🔁', '利滚利', '连本带利再种 3 次', '银', (s) => s.bankAgain || 0, 3),
  B('bank_buy', '🎁', '愿望买到了', '攒够零花钱，买下想要的东西', '金', (s) => s.purseBuys || 0, 1),
  B('bank_10', '🌳', '小小银行家', '阳光银行的花盆收获 10 次', '金', (s) => s.bankTakes || 0, 10),
  // 数学小课堂（2.0）
  B('math_unit', '📖', '学完一个单元', '数学小课堂里一个单元练到答对 3 题以上', '铜', (s) => s.mathUnits || 0, 1),
  B('math_100', '✏️', '答对 100 题', '数学小课堂一共答对 100 题', '银', (s) => s.mathRight || 0, 100),
  B('math_all', '🎓', '本年级数学通关', '自己这个年级上下册的数学单元都学完（每个单元答对 3 题以上）', '金', (s) => s.mathGradeUnits || 0, (s) => s?.mathGradeGoal || 17),
  B('math_guide1', '💡', '学会第一个难点', '跟数数博士学完一个难点讲解', '铜', (s) => s.mathGuides || 0, 1),
  B('math_perfect', '💯', '一组全对', '数学小课堂一组 5 道题全部答对', '铜', (s) => s.mathPerfect || 0, 1),
  B('math_fix10', '📕', '改错小能手', '错题本里改对 10 道题', '银', (s) => s.mathFix || 0, 10),
  B('math_streak7', '📅', '天天练数学', '连续 7 天练数学小课堂', '银', (s) => s.mathStreak || 0, 7),
  B('math_guide_all', '🧠', '难点全通', '17 个单元的难点讲解都学完', '金', (s) => s.mathGuides || 0, 17),
  // 地下城、爬塔（2.0）
  B('dg_first', '🗝️', '地下城探险家', '第一次通关一个地下城', '铜', (s) => s.dgThemes || 0, 1),
  B('dg_all', '💎', '五大地下城', '5 个地下城全部通关', '金', (s) => s.dgThemes || 0, 5),
  B('tower10', '🗼', '爬塔 10 层', '爬塔到第 10 层', '铜', (s) => s.towerBest || 0, 10),
  B('tower50', '🏯', '爬塔 50 层', '爬塔到第 50 层', '银', (s) => s.towerBest || 0, 50),
  B('tower100', '👑', '爬塔 100 层', '爬塔到第 100 层', '金', (s) => s.towerBest || 0, 100),
  B('set_full', '🧥', '一身套装', '同时穿齐一整套套装', '银', (s) => s.dgFullSet || 0, 1),
  B('enhance10', '🔨', '强化 +10', '把一件装备强化到 +10', '金', (s) => s.dgMaxPlus || 0, 10),
  B('dg_combo', '⚔️', '连斩高手', '地下城一局打倒 60 只怪', '铜', (s) => s.dgKills || 0, 60),
  B('dg_bless', '✨', '满身祝福', '一趟地下城带齐 8 个祝福', '银', (s) => s.dgBless || 0, 8),
  B('dg_nohit', '🛡️', '毫发无伤', '不挨打打赢一只 Boss', '金', (s) => s.dgNohit || 0, 1),
  B('dg_boss5', '👹', '五王克星', '五个地下城的 Boss 都打倒过', '金', (s) => s.dgBosses || 0, 5),
  // 花园行动
  B('rd_first', '🚁', '第一次撤离', '花园行动第一次成功撤离', '铜', (s) => s.rdOut || 0, 1),
  B('rd_20', '🎒', '老练干员', '花园行动成功撤离 20 次', '银', (s) => s.rdOut || 0, 20),
  B('rd_red', '🔴', '大红到手', '带出一件红色物资', '金', (s) => s.rdRed || 0, 1),
  B('rd_top', '🦅', '绝密归来', '从绝密难度成功撤离', '金', (s) => s.rdTop || 0, 1),
  // 小游戏屋（12-26）
  B('mg_open1', '🎮', '第一把钥匙', '解锁第一个小游戏', '铜', (s) => s.mgOpen || 0, 1),
  B('mg_open5', '🎮', '五把钥匙', '解锁 5 个小游戏', '银', (s) => s.mgOpen || 0, 5),
  B('mg_open12', '🎮', '半屋子玩具', '解锁 12 个小游戏', '银', (s) => s.mgOpen || 0, 12),
  B('mg_open21', '🎮', '小游戏屋主人', '解锁 21 个小游戏', '金', (s) => s.mgOpen || 0, 21),
  B('mg_lv10', '🎮', '闯关新手', '小游戏一共闯过 10 关', '铜', (s) => s.mgLv || 0, 10),
  B('mg_lv50', '🎮', '闯关好手', '小游戏一共闯过 50 关', '银', (s) => s.mgLv || 0, 50),
  B('mg_lv150', '🎮', '闯关达人', '小游戏一共闯过 150 关', '金', (s) => s.mgLv || 0, 150),
  B('mg_lv400', '🎮', '闯关大王', '小游戏一共闯过 400 关', '金', (s) => s.mgLv || 0, 400),
  B('mg_top10', '🎮', '越玩越棒', '有一个小游戏闯过第 10 关', '铜', (s) => s.mgTop || 0, 10),
  B('mg_top30', '🎮', '专心高手', '有一个小游戏闯过第 30 关', '银', (s) => s.mgTop || 0, 30),
  B('mg_kind5', '🎮', '样样都试试', '在 5 个不同的小游戏里过过关', '铜', (s) => s.mgKind || 0, 5),
  B('mg_kind15', '🎮', '全能玩家', '在 15 个不同的小游戏里过过关', '金', (s) => s.mgKind || 0, 15),
  B('mg_chess1', '🎮', '第一次赢棋', '下棋赢了电脑一次', '铜', (s) => s.mgChess || 0, 1),
  B('mg_chess4', '🎮', '四样棋都赢', '象棋、围棋、五子棋、斗兽棋都赢过', '银', (s) => s.mgChess || 0, 4),
  B('mg_king', '🎮', '小棋王', '赢了最厉害的那一档对手', '金', (s) => s.mgKing || 0, 1),
  B('mg_two10', '🎮', '好棋友', '两个人面对面下完 10 盘棋', '银', (s) => s.mgTwo || 0, 10),
  B('mg_open29', '🎮', '第二串钥匙', '解锁 29 个小游戏', '金', (s) => s.mgOpen || 0, 29),
  B('mg_moto5', '🎮', '压路机克星', '在花园摩托里打倒一个大 Boss', '银', (s) => s.mgMoto || 0, 1),
  B('mg_race5', '🎮', '五冠车手', '在极速赛车里跑赢五位车王', '金', (s) => s.mgRace || 0, 5),
  B('mg_duo10', '🎮', '冰火好搭档', '两个人一起过冰火兄弟 10 关', '银', (s) => s.mgDuo || 0, 10),
  B('mg_brg5', '🎮', '小小造桥师', '收集 5 座自己搭的桥', '铜', (s) => s.mgBrg || 0, 5),
  B('mg_brg20', '🎮', '造桥大师', '收集 20 座自己搭的桥', '金', (s) => s.mgBrg || 0, 20),
  B('mg_brg3s', '🎮', '省料高手', '造桥有 10 关拿到 3 颗星', '银', (s) => s.mgBrg3 || 0, 10),
  // 花园棋局（2.0）
  B('chess_first', '♟️', '第一盘棋', '下完一局花园棋局', '铜', (s) => s.chessGames || 0, 1),
  B('chess_win7', '🏅', '棋局高手', '一局里赢 7 个回合', '银', (s) => s.chessBest || 0, 7),
  B('chess_perfect', '🏆', '九战全胜', '一局 9 个回合全赢', '金', (s) => s.chessBest || 0, 9),
  B('chess_star3', '🌟', '三星合成', '一局里合成出 3 星的卡', '银', (s) => s.chessStar3 || 0, 1),
  B('chess_bud', '🌷', '花苞段位', '棋局段位到「花苞」', '银', (s) => s.chessRank || 0, 3),
  B('chess_king', '👑', '花园之王', '棋局段位到「花园之王」', '金', (s) => s.chessRank || 0, 6),
  // 亲子 / 品格 / 兴趣 / 技能 / 自律
  B('family10', '👨‍👩‍👦', '陪伴之星', '完成亲子陪伴任务 10 次', '铜', (s) => s.familyTotal, 10),
  B('family50', '💞', '暖心宝贝', '完成亲子陪伴任务 50 次', '银', (s) => s.familyTotal, 50),
  B('family150', '🏡', '全家最亲', '完成亲子陪伴任务 150 次', '金', (s) => s.familyTotal, 150),
  B('kind10', '🙏', '有礼貌的孩子', '完成品格任务 10 次', '铜', (s) => s.kindTotal, 10),
  B('kind50', '🕊️', '善良勇士', '完成品格任务 50 次', '银', (s) => s.kindTotal, 50),
  B('hobby10', '🎨', '小艺术家', '完成兴趣创造任务 10 次', '铜', (s) => s.hobbyTotal, 10),
  B('hobby50', '🎼', '创造大师', '完成兴趣创造任务 50 次', '银', (s) => s.hobbyTotal, 50),
  B('skill1', '🌱', '新本领', '学会第一项新技能', '铜', (s) => s.skillsLearned, 1),
  B('skill5', '🛠️', '多才多艺', '学会 5 项新技能', '银', (s) => s.skillsLearned, 5),
  B('skill9', '🦸', '全能小超人', '学会 9 项新技能', '金', (s) => s.skillsLearned, 9),
  B('self10', '⏹️', '说停就停', '到点自己关游戏等自律任务 10 次', '铜', (s) => s.selfControl, 10),
  B('self50', '🧘', '自律高手', '屏幕自律任务 50 次', '金', (s) => s.selfControl, 50),
  B('surprise10', '🎁', '惊喜猎人', '完成每日惊喜任务 10 次', '银', (s) => s.surprises, 10),
  // 运动打卡
  B('run10', '👟', '起跑线', '累计跑步 10 公里', '铜', (s) => Math.floor(s.sportTotals.run || 0), 10),
  B('run50', '🏃', '长跑健将', '累计跑步 50 公里', '银', (s) => Math.floor(s.sportTotals.run || 0), 50),
  B('run200', '🏅', '马拉松小将', '累计跑步 200 公里', '金', (s) => Math.floor(s.sportTotals.run || 0), 200),
  B('swim1k', '🐟', '小鱼儿', '累计游泳 1000 米', '铜', (s) => s.sportTotals.swim || 0, 1000),
  B('swim10k', '🐬', '海豚', '累计游泳 10000 米', '银', (s) => s.sportTotals.swim || 0, 10000),
  B('rope5k', '🪢', '跳绳达人', '累计跳绳 5000 下', '铜', (s) => s.sportTotals.rope || 0, 5000),
  B('rope30k', '🌀', '跳绳之王', '累计跳绳 30000 下', '金', (s) => s.sportTotals.rope || 0, 30000),
  B('hike30', '⛰️', '登山小勇士', '累计徒步 30 公里', '银', (s) => Math.floor(s.sportTotals.hike || 0), 30),
  B('ball600', '🏸', '球场常客', '球类运动累计 600 分钟', '银', (s) => s.ballMinutes, 600),
  B('sport_kinds', '🎽', '全能运动员', '尝试过 6 种不同的运动', '金', (s) => s.sportKinds, 6),
  // 收藏
  B('collect10', '🃏', '小小收藏家', '激活 10 张植物卡', '铜', (s) => s.activated, 10),
  B('collect30', '🗂️', '卡牌收藏家', '激活 30 张植物卡', '银', (s) => s.activated, 30),
  B('collect60', '💠', '卡牌大师', '激活 60 张植物卡', '金', (s) => s.activated, 60),
  B('skin1', '🎨', '第一件新衣', '买到第一件植物皮肤', '铜', (s) => s.skinsOwned, 1),
  B('skin8', '👗', '时尚设计师', '收集 8 件植物皮肤', '金', (s) => s.skinsOwned, 8),
  B('cskin1', '💥', '新炮台', '花阳光解锁第一种口算炮台皮肤', '铜', (s) => s.cskins, 1),
  B('cskin5', '🚀', '炮台收藏家', '解锁全部 5 种口算炮台皮肤', '金', (s) => s.cskins, 5),
  // 集齐一个旧皮肤系列（12-26 下架，拿到过的留着）
  ...[['basic', '日常装扮'], ['soul', '斗罗大陆'], ['light', '奥特曼'], ['mecha', '机甲战队'], ['quest', '江湖冒险'], ['gourd', '葫芦娃'], ['dbz', '七龙珠'], ['delta', '三角洲特战队']].map(([k, n]) => ({
    key: `set_${k}`, icon: { basic: '👗', soul: '🔮', light: '⚡', mecha: '🤖', quest: '🗡️', gourd: '🎃', dbz: '🐉', delta: '🪖' }[k], name: { basic: '时尚达人', soul: '封号斗罗', light: '光之战士', mecha: '机甲指挥官', quest: '江湖大侠', gourd: '葫芦七兄弟', dbz: '赛亚战士', delta: '王牌特战' }[k],
    desc: `集齐「${n}」系列的全部皮肤`, tier: '金', old: true,
    check: (s) => !!s.seriesProgress?.[k] && s.seriesProgress[k][1] > 0 && s.seriesProgress[k][0] >= s.seriesProgress[k][1],
    goal: (s) => s.seriesProgress?.[k] || [0, 1],
  })),
  // 成长
  B('level5', '🎖️', '五级园丁', '升到 5 级', '铜', (s) => s.level, 5),
  B('level10', '🏆', '十级园丁', '升到 10 级', '银', (s) => s.level, 10),
  B('level20', '👑', '传奇园丁', '升到 20 级', '金', (s) => s.level, 20),
  B('zdex_adv', '🔬', '僵尸研究员', '怪物图鉴：冒险僵尸全部遇到过', '银', (s) => s.zAdvSeen, () => BASE_Z.length),
  B('zdex_boss', '🏆', 'Boss 收藏家', '怪物图鉴：冒险 Boss 全部打倒', '金', (s) => s.zBossDown, () => LEVELS.filter((l) => l.boss).length),
  B('grad1', '🎓', '毕业生', '第一个任务毕业，变成好习惯', '铜', (s) => s.graduations, 1, { plant: 'gold' }),
  B('grad3', '🎓', '习惯大师', '3 个任务毕业', '银', (s) => s.graduations, 3),
  B('grad6', '🏛️', '习惯之王', '6 个任务毕业', '金', (s) => s.graduations, 6),
  // 兄弟合作（家里有两个以上孩子才显示）
  B('gift1', '🎁', '分享的快乐', '第一次送种子给兄弟', '铜', (s) => s.giftsSent || 0, 1, { multi: true }),
  B('gift10', '💝', '慷慨的园丁', '送出 10 次种子', '银', (s) => s.giftsSent || 0, 10, { multi: true }),
  // 好兄弟（2026-12-11）：按一共送出多少颗种子算
  B('gift_seed20', '🌱', '小小分享家', '一共送给兄弟 20 颗种子', '铜', (s) => s.giftSeedsSent || 0, 20, { multi: true }),
  B('gift_seed50', '🎁', '热心园丁', '一共送给兄弟 50 颗种子', '银', (s) => s.giftSeedsSent || 0, 50, { multi: true }),
  B('gift_seed100', '🤝', '好兄弟', '一共送给兄弟 100 颗种子', '金', (s) => s.giftSeedsSent || 0, 100, { multi: true }),
  B('gift_got5', '📦', '被惦记的人', '收到 5 次兄弟送的种子', '铜', (s) => s.giftsReceived || 0, 5, { multi: true }),
  B('coop1', '🤜', '兄弟齐心', '和兄弟一起打倒一只每周 Boss', '铜', (s) => s.coopBosses || 0, 1, { multi: true }),
  B('coop5', '🤝', '最佳搭档', '和兄弟一起打倒 5 只每周 Boss', '银', (s) => s.coopBosses || 0, 5, { multi: true }),
  B('coop12', '🏰', '花园双子星', '和兄弟一起打倒 12 只每周 Boss', '金', (s) => s.coopBosses || 0, 12, { multi: true }),
  B('coopwin1', '🤜', '并肩作战', '和兄弟一起守住每日对战全部 10 波', '铜', (s) => s.coopWins || 0, 1, { multi: true }),
  B('coopwin5', '🤝', '守园搭档', '和兄弟一起守住每日对战 5 次', '银', (s) => s.coopWins || 0, 5, { multi: true }),
];

export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

// =========================================================
// 第二期：冒险地图、僵尸种类、植物升级、夜袭、Boss 轮换、称号头像框
// =========================================================

// 每周 Boss 轮换：同一档每周换一个名字和造型（要求和奖励按档位不变）
export const BOSS_VARIANTS = {
  small: [{ name: '瞌睡巨尸', look: 'nightcap' }, { name: '拖拉巨尸', look: 'snail' }, { name: '懒虫巨尸', look: 'pillow' }],
  mid: [{ name: '手机巨尸', look: 'phone' }, { name: '电视巨尸', look: 'tv' }, { name: '零食巨尸', look: 'chips' }],
  big: [{ name: '终极僵尸王', look: 'king' }, { name: '暗夜僵尸王', look: 'bat' }, { name: '机甲僵尸王', look: 'mech' }],
};

// 僵尸图鉴的稀有度（和植物卡一样的 N / R / SR / SSR / UR）
export const ZOMBIE_RARITY = {
  normal: '普通', cone: '普通', duck: '普通', bucket: '稀有', pole: '稀有', balloon: '稀有', diver: '稀有', bat: '稀有', clone: '稀有',
  giant: '史诗', batking: '史诗', kraken: '史诗', houqing: '传说', hanba: '传说', yinggou: '传说', redking: '传说', baltan: '传说', gomora: '传说', jiangchen: '限定', zetton: '限定',
  small: '稀有', mid: '史诗', big: '传说',
};

// 冒险关卡里的动作：开合跳打普通僵尸、深蹲打铁桶、举手挥臂打天上飞的
export const MOVES = {
  jack: { name: '开合跳', icon: '🦘', shot: '豌豆' },
  squat: { name: '深蹲', icon: '🏋️', shot: '坚果炮' },
  arms: { name: '举手挥臂', icon: '🙌', shot: '星星镖', hint: '双脚站好，两只手一起举过头再放下 = 1 次' },
  // 12-24 困难 / 噩梦的新动作，都不用跳。pow：一下打掉几「下」血；load：做一下相当于几个普通动作（累的动作总次数就少一些）；how：什么样的怪怕它
  knee: { name: '高抬腿', icon: '🦵', shot: '震地波', how: '贴着地爬的，抬高膝盖踩它', pic: 'shockwave' },
  side: { name: '侧弓步', icon: '↔️', shot: '旋风', how: '横冲过来的，往旁边一大步闪开', pow: 2, load: 1.4, pic: 'mf_sweep' },
  cross: { name: '手碰膝', icon: '✖️', shot: '交叉斩', how: '两手交叉挡着的，用对面的手碰膝盖打开', pow: 2, load: 1.2, pic: 'slash_crit' },
  rise: { name: '蹲起举手', icon: '🚀', shot: '小火箭', how: '钻下去又窜上来的，蹲下再举高手顶它', pow: 2, load: 1.6, pic: 'mini_rocket' },
};

// 僵尸种类：weak = 只有这些动作能打疼它（不写 = 都可以）；dmg2 = 这些动作打它伤害翻倍
export const ZTYPES = {
  normal: { name: '普通僵尸', hp: 3, speed: 1 },
  cone: { name: '路障僵尸', hp: 5, speed: 1 },
  bucket: { name: '铁桶僵尸', hp: 6, speed: 0.9, weak: ['squat'], tip: '铁桶太硬！用深蹲发射坚果炮' },
  balloon: { name: '气球僵尸', hp: 3, speed: 1.1, fly: true, weak: ['arms'], tip: '它在天上飞！举手挥臂扔星星镖' },
  pole: { name: '撑杆僵尸', hp: 3, speed: 1.9 },
  duck: { name: '游泳圈僵尸', hp: 4, speed: 0.9 },
  diver: { name: '潜水僵尸', hp: 5, speed: 1, weak: ['squat'], tip: '它潜在水下！用深蹲砸下去' },
  bat: { name: '蝙蝠僵尸', hp: 4, speed: 1.3, fly: true, weak: ['arms'], tip: '蝙蝠在天上！举手挥臂' },
  clone: { name: '钳子星人分身', hp: 2, speed: 1.2, fly: true, weak: ['arms'], tip: '分身飞在天上！举手挥臂' },
};
export const BASE_Z = Object.keys(ZTYPES); // 普通难度的 9 种（勋章「僵尸研究员」只算这些）
// 12-24 困难、噩梦的新怪：[key, 名字, 难度, 只怕哪个动作（空 = 都怕）, 走路样子, 一句话]。图 /sprites/zombies/mon_<key>_a|b.webp（平时 / 出招）
for (const [k, name, mode, weak, arch, tip] of [
  ['rain', '雨衣僵尸', 'hard', '', 'walk', '伞早就被风吹翻了，还舍不得扔，雨一停就不出门。'], ['mudsnail', '泥巴大蜗牛', 'hard', 'knee', 'tough', '背着一整个泥塘慢慢爬，见谁都吐一口泥。'], ['mower', '割草机僵尸', 'hard', 'side', 'fast', '开着没有刹车的割草机，自己也停不下来。'],
  ['lantern', '守夜灯笼僵尸', 'hard', '', 'walk', '每天晚上提着红灯笼巡逻，其实自己最怕黑。'], ['centipede', '荧光大蜈蚣', 'hard', 'knee', 'walk', '有几十只脚，出门前光穿鞋就要一个小时。'], ['pumpkin', '南瓜滚滚', 'hard', 'side', 'fast', '从山坡上滚下来的大南瓜，越滚越头晕。'],
  ['lifeguard', '救生员僵尸', 'hard', '', 'walk', '戴着墨镜的救生员，可是自己不会游泳。'], ['eel', '闪电鳗', 'hard', 'knee', 'fast', '贴着水面溜过来，一激动就噼里啪啦冒电花。'], ['crab', '横冲大螃蟹', 'hard', 'side', 'fast', '只会横着跑，两只大钳子比脑袋还大。'],
  ['mummy', '绷带木乃伊', 'hard', '', 'walk', '绷带松了又缠，缠了又松，一百年都没缠好。'], ['scorpion', '沙地大蝎子', 'hard', 'knee', 'walk', '趴在沙子里等人路过，尾巴翘得老高。'], ['scarab', '滚石圣甲虫', 'hard', 'side', 'tough', '推着一个大石球走了一千年，谁也不许碰。'],
  ['lava_zombie', '熔岩壳僵尸', 'hard', '', 'tough', '在火山里睡着了，醒来身上长了一层石头壳。'], ['croc', '岩浆鳄鱼', 'hard', 'knee', 'tough', '在岩浆里泡澡的鳄鱼，肚皮贴着地爬。'], ['armadillo', '火球犰狳', 'hard', 'side', 'fast', '缩成一个火球滚过来，停下来才看得见脸。'],
  ['thorn_knight', '荆棘骑士', 'nm', '', 'walk', '盔甲缝里长满了荆棘，连自己都不敢挠痒。'], ['beetle', '双盾甲虫兵', 'nm', 'cross', 'tough', '两面盾牌交叉一挡，正面什么都打不进去。'], ['mole', '火箭地鼠', 'nm', 'rise', 'fast', '背着火箭的地鼠，钻下去，嗖地又窜上来。'],
  ['pillow_ghost', '枕头幽灵', 'nm', '', 'fly', '一只没人抱的旧枕头，晚上出来找人聊天。'], ['mantis', '双镰螳螂', 'nm', 'cross', 'walk', '两把镰刀交叉在胸前，走路一点声音都没有。'], ['jackbox', '弹簧小丑盒', 'nm', 'rise', 'walk', '盖子一开，小丑嘣地弹出来，专门吓人一跳。'],
  ['diver_old', '铜头潜水僵尸', 'nm', '', 'tough', '戴着老式的铜头盔，在海底走了八十年。'], ['lobster', '双锤大龙虾', 'nm', 'cross', 'tough', '两只钳子像两把大锤子，交叉起来谁也推不动。'], ['flyfish', '飞箭鱼', 'nm', 'rise', 'fast', '潜到水底，再像箭一样射出水面。'],
  ['terracotta', '兵马俑将军', 'nm', '', 'tough', '站了两千年岗的将军，走起路来咔咔响。'], ['stone_guard', '双刀石像兵', 'nm', 'cross', 'tough', '两把石刀交叉守着大门，从来不打瞌睡。'], ['jar', '跳跳陶罐', 'nm', 'rise', 'fast', '罐子里不知道住着谁，一蹦一蹦停不下来。'],
  ['meteor', '陨石小兵', 'nm', '', 'walk', '从天上掉下来的石头小兵，屁股还冒着烟。'], ['drill', '双钻机甲兵', 'nm', 'cross', 'tough', '两个大钻头交叉挡在前面，轰隆隆往前钻。'], ['rocketbug', '火箭虫', 'nm', 'rise', 'fast', '趴在地上装睡，屁股一点火就飞上天。'],
]) ZTYPES[k] = { name, mode, arch, tip, hp: weak ? 5 : 4, speed: { walk: 1, tough: 0.9, fast: 1.25, fly: 1 }[arch], ...(weak ? { weak: [weak] } : {}) };

export const WORLDS = [
  { key: 'day', name: '白天草坪', icon: '☀️', needStars: 0, sky: ['#bfe8ff', '#e6f6ff'], grass: ['#8fd16a', '#7fc45b'] },
  { key: 'night', name: '月光夜晚', icon: '🌙', needStars: 15, sky: ['#1d2b55', '#36477a'], grass: ['#4f7d4a', '#456f40'] },
  { key: 'pool', name: '后院泳池', icon: '🏊', needStars: 40, sky: ['#8fd8ff', '#c9efff'], grass: ['#5bc0eb', '#4fb3de'], water: true },
  { key: 'tomb', name: '古墓荒原', icon: '🏮', needStars: 65, sky: ['#5b3a6e', '#f0a36b'], grass: ['#c9b07a', '#bba26c'], tomb: true },
  { key: 'kaiju', name: '怪兽岛', icon: '🌋', needStars: 95, sky: ['#ff8a50', '#ffe0b2'], grass: ['#9ccc65', '#8bc34a'], rocks: true },
];

// 巨型 Boss 的技能：血量掉到 at（剩多少比例）时放一次
// summon 叫小僵尸；shield 罩上护盾（只有 move 能打破，hits 下）；blink 一闪退到远处；heal 回血 pct
export const BOSS_SKILL_TEXT = {
  summon: (k) => `血量剩 ${Math.round(k.at * 100)}% 时${k.name ? `使出${k.name}，` : ''}叫出 ${k.n} 只${ZTYPES[k.type].name}`,
  shield: (k) => `血量剩 ${Math.round(k.at * 100)}% 时罩上${k.name || '护盾'}，只有${MOVES[k.move].name}能打破`,
  blink: (k) => `血量剩 ${Math.round(k.at * 100)}% 时${k.name || '一闪'}，退到远处`,
  heal: (k) => `血量剩 ${Math.round(k.at * 100)}% 时${k.name || '吸收月光'}，回血 ${Math.round(k.pct * 100)}%`,
};

// 30 关：waves = [[僵尸种类, 数量], ...]；boss = 关底大 Boss
const L = (world, n, name, moves, waves, extra = {}) => ({ id: `${world}-${n}`, world, n, name, moves, waves, speed: 1, seed: 'nut', seedN: 3, ...extra });
export const LEVELS = [
  L('day', 1, '第一次防守', ['jack'], [['normal', 3]], { speed: 0.8 }),
  L('day', 2, '僵尸来串门', ['jack'], [['normal', 5]], { speed: 0.85 }),
  L('day', 3, '路障出现了', ['jack'], [['normal', 3], ['cone', 2]]),
  L('day', 4, '学会深蹲炮', ['squat'], [['normal', 4], ['cone', 1]], { seed: 'pea' }),
  L('day', 5, '铁桶来袭', ['jack', 'squat'], [['normal', 3], ['bucket', 2]], { seed: 'pea' }),
  L('day', 6, '混合部队', ['jack', 'squat'], [['normal', 3], ['cone', 2], ['bucket', 1]]),
  L('day', 7, '撑杆跳高手', ['jack', 'squat'], [['pole', 3], ['normal', 3]], { seed: 'sunflower' }),
  L('day', 8, '大部队', ['jack', 'squat'], [['normal', 4], ['cone', 2], ['bucket', 2]], { speed: 1.05 }),
  L('day', 9, '最后防线', ['jack', 'squat'], [['pole', 2], ['cone', 3], ['bucket', 2]], { speed: 1.1, seed: 'broom' }),
  L('day', 10, 'Boss：草坪巨人', ['jack', 'squat'], [['normal', 3]], { boss: { name: '草坪巨人', hp: 24, look: 'giant' }, seed: 'star', seedN: 5 }),
  L('night', 1, '月亮升起来', ['jack', 'arms'], [['normal', 4]], { seed: 'broom' }),
  L('night', 2, '天上有东西', ['arms'], [['balloon', 4]], { seed: 'broom' }),
  L('night', 3, '气球大军', ['jack', 'arms'], [['normal', 3], ['balloon', 3]]),
  L('night', 4, '蝙蝠出没', ['jack', 'arms'], [['bat', 3], ['normal', 3]], { seed: 'pea' }),
  L('night', 5, '三招齐上', ['jack', 'squat', 'arms'], [['normal', 2], ['bucket', 2], ['balloon', 2]]),
  L('night', 6, '夜行撑杆', ['jack', 'squat', 'arms'], [['pole', 3], ['bat', 2], ['cone', 2]], { seed: 'sunflower' }),
  L('night', 7, '铁桶夜巡', ['jack', 'squat', 'arms'], [['bucket', 3], ['balloon', 3]], { speed: 1.05 }),
  L('night', 8, '月黑风高', ['jack', 'squat', 'arms'], [['normal', 3], ['bat', 3], ['bucket', 2]], { speed: 1.1, seed: 'pea' }),
  L('night', 9, '黎明前', ['jack', 'squat', 'arms'], [['pole', 3], ['balloon', 3], ['bucket', 2], ['cone', 2]], { speed: 1.1, seed: 'broom' }),
  L('night', 10, 'Boss：蝙蝠王', ['jack', 'squat', 'arms'], [['bat', 3]], { boss: { name: '蝙蝠王', hp: 30, look: 'batking', fly: true }, seed: 'star', seedN: 6 }),
  L('pool', 1, '泳池派对', ['jack', 'squat'], [['duck', 4]], { seed: 'sunflower' }),
  L('pool', 2, '水下有动静', ['squat'], [['diver', 3], ['duck', 2]], { seed: 'pea' }),
  L('pool', 3, '水陆两栖', ['jack', 'squat'], [['duck', 3], ['diver', 2], ['normal', 2]]),
  L('pool', 4, '空中支援', ['jack', 'squat', 'arms'], [['duck', 3], ['balloon', 3]], { seed: 'broom' }),
  L('pool', 5, '全面进攻', ['jack', 'squat', 'arms'], [['diver', 2], ['bat', 2], ['bucket', 2], ['duck', 2]], { speed: 1.05 }),
  L('pool', 6, '急速撑杆', ['jack', 'squat', 'arms'], [['pole', 4], ['duck', 3]], { speed: 1.15, seed: 'sunflower' }),
  L('pool', 7, '深水警报', ['jack', 'squat', 'arms'], [['diver', 4], ['balloon', 3]], { speed: 1.1 }),
  L('pool', 8, '僵尸大游行', ['jack', 'squat', 'arms'], [['duck', 3], ['bucket', 3], ['bat', 3]], { speed: 1.15, seed: 'pea' }),
  L('pool', 9, '决战前夜', ['jack', 'squat', 'arms'], [['pole', 3], ['diver', 3], ['balloon', 3], ['cone', 2]], { speed: 1.2, seed: 'broom' }),
  L('pool', 10, 'Boss：海怪僵尸王', ['jack', 'squat', 'arms'], [['duck', 3], ['diver', 2]], { boss: { name: '海怪僵尸王', hp: 36, look: 'kraken' }, seed: 'star', seedN: 8 }),
  // 古墓荒原：四大僵尸始祖，体型巨大，会放技能
  L('tomb', 1, '荒原起风', ['jack', 'squat', 'arms'], [['normal', 4], ['cone', 2]], { speed: 1.1, seed: 'pea' }),
  L('tomb', 2, '古墓探路', ['jack', 'squat', 'arms'], [['bucket', 2], ['balloon', 2], ['normal', 2]], { speed: 1.1, seed: 'broom' }),
  L('tomb', 3, 'Boss：后卿', ['jack', 'squat', 'arms'], [['normal', 3], ['cone', 2]], { boss: { name: '后卿', hp: 26, look: 'houqing', huge: true, skills: [{ at: 0.5, kind: 'summon', n: 2, type: 'normal' }] }, seed: 'star', seedN: 6 }),
  L('tomb', 4, '沙尘暴', ['jack', 'squat', 'arms'], [['pole', 3], ['bat', 2], ['normal', 3]], { speed: 1.15, seed: 'sunflower' }),
  L('tomb', 5, 'Boss：旱魃', ['jack', 'squat', 'arms'], [['cone', 3], ['bucket', 2]], { boss: { name: '旱魃', hp: 28, look: 'hanba', huge: true, skills: [{ at: 0.6, kind: 'shield', hits: 4, move: 'squat', name: '火焰护盾' }] }, seed: 'star', seedN: 7 }),
  L('tomb', 6, '墓碑林', ['jack', 'squat', 'arms'], [['bucket', 3], ['balloon', 3], ['pole', 2]], { speed: 1.15, seed: 'pea' }),
  L('tomb', 7, '月下群尸', ['jack', 'squat', 'arms'], [['bat', 3], ['normal', 4], ['cone', 2]], { speed: 1.2, seed: 'broom' }),
  L('tomb', 8, 'Boss：赢勾', ['jack', 'squat', 'arms'], [['bat', 3], ['balloon', 2]], { boss: { name: '赢勾', hp: 32, look: 'yinggou', huge: true, skills: [{ at: 0.7, kind: 'blink' }, { at: 0.35, kind: 'blink' }] }, seed: 'star', seedN: 8 }),
  L('tomb', 9, '始祖苏醒', ['jack', 'squat', 'arms'], [['pole', 3], ['bucket', 3], ['balloon', 3], ['bat', 2]], { speed: 1.25, seed: 'sunflower' }),
  L('tomb', 10, 'Boss：将臣', ['jack', 'squat', 'arms'], [['cone', 3], ['bucket', 2], ['bat', 2]], { boss: { name: '将臣', hp: 40, look: 'jiangchen', huge: true, skills: [{ at: 0.75, kind: 'summon', n: 2, type: 'cone' }, { at: 0.5, kind: 'shield', hits: 5, move: 'squat', name: '金甲护体' }, { at: 0.25, kind: 'heal', pct: 0.2 }] }, seed: 'star', seedN: 10 }),
  // 怪兽岛：奥特曼里的人气怪兽（家里自己画的卡通版），体型巨大，会放技能
  L('kaiju', 1, '登陆怪兽岛', ['jack', 'squat', 'arms'], [['normal', 4], ['bucket', 2]], { speed: 1.15, seed: 'pea' }),
  L('kaiju', 2, '火山脚下', ['jack', 'squat', 'arms'], [['cone', 3], ['balloon', 3]], { speed: 1.15, seed: 'broom' }),
  L('kaiju', 3, 'Boss：岩拳怪兽', ['jack', 'squat', 'arms'], [['normal', 3], ['bucket', 2]], { boss: { name: '岩拳怪兽', hp: 30, look: 'redking', huge: true, skills: [{ at: 0.5, kind: 'shield', hits: 4, move: 'squat', name: '岩石铠甲' }] }, seed: 'star', seedN: 7 }),
  L('kaiju', 4, '天上的影子', ['jack', 'squat', 'arms'], [['clone', 3], ['bat', 2], ['normal', 3]], { speed: 1.2, seed: 'sunflower' }),
  L('kaiju', 5, 'Boss：钳子星人', ['jack', 'squat', 'arms'], [['clone', 3], ['cone', 2]], { boss: { name: '钳子星人', hp: 32, look: 'baltan', huge: true, skills: [{ at: 0.7, kind: 'summon', n: 3, type: 'clone', name: '分身术' }, { at: 0.4, kind: 'blink', name: '瞬间移动' }] }, seed: 'star', seedN: 8 }),
  L('kaiju', 6, '地面在震动', ['jack', 'squat', 'arms'], [['bucket', 3], ['pole', 3], ['balloon', 2]], { speed: 1.2, seed: 'pea' }),
  L('kaiju', 7, '怪兽大乱斗', ['jack', 'squat', 'arms'], [['clone', 3], ['bucket', 3], ['bat', 3]], { speed: 1.25, seed: 'broom' }),
  L('kaiju', 8, 'Boss：角龙怪兽', ['jack', 'squat', 'arms'], [['pole', 3], ['bucket', 2]], { boss: { name: '角龙怪兽', hp: 36, look: 'gomora', huge: true, skills: [{ at: 0.65, kind: 'blink', name: '钻进地下' }, { at: 0.35, kind: 'shield', hits: 4, move: 'jack', name: '犄角防御' }] }, seed: 'star', seedN: 9 }),
  L('kaiju', 9, '最强怪兽来袭', ['jack', 'squat', 'arms'], [['clone', 3], ['pole', 3], ['bucket', 3], ['balloon', 3]], { speed: 1.3, seed: 'sunflower' }),
  L('kaiju', 10, 'Boss：黑角魔王', ['jack', 'squat', 'arms'], [['clone', 3], ['bucket', 2], ['bat', 2]], { boss: { name: '黑角魔王', hp: 42, look: 'zetton', huge: true, skills: [{ at: 0.75, kind: 'shield', hits: 5, move: 'arms', name: '黑角屏障' }, { at: 0.5, kind: 'blink', name: '瞬间移动' }, { at: 0.25, kind: 'heal', pct: 0.2, name: '吸收能量' }] }, seed: 'star', seedN: 12 }),
];

// ---------- 困难、噩梦：同一关换一套地图、怪、动作和 Boss（2026-12-24 第二步，方案 docs/design/2026-12-24-冒险改版方案.md） ----------
// 名字、3 只小怪（什么动作都怕的、怕第一个新动作的、怕第二个新动作的）、第 10 关的 Boss 和它的技能。huge：身子跨过所有的路
export const ADV2 = {
  hard_day: { name: '雷雨草坪', z: 'rain mudsnail mower', boss: 'scarecrow_king', bossName: '雷公稻草王', skills: [{ at: 0.6, kind: 'shield', hits: 4, move: 'side', name: '闪电护罩' }] },
  hard_night: { name: '红月森林', z: 'lantern centipede pumpkin', boss: 'wolf_king', bossName: '红月狼王', skills: [{ at: 0.7, kind: 'blink', name: '月影扑' }, { at: 0.4, kind: 'summon', n: 2, type: 'centipede', name: '狼嚎' }] },
  hard_pool: { name: '台风泳池', z: 'lifeguard eel crab', boss: 'shark_captain', bossName: '台风鲨鱼船长', skills: [{ at: 0.65, kind: 'summon', n: 2, type: 'crab', name: '巨浪' }, { at: 0.35, kind: 'shield', hits: 4, move: 'knee', name: '水墙' }] },
  hard_tomb: { name: '沙暴古墓', z: 'mummy scorpion scarab', boss: 'sand_pharaoh', bossName: '沙暴法老', huge: true, skills: [{ at: 0.7, kind: 'shield', hits: 4, move: 'side', name: '沙墙' }, { at: 0.45, kind: 'summon', n: 2, type: 'scorpion', name: '沙暴' }, { at: 0.25, kind: 'heal', pct: 0.15, name: '金字塔之光' }] },
  hard_kaiju: { name: '火山喷发', z: 'lava_zombie croc armadillo', boss: 'twin_dragon', bossName: '火山双头龙', huge: true, skills: [{ at: 0.75, kind: 'shield', hits: 6, move: 'knee', name: '熔岩硬壳' }, { at: 0.5, kind: 'summon', n: 2, type: 'armadillo', name: '火山喷发' }, { at: 0.25, kind: 'heal', pct: 0.15, name: '吞火' }] },
  nm_day: { name: '荆棘噩梦园', z: 'thorn_knight beetle mole', boss: 'thorn_queen', bossName: '荆棘女王', skills: [{ at: 0.65, kind: 'summon', n: 2, type: 'beetle', name: '花园召唤' }, { at: 0.35, kind: 'shield', hits: 4, move: 'cross', name: '荆棘墙' }] },
  nm_night: { name: '鬼火森林', z: 'pillow_ghost mantis jackbox', boss: 'nightmare_horse', bossName: '梦魇马', skills: [{ at: 0.7, kind: 'blink', name: '噩梦穿梭' }, { at: 0.4, kind: 'shield', hits: 4, move: 'rise', name: '黑雾' }] },
  nm_pool: { name: '深海沉船', z: 'diver_old lobster flyfish', boss: 'angler_king', bossName: '深海灯笼鱼王', skills: [{ at: 0.65, kind: 'shield', hits: 5, move: 'cross', name: '深海灯光' }, { at: 0.35, kind: 'summon', n: 2, type: 'lobster', name: '海底召唤' }] },
  nm_tomb: { name: '地下冥殿', z: 'terracotta stone_guard jar', boss: 'jade_dragon', bossName: '冥殿石龙', huge: true, skills: [{ at: 0.75, kind: 'shield', hits: 5, move: 'rise', name: '石鳞' }, { at: 0.5, kind: 'summon', n: 2, type: 'jar', name: '机关开启' }, { at: 0.25, kind: 'heal', pct: 0.15, name: '地宫灵气' }] },
  nm_kaiju: { name: '熔岩星球', z: 'meteor drill rocketbug', boss: 'core_mech', bossName: '星核机甲王', huge: true, skills: [{ at: 0.75, kind: 'shield', hits: 5, move: 'cross', name: '能量罩' }, { at: 0.5, kind: 'blink', name: '瞬间移动' }, { at: 0.3, kind: 'summon', n: 2, type: 'drill', name: '机甲出动' }] },
};
// 哪些的图到齐了（python3 scripts/ship-adv2.py 会自动改这两行）：没到齐的难度还用普通的地图和怪
export const ADV_READY = new Set('hard_day hard_night hard_pool hard_tomb hard_kaiju nm_day nm_night nm_pool nm_tomb nm_kaiju'.split(' '));
export const ADV_WIDE = new Set('hard_day hard_night hard_pool hard_tomb hard_kaiju nm_day nm_night nm_pool nm_tomb nm_kaiju'.split(' '));
export const ADV_BOSS2 = Object.fromEntries(Object.entries(ADV2).map(([k, a]) => [a.boss, k]));
// 第 1～10 关：[配哪个老动作, 都怕的几只, 怕第一个新动作的几只, 怕第二个的几只]
// 长得像的动作不放在同一关：高抬腿和手碰膝、深蹲 / 举手和蹲起举手（分不清会数错）
const ADV_PLAN = {
  hard: [['jack', 3, 3, 0], ['arms', 3, 0, 3], ['squat', 2, 3, 0], ['jack', 2, 2, 2], ['arms', 2, 2, 2], ['squat', 2, 0, 3], ['jack', 2, 3, 2], ['arms', 3, 2, 3], ['squat', 3, 3, 3], ['jack', 2, 2, 1]],
  nm: [['jack', 3, 3, 0], ['knee', 3, 0, 3], ['squat', 2, 3, 0], ['side', 2, 2, 2], ['jack', 2, 2, 2], ['arms', 2, 3, 0], ['knee', 2, 0, 3], ['side', 2, 2, 2], ['jack', 3, 3, 3], ['side', 2, 2, 1]],
};
const ADV_NAMES = { hard: ['', '小心脚下', '贴地大军', '变天了', '三招齐上', '左右夹击', '停不下来', '大部队', '决战前夜'], nm: ['', '从地下来', '交叉防守', '噩梦开始', '三招齐上', '盾牌阵', '忽上忽下', '大部队', '最后的梦'] };
const advMemo = {};
// 这一关在这个难度下的样子；普通难度、图没到齐的原样返回
export function modeLevel(lv, mode = 'normal') {
  const key = `${mode}_${lv.world}`;
  if (mode === 'normal' || lv.mode || !ADV_READY.has(key)) return lv;
  const id = `${mode}:${lv.id}`; if (advMemo[id]) return advMemo[id];
  const A = ADV2[key]; const [a, b, c] = A.z.split(' '); const mb = ZTYPES[b].weak[0]; const mc = ZTYPES[c].weak[0];
  let [x, na, nb, nc] = ADV_PLAN[mode][lv.n - 1]; let name = lv.boss ? '' : ADV_NAMES[mode][lv.n - 1] || A.name;
  // 每个难度的第 1、2 关：一关只学一个新动作，只出怕它的怪
  if (lv.world === 'day' && lv.n < 3) { [na, nb, nc] = lv.n === 1 ? [0, 5, 0] : [0, 0, 5]; name = `学会${MOVES[lv.n === 1 ? mb : mc].name}`; }
  const waves = [[a, na, x], [b, nb, mb], [c, nc, mc]].filter(([, n]) => n); const moves = waves.map(([, , m]) => m);
  let boss = null;
  if (lv.n === 10) boss = { name: A.bossName, look: A.boss, huge: !!A.huge, skills: A.skills, hp: lv.boss.hp, phases: moves, own: true };
  else if (lv.boss) { // 古墓、怪兽岛中间的 6 位老 Boss：换成新动作打，再多一招
    const nw = moves.slice(1); const foe = (i) => waves[1 + (i % nw.length)][0]; const sk = (lv.boss.skills || []).map((k, i) => (k.kind === 'shield' ? { ...k, move: nw[i % nw.length] } : k.kind === 'summon' ? { ...k, type: foe(i) } : { ...k }));
    sk.push(sk.some((k) => k.kind === 'shield') ? { at: 0.2, kind: 'summon', n: 2, type: foe(1), name: '叫来帮手' } : { at: 0.25, kind: 'shield', hits: 4, move: nw[nw.length - 1], name: '护体气' });
    boss = { ...lv.boss, skills: sk, phases: moves };
  }
  if (boss) name = `Boss：${boss.name}`;
  return (advMemo[id] = { ...lv, mode, pic: key, place: A.name, name, moves, waves, boss, foes: [a, b, c] });
}
// 一张地图在这个难度下叫什么、用哪套图
export const worldLook = (w, mode = 'normal') => { const k = `${mode}_${w.key}`; return ADV_READY.has(k) ? { name: ADV2[k].name, pic: k } : { name: w.name, pic: w.key }; };
export const advArt = (pic, kind) => (kind === 'wide' && ADV2[pic] && !ADV_WIDE.has(pic) ? `/sprites/adventure/${pic.split('_')[1]}_wide.webp` : kind === 'head' ? `/sprites/adventure/${ADV2[pic] ? `${pic}_head` : `head_${pic}`}.webp` : `/sprites/adventure/${pic}_${kind}.webp`);

// ---------- 冒险难度 ----------
// 每关要做多少个动作（普通难度）：按世界定，关内从 0.8 倍慢慢涨到 1.12 倍，Boss 关 1.3 倍。
// 僵尸血量按这个反算，和出战植物的等级无关：升级后伤害数字变大，但要做的动作数不变（升级只带来暴击、技能这些）
export const ADV_TARGET = { day: 20, night: 30, pool: 40, tomb: 50, kaiju: 60 };
// 三种难度：reps 动作量倍数、speed 僵尸走路速度、alive 同时在场多几只、gap 出怪间隔 = 打倒一只的秒数 × 这个数（越小越密）、
// seedMult 首通种子倍数、shards 首通给出战植物的碎片；噩梦的 Boss 多一个技能
export const ADV_MODES = {
  normal: { key: 'normal', name: '普通', icon: '🌱', reps: 1, speed: 1, alive: 0, gap: 1.35, seedMult: 1, shards: 0 },
  hard: { key: 'hard', name: '困难', icon: '🔥', reps: 1.4, speed: 1.1, alive: 1, gap: 1.15, seedMult: 2, shards: 3, need: '五张地图的普通全部打完后解锁' },
  nm: { key: 'nm', name: '噩梦', icon: '💀', reps: 1.8, speed: 1.2, alive: 2, gap: 1.0, seedMult: 3, shards: 6, bossExtra: true, need: '五张地图的困难全部打完后解锁' },
};
export const ADV_MODE_KEYS = ['normal', 'hard', 'nm'];
export const advTarget = (lv, mode = 'normal') => Math.round(ADV_TARGET[lv.world] * (lv.boss ? 1.3 : 0.8 + 0.04 * (lv.n - 1)) * (ADV_MODES[mode] || ADV_MODES.normal).reps);
// 第三颗星的挑战：每关一个，按关卡编号轮换（只挑这一关用得上的）
// time 限时过关、clean 一次都不用错动作（不出现「铛！」）、perfect 一颗心都不掉、balance 每种动作都做够
// sc：困难 / 噩梦的新关卡，动作数按换算后的真实次数算（adventure.js 的 levelScale）
export function advChallenge(lv, mode = 'normal', sc = null) {
  lv = modeLevel(lv, mode); const target = lv.mode ? sc?.target || advTarget(lv, mode) : advTarget(lv, mode);
  const hasWeak = lv.waves.some(([t]) => ZTYPES[t]?.weak) || !!lv.boss;
  const list = [];
  if (lv.boss) list.push('time');
  else {
    list.push('time');
    if (hasWeak && lv.moves.length > 1) list.push('clean');
    list.push('perfect');
    if (lv.moves.length >= 3) list.push('balance');
  }
  const kind = list[(lv.n - 1 + ADV_MODE_KEYS.indexOf(mode)) % list.length];
  if (kind === 'time' && lv.mode && sc) { const sec = Math.ceil((sc.sec * 1.25 + 15) / 5) * 5; return { kind, sec, text: `${sec} 秒内${lv.boss ? '打倒 Boss 过关' : '过关'}` }; }
  if (kind === 'time') return { kind, sec: Math.round((target * 1.5 + 15) / 5) * 5, text: `${Math.round((target * 1.5 + 15) / 5) * 5} 秒内${lv.boss ? '打倒 Boss 过关' : '过关'}` };
  if (kind === 'clean') return { kind, text: '一次都不用错动作（不出现「铛！」）' };
  if (kind === 'perfect') return { kind, text: '一颗心都不掉' };
  const n = lv.mode && sc ? Math.max(3, Math.floor(sc.least * 0.8)) : Math.max(3, Math.round(target * 0.2));
  return { kind, n, text: `三种动作每种都做到 ${n} 下` };
}
// 三颗星：守住 / 掉心不超过 1 颗 / 完成这一关的挑战（后两颗互相独立）
export const ADV_STAR_TEXT = ['守住房子，过关', '掉的心不超过 1 颗'];

// 植物升级：用阳光升级「主力植物」，冒险关卡里每发伤害更高
// 植物卡升级：1～5 级只要阳光（和以前一样）；6～20 级要阳光 + 这张卡的碎片（碎片来自每日对战）
// UPGRADE_COST[lv] / SHARD_COST[lv]：从 lv 级升到 lv+1 级要多少
export const MAX_PLANT_LEVEL = 20;

// ---------- 2.0 卡牌成长：升星、天赋、觉醒、派遣、战绩 ----------
// 升星：0 → 5 星，每颗星这张卡对战战力 +8%；花这张卡的碎片 + 阳光（STAR_COST[现在几星]）
export const MAX_STAR = 5;
export const STAR_COST = [{ shards: 10, sun: 80 }, { shards: 20, sun: 150 }, { shards: 35, sun: 250 }, { shards: 50, sun: 400 }, { shards: 80, sun: 600 }];
export const STAR_POWER = 0.08;
// 天赋：6 / 10 / 15 / 20 级的里程碑两个里选一个（第一次选免费，改选花阳光）
export const TALENT_LVS = [6, 10, 15, 20];
export const TALENT_RESET = 50;
// 觉醒：传说、限定卡练到 15 级、3 星，累计做过 30 次学习任务，再花种子 + 阳光；觉醒后对战战力 ×1.25、元素效果更强
export const AWAKEN = { rarity: ['传说', '限定'], lv: 15, star: 3, study: 30, seeds: 8, sun: 500, power: 1.25 };
// 派遣：普通～传说卡去打工，现实时间过几个小时回来，带回东西；派出去的卡这段时间不能上场
// 品质越高带回越多、越容易大丰收（自己带回的翻倍），但史诗、传说是对战主力，派走就要取舍
// 花园行动的大红：第一次带出来就摆上领奖台（和 learn/raid-map.js 的 REDS 是同一批）
export const TROPHY = { star: ['花园之心', '/sprites/icons/ui_star_gold.webp'], egg: ['神秘巨蛋', '/sprites/lab/lab_egg.webp'], cup: ['冠军奖杯', '/sprites/ui/ui_trophy.webp'] };
export const EXPEDITION = { perDay: 3, concurrent: 2, maxCards: 3 };
// 每个品质：带回的东西 ×mul（四舍五入），harvest 是这张卡大丰收（自己那份再翻倍）的机会
export const EXP_RARITY = {
  普通: { mul: 1, harvest: 0.1 },
  稀有: { mul: 1.3, harvest: 0.15 },
  史诗: { mul: 1.6, harvest: 0.2 },
  传说: { mul: 2, harvest: 0.25 },
};
export const EXP_SPOTS = {
  forest: { name: '森林空地', hours: 2, gets: '种子', desc: '每张卡带回随机种子', base: { seeds: 2 } },
  river: { name: '小河边', hours: 3, gets: '碎片', desc: '每张卡给自己带回碎片', base: { shards: 4 } },
  mine: { name: '小矿洞', hours: 4, gets: '阳光', desc: '每张卡带回阳光', base: { sun: 12 } },
  ruins: { name: '古老遗迹', hours: 8, gets: '都有', desc: '阳光、种子、碎片都带一点，还可能捡到史诗以上卡的碎片', base: { sun: 8, seeds: 1, shards: 3 } },
  sky: { name: '云上小岛', hours: 5, gets: '都有', desc: '比遗迹近，阳光、种子、碎片都带一点', base: { sun: 5, seeds: 1, shards: 2 }, work: 'dock' }, // 工坊做好热气球码头才能去
};
// 卡牌战绩：这张卡在每日对战里一共打倒多少僵尸，到数解锁称号
export const KILL_TITLES = [[50, '小试身手'], [200, '百战老兵'], [500, '五百斩'], [1000, '千斩王']];
// 草根日：每周一的每日对战只能带普通、稀有卡（合作局不算），阳光 ×2
export const GRASS_DAY = 1;
// 数学小课堂：每天前 3 组练习（答对至少 3 题）有阳光，算一次学习任务（种豌豆、给种子、算学习钥匙）；之后的练习只练不给
export const LESSON = { perDay: 3, pass: 3, base: 5, perRight: 2,
  raid: 2, // 花园行动每天第一局答对几题有奖（12-24：出发前最多 3 道、局里最多 2 处，都能不答）
  // 2026-12-03 课堂奖励接到实验室和卡牌上：
  // insp：有奖励的一组（或每日复习）答对几题得几点灵感；seedPass / seedPerfect：过关 / 全对给这一科的种子几颗
  // starWild：一个单元第一次拿到 3 星给几个万能碎片；gaps：练过的单元隔几天该复习（第 1、2、3… 次）
  insp: [0, 0, 0, 1, 2, 3], seedPass: 1, seedPerfect: 2, starWild: 3, reviewN: 5, gaps: [1, 3, 7, 14, 30],
  hotMul: 1.5, // 2026-12-08：正在学的单元（进度上最近的两个）阳光 ×1.5；当天同一单元第二次起奖励减半
  bonusMax: 2, // 一组里答错的题，末尾最多再来几道同类题
};
// 每个年级的数学单元数（「本年级数学通关」勋章用；learn/ 里单元有增减要改这里）
export const MATH_UNITS_BY_GRADE = { 1: 13, 2: 15, 3: 16, 4: 17, 5: 15 };
// 兄弟知识擂台（每周一次）：各做自己年级的 10 题，比正确率，一样就比最长连对；只奖种子和碎片，不给阳光
// 擂台宝箱按自己答对几题给（2026-12-08 改：以前只有冠军有大奖，四年级的哥哥几乎每周都赢；现在大家各凭成绩开箱，冠军只拿奖杯）
export const ARENA = { n: 10, boxes: [
  { min: 9, box: 'gold', name: '金宝箱', seeds: 4, wild: 10 },
  { min: 7, box: 'silver', name: '银宝箱', seeds: 3, wild: 6 },
  { min: 0, box: 'wood', name: '木宝箱', seeds: 2, wild: 3 },
] };
export const arenaBox = (correct) => ARENA.boxes.find((b) => correct >= b.min);
// 错题巨尸（每周一只）：血 = 这周错题数（3～10），答对一道打掉一格；打倒给万能碎片和种子
export const MBOSS = { minHp: 3, maxHp: 10, wild: 4, seeds: 2 };
// 每一科固定给哪一类种子：数学 = 豌豆，英语 = 星星，语文 = 向日葵
export const SUBJ_SEED = { math: 'pea', eng: 'star', chn: 'sunflower' };
export const subjOfUnit = (id) => (String(id)[0] === 'e' ? 'eng' : String(id)[0] === 'c' ? 'chn' : 'math');
// 学习钥匙（地下城、爬塔用）：今天每完成 1 个学习任务 1 把，「今天作业全部写完」再多 2 把
export const KEYS = { perStudy: 1, hwBonus: 2 };
export const UPGRADE_COST = [0, 30, 60, 100, 150, ...Array.from({ length: 15 }, (_, i) => 60 + i * 5)];
export const SHARD_COST = [0, 0, 0, 0, 0, ...Array.from({ length: 15 }, (_, i) => 4 + i)];
// 冒险关卡里的伤害：1 级 1 点，3 级 2 点，5 级 3 点；5 级以上不再加（冒险是运动关卡，不让卡片等级把它变简单）
export const plantDamage = (lv) => 1 + Math.floor((Math.min(lv || 1, 5) - 1) / 2);

// 每晚夜袭：19 点以后一天一次，用今天种的植物自动守家
export const RAID_HOUR = 19;
export const RAID_REWARD = { sun: 5, seeds: 2 }; // 旧的夜袭（已并入每日对战），老记录还按这个算

// 每日对战（夜袭并进来了：19 点以后打的那局是「夜袭局」，奖励多一半）
// 局数：今天完成任意 1 个任务开第 1 局，作业全部写完（或休息日）开第 2 局
// 奖励：每守住 1 波 1 阳光，10 波全守住再 +5；当天第一次通关每种种子 +2（原来夜袭胜利的奖励）
export const BATTLE = {
  waves: 10, slots: 8, openSlots: 3, deckSize: 5, refresh: 1,
  sunPerWave: 1, winSun: 5, nightMult: 1.5, winSeeds: 2,
  shardPerWave: 1, winShards: 5, // 碎片：每守住 1 波 1 片，通关再 +5；平分给这局种下的植物
  bonusPicksMax: 3, // 开局加成：今天做了几类任务，开局多选几次（最多 3）
  zombieHard: 0.1, zombieHardMax: 4, // 家长今天记的每只坏习惯僵尸让对战僵尸血量 +10%（最多算 4 只）
  // 兄弟合作：每天单独 1 局（两人都写完作业才能开），不占自己的 2 局；家多 1 颗心，Boss 血量 ×1.8（两边一起打），通关每人多 5 阳光
  coopPerDay: 1, coopHearts: 1, coopBossHp: 1.8, coopWinSun: 5, coopGifts: 2,
  tierHp: 0.1, tierMax: 15, // 挑战等级（store.js 的 battleTier）：每级僵尸血量 +10%，最多 15 级（12-17：看最近 15 局，以前 10 局 / 10 级）
};

// 兄弟合力目标（两个孩子以上）：每周（周一到周日）全家一起完成的任务数，攒到 1/3、2/3、全部各开一个宝箱
// 宝箱每个孩子自己点开，每人各拿一份阳光（tiers：[占目标的几成, 阳光]）；目标家长中心能改（settings.teamGoal）
// start：从这一周开始算，之前的周不补发
export const TEAM_GOAL = { start: '2026-11-16', perKid: 30, min: 20, max: 300, step: 10, tiers: [[1 / 3, 5], [2 / 3, 10], [1, 20]] };

// 称号：满足条件就能在档案里选
export const TITLES = [
  { key: 'newbie', desc: '一开始就有', name: '园丁学徒', test: () => true },
  { key: 'worker', desc: '完成 50 次任务', name: '勤劳园丁', test: (s) => s.tasksDone >= 50 },
  { key: 'reader', desc: '阅读 10 次', name: '小书虫', test: (s) => (s.counts.reading || 0) >= 10 },
  { key: 'athlete', desc: '三种动作累计 1000 次', name: '运动健将', test: (s) => s.jackTotal + s.squatTotal + s.armsTotal >= 1000 },
  { key: 'hero', desc: '冒险通过 10 关', name: '草坪英雄', test: (s) => s.advCleared >= 10 },
  { key: 'nightguard', desc: '夜袭 / 每日对战通关 7 次', name: '守夜人', test: (s) => s.raidsWon >= 7 },
  { key: 'chemist', desc: '融合 10 次', name: '融合科学家', test: (s) => s.fusions >= 10 },
  { key: 'bosshunter', desc: '打倒 4 个每周 Boss', name: 'Boss 猎人', test: (s) => s.bossesDefeated >= 4 },
  { key: 'honest', desc: '主动坦白一次', name: '诚实勇士', test: (s) => s.confessions >= 1 },
  { key: 'star90', desc: '冒险拿满 90 颗星', name: '三星大师', test: (s) => s.advStars >= 90 },
  { key: 'warm', desc: '亲子陪伴任务 20 次', name: '暖心宝贝', test: (s) => s.familyTotal >= 20 },
  { key: 'allround', desc: '学会 5 项新技能', name: '多才多艺', test: (s) => s.skillsLearned >= 5 },
  { key: 'selfctl', desc: '屏幕自律任务 20 次', name: '自律小达人', test: (s) => s.selfControl >= 20 },
  { key: 'runner', desc: '累计跑步 50 公里', name: '长跑健将', test: (s) => (s.sportTotals.run || 0) >= 50 },
  { key: 'collector', desc: '激活 30 张植物卡', name: '卡牌收藏家', test: (s) => s.activated >= 30 },
  { key: 'legend', desc: '升到 20 级', name: '传奇园丁', test: (s) => s.level >= 20 },
  { key: 'lv30', desc: '升到 30 级', name: '花园守护神', test: (s) => s.level >= 30 },
  { key: 'lv40', desc: '升到 40 级', name: '园艺宗师', test: (s) => s.level >= 40 },
  { key: 'lv50', desc: '升到 50 级', name: '传说之花', test: (s) => s.level >= 50 },
  // 集齐一个皮肤主题的专属称号
  ...Object.entries(SKIN_THEMES).map(([t, x]) => ({
    key: `set_th_${t}`, name: x.title, desc: `集齐「${x.name}」全部皮肤`,
    test: (s) => { const [n, all] = s.seriesProgress?.[`th_${t}`] || [0, 0]; return all > 0 && n >= all; },
  })),
  // 集齐旧皮肤系列的称号（12-26 下架，拿到过的留着）
  ...[['basic', '时尚达人', '日常装扮'], ['soul', '封号斗罗', '斗罗大陆'], ['light', '光之战士', '奥特曼'], ['mecha', '机甲指挥官', '机甲战队'], ['quest', '江湖大侠', '江湖冒险'], ['gourd', '葫芦七兄弟', '葫芦娃'], ['dbz', '赛亚战士', '七龙珠'], ['delta', '王牌特战', '三角洲特战队']].map(([k, name, n]) => ({
    key: `set_${k}`, name, desc: `集齐「${n}」全部皮肤`, old: true,
    test: (s) => !!s.seriesProgress?.[k] && s.seriesProgress[k][1] > 0 && s.seriesProgress[k][0] >= s.seriesProgress[k][1],
  })),
];

// 品质（第 23 轮）：称号牌、头像框下面的色带。n 普通 / r 稀有 / e 史诗 / l 传说
export const TIER_NAME = { n: '普通', r: '稀有', e: '史诗', l: '传说' };
const TITLE_TIER = {
  newbie: 'n', worker: 'n', reader: 'n', honest: 'n', warm: 'n',
  athlete: 'r', hero: 'r', nightguard: 'r', chemist: 'r', allround: 'r', selfctl: 'r', collector: 'r',
  bosshunter: 'e', star90: 'e', runner: 'e', legend: 'e', lv30: 'e',
  lv40: 'l', lv50: 'l',
};
export const titleTier = (key) => TITLE_TIER[key] || (key.startsWith('set_') ? 'e' : 'n');

// 头像框：按徽章数量解锁
export const FRAMES = [
  { key: 'wood', name: '木头框', need: 0, color: '#7a4b22', tier: 'n' },
  { key: 'bronze', name: '铜框', need: 10, color: '#b8732e', tier: 'n' },
  { key: 'silver', name: '银框', need: 25, color: '#9aa8b4', tier: 'r' },
  { key: 'gold', name: '金框', need: 40, color: '#d4a200', tier: 'e' },
  { key: 'rainbow', name: '彩虹框', need: 60, color: 'rainbow', tier: 'l' },
];
// 成就框（第 23 轮）：做到某件事就能用；生日框是生日前后 3 天能用（store.js 里单独算）
export const ACH_FRAMES = [
  { key: 'flame', name: '火苗框', tier: 'r', desc: '作业连胜 30 天', test: (s) => s.bestStreak >= 30 },
  { key: 'shield', name: '盾牌框', tier: 'r', desc: '30 天没有僵尸', test: (s) => s.bestClean >= 30 },
  { key: 'birthday', name: '生日框', tier: 'r', desc: '生日前后 3 天能用', test: () => false },
  { key: 'star', name: '星星框', tier: 'e', desc: '冒险拿满 150 颗星', test: (s) => s.advStars >= 150 },
  { key: 'hunter', name: '猎人框', tier: 'e', desc: '打倒 8 个 Boss', test: (s) => s.bossesDefeated >= 8 },
  { key: 'chess', name: '棋王框', tier: 'e', desc: '棋馆升到大树段位', test: (s) => s.chessRank >= 5 },
  { key: 'tower', name: '高塔框', tier: 'e', desc: '爬塔到 30 层', test: (s) => s.towerBest >= 30 },
];
