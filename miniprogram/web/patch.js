// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../dom/globals.js';
// 只改变了的地方（2026-12-08 起，12-09 改成原地同步属性）：代替 el.innerHTML = html。
// 为什么：整块重建时，小程序里新元素第一帧还没量到尺寸，图片会先缩一下再弹回来（弹框一直闪）；网页版也要重新解码图片、重播进场动画。
// 怎么比：同一个位置上标签一样的元素留着，属性原地改，再往下比孩子；标签不一样才整个换掉。文字节点只改文字。
// 不依赖别的模块：app.js 的 modal() 和 kit.js 都用它。小程序的迷你 DOM 也能跑（attributes 是 Map，style 单独存）
// keep：留着不动、也不参与对位的元素（比如弹框自己加的 ✕）
// 运行时由代码加上去的 class（pinFoot 加的吸底按钮行），模板里没有，同步 class 时保留
const RUNTIME_CLS = ['modal-foot', 'auto-foot', 'foot-btn'];

const isX = (n) => n.classList?.contains('m-x');
export function patchHtml(el, html) {
  // 弹框的 innerHTML 已经换成了「只改变的地方」（app.js 的 modal，还会顺带换 emoji）：直接走它
  if (Object.getOwnPropertyDescriptor(el, 'innerHTML')?.set) { el.innerHTML = html; return; }
  patchInto(el, html);
}
// 12-19 只改一个元素自己（选卡点一张：只改那张卡、卡组格子、羁绊条，不重拼整个弹框）
export function patchOne(el, html) {
  if (!el) return;
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const y = tmp.firstElementChild || [...tmp.childNodes].find((n) => n.nodeType === 1);
  if (!y) return;
  if (y.localName !== el.localName) { el.parentNode?.replaceChild(y, el); return; }
  syncAttrs(el, y); patchKids(el, y, null);
}
export function patchInto(el, html, keep = isX) {
  const tmp = document.createElement(el.localName || 'div');
  tmp.innerHTML = html;
  patchKids(el, tmp, keep);
}

const attrsOf = (n) => (n.attributes instanceof Map ? [...n.attributes.entries()] : [...n.attributes].map((a) => [a.name, a.value]))
  .filter(([k]) => k !== 'style');
const styleOf = (n) => (n.style ? n.style.cssText : '');

function syncAttrs(x, y) {
  const want = new Map(attrsOf(y));
  for (const [k] of attrsOf(x)) if (!want.has(k)) x.removeAttribute(k);
  for (const [k, v] of want) {
    let val = v;
    if (k === 'class') {
      const extra = RUNTIME_CLS.filter((c) => x.classList.contains(c) && !(` ${v} `).includes(` ${c} `));
      if (extra.length) val = `${v} ${extra.join(' ')}`.trim();
    }
    if (x.getAttribute(k) !== val) {
      x.setAttribute(k, val);
      // 输入框：属性变了，界面上的值也跟着变（属性没变就留着孩子正在输入的内容）
      if (k === 'value' && 'value' in x) x.value = val;
      if (k === 'checked' && 'checked' in x) x.checked = true;
    }
  }
  if (x.hasAttribute('checked') && !want.has('checked') && 'checked' in x) x.checked = false;
  const sy = styleOf(y);
  if (styleOf(x) !== sy) { if (sy) x.style.cssText = sy; else x.removeAttribute('style'); }
}

function patchKids(a, b, keep) {
  const nb = [...b.childNodes];
  const na = [...a.childNodes].filter((n) => !(keep && n.nodeType === 1 && keep(n)));
  nb.forEach((y, i) => {
    const x = na[i];
    if (!x) { a.appendChild(y); return; }
    if (x.nodeType === 3 && y.nodeType === 3) { if (x.data !== y.data) x.data = y.data; return; }
    if (x.nodeType !== 1 || y.nodeType !== 1 || x.localName !== y.localName) { a.replaceChild(y, x); return; }
    // SVG（小程序里整个是一段原文）、下拉框的选项：内容有变化就整个换，不往里比
    if (x.localName === 'svg' || x.localName === 'select' || x.localName === 'textarea') {
      if (x.outerHTML !== y.outerHTML) a.replaceChild(y, x);
      return;
    }
    syncAttrs(x, y);
    patchKids(x, y, null);
  });
  for (let i = nb.length; i < na.length; i++) na[i].remove();
}
