// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 写教案用的小工具（2026-12-28）：一个年级一个文件（g1.js、g2.js、g3.js、g5.js），好奇屋是 curio.js；四年级的老教案在 courses.js
//   T(教案本, 单元号, { q 开头的问题, a 对的猜法, b 另一个猜法, pic 图, c 两条线索, r 一句话道理, m 伙伴的错法, f 该怎么教, n 教错的说法, do 动手板, p 三道换题, ask 回家考爸妈 })
//   E(…) 英语：多 au 录音原句（要有录好的整句）、fr 换词的句子、w 三个词 [词, 整句的中文]
//   一、二年级：一句不超过 14 个字，test-courses.mjs 会查
export const num = (q, a, why, pic) => ({ type: 'num', q, a, why, ...(pic ? { pic } : {}) });
export const pick = (q, a, b, c, why, pic) => ({ type: 'choice', q, a, opts: [a, b, c], why, ...(pic ? { pic } : {}) });
export function T(book, id, o) {
  book[id] = { opener: [o.q, o.a, o.b], pic: o.pic, look: o.look, clues: o.c, rule: o.r, mistake: o.m, correction: o.f, distractor: o.n, do: o.do, practice: o.p, ask: o.ask };
}
export function E(book, id, o) {
  const practice = o.p || o.w.map(([word, zh]) => {
    const [b, c] = o.w.filter((x) => x[0] !== word); const q = pick(`${zh}。选词补全：${o.fr}`, word, b[0], c[0], o.fr.replace('___', word));
    return { ...q, voice: word, mean: { [b[0]]: `${b[0]} 说的是「${b[1]}」。`, [c[0]]: `${c[0]} 说的是「${c[1]}」。` } };
  });
  T(book, id, { q: '听一听，这句话是什么意思？', ...o, p: practice }); book[id].audio = o.au;
}
export function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
