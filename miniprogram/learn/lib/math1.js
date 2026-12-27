// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数学一年级（人教版新教材上、下册的单元顺序和知识点）。讲解和题目都是自己写的，不照抄课本原文和例题
// 单元格式和 math4.js 一样：points 知识卡、gens 出题器、bank 固定题（steps 难点讲解可以没有）
import { ri, pick, choice, num, tf, nearNums, others, dots } from './util.js';

// 2026-12-08 一年级看图数数：用现有的种子小图（不用新出图）；ten：凑十的 10 格盒子（上下两排，每排 5 格）
const PIC = [['pea', '豌豆'], ['sunflower', '向日葵种子'], ['star', '星星种子'], ['nut', '坚果']];
const pics = (n, k) => `<span class="lq-pics">${`<img src="/sprites/icons/seed_${k}.webp" alt="" draggable="false">`.repeat(n)}</span>`;
const ten = (a, k) => `<span class="lq-ten">${Array.from({ length: 10 }, (_, i) => `<i>${i < a ? `<img src="/sprites/icons/seed_${k}.webp" alt="" draggable="false">` : ''}</i>`).join('')}</span>`;
const PIC_GENS = {
  count: () => { const [k, nm] = pick(PIC); const n = ri(2, 9); return num(`数一数，有几颗${nm}？${pics(n, k)}`, n, `一颗一颗点着数：${n} 颗`); },
  more: () => { const [k, nm] = pick(PIC); const a = ri(2, 7); let b = ri(2, 7); if (b === a) b = a + 1; return choice(`上面 ${pics(a, k)}<br>下面 ${pics(b, k)}<br>哪边的${nm}多？`, a > b ? '上面多' : '下面多', ['上面多', '下面多', '一样多'], `上面 ${a} 颗，下面 ${b} 颗`); },
  add5: () => { const [k, nm] = pick(PIC); const a = ri(1, 4); const b = ri(1, 5 - a); return num(`左边 ${pics(a, k)} 右边 ${pics(b, k)}<br>合起来一共有几颗${nm}？`, a + b, `${a} + ${b} = ${a + b}`); },
  take: () => { const [k, nm] = pick(PIC); const a = ri(3, 9); const b = ri(1, a - 1); return num(`有 ${pics(a, k)}<br>吃掉了 ${b} 颗${nm}，还剩几颗？`, a - b, `${a} − ${b} = ${a - b}`); },
  ten: () => { const [k] = pick(PIC); const a = ri(1, 9); return num(`盒子有 10 格，已经放了 ${a} 颗。${ten(a, k)}<br>还要放几颗才放满？`, 10 - a, `${a} 和 ${10 - a} 凑成 10`); },
};
const SHAPES3 = ['长方体', '正方体', '圆柱', '球'];
const SHAPE3_HINT = { 长方体: '6 个面都是长方形（也可能有两个相对的面是正方形）', 正方体: '6 个面都是一样大的正方形', 圆柱: '上下两个面是一样大的圆，能滚动', 球: '圆溜溜的，往哪个方向都能滚' };
const THING3 = [['魔方', '正方体'], ['骰子', '正方体'], ['牙膏盒', '长方体'], ['砖块', '长方体'], ['书本', '长方体'], ['易拉罐', '圆柱'], ['茶叶筒', '圆柱'], ['篮球', '球'], ['乒乓球', '球'], ['西瓜', '球']];
const SHAPES2 = [['三角形', 3], ['长方形', 4], ['正方形', 4], ['平行四边形', 4], ['五边形', 5], ['六边形', 6]];

export const MATH1 = [
  // ====================== 一年级上册 ======================
  {
    id: '1a1', book: '上', n: 1, name: '数一数、比一比', icon: 'star',
    points: ['数东西要一个一个点着数，不重复、不漏数。', '比多少：一个对一个地排好，多出来的那边就多。', '比长短、比高矮：一头对齐，再看另一头。'],
    gens: [
      () => { const n = ri(2, 9); return num(`数一数，有几个圆点？${dots(n)}`, n, `一个一个点着数：${n} 个`); },
      PIC_GENS.count, PIC_GENS.more,
      () => { const a = ri(2, 8); let b = ri(2, 8); if (b === a) b = a + 1; return choice(`上面 ${dots(a)}<br>下面 ${dots(b)}<br>哪边多？`, a > b ? '上面多' : '下面多', ['上面多', '下面多', '一样多'], '一个对一个排好，多出来的那边就多'); },
      () => { const a = ri(3, 9); return choice(`一排有 ${a} 个小朋友，小明排在第 1 个，那最后一个是第几个？`, `第 ${a} 个`, [`第 ${a - 1} 个`, `第 ${a + 1} 个`, '第 1 个'], `一共 ${a} 个，最后一个就是第 ${a} 个`); },
    ],
    bank: [tf('两根绳子比长短，只要一头对齐，看另一头谁长出来。', true, '一头对齐才能比')],
  },
  {
    id: '1a2', book: '上', n: 2, name: '5 以内数的认识和加、减法', icon: 'puzzle',
    points: ['1、2、3、4、5 是一个比一个多 1 的数；一个也没有用 0 表示。', '「几」是一共有多少个，「第几」是排在哪一个。', '合在一起用加法（+），从里面去掉用减法（−）。'],
    gens: [
      () => { const a = ri(0, 5); const b = ri(0, 5 - a); return num(`${a} + ${b} = ？`, a + b, `${a} 和 ${b} 合起来是 ${a + b}`); },
      () => { const a = ri(1, 5); const b = ri(0, a); return num(`${a} − ${b} = ？`, a - b, `${a} 去掉 ${b} 还剩 ${a - b}`); },
      () => { const a = ri(1, 5); return choice(`${dots(a)} 有几个？`, a, nearNums(a, 3, 2).filter((x) => x <= 6), `数一数：${a} 个`); },
      () => { const t = ri(2, 5); const a = ri(1, t - 1); return num(`${t} 可以分成 ${a} 和几？`, t - a, `${a} + ${t - a} = ${t}`); },
      PIC_GENS.add5,
    ],
    bank: [num('一个苹果也没有，用数字几表示？', 0, '一个也没有用 0 表示'), tf('任何数加 0，还得原来的数。', true, '加 0 就是没有多出来')],
  },
  {
    id: '1a3', book: '上', n: 3, name: '6～10 的认识和加、减法', icon: 'brick',
    points: ['10 以内的数可以「分」和「合」：比如 10 可以分成 3 和 7。', '看图列式：合起来用加法，去掉用减法。', '连加、连减：从左往右一步一步算。'],
    gens: [
      () => { const a = ri(0, 10); const b = ri(0, 10 - a); return num(`${a} + ${b} = ？`, a + b, `${a} 加 ${b} 得 ${a + b}`); },
      () => { const a = ri(2, 10); const b = ri(0, a); return num(`${a} − ${b} = ？`, a - b, `${a} 减 ${b} 得 ${a - b}`); },
      () => { const t = ri(6, 10); const a = ri(1, t - 1); return num(`${t} 可以分成 ${a} 和几？`, t - a, `${a} 和 ${t - a} 合起来是 ${t}`); },
      PIC_GENS.take, PIC_GENS.ten,
      () => { const a = ri(1, 4); const b = ri(1, 3); const c = ri(1, 10 - a - b); return num(`${a} + ${b} + ${c} = ？`, a + b + c, `先算 ${a} + ${b} = ${a + b}，再加 ${c}`); },
      () => { const a = ri(7, 10); const b = ri(1, 3); const c = ri(1, a - b); return num(`${a} − ${b} − ${c} = ？`, a - b - c, `先算 ${a} − ${b} = ${a - b}，再减 ${c}`); },
      () => { const a = ri(0, 10); let b = ri(0, 10); if (a === b) b = (b + 3) % 11; return choice(`${a} ○ ${b}，○ 里填什么？`, a > b ? '>' : '<', ['>', '<', '='], '开口朝着大的数'); },
    ],
    bank: [],
  },
  {
    id: '1a4', book: '上', n: 4, name: '认识立体图形', icon: 'cards',
    points: ['长方体：6 个面，面是长方形。正方体：6 个面都是一样大的正方形。', '圆柱：上下是一样大的圆，放倒了能滚。', '球：圆溜溜的，往哪个方向都能滚。'],
    gens: [
      () => { const [t, s] = pick(THING3); return choice(`${t}的形状最像哪种图形？`, s, others(SHAPES3, s), `${s}：${SHAPE3_HINT[s]}`); },
      () => { const s = pick(SHAPES3); return choice(`哪种图形：${SHAPE3_HINT[s]}？`, s, others(SHAPES3, s), `这说的是${s}`); },
      // 反过来：给图形找东西（干扰项都是别的形状的东西）
      () => { const s = pick(SHAPES3); const t = pick(THING3.filter((x) => x[1] === s))[0]; return choice(`哪个东西的形状是${s}？`, t, others(THING3.filter((x) => x[1] !== s).map((x) => x[0]), t), `${t}是${s}`); },
      () => { const [s, say, ok] = pick([['球', '球放在桌上，轻轻一推就能滚。', true], ['圆柱', '圆柱放倒了，轻轻一推就能滚。', true], ['正方体', '正方体放在桌上，轻轻一推就能滚。', false], ['长方体', '长方体放在桌上，轻轻一推就能滚。', false]]); return tf(say, ok, ok ? `${s}有弯弯的面，能滚` : `${s}的面都是平平的，不能滚`); },
    ],
    bank: [tf('正方体的 6 个面都一样大。', true, '正方体每个面都是一样大的正方形'), choice('哪种图形放在斜坡上，往哪个方向都能滚？', '球', ['圆柱', '正方体', '长方体'], '球圆溜溜的')],
  },
  {
    id: '1a5', book: '上', n: 5, name: '11～20 的认识', icon: 'scroll',
    points: ['10 个一是 1 个十。', '十几就是 1 个十和几个一，比如 15 是 1 个十和 5 个一。', '十几加几、十几减几：先算个位，十位的 1 不动。'],
    gens: [
      () => { const g = ri(1, 9); return num(`1 个十和 ${g} 个一合起来是多少？`, 10 + g, `1 个十是 10，再加 ${g} 个一是 ${10 + g}`); },
      () => { const n = ri(11, 20); return num(`${n} 的个位上是几？`, n % 10, `${n} 是 ${Math.floor(n / 10)} 个十和 ${n % 10} 个一，个位是 ${n % 10}`); },
      () => { const a = ri(11, 17); const b = ri(1, 19 - a); return num(`${a} + ${b} = ？`, a + b, `个位 ${a % 10} + ${b} = ${a % 10 + b}，十位的 1 不动`); },
      () => { const a = ri(12, 19); const b = ri(1, a % 10); return num(`${a} − ${b} = ？`, a - b, `个位 ${a % 10} − ${b} = ${a % 10 - b}，十位的 1 不动`); },
      () => { const n = ri(11, 19); return choice(`和 ${n} 相邻的两个数是？`, `${n - 1} 和 ${n + 1}`, [`${n - 2} 和 ${n + 2}`, `${n} 和 ${n + 1}`, `${n - 1} 和 ${n}`], '前一个少 1，后一个多 1'); },
    ],
    bank: [num('最大的两位数是 99，最小的两位数是多少？', 10, '10 是最小的两位数')],
  },
  {
    id: '1a6', book: '上', n: 6, name: '20 以内的进位加法', icon: 'target',
    points: ['凑十法：9 + 5，把 5 分成 1 和 4，9 + 1 凑成 10，10 + 4 = 14。', '看大数、分小数、凑成十、再加剩下的。', '交换两个加数的位置，和不变。'],
    steps: { title: '用凑十法算 8 + 6', items: ['8 要凑成 10，还差 2。', '把 6 分成 2 和 4。', '8 + 2 = 10。', '10 + 4 = 14，所以 8 + 6 = 14。'] },
    gens: [
      () => { const a = ri(2, 9); const b = ri(11 - a, 9); return num(`${a} + ${b} = ？`, a + b, `${Math.max(a, b)} 先凑成 10，再加剩下的 ${a + b - 10}：得 ${a + b}`); },
      () => { const a = ri(6, 9); const need = 10 - a; return num(`${a} 凑成 10，还差几？`, need, `${a} + ${need} = 10`); },
      () => { const a = ri(3, 9); let b = ri(11 - a, 9); if (b === a) b = a === 9 ? 8 : a + 1; return choice(`${a} + ${b} 和哪个算式的得数一样？`, `${b} + ${a}`, [`${a} + ${b - 1}`, `${a + 1} + ${b + 1}`, `${b} − ${a}`], '交换加数的位置，和不变'); },
      // 凑十法的中间一步：把小数分开
      () => { const a = ri(6, 9); const b = ri(11 - a, 9); return num(`算 ${a} + ${b}：${a} 要凑成 10，把 ${b} 分成 ${10 - a} 和几？`, b - (10 - a), `${10 - a} + ${b - (10 - a)} = ${b}，所以 ${a} + ${b} = 10 + ${b - (10 - a)} = ${a + b}`); },
      () => { const a = ri(5, 9); const b = ri(11 - a, 9); return num(`树上有 ${a} 只小鸟，又飞来 ${b} 只，现在一共有几只？`, a + b, `合起来用加法：${a} + ${b} = ${a + b}`); },
    ],
    bank: [],
  },
  // ====================== 一年级下册 ======================
  {
    id: '1b1', book: '下', n: 1, name: '认识平面图形', icon: 'cards',
    points: ['长方形对边一样长，正方形 4 条边都一样长。', '三角形有 3 条边、3 个角。', '用两个一样的三角形能拼成正方形、长方形或平行四边形。'],
    gens: [
      () => { const [s, n] = pick(SHAPES2); return num(`${s}有几条边？`, n, `${s}有 ${n} 条边`); },
      () => { const s = pick(['长方体', '正方体', '圆柱']); const face = { 长方体: '长方形', 正方体: '正方形', 圆柱: '圆' }[s]; return choice(`用${s}的一个面在纸上描一圈，可能描出什么图形？`, face, others(s === '长方体' ? ['圆', '三角形'] : ['长方形', '正方形', '圆', '三角形'], face), `${s}的面是${face}`); }, // 长方体也可能有正方形的面，所以长方体不拿正方形当干扰项
      () => { const [s, n] = pick(SHAPES2); return num(`${s}有几个角？`, n, `${s}有 ${n} 条边、${n} 个角`); },
      () => { const [d, a] = pick([['有 3 条边、3 个角', '三角形'], ['有 4 条边，4 条边都一样长，4 个角都是直角', '正方形'], ['没有角，圆圆的', '圆'], ['有 4 条边、4 个直角，两条长边、两条短边', '长方形']]); return choice(`哪种图形${d}？`, a, others(['三角形', '正方形', '圆', '长方形'], a), `说的是${a}`); },
    ],
    bank: [tf('正方形的 4 条边都一样长。', true, '这是正方形的特点'), choice('一张长方形纸，沿对角线剪开，得到两个什么图形？', '三角形', ['正方形', '长方形', '圆'], '对角线把长方形分成两个三角形')],
  },
  {
    id: '1b2', book: '下', n: 2, name: '20 以内的退位减法', icon: 'puzzle',
    points: ['破十法：13 − 9，先 10 − 9 = 1，再 1 + 3 = 4。', '想加算减：9 + 4 = 13，所以 13 − 9 = 4。', '十几减 9：得数比个位多 1；十几减 8：得数比个位多 2。'],
    steps: { title: '用破十法算 15 − 8', items: ['15 分成 10 和 5。', '个位 5 不够减 8，用 10 去减：10 − 8 = 2。', '2 再加上剩下的 5：2 + 5 = 7。', '所以 15 − 8 = 7。'] },
    gens: [
      () => { const b = ri(2, 9); const a = ri(11, 10 + b - 1); return num(`${a} − ${b} = ？`, a - b, `破十法：10 − ${b} = ${10 - b}，再加 ${a - 10}，得 ${a - b}`); },
      () => { const a = ri(11, 18); const b = ri(a - 9, 9); return choice(`想一想：${b} + ？ = ${a}，所以 ${a} − ${b} = ？`, a - b, nearNums(a - b, 3, 2), `${b} + ${a - b} = ${a}`); },
      () => { const total = ri(11, 18); const eat = ri(total % 10 + 1, 9); return num(`有 ${total} 个苹果，吃了 ${eat} 个，还剩几个？`, total - eat, `求还剩几个用减法：${total} − ${eat} = ${total - eat}`); }, // 个位不够减，真的要退位
      () => { const a = ri(11, 18); const b = ri(a % 10 + 1, 9); return num(`小红有 ${a} 朵花，小明有 ${b} 朵，小红比小明多几朵？`, a - b, `求多几用减法：${a} − ${b} = ${a - b}`); },
    ],
    bank: [],
  },
  {
    id: '1b3', book: '下', n: 3, name: '100 以内数的认识', icon: 'brick',
    points: ['10 个十是 1 个百（100）。', '两位数：左边是十位，右边是个位。比如 47 是 4 个十和 7 个一。', '比大小：先比十位，十位一样再比个位。'],
    gens: [
      () => { const t = ri(1, 9); const g = ri(0, 9); return num(`${t} 个十和 ${g} 个一组成的数是多少？`, t * 10 + g, `${t} 个十是 ${t * 10}，再加 ${g}`); },
      () => { const n = ri(21, 99); return num(`${n} 的十位上是几？`, Math.floor(n / 10), `${n}：十位 ${Math.floor(n / 10)}，个位 ${n % 10}`); },
      () => { const a = ri(20, 99); let b = ri(20, 99); if (a === b) b++; return choice(`${a} ○ ${b}，○ 里填什么？`, a > b ? '>' : '<', ['>', '<', '='], '先比十位，十位一样再比个位'); },
      () => { const n = ri(20, 98); return num(`${n} 后面一个数是多少？`, n + 1, `比 ${n} 多 1`); },
      () => { const t = ri(2, 9) * 10; return num(`${t} 里面有几个十？`, t / 10, `${t} = ${t / 10} 个十`); },
    ],
    bank: [num('最大的两位数是多少？', 99, '十位、个位都是 9'), num('100 里面有几个十？', 10, '10 个十是 100')],
  },
  {
    id: '1b4', book: '下', n: 4, name: '100 以内的口算加、减法', icon: 'target',
    points: ['整十数加减：几个十加减几个十，比如 30 + 50 = 80。', '两位数加一位数：个位相加满十，向十位进 1。', '两位数减一位数：个位不够减，从十位借 1 当 10。'],
    gens: [
      () => { const a = ri(1, 8) * 10; const b = ri(1, 9 - a / 10) * 10; return num(`${a} + ${b} = ？`, a + b, `${a / 10} 个十加 ${b / 10} 个十是 ${(a + b) / 10} 个十`); },
      () => { const a = ri(3, 9) * 10; const b = ri(1, a / 10 - 1) * 10; return num(`${a} − ${b} = ？`, a - b, `${a / 10} 个十减 ${b / 10} 个十`); },
      () => { const a = ri(21, 89); const b = ri(2, 9); return num(`${a} + ${b} = ？`, a + b, (a % 10) + b >= 10 ? `个位 ${a % 10} + ${b} 满十，向十位进 1` : '个位加个位，十位不变'); },
      () => { const a = ri(21, 99); const b = ri(2, 9); return num(`${a} − ${b} = ？`, a - b, (a % 10) < b ? '个位不够减，从十位借 1' : '个位减个位，十位不变'); },
      () => { const a = ri(21, 69); const b = ri(1, 9 - Math.floor(a / 10)) * 10; return pick([num(`${a} + ${b} = ？`, a + b, `十位上 ${Math.floor(a / 10)} 个十加 ${b / 10} 个十，个位不变`), num(`${a + b} − ${b} = ？`, a, `十位上减 ${b / 10} 个十，个位不变`)]); }, // 两位数加减整十数
    ],
    bank: [],
  },
  {
    id: '1b5', book: '下', n: 5, name: '认识人民币', icon: 'coins',
    points: ['人民币单位：元、角、分。', '1 元 = 10 角，1 角 = 10 分。', '买东西算钱：单位一样才能直接加减。'],
    gens: [
      () => { const y = ri(2, 9); return num(`${y} 元 = 几角？`, y * 10, `1 元 = 10 角，${y} 元 = ${y * 10} 角`); },
      () => { const j = ri(2, 9) * 10; return num(`${j} 角 = 几元？`, j / 10, `10 角 = 1 元`); },
      () => { const a = ri(2, 9); const b = ri(1, 9); return num(`一支笔 ${a} 元，一个本子 ${b} 元，一共多少元？`, a + b, `${a} + ${b} = ${a + b} 元`); },
      () => { const p = ri(3, 18); return num(`一个玩具 ${p} 元，付了 20 元，找回多少元？`, 20 - p, `20 − ${p} = ${20 - p}`); },
      () => { const y = ri(1, 5); const j = ri(1, 9); return num(`${y} 元 ${j} 角 = 几角？`, y * 10 + j, `${y} 元是 ${y * 10} 角，再加 ${j} 角`); },
    ],
    bank: [choice('1 元可以换几张 1 角？', '10 张', ['5 张', '100 张', '2 张'], '1 元 = 10 角')],
  },
  {
    id: '1b6', book: '下', n: 6, name: '100 以内的加、减法（笔算）', icon: 'pencil',
    points: ['笔算加法：相同数位对齐，从个位加起，个位满十向十位进 1。', '笔算减法：相同数位对齐，从个位减起，个位不够减从十位退 1。', '算完可以用加法验算减法。'],
    gens: [
      () => { const a = ri(12, 68); const b = ri(11, 99 - a); return num(`${a} + ${b} = ？`, a + b, (a % 10) + (b % 10) >= 10 ? '个位满十，向十位进 1' : '个位加个位，十位加十位'); },
      () => { const a = ri(31, 98); const b = ri(11, a - 10); return num(`${a} − ${b} = ？`, a - b, (a % 10) < (b % 10) ? '个位不够减，从十位退 1' : '个位减个位，十位减十位'); },
      () => { const a = ri(20, 50); const b = ri(10, 40); return num(`二年级有 ${a} 人，一年级比二年级多 ${b} 人，一年级有几人？`, a + b, `多 ${b} 人用加法：${a} + ${b} = ${a + b}`); },
      () => { const a = ri(40, 95); const b = ri(12, a - 10); return num(`图书角有 ${a} 本书，借走了 ${b} 本，还剩几本？`, a - b, `求还剩几本用减法：${a} − ${b} = ${a - b}`); },
    ],
    bank: [],
  },
  {
    id: '1b7', book: '下', n: 7, name: '找规律', icon: 'chart',
    points: ['看一排数或图形是怎么重复、怎么变化的。', '数的规律：每次多几、少几，或者几个数一组重复。'],
    gens: [
      () => { const s = ri(1, 10); const d = ri(2, 5); const seq = [0, 1, 2, 3].map((i) => s + i * d); return num(`${seq.join('、')}、？`, s + 4 * d, `每次多 ${d}`); },
      () => { const s = ri(30, 60); const d = ri(2, 5); const seq = [0, 1, 2, 3].map((i) => s - i * d); return num(`${seq.join('、')}、？`, s - 4 * d, `每次少 ${d}`); },
      // 图形 / 颜色一组一组重复：干扰项用同一类的词
      () => { const [g, more] = pick([[['红', '黄'], ['绿']], [['红', '黄', '蓝'], ['绿']], [['红', '红', '黄'], ['蓝']], [['圆', '方', '方'], ['三角']], [['圆', '三角'], ['方']], [['大', '小', '小'], ['中']]]); const len = g.length * 2 + ri(0, g.length - 1); const seq = Array.from({ length: len }, (_, i) => g[i % g.length]); const a = g[len % g.length]; return choice(`${seq.join('、')}、？`, a, others([...new Set(g), ...more], a), `每 ${g.length} 个一组重复：${g.join('、')}`); },
    ],
    bank: [],
  },
];
