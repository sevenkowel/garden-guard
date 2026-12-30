// 把迷你 DOM 树转成小程序模板能渲染的数据，并算出和上一次的差别（只 setData 变了的部分）
import { svgFile, remoteImage, apiBase, cover } from '../platform.js';
import { evalMedia, document } from './bom.js';
import { liveMap, setLive } from './dom.js';
import SVG_RULES from '../web/svg-css.js';

// 远程图片下载好之后要重画一次
let redraw = () => {};
export function setRedraw(fn) { redraw = fn; }

// 和网页版 app.js 的 HSCROLL 对应（会横向滚动、选中项要滚到中间的那几种）
export const HSCROLL = /(^|\s)(chip-row|skin-row|dg-ttabs)(\s|$)/;
const INLINE = new Set(['b', 'strong', 'i', 'em', 'small', 'span', 'a', 'u', 'code', 'label', 'sup', 'sub', 's', 'mark', 'img', 'svg', 'kbd', 'abbr', 'time']);
const SKIP = new Set(['script', 'style', 'head', 'meta', 'link', 'template', 'option', 'title', 'noscript', 'video', 'audio', 'source']);

// SVG → 图片地址：同样的图只转一次
// imgAll 留着全部，页面重新创建时一次性给新页面
const imgDone = new Set();
const imgAll = {};
export function allImages() { return { ...imgAll }; }
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return 'g' + h.toString(36) + s.length.toString(36);
}

// 中文类名转 ASCII（和 scripts/build-mini-css.mjs 规则一致）
const asciiClass = (c) => c.replace(/[^\x00-\x7f]/g, (ch) => '_u' + ch.codePointAt(0).toString(16));

// 页面样式里给 SVG 内部上色的规则（.road .road-edge { stroke: … }）：图片里面看不到页面样式，
// 所以按这个 SVG 所在的位置挑出用得上的规则，去掉外层那段选择器，塞进 SVG 自己的 <style>
//
// 这一步以前每次重画都对每个 SVG 从头算（一页几十上百个，每个几 KB，占了重画时间的九成）。
// 现在按 SVG 内容记住两样东西：哪些规则可能用得上（只看内容，和位置无关）、算出来的图片编号。
// 大部分 SVG 一条规则都用不上，直接拿记住的编号；用得上的才看位置挑规则。内容一样的 SVG（整页重建后也一样）不再重算
const svgInfo = new Map(); // SVG 原文 → { cands：可能用得上的规则, plain：不用加样式时的编号 }
const styledKey = new Map(); // 加了样式的 SVG 原文 → 编号
function svgPrep(raw) {
  let info = svgInfo.get(raw);
  if (info) return info;
  if (svgInfo.size > 3000) { svgInfo.clear(); styledKey.clear(); } // 动态生成的 SVG 很多时别无限攒
  // SVG 里有哪些标签、class、id（规则最后一段要的东西它真有，规则才可能用得上；以前只看字面包含，<path、fill= 到处都是，全成了候选）
  const tags = new Set(); const classes = new Set(); const ids = new Set();
  const each = (re, fn) => { let m; while ((m = re.exec(raw))) fn(m[1]); }; // 不用 matchAll（老手机的 JS 引擎没有）
  each(/<([a-zA-Z][\w-]*)/g, (t) => tags.add(t.toLowerCase()));
  each(/\sclass=["']([^"']*)["']/g, (v) => { for (const c of v.split(/\s+/)) if (c) classes.add(c); });
  each(/\sid=["']([^"']*)["']/g, (v) => ids.add(v));
  const has = (n) => (n[0] === '.' ? classes.has(n.slice(1)) : n[0] === '#' ? ids.has(n.slice(1)) : tags.has(n.toLowerCase()));
  const cands = [];
  let media = false;
  for (const [md, head, body] of SVG_RULES) {
    for (const sel of head.split(',')) {
      const parts = sel.trim().split(' ');
      const last = parts[parts.length - 1];
      const names = last.match(/[.#]?[\w-]+/g) || [];
      if (names.length && names.every(has)) { cands.push([md, parts, body]); if (md) media = true; }
    }
  }
  info = { cands, media, plain: cands.length ? '' : hash(raw) };
  svgInfo.set(raw, info);
  return info;
}
// 返回 [编号, 要写成文件的 SVG 原文]
function svgKey(el, raw) {
  const info = svgPrep(raw);
  if (!info.cands.length) return [info.plain, raw];
  const styled = svgStyle(el, raw, info.cands);
  let key = styledKey.get(styled);
  if (!key) { key = hash(styled); styledKey.set(styled, key); }
  return [key, styled];
}
function svgStyle(el, raw, cands) {
  let css = '';
  for (const [media, parts, body] of cands) {
    if (media && !evalMedia(media)) continue;
    const last = parts[parts.length - 1];
    let inner = null;
    for (let k = parts.length - 1; k >= 1; k--) {
      try { if (el.closest(parts.slice(0, k).join(' '))) { inner = parts.slice(k).join(' '); break; } } catch (e) { /* 不认识的选择器 */ }
    }
    if (inner === null && parts.length === 1) inner = last;
    if (inner !== null) css += `${inner}{${body}}`;
  }
  return css ? raw.replace(/<svg\b[^>]*>/, (m) => `${m}<style>${css}</style>`) : raw;
}

function classOf(el, tag) {
  let c = `n t-${tag}`;
  const own = el.getAttribute('class');
  if (own) c += ' ' + (/[^\x00-\x7f]/.test(own) ? asciiClass(own) : own);
  const id = el.getAttribute('id');
  if (id) c += ' id-' + id;
  if (el.hasAttribute('hidden')) c += ' a-hidden';
  if (el.hasAttribute('disabled')) c += ' a-disabled';
  if (el.hasAttribute('open')) c += ' a-open';
  if (tag === 'input') { c += ' ty-' + el.type; if (el.checked) c += ' a-checked'; }
  // 需要量尺寸的元素（冒险地图的路、战斗场地、画布、顶栏、导航栏）
  if (tag === 'canvas' || id === 'topbar' || id === 'tabbar' || (own && /\b(adv-path|arena|raid-stage|yard|stage|chs-board|chs-bench|chs-sbar)\b/.test(own))) c += ' mm';
  const da = el.getAttribute('data-a');
  if (da) c += ' da-' + da;
  return c;
}

// width/height 属性：浏览器里优先级最低（页面样式能盖过它），所以不能写成内联样式；
// 写成 CSS 变量，配合 .sz 类（基础样式里，排在网页样式前面）
function sizeStyle(el) {
  const w = el.getAttribute('width'); const h = el.getAttribute('height');
  let s = '';
  if (w && /^[\d.]+$/.test(w)) s += `--w:${w}px;`;
  if (h && /^[\d.]+$/.test(h)) s += `--h:${h}px;`;
  return s;
}
const withSize = (base, el) => { const sz = sizeStyle(el); return sz ? { ...base, c: base.c + ' sz', s: sz + base.s } : base; };

const resolve = (u) => (/^https?:|^data:|^wxfile:|^http:\/\/tmp/.test(u) ? u : apiBase + (u.startsWith('/') ? '' : '/') + u);

// ---------- 位置编号 ----------
// 发给小程序的节点编号（i）按「在页面上的位置」算，不用元素自己的 uid：
// 网页版每次数据一变就 innerHTML 整页重建，元素全是新的、uid 全变；如果按 uid，小程序会把整页节点删掉重建，
// 图片组件跟着重新加载（返回、打卡后闪一下）。按位置编号的话，结构一样的地方编号不变，只发真正变了的文字和属性。
// 同一个位置路径永远对应同一个数字（攒在 posIds 里）
const posIds = new Map();
const posId = (key) => { let v = posIds.get(key); if (v === undefined) { v = posIds.size + 1; posIds.set(key, v); } return v; };

// ---------- 只算有变化的部分 ----------
// 每个元素记住上次算出来的节点（_rn）。没改过（_dirty）、下面也没改过（_dsc）、位置也没变的，直接拿来用；
// diff 遇到同一个对象整棵跳过。改动标记在 dom.js 的 markDirty / forget。
// 下面这些每次都重算，不缓存（它们包含的祖先也不缓存）：画布（要看有没有弹框盖着）、上色规则跟屏幕尺寸有关的 SVG、
// 还在下载的图片、输入框 / 下拉框（孩子打的字不走改动通知）
const NOCACHE = new WeakSet();
const DYN_TAGS = new Set(['canvas', 'input', 'textarea', 'select']);

export function build(root) {
  const imgs = {};
  const ri = posId('root');
  root._ri = ri;
  const deep = !!root._adirty;
  root._adirty = false;
  const tree = { i: ri, n: 'v', c: classOf(root, root.localName), s: root._style ? root.style.cssText : '', k: children(root, null, imgs, !INLINE.has(root.localName), ri, deep) };
  root._dirty = false; root._dsc = false;
  setLive(ri, root);
  return { tree, map: liveMap(), imgs };
}

// force：祖先的 class / id 变了，这一整棵都重算（SVG 上色可能跟着变）
function node(el, map, imgs, ri, force) {
  if (!force && el._rn && el._rnRi === ri && !el._dirty && !el._dsc) return el._rn;
  const deep = force || !!el._adirty;
  el._adirty = false;
  const out = make(el, imgs, ri, deep);
  // 点击用的编号表：真画出来的才登记；换了位置的把旧编号删掉（不然表越攒越大，旧编号还指着它）
  const live = liveMap();
  if (el._ri !== undefined && el._ri !== (out ? ri : undefined) && live.get(el._ri) === el) live.delete(el._ri);
  if (out) { setLive(ri, el); el._ri = ri; } else el._ri = undefined;
  el._dirty = false; el._dsc = false;
  el._rn = out && !NOCACHE.has(out) ? out : null;
  el._rnRi = ri;
  return out;
}

function children(el, map, imgs, block, pri, deep) {
  const list = el.childNodes;
  const out = [];
  for (let idx = 0; idx < list.length; idx++) {
    const c = list[idx];
    if (c.nodeType === 3) {
      let t = c.data.replace(/[ \t\n\r\f]+/g, ' ');
      if (t === ' ' || t === '') {
        // 两段行内内容之间的空格保留；块之间的空白丢掉（不然会变成多余的 flex 子项）
        const prev = list[idx - 1]; const next = list[idx + 1];
        const inl = (n) => n && (n.nodeType === 3 ? /\S/.test(n.data) : INLINE.has(n.localName));
        if (!(inl(prev) && inl(next))) continue;
        t = ' ';
      } else if (block) {
        if (idx === 0 || !list.slice(0, idx).some((n) => n.nodeType === 3 ? /\S/.test(n.data) : n.nodeType === 1 && INLINE.has(n.localName))) t = t.replace(/^ /, '');
        if (!list.slice(idx + 1).some((n) => n.nodeType === 3 ? /\S/.test(n.data) : n.nodeType === 1 && INLINE.has(n.localName))) t = t.replace(/ $/, '');
      }
      if (t) out.push({ i: 't' + out.length, n: 'x', t });
      continue;
    }
    if (c.nodeType !== 1) continue;
    const n = node(c, map, imgs, posId(`${pri}/${out.length}`), deep);
    if (c.localName === 'canvas' || (n && NOCACHE.has(n))) NOCACHE.add(out);
    if (n) out.push(n);
  }
  return out;
}

// 画布在开发者工具（可能还有部分手机）里是原生层，盖住上面的倒数和结果面板：这时先不画画布，面板关掉再接回来
function canvasCovered(el) {
  const p = el.parentNode;
  if (!p || !el.classList.contains('game')) return false;
  if (el._reseat) { el._reseat = false; return true; } // 对战画布自检要求重新放一次（pages/web/web.js checkCanvas）
  if (document.querySelector('.modal-bg')) return true; // 家长密码这类弹框
  return p.childNodes.some((c) => c !== el && c.nodeType === 1 && !c.hasAttribute('hidden')
    && ((c.classList.contains('arena-overlay') && c.querySelector('.panel')) || (c.classList.contains('arena-cue') && c.classList.contains('count'))));
}

function make(el, imgs, ri, deep) {
  const tag = el.localName;
  if (SKIP.has(tag)) return null;
  if (tag === 'canvas' && canvasCovered(el)) return null;
  const base = { i: ri, c: classOf(el, tag), s: el._style ? el.style.cssText : '' };
  if (tag === 'svg') {
    if (!el._raw) return null;
    const [key, raw] = svgKey(el, el._raw);
    if (!imgDone.has(key)) { imgDone.add(key); imgs[key] = imgAll[key] = svgFile(raw, key); }
    const out = { ...withSize(base, el), n: 'g', p: key };
    if (svgPrep(el._raw).media) NOCACHE.add(out); // 规则跟屏幕尺寸有关：每次都重算
    return out;
  }
  if (tag === 'img') {
    const raw = el.getAttribute('src');
    const u = raw ? resolve(raw) : ''; // 还没有地址的图（对战的 bt-snap）：不去下载（以前会白下一次网站首页）
    // 加载页盖着：先下到手机上，齐了一起显示（platform.js 的 cover）；加载页自己的图照旧马上显示
    const src = u.startsWith(apiBase) ? (cover.on && u.includes('/sprites/') && !el.closest('.ld') ? cover.img(u, redraw) : remoteImage(u, redraw)) : u;
    // data-fill：拉伸铺满盒子（像 CSS 背景 100% 100%）；data-fill="cover"：按比例铺满、多的裁掉（像 object-fit: cover）；
    // data-fill="contain"：按比例整张放进盒子（像 object-fit: contain，盒子大小由样式定）。默认 widthFix 会按原图比例改高度
    const fill = el.getAttribute('data-fill');
    const FILL_MODE = { cover: 'aspectFill', contain: 'aspectFit' };
    const out = { ...withSize(base, el), n: 'im', src, ...(fill != null ? { m: FILL_MODE[fill] || 'scaleToFill' } : {}) };
    if (!src) NOCACHE.add(out); // 还在下载，好了要换地址
    return out;
  }
  if (DYN_TAGS.has(tag)) { const out = makeDyn(el, tag, base); if (out) NOCACHE.add(out); return out; }
  if (tag === 'br') return { ...base, n: 'br' };
  const k = children(el, null, imgs, !INLINE.has(tag), ri, deep);
  // button：浏览器会把按钮内容上下居中，小程序的 view 不会 → 内容包一层 .bi 再居中（tree.wxml）
  // 横向滚动的一排（分类胶囊等）：普通 view 没法用代码滚动 → scroll-view，选中项滚到中间（web.js centerActive）
  const n = tag === 'button' ? 'bt' : (tag === 'div' && HSCROLL.test(el.getAttribute('class') || '')) ? 'hs' : 'v';
  const out = { ...base, n, k };
  // 按下效果（网页版的 :active）
  if (tag === 'button' || tag === 'summary' || el.hasAttribute('role') || el.hasAttribute('data-go')) out.h = 'a-active';
  if (NOCACHE.has(k)) NOCACHE.add(out); // 下面有每次都要重算的，它也不能直接拿来用
  return out;
}

// 画布、输入框、下拉框
function makeDyn(el, tag, base) {
  if (tag === 'canvas') return { ...base, n: el.hasAttribute('data-touch') ? 'ct' : 'cv', w: el.width, h: el.height };
  if (tag === 'input') {
    const ty = el.type;
    if (ty === 'checkbox' || ty === 'radio') return { ...base, n: 'cb' };
    if (ty === 'file') return { ...base, n: 'fi', a: el.getAttribute('accept') || '' };
    if (ty === 'date') return { ...base, n: 'dt', v: el.value, ph: el.placeholder || '选择日期' };
    if (ty === 'hidden') return null;
    return { ...base, n: 'in', e: el.uid, ty: ty === 'number' ? 'digit' : 'text', pw: ty === 'password', v: el.value, ph: el.placeholder, ml: Number(el.getAttribute('maxlength')) || 140, d: el.disabled, f: !!el._focus, ap: !el.closest('.dr,.dr-mb') /* 门口那几页自己让开键盘（web/door.js），别的照微信的顶起来 */ };
  }
  if (tag === 'textarea') return { ...base, n: 'ta', e: el.uid, v: el.value, ph: el.placeholder, ml: Number(el.getAttribute('maxlength')) || 500 };
  if (tag === 'select') {
    const opts = el.querySelectorAll('option');
    const v = el.value;
    return { ...base, n: 'pk', r: opts.map((o) => o.textContent.trim()), x: Math.max(0, opts.findIndex((o) => o.value === v)), d: el.disabled };
  }
  return null;
}

// ---------- 差异：同一位置的节点逐字段比较；子节点按位置一一对上 ----------
// 后面多出来的按下标补上；后面少了的换成占位（n: 'z'，模板里什么都不画），不整列重发 —— 关弹框时整页不会重建。
// 占位会留在 cur 里（这样下次比较时和小程序那边对得上）

const FIELDS = ['n', 'c', 's', 't', 'p', 'src', 'm', 'v', 'ph', 'ty', 'pw', 'ml', 'd', 'r', 'x', 'h', 'w', 'a', 'f', 'e', 'ap'];
const GAP = (i) => ({ i, n: 'z' });
export function diff(old, cur, path, out = {}) {
  if (old === cur) return out; // 直接拿来用的节点：整棵没变
  if (!old || old.i !== cur.i || old.n !== cur.n) { out[path] = cur; return out; }
  for (const f of FIELDS) {
    const a = old[f]; const b = cur[f];
    if (a === b) continue;
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i])) continue;
    out[`${path}.${f}`] = b === undefined ? null : b;
  }
  // 输入框换成了另一个元素（比如提交后整页重建、框被清空）：小程序那边可能还留着孩子打的字，value 一定要重发
  if (old.e !== cur.e && (cur.n === 'in' || cur.n === 'ta')) out[`${path}.v`] = cur.v;
  const ak = old.k; const bk = cur.k;
  if (!ak && !bk) return out;
  if (!ak || !bk) { out[`${path}.k`] = bk || []; return out; }
  const common = Math.min(ak.length, bk.length);
  for (let i = 0; i < common; i++) diff(ak[i], bk[i], `${path}.k[${i}]`, out);
  for (let i = common; i < bk.length; i++) out[`${path}.k[${i}]`] = bk[i];
  for (let i = bk.length; i < ak.length; i++) {
    const gap = GAP(ak[i].i);
    if (ak[i].n !== 'z') out[`${path}.k[${i}]`] = gap;
    bk.push(gap);
  }
  return out;
}

// 一次改动的路径太多时（超过 max 处）：以前直接整棵替换，微信会把整页节点删掉重建、图片全部重新加载（从小游戏回来卡的就是这一下）。
// 12-27 起只换改动扎堆的那几棵子树：
//   · 把改动按路径归到各自的节点上，找「下面的改动超过 sub 处、而它的孩子里没有一个超过 sub」的节点（改动扎堆的最小那一块，比如彩带那一层），
//     从改动最多的开始，一块一块换成「整块替换这个节点」一条路径，换到总数不超过 max 为止；别的路径照旧逐条发
//   · 没有扎堆的地方（到处都在零零星星地变）、根节点自己变了、或者要换的子树加起来占了整页的八成以上：还是整棵发
// 整块替换发出去的是 tree 里那个节点本身（diff 补的占位 n:'z' 已经在里面），和 web.js 留作下次比较的 this.prev 是同一份
const nodeAt = (tree, segs) => { let n = tree; for (const i of segs) { n = n && n.k && n.k[i]; } return n; };
const countNodes = (n) => { if (!n || n.n === 'z') return 0; let c = 1; if (Array.isArray(n.k)) for (const x of n.k) c += countNodes(x); return c; }; // 占位不算（什么都不画）
export function compact(patch, tree, max = 300, sub = 40) {
  const keys = Object.keys(patch);
  if (keys.length <= max) return patch;
  // 路径树：每个节点记「自己和下面一共有几条改动」
  const root = { n: 0, kids: new Map(), up: null, segs: [], path: 'r', cut: false };
  for (const key of keys) {
    let t = root; t.n++;
    const parts = key.split('.');
    for (let i = 1; i < parts.length; i++) {
      const m = /^k\[(\d+)\]$/.exec(parts[i]);
      if (!m) break; // 最后一段是字段名（c、s、k……）：算在这个节点自己头上
      const idx = Number(m[1]);
      let c = t.kids.get(idx);
      if (!c) { c = { n: 0, kids: new Map(), up: t, segs: [...t.segs, idx], path: `${t.path}.k[${idx}]`, cut: false }; t.kids.set(idx, c); }
      c.n++; t = c;
    }
  }
  let total = keys.length;
  const cuts = [];
  while (total > max) {
    // 改动扎堆的最小那一块里，挑改动最多的
    let best = null;
    const walk = (t) => {
      if (t.cut || t.n <= sub) return;
      let deeper = false;
      for (const c of t.kids.values()) if (!c.cut && c.n > sub) { deeper = true; walk(c); }
      if (!deeper && t !== root && (!best || t.n > best.n)) best = t;
    };
    walk(root);
    if (!best) return { r: tree }; // 没有扎堆的地方：到处都在变
    const less = best.n - 1;
    best.cut = true; best.n = 1; best.kids.clear();
    for (let u = best.up; u; u = u.up) u.n -= less;
    total -= less;
    cuts.push(best);
  }
  // 要换的子树加起来快赶上整页了：不如整棵发
  const all = countNodes(tree);
  let moved = 0;
  const live = cuts.filter((c) => { for (let u = c.up; u; u = u.up) if (u.cut) return false; return true; }); // 后来它的祖先也整块换了的不用再算
  const out = {};
  for (const c of live) { const n = nodeAt(tree, c.segs); if (!n) return { r: tree }; moved += countNodes(n); out[c.path] = n; }
  if (moved > all * 0.8) return { r: tree };
  // 整块替换的节点下面更深的路径都去掉
  for (const key of keys) {
    if (live.some((c) => key === c.path || key.startsWith(c.path + '.'))) continue;
    out[key] = patch[key];
  }
  return out;
}
