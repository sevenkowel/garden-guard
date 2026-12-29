// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 答一道题的那一块（2026-12-29 从 ask.js 拆出来，拍题讲解和「我的创作」的课共用）：画在 .cl-foot 里，填数用键盘，选择、对错用按钮
//   fn(对不对, 填的)：选错的那个灰掉，键盘自己清空。返回 { run, key }：点选项 / 交答案叫 run(按钮)，点数字叫 key(字)
import { esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
export const right = (x, v) => (x.type === 'num' ? Math.abs(Number(v) - x.a) < 1e-6 : v === x.a);
export const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function answerBox(q, x, fn, { btn, tip }) {
  if (x.type !== 'num') {
    q('.cl-foot').innerHTML = `<div class="nq-ops ${x.type === 'tf' ? 'tf' : ''}">${x.opts.map((o, i) => `<button class="nq-op" data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
    return { key: null, run: (b) => { const w = x.opts[Number(b.dataset.o)]; const ok = right(x, w); b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; fn(ok, w); } };
  }
  let v = ''; q('.cl-foot').innerHTML = `<div class="nq-in"></div><div class="nq-keys cl-keys">${['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', '.'].map((k) => `<button data-n="${k}">${k}</button>`).join('')}</div>${btn('交答案', 'send')}`;
  const show = () => { q('.nq-in').innerHTML = esc(v) || '<i>点下面的数字</i>'; q('[data-k="send"]').disabled = !v || v === '.'; }; show();
  return { key: (k) => { if (k === '⌫') v = v.slice(0, -1); else if (k === '.' ? v && !v.includes('.') : v.length < 9) v += k; sfx.tap(); tip(''); show(); }, run: () => { const w = v; v = ''; show(); fn(right(x, w), w); } };
}
