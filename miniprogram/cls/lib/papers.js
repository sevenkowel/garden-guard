// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 课堂里的「试卷错题」（2.32）：家长传的卷子，除了花园行动「试卷」，在课堂里也能练。一张卷子一张卡；每道错题在两个不同的日子都做对，扣的分就补回来（store.js 的 papersOf）
import * as S from '../../web/store.js';
import { esc, openPage } from '../../web/app.js';
import { runQuiz } from '../../web/study.js';
import { sfx } from '../../web/sound.js';
import { worth } from '../../web/today.js';

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// 出一组：今天还没练的先出，练得少的先出；每道错题轮着来，题用家长看过的同类题和原题，都没有就用课堂里同一个单元的
export function paperSet(paper, unitById, n = 5, d = S.derive()) {
  const book = new Map(d.math.mistakes.filter((w) => !w.fixedToday).map((w) => [w.q, w.id]));
  const live = paper.items.filter((x) => !x.back).sort((a, b) => a.days.has(d.day) - b.days.has(d.day) || a.n - b.n);
  const bags = live.map((x) => ({ k: x.k, unit: x.unit, l: [...shuffle(x.sim || []), ...(x.ask ? [x.ask] : [])] })); const out = [];
  const gen = (unit) => { const u = unitById?.(unit); if (!u?.gens?.length) return null; for (let t = 0; t < 30; t++) { const q = pick(u.gens)(); if (['num', 'choice', 'tf'].includes(q.type) && !out.some((x) => x.q === q.q)) return q; } return null; };
  for (let t = 0; out.length < n && t < n * 4 && bags.length; t++) { const b = bags[t % bags.length]; const q = b.l.shift() || gen(b.unit); if (q && !out.some((x) => x.q === q.q)) { const id = book.get(q.q); out.push({ ...q, unit: b.unit || 'paper', k: b.k, ...(id ? { id } : {}) }); } }
  return out;
}
// 答完一组 → { 第几道错题: [对几题, 一共几题] }
export function paperScore(answered) { const pr = {}; for (const { q, ok } of answered) { const x = (pr[q.k] ||= [0, 0]); x[1]++; if (ok) x[0]++; } return pr; }

const card = (p, today) => {
  const left = p.items.filter((x) => !x.back); const done = left.length > 0 && left.every((x) => x.days.has(today));
  const dots = p.items.map((x) => `<i class="${x.back ? 'ok' : x.days.size ? 'half' : ''}"></i>`).join('');
  return `<div class="ui-card pp-kid"><b class="pp-kt">${esc(p.title)}</b>
    <div class="pp-ks">${p.score == null ? `已经补回 <b>${p.got}</b> 分` : p.got ? `考了 ${p.score} 分，补到 <b>${p.now}</b> 分` : `考了 <b>${p.score}</b> 分，还能补 ${p.lost} 分`}</div>
    <div class="pp-kd" aria-label="${p.items.length} 道错题，补上了 ${p.items.length - left.length} 道">${dots}</div>
    <small>${!left.length ? '全补上了' : done ? '今天都练对了，明天再对一次就补上' : `还有 ${left.length} 道没补上`}</small>
    ${left.length ? `<button class="btn block ${done ? 'ghost' : 'sun'}" data-paper="${esc(p.id)}">${done ? '再练一组' : '练 5 题'}</button>` : ''}</div>`;
};
export function openPapers(unitById, showResult, after) {
  const draw = () => { const d = S.derive(); return `<p class="pp-kh">在两个不同的日子都做对，扣的分就补回来</p><div class="pp-kl">${d.papers.map((p) => card(p, d.day)).join('')}</div>`; };
  const pg = openPage('试卷错题', draw, (b, redraw) => {
    if (!b.dataset.paper) return false;
    sfx.tap(); start(b.dataset.paper, redraw); return true;
  });
  const start = (id, redraw) => {
    const p = S.derive().papers.find((x) => x.id === id); const qs = p && paperSet(p, unitById); if (!qs?.length) return;
    runQuiz(qs, { title: '试卷错题', onDone: (res) => {
      if (res.quit) return; // 中途关掉：不记
      res.rightIds.forEach((x) => S.fixMistake(x)); const was = worth(); const pr = paperScore(res.answered); const got = p.got;
      const ev = S.recordPaper({ paper: id, subj: p.subj, pr, correct: res.correct, total: res.total, wrong: res.wrong });
      const now = S.derive().papers.find((x) => x.id === id); redraw(); after?.();
      showResult(res, ev, { was, note: '今天的奖励领完了，这组是多练的', say: now.got > got ? `补回了 ${now.got - got} 分` : '', retry: now.done ? null : () => start(id, redraw) });
    } });
  };
  return pg;
}
