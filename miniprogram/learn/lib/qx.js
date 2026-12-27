// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 新题型的画法和判分（2026-12-03）：排序 / 拼写（order）、连线配对（match）。题目用 util.js 的 order() / match() 出
// study.js 的 runQuiz 碰到这两种题就交给这里：init 每题开始时的状态，html 画题目下面那一块，click 处理点击
// click 返回 true = 重画；返回 { done, ok, pick } = 这题交了；什么都不返回 = 不是这里的按钮
// 2026-12-08：教具题型（量角器、钟面、计数器、竖式板、方格板、拼字积木）在 tools.js，并进下面的 QX；听音排句 listen 用 order 的画法
import { TOOL_QX } from './tools.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const QX = {
  order: {
    init: () => ({ picked: [] }), // 已经点上去的（tokens 的下标，按顺序）
    html(q, st, shown) {
      const slots = Array.from({ length: q.n }, (_, i) => {
        const t = st.picked[i];
        return `<button class="qx-slot ${t != null ? 'on' : ''}" data-qxun="${i}" ${shown || t == null ? 'disabled' : ''}>${t != null ? esc(q.tokens[t]) : ''}</button>`;
      }).join('');
      const pool = q.tokens.map((t, i) => `<button class="qx-tok ${st.picked.includes(i) ? 'used' : ''}" data-qxtok="${i}" ${st.picked.includes(i) ? 'disabled' : ''}>${esc(t)}</button>`).join('');
      return `<div class="qx-slots ${q.sep ? 'words' : ''} ${shown ? (shown.ok ? 'ok' : 'no') : ''}">${slots}</div>
        ${shown ? '' : `<div class="qx-pool ${q.sep ? 'words' : ''}">${pool}</div><button class="btn big block sun" data-qxgo="1" ${st.picked.length === q.n ? '' : 'disabled'}>交答案</button>`}`;
    },
    click(b, q, st) {
      if (b.dataset.qxtok != null) { if (st.picked.length < q.n) st.picked.push(Number(b.dataset.qxtok)); return true; }
      if (b.dataset.qxun != null) { const i = Number(b.dataset.qxun); if (i < st.picked.length) st.picked.splice(i, 1); return true; }
      if (b.dataset.qxgo) { const val = st.picked.map((i) => q.tokens[i]).join(q.sep || ''); return { done: true, ok: val === q.a, pick: val }; }
      return undefined;
    },
  },
  match: {
    init: () => ({ sel: null, done: [], doneR: [], miss: 0, bad: null }), // sel 左边点中的；done / doneR 配好的左、右下标；bad 刚点错的右边
    html(q, st, shown) {
      const left = q.pairs.map(([l], i) => `<button class="qx-m ${st.done.includes(i) ? 'ok' : st.sel === i ? 'sel' : ''}" data-qxl="${i}" ${shown || st.done.includes(i) ? 'disabled' : ''}>${esc(l)}</button>`).join('');
      const right = q.right.map((r, j) => `<button class="qx-m ${st.doneR.includes(j) ? 'ok' : st.bad === j ? 'bad' : ''}" data-qxr="${j}" ${shown || st.doneR.includes(j) ? 'disabled' : ''}>${esc(r)}</button>`).join('');
      return `<div class="qx-match"><div class="qx-col">${left}</div><div class="qx-col">${right}</div></div>
        ${shown ? '' : `<div class="qx-tip">${st.sel == null ? '先点左边，再点右边和它一对的' : '再点右边和它一对的'}</div>`}`;
    },
    click(b, q, st) {
      if (b.dataset.qxl != null) { st.sel = Number(b.dataset.qxl); st.bad = null; return true; }
      if (b.dataset.qxr != null) {
        if (st.sel == null) return true;
        const j = Number(b.dataset.qxr);
        if (String(q.pairs[st.sel][1]) === q.right[j]) {
          st.done.push(st.sel); st.doneR.push(j); st.sel = null; st.bad = null;
          if (st.done.length === q.pairs.length) return { done: true, ok: st.miss <= 1, pick: '' };
        } else { st.miss++; st.bad = j; }
        return true;
      }
      return undefined;
    },
  },
};
// 教具题型并进来；听音排句（先自动读一遍再排单词）的画法和判分跟排序题一样
Object.assign(QX, TOOL_QX, { listen: QX.order });
