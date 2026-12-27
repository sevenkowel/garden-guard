// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 语文：每册两个单元「古诗」「词语」（一年级上册多一个「拼音」）。数据在 chinese-data.js（scripts/gen_chinese.py 生成）
import { PY_SAY } from './zhsay.js';
import { CHN } from './chinese-data.js';
import { pick, choice, others, shuffle } from './util.js';
import { CHINESE2 } from './chinese2.js';
import { nearChars } from './zh-near.js';

const BOOK = { a: '上', b: '下' };
const strip = (s) => s.replace(/[，。？！；、]/g, '');

// ---------- 古诗 ----------
function poemGens(poems, pool) {
  const allLines = pool.flatMap((p) => p.l.map(strip));
  // 干扰项：优先挑字数一样的句子，不够就随便挑
  const sameLen = (a) => { const c = allLines.filter((x) => x.length === a.length && x !== a); return c.length >= 3 ? c : allLines; };
  // 12-26 重出：先从同一首诗里挑别的句子（要真记得顺序才选得对），不够再从别的诗里补
  const wrongLine = (p, a, cur) => { const own = shuffle(p.l.map(strip).filter((x) => x !== a && x !== cur && x.length === a.length)).slice(0, 2); return [...own, ...others(sameLen(a).filter((x) => x !== cur && !own.includes(x)), a, 3 - own.length)]; };
  const authors = [...new Set(pool.map((p) => p.a).concat(['李白', '杜甫', '白居易', '苏轼', '王维', '孟浩然']))];
  return [
    // 下一句是什么
    () => { const p = pick(poems.filter((x) => x.l.length > 1)); const i = Math.floor(Math.random() * (p.l.length - 1)); const a = strip(p.l[i + 1]); return choice(`《${p.t}》「${strip(p.l[i])}」，下一句是？`, a, wrongLine(p, a, strip(p.l[i])), `${p.l[i]}${p.l[i + 1]}`); },
    // 上一句是什么
    () => { const p = pick(poems.filter((x) => x.l.length > 1)); const i = 1 + Math.floor(Math.random() * (p.l.length - 1)); const a = strip(p.l[i - 1]); return choice(`《${p.t}》「${strip(p.l[i])}」，上一句是？`, a, wrongLine(p, a, strip(p.l[i])), `${p.l[i - 1]}${p.l[i]}`); },
    // 作者
    () => { const p = pick(poems); return choice(`《${p.t}》的作者是？`, p.a, others(authors, p.a), `《${p.t}》是${p.d}代${p.a}写的`.replace('汉代汉乐府', '汉乐府').replace('北朝代北朝民歌', '北朝民歌')); },
    // 填字：一句里挖掉一个字
    () => {
      const p = pick(poems); const line = strip(pick(p.l));
      // 12-26：挖容易写混的字，错选项是长得像、读音近的（zh-near.js）
      const nz = shuffle([...line].map((_, k) => k)).map((k) => [k, nearChars(line[k], (x) => allLines.includes(line.slice(0, k) + x + line.slice(k + 1)))]).find((x) => x[1]);
      if (nz) { const [k, l] = nz; return { ...choice(`《${p.t}》：${line.slice(0, k)}（ ）${line.slice(k + 1)}`, line[k], shuffle(l).slice(0, 3), `原句是「${line}」`), hint: '几个字长得像，看清偏旁：和这句诗说的东西对得上吗？' }; }
      const i = Math.floor(Math.random() * line.length); const c = line[i];
      // 换上去正好是另一句诗的字不当干扰项（《江南》「鱼戏莲叶东 / 西 / 南 / 北」）
      const chars = [...new Set(allLines.join('').split(''))].filter((x) => x !== c && !allLines.includes(line.slice(0, i) + x + line.slice(i + 1)));
      return choice(`《${p.t}》：${line.slice(0, i)}（ ）${line.slice(i + 1)}`, c, shuffle(chars).slice(0, 3), `原句是「${line}」`);
    },
  ];
}

// ---------- 词语 ----------
// 把一个词写错一个字（长得像的）；换成的是另一个真词就不要
const miswrite = (w, all) => shuffle([...w].flatMap((c, i) => (nearChars(c) || []).map((x) => w.slice(0, i) + x + w.slice(i + 1)))).filter((x) => !all.includes(x));
// 拼音错一个声调
const TN = ['āáǎà', 'ōóǒò', 'ēéěè', 'īíǐì', 'ūúǔù', 'ǖǘǚǜ'];
const mistone = (py) => shuffle([...py].flatMap((c, i) => { const t = TN.find((x) => x.includes(c)); return t ? [...t].filter((x) => x !== c).map((x) => py.slice(0, i) + x + py.slice(i + 1)) : []; }));
function wordGens(words, pool) {
  const all = pool.map((x) => x[0]);
  return [
    // 看拼音选词语
    () => { const [w, py] = pick(words); return choice(`读拼音，选词语：<b class="lq-py">${py}</b>`, w, (() => { const l = miswrite(w, all).slice(0, 3); return l.length === 3 ? l : others(all.filter((x) => x.length === w.length), w); })(), `${py}：${w}`); },
    // 词语选拼音
    () => { const [w, py] = pick(words); return choice(`「${w}」的拼音是？`, py, (() => { const l = mistone(py).slice(0, 3); return l.length === 3 ? l : others(pool.map((x) => x[1]), py); })(), `${w}：${py}`); },
    // 选字填空
    () => {
      const [w, py] = pick(words);
      const nz = shuffle([...w].map((_, k) => k)).map((k) => [k, nearChars(w[k], (x) => all.includes(w.slice(0, k) + x + w.slice(k + 1)))]).find((x) => x[1]);
      if (nz) { const [k, l] = nz; return { ...choice(`选字填空：${w.slice(0, k)}（ ）${w.slice(k + 1)} <small class="lq-py">${py}</small>`, w[k], shuffle(l).slice(0, 3), `${w}（${py}）`), hint: '几个字长得像，看清偏旁再选' }; }
      const i = Math.floor(Math.random() * w.length); const c = w[i];
      const chars = [...new Set(pool.map((x) => x[0]).join('').split(''))].filter((x) => x !== c);
      return choice(`选字填空：${w.slice(0, i)}（ ）${w.slice(i + 1)} <small class="lq-py">${py}</small>`, c, shuffle(chars).slice(0, 3), `${w}（${py}）`);
    },
  ];
}

// ---------- 一年级上册：拼音 ----------
// 听一听按钮：读一个同音的字（learn/zhsay.js），study.js 的做题弹框里 data-zsay 用中文读音放
const pySay = (p) => `<button class="lq-say" data-zsay="${PY_SAY[p]}"><i></i>听一听</button>`;
const SM = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ');
const YM = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ');
const TONE = { a: 'āáǎà', o: 'ōóǒò', e: 'ēéěè', i: 'īíǐì', u: 'ūúǔù' };
const PINYIN = {
  id: 'c1a0', book: '上', n: 0, name: '拼音', icon: 'pencil',
  points: ['声母有 23 个：b p m f d t n l g k h j q x zh ch sh r z c s y w。', '单韵母 a o e i u ü，四个声调：一声平、二声扬、三声拐弯、四声降。', '拼读：前音轻短后音重，两音相连猛一碰，比如 b—a→ba。'],
  gens: [
    () => { const s = pick(SM); return choice(`哪个是声母？`, s, others(YM, s), `${s} 是声母`); },
    () => { const y = pick(YM); return choice(`哪个是韵母？`, y, others(SM, y), `${y} 是韵母`); },
    () => { const v = pick(Object.keys(TONE)); const t = Math.floor(Math.random() * 4); return choice(`「${TONE[v][t]}」是第几声？`, `第${'一二三四'[t]}声`, ['第一声', '第二声', '第三声', '第四声'].filter((x) => x !== `第${'一二三四'[t]}声`), '一声平、二声扬、三声拐弯、四声降'); },
    () => { const [s, y] = pick([['b', 'a'], ['m', 'a'], ['p', 'o'], ['d', 'u'], ['l', 'i'], ['h', 'e'], ['g', 'u'], ['t', 'a'], ['n', 'i'], ['f', 'o']]); return choice(`${s} 和 ${y} 拼在一起读作？${pySay(s + y)}`, s + y, others(['ba', 'ma', 'po', 'du', 'li', 'he', 'gu', 'ta', 'ni', 'fo'], s + y), `${s}—${y}→${s}${y}`); },
    // 2026-12-08 听音选拼音：一年级不认字也能做
    () => { const s = pick(SM); return choice(`听一听，是哪个声母？${pySay(s)}`, s, others(SM, s), `${s} 读作「${PY_SAY[s]}」`); },
    () => { const y = pick(YM); return choice(`听一听，是哪个韵母？${pySay(y)}`, y, others(YM, y), `${y} 读作「${PY_SAY[y]}」`); },
    () => { const x = pick(['ba', 'ma', 'po', 'du', 'li', 'he', 'gu', 'ta', 'ni', 'fo']); return choice(`听一听，是哪个音节？${pySay(x)}`, x, others(['ba', 'ma', 'po', 'du', 'li', 'he', 'gu', 'ta', 'ni', 'fo'], x), `读作「${PY_SAY[x]}」`); },
  ],
  bank: [],
};

const BASE = Object.entries(CHN).flatMap(([k, v]) => {
  const g = k[0]; const b = k[1];
  const gradePoems = Object.entries(CHN).filter(([kk]) => kk[0] <= g).flatMap(([, x]) => x.poems);
  const gradeWords = Object.entries(CHN).filter(([kk]) => kk[0] === g).flatMap(([, x]) => x.words);
  const units = [
    { id: `c${g}${b}1`, book: BOOK[b], n: 1, name: '古诗', icon: 'scroll', poems: v.poems,
      points: v.poems.map((p) => `《${p.t}》${p.d === '汉' || p.d === '北朝' ? p.a : `${p.d}·${p.a}`}`), gens: poemGens(v.poems, gradePoems), bank: [] },
    { id: `c${g}${b}2`, book: BOOK[b], n: 2, name: '词语', icon: 'book', words: v.words,
      points: [`这一册 ${v.words.length} 个常用词：看拼音认词、选字填空。`], gens: wordGens(v.words, gradeWords), bank: [] },
  ];
  return k === '1a' ? [PINYIN, ...units] : units;
});
// 加上生字和专项（chinese2.js）
// 2026-12-08：显示的单元号按每册重新连着排（专项单元的 id 里号码有空档，比如 7 之后是 9）；id 不变，记录都按 id 存
const renumber = (list) => {
  const by = {};
  for (const u of list) (by[u.id.slice(0, 3)] ||= []).push(u);
  return list.map((u) => { const l = by[u.id.slice(0, 3)].slice().sort((a, b) => a.n - b.n).filter((x) => x.n > 0); return u.n > 0 ? { ...u, n: l.indexOf(u) + 1 } : u; });
};
export const CHINESE = renumber([...BASE, ...CHINESE2]);
