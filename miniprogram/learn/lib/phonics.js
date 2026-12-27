// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 英语补充（2026-12-03）：一、二年级的字母和自然拼读（每册加在 Unit 6 后面，第 7、8 单元）
// 例词尽量用课本里学过的词；读音文件和别的英语一样在 /sprites/voice/en/（scripts/gen-voice.mjs 生成）
import { pick, choice, others, shuffle, sayBtn, order, match, pickPairs } from './util.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
// 每个字母一个开头的词（没有合适的就不出「第一个字母」这种题）
const FIRST = { A: 'apple', B: 'book', C: 'cat', D: 'dog', E: 'egg', F: 'fish', G: 'girl', H: 'hat', I: 'ice', J: 'juice', K: 'kite', L: 'lamp', M: 'milk', N: 'nose', O: 'orange', P: 'pig', R: 'rice', S: 'sun', T: 'tea', W: 'water', Y: 'yellow', Z: 'zoo' };
const LOOKALIKE = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pbd', m: 'nwu', n: 'mhu', u: 'nvw', i: 'ljt', l: 'itj', a: 'eoc', e: 'aoc', g: 'qyj', h: 'nbk', f: 'tlj', t: 'fli', v: 'wuy', w: 'vmu' };
function letterUnit(id, book, n, from, to) {
  const ls = ABC.slice(from, to);
  const lowerWrong = (L) => { const l = L.toLowerCase(); return [...new Set([...(LOOKALIKE[l] || '').split(''), ...shuffle(ABC).map((x) => x.toLowerCase())])].filter((x) => x && x !== l).slice(0, 3); };
  const gens = [
    () => { const L = pick(ls); return choice(`大写 <b class="lq-py">${L}</b> 的小写是？`, L.toLowerCase(), lowerWrong(L), `${L} ${L.toLowerCase()}`); },
    () => { const L = pick(ls); return choice(`小写 <b class="lq-py">${L.toLowerCase()}</b> 的大写是？`, L, others(ABC, L), `${L} ${L.toLowerCase()}`); },
    () => { const i = ABC.indexOf(pick(ls.filter((x) => x !== 'Z'))); return choice(`${ABC[i]} 后面的字母是？`, ABC[i + 1], others(ABC.filter((x) => x !== ABC[i]), ABC[i + 1]), `${ABC.slice(Math.max(0, i - 1), i + 3).join(' ')}`); },
    () => { const L = pick(ls); return choice(`${sayBtn(L)} 听到的是哪个字母？`, L, others(ls, L), `这是字母 ${L}`); },
    () => { const cand = ls.filter((x) => FIRST[x]); const L = pick(cand); return choice(`${FIRST[L]} ${sayBtn(FIRST[L], '')} 的第一个字母是？`, L.toLowerCase(), others(ls.map((x) => x.toLowerCase()), L.toLowerCase()), `${FIRST[L]} 以 ${L.toLowerCase()} 开头`); },
    () => { const i = from + Math.floor(Math.random() * (ls.length - 3)); const four = ABC.slice(i, i + 4); return order('按字母表的顺序排好', four, four.join(' ')); },
    () => match('把大写和小写连起来', pickPairs(ls.map((L) => [L, L.toLowerCase()])), '大写小写是一对'),
  ];
  return { id, book, n, name: `字母 ${ABC[from]}${ABC[from].toLowerCase()}–${ABC[to - 1]}${ABC[to - 1].toLowerCase()}`, zh: '字母', icon: 'pencil',
    words: ls.map((L) => [L, L.toLowerCase()]), sents: [], points: ['26 个字母，每个都有大写和小写。点一下听读音。'], gens, bank: [] };
}

// 自然拼读：每个单元几组发音，每组「字母组合, 说明, 例词」
const W = (s) => s.split('|').map((x) => x.split(':'));
const PH = [
  ['e1b7', '下', 7, '拼读：短元音 a e i', [['a', '短音 a', W('cat:猫|hat:帽子|bag:书包|map:地图|dad:爸爸')], ['e', '短音 e', W('bed:床|red:红色|pen:钢笔|hen:母鸡|leg:腿')], ['i', '短音 i', W('pig:猪|six:六|big:大的|sit:坐|fish:鱼')]]],
  ['e1b8', '下', 8, '拼读：短元音 o u', [['o', '短音 o', W('dog:狗|box:盒子|hot:热的|fox:狐狸|doll:娃娃')], ['u', '短音 u', W('sun:太阳|bus:公共汽车|cup:杯子|run:跑|duck:鸭子')]]],
  ['e2a7', '上', 7, '拼读：魔法 e', [['a_e', 'a 读它的名字', W('cake:蛋糕|name:名字|face:脸|game:游戏')], ['i_e', 'i 读它的名字', W('bike:自行车|kite:风筝|five:五|rice:米饭')], ['o_e', 'o 读它的名字', W('nose:鼻子|home:家|rose:玫瑰|hope:希望')]]],
  ['e2a8', '上', 8, '拼读：sh ch th', [['sh', 'sh 的音（像「嘘」）', W('ship:轮船|fish:鱼|shop:商店|shoes:鞋子|she:她')], ['ch', 'ch 的音（像「吃」）', W('chair:椅子|lunch:午饭|chicken:鸡肉|teacher:老师|peach:桃子')], ['th', 'th 的音（舌头轻咬）', W('three:三|thin:瘦的|mouth:嘴巴|bath:洗澡|thank:谢谢')]]],
  ['e2b7', '下', 7, '拼读：ee ea oo', [['ee', 'ee 读长音', W('bee:蜜蜂|tree:树|see:看见|green:绿色|sleep:睡觉')], ['ea', 'ea 读长音', W('tea:茶|eat:吃|read:读|meat:肉|sea:大海')], ['oo', 'oo 读长音', W('moon:月亮|food:食物|zoo:动物园|cool:凉爽的|school:学校')]]],
  ['e2b8', '下', 8, '拼读：ai ay ar or', [['ai', 'ai 读 a 的名字', W('rain:雨|train:火车|tail:尾巴|wait:等')], ['ay', 'ay 读 a 的名字', W('day:白天|play:玩|say:说|way:路')], ['ar', 'ar 的音（像「啊」拉长）', W('car:小汽车|park:公园|star:星星|arm:手臂|farm:农场')], ['or', 'or 的音（像「哦」拉长）', W('horse:马|fork:叉子|short:矮的|corn:玉米|sport:运动')]]],
];
function phUnit([id, book, n, name, groups]) {
  const all = groups.flatMap((g) => g[2]);
  const en = all.map((x) => x[0]);
  const extraLetter = (w) => pick('abcdefghiklmnoprstuw'.split('').filter((c) => !w.includes(c)));
  // 同一个音的另一个词是答案，别的组的词是干扰项（ee / ea 这种读音一样的两组不互相当干扰项）
  const same = (a, b) => a === b || (/^e[ea]$/.test(a) && /^e[ea]$/.test(b)) || (/^a[iy]$/.test(a) && /^a[iy]$/.test(b));
  const gens = [
    () => { const g = pick(groups); const [w1, w2] = shuffle(g[2]); const bad = groups.filter((x) => !same(x[0], g[0])).flatMap((x) => x[2].map((y) => y[0])); return choice(`哪个词里的 <b class="lq-py">${g[0].replace('_', '-')}</b> 和 ${w1[0]} ${sayBtn(w1[0], '')} 读音一样？`, w2[0], shuffle(bad).slice(0, 3), `${g[2].map((x) => x[0]).join('、')}：${g[1]}`); },
    () => { const [e, z] = pick(all); return choice(`${sayBtn(e)} 听到的是哪个单词？`, e, others(en, e), `${e}：${z}`); },
    () => { const cand = all.filter(([e]) => e.length <= 6); const [e, z] = pick(cand); return order(`${sayBtn(e)} 拼出「${z}」`, e.split(''), `${e}：${z}`, { extra: [extraLetter(e)] }); },
    () => { const [e, z] = pick(all); return choice(`${e} ${sayBtn(e, '')} 是什么意思？`, z, others(all.map((x) => x[1]), z), `${e}：${z}`); },
    () => { const g = pick(groups); const o = pick(groups.filter((x) => !same(x[0], g[0]))); const three = shuffle(g[2]).slice(0, 3).map((x) => x[0]); const odd = pick(o[2])[0]; return choice('哪个词的读音和别的不是一类？', odd, three, `${three.join('、')}：${g[1]}；${odd}：${o[1]}`); },
    () => match('把单词和意思连起来', pickPairs(all), '读一读，记一记'),
  ];
  return { id, book, n, name, zh: '自然拼读', icon: 'sound', words: all, sents: [], groups,
    points: groups.map((g) => `${g[1]}：${g[2].map((x) => x[0]).join('、')}`), gens, bank: [] };
}

export const PHONICS = [letterUnit('e1a7', '上', 7, 0, 13), letterUnit('e1a8', '上', 8, 13, 26), ...PH.map(phUnit)];
// 要读的：26 个字母 + 拼读的例词
export const PHONICS_TEXTS = [...ABC, ...PH.flatMap((u) => u[4].flatMap((g) => g[2].map((x) => x[0])))];
