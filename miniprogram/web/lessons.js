// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../dom/globals.js';
// 小节课总表（2026-12-26 课堂重做的样板）：一个单元拆成几小节，一节约 4 分钟；课本身在 cls/ 里（小程序是单独的分包），点开才加载
//   加一节：这里加一行，写 cls/<文件>.js（导出 STEPS），shell.js 的 LOAD 登记，sw.js 的 CORE 加文件
//   unit 是挂在哪个单元下面；好奇屋的没有单元（unit: 'curio'）。got 是「今天会了什么」，ask 是带回家考爸爸妈妈的
export const LESSONS = [
  { id: 'field', unit: '4a4', subj: 'math', grade: 4, name: '切菜地', sub: '145 × 23 怎么算', mins: 4, art: 'study/cover/m_mul',
    got: [['大数切成整十和零头', '23 = 20 + 3'], ['20 行 = 2 行 × 10', '后面添一个 0']], ask: '学校有 32 排座位，每排 105 个。切一刀怎么算？' },
  { id: 'window', unit: 'e4a1', subj: 'eng', grade: 4, name: '一起擦窗户', sub: "Let's clean the window.", mins: 4, art: 'cls/room',
    got: [["Let's …", '我们一起……吧'], ['clean', '擦干净']], ask: '「我们来擦课桌吧」用英语怎么说？' },
  { id: 'river', unit: 'c4a1', subj: 'chn', grade: 4, name: '暮江吟', sub: '江水为什么一半绿一半红', mins: 4, art: 'cls/poem_1',
    got: [['瑟瑟', '这里是碧绿的颜色'], ['可怜', '在这首诗里是「可爱」']], ask: '「露似真珠月似弓」这一句，诗人看到了哪两样东西？像什么？' },
  { id: 'angle', unit: '4a3', subj: 'math', grade: 4, name: '量一个角', sub: '量角器其实不神秘', mins: 4, art: 'study/cover/m_angle',
    got: [['比角看张开多大', '不看边有多长'], ['红点对尖，0 对边', '从 0 那头数过去']], ask: '家里的剪刀张开，大概是多少度？' },
];
// 每课只聚焦一个难点。详细教案、练习和课后变式按需从 cls 分包读取。
const fourth = [
  ['4a1', '谁藏在万位', '四位一组读大数'],
  ['4a2', '花田有多大', '公顷和平方米'],
  ['4a5', '谁是梯形', '数平行的对边'],
  ['4a6', '种子分装', '用余数检查商'],
  ['4a7', '花园统计员', '看懂一格代表几份'],
  ['4a8', '早餐小厨房', '找出能同时做的事'],
  ['4b1', '运算排队', '先看括号再算乘除'],
  ['4b2', '看积木', '从正面找最高的一叠'],
  ['4b3', '少一盒花种', '乘法分配律'],
  ['4b4', '零能去掉吗', '小数末尾的零'],
  ['4b5', '围个三角形', '比较三根小棒'],
  ['4b6', '花店找零', '小数点对齐'],
  ['4b7', '小花搬家', '看同一个点数格子'],
  ['4b8', '果篮分一分', '移多补少算平均数'],
  ['4b9', '鸡兔数腿', '从全是鸡开始想'],
  ['e4a2', '书包里有什么', '用 a 和 an 介绍文具', 'school'],
  ['e4a3', '我的好朋友', '用 and 连接两个特点', 'body'],
  ['e4a4', '她在哪里', '问一问房间的位置', 'home'],
  ['e4a5', '晚餐点菜', '说说自己想吃什么', 'food'],
  ['e4a6', '家人的职业', '介绍家人的工作', 'family'],
  ['e4b1', '校园问路', '说出在哪一层', 'place'],
  ['e4b2', '一天的时间表', '提醒伙伴该做什么', 'time'],
  ['e4b3', '小小天气预报员', '描述今天的天气', 'weather'],
  ['e4b4', '农场探访', '分清这些和那些', 'animal'],
  ['e4b5', '谁的外套', '认领自己的东西', 'clothes'],
  ['e4b6', '买一条裙子', '用英语问价格', 'clothes'],
  ['c4a2', '潮水来了', '读懂变化的快慢', 'word'],
  ['c4a3', '河边的堤', '用偏旁分清堤和提', 'char'],
  ['c4a4', '淘米还是掏米', '动作藏在偏旁里', 'char'],
  ['c4a5', '暑假来啦', '暑和署怎么分', 'char'],
  ['c4a6', '寻找线索', '搜和瘦怎么分', 'char'],
  ['c4a7', '珍惜与爱惜', '换一个词读读看', 'pair'],
  ['c4a9', '铁杵成针', '从故事猜成语', 'idiom'],
  ['c4b1', '黄蝶去哪了', '从诗里找出颜色线索', 'poem'],
  ['c4b2', '静静的乡村', '用细节写出静谧', 'word'],
  ['c4b3', '屋檐下的客人', '檐和瞻的区别', 'char'],
  ['c4b4', '带头出发', '辨别率的读音', 'char'],
  ['c4b5', '避开水坑', '避和壁怎么分', 'char'],
  ['c4b6', '健康小卫士', '健和建怎么分', 'char'],
  ['c4b7', '盛饭的盛', '同一个字两种读音', 'poly'],
  ['c4b9', '主动请缨', '什么时候用毛遂自荐', 'idiom'],
];
for (const [unit, name, sub, cover] of fourth) {
  const subj = unit.startsWith('e') ? 'eng' : unit.startsWith('c') ? 'chn' : 'math';
  const art = cover ? `study/cover/${unit[0]}_${cover}` : `study/unit_${unit.slice(0, 2)}_${unit.slice(2)}`;
  LESSONS.push({ id: unit, unit, subj, grade: 4, name, sub, mins: 4, art });
}
export const CURIO = [
  { id: 'melon', unit: 'curio', subj: 'curio', name: '西瓜会沉吗', sub: '这么重，放进水里会怎样', mins: 3, art: 'cls/curio',
    got: [['沉不沉，不看有多重', '要和一样大的水比'], ['橙子皮里有很多小气泡', '剥了皮，橙子就沉下去']], ask: '和爸爸妈妈找一个盆，装上水，放一个带皮的橙子。剥了皮再放一次，看看怎么样？' },
];
for (const [id, name, sub, art] of [
  ['fence', '围栏一样长，菜地一样大吗', '摆一摆十二段围栏', 'm_length'],
  ['mirror', '折过两次有几个洞', '猜猜展开后的纸', 'm_shape'],
  ['teams', '总有一个落单吗', '两两配对看奇偶', 'm_count'],
]) CURIO.push({ id, name, sub, art: 'study/cover/' + art, unit: 'curio', subj: 'curio', mins: 3 });
export const lessonById = (id) => [...LESSONS, ...CURIO].find((x) => x.id === id);
export const lessonsOf = (unit) => LESSONS.filter((x) => x.unit === unit);
