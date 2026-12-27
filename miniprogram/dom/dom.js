// 迷你 DOM：让网页版的界面代码（public/js/app.js 等）原样跑在小程序里
// 只实现网页版真正用到的部分：innerHTML 解析、选择器、事件冒泡、classList / dataset / style、表单控件
// 每次改动都会通知 render.js，把整棵树转成小程序能渲染的数据

let nextId = 1;
// 位置编号（render.js）→ 元素：小程序点击事件靠它找到元素。
// 常驻一张表：渲染时登记，元素从页面上拿掉时（forget）删掉，不再每次重画都整张重建
let byId = new Map();
export function resetUidMap(m) { byId = m; }
export function liveMap() { return byId; }
export function setLive(ri, el) { byId.set(ri, el); }

// 只算有变化的部分（render.js 复用没变的子树）：
// 改了的元素标 _dirty（文字改了算它的父元素），往上的祖先标 _dsc（下面有改动），重画时只沿着这些往下算
export function markDirty(node) {
  const el = node.nodeType === 1 ? node : node.parentNode;
  if (!el) return;
  el._dirty = true;
  for (let p = el.parentNode; p && !p._dsc; p = p.parentNode) p._dsc = true;
}
let onMutate = () => {};
export function setMutationHook(fn) { onMutate = fn; }
export function elementByUid(uid) { return byId.get(uid) || null; }

const VOID = new Set(['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×', middot: '·', hellip: '…', mdash: '—', ndash: '–', copy: '©', larr: '←', rarr: '→', uarr: '↑', darr: '↓' };
export function decodeEntities(s) {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// ---------- 节点 ----------

class BaseNode {
  constructor() { this.parentNode = null; this.ownerDocument = null; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; const i = p.childNodes.indexOf(this); return p.childNodes[i + 1] || null; }
  get previousSibling() { const p = this.parentNode; if (!p) return null; const i = p.childNodes.indexOf(this); return p.childNodes[i - 1] || null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n.nodeType === 9; }
}

export class Text extends BaseNode {
  constructor(data) { super(); this.nodeType = 3; this._data = String(data); }
  get data() { return this._data; }
  set data(v) { this._data = String(v); onMutate(this); }
  get textContent() { return this._data; }
  set textContent(v) { this.data = v; }
  get nodeValue() { return this._data; }
  cloneNode() { return new Text(this._data); }
}

class ClassList {
  constructor(el) { this.el = el; }
  _get() { return (this.el.getAttribute('class') || '').split(/\s+/).filter(Boolean); }
  _set(list) { this.el.setAttribute('class', list.join(' ')); }
  contains(c) { return this._get().includes(c); }
  add(...cs) { const l = this._get(); let ch = false; for (const c of cs) if (!l.includes(c)) { l.push(c); ch = true; } if (ch) this._set(l); }
  remove(...cs) { const l = this._get(); const n = l.filter((c) => !cs.includes(c)); if (n.length !== l.length) this._set(n); }
  toggle(c, force) { const has = this.contains(c); const want = force === undefined ? !has : !!force; if (want && !has) this.add(c); if (!want && has) this.remove(c); return want; }
  replace(a, b) { const l = this._get(); const i = l.indexOf(a); if (i < 0) return false; l[i] = b; this._set(l); return true; }
  get length() { return this._get().length; }
  get value() { return this.el.getAttribute('class') || ''; }
  toString() { return this.value; }
}

const camelToKebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const kebabToCamel = (s) => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());

function makeStyle(el) {
  const map = new Map();
  const sync = () => { el._styleCache = null; onMutate(el); };
  const api = {
    setProperty(k, v) { if (v == null || v === '') { if (!map.delete(k)) return; } else { const sv = String(v); if (map.get(k) === sv) return; map.set(k, sv); } sync(); },
    removeProperty(k) { const v = map.get(k); map.delete(k); sync(); return v || ''; },
    getPropertyValue(k) { return map.get(k) || ''; },
    get cssText() { return [...map].map(([k, v]) => `${k}:${v}`).join(';'); },
    set cssText(t) { map.clear(); parseStyle(t, map); sync(); },
    _map: map,
  };
  return new Proxy(api, {
    get(t, k) { if (k in t) return t[k]; if (typeof k === 'string') return map.get(camelToKebab(k)) || ''; return undefined; },
    set(t, k, v) { if (k === 'cssText') { t.cssText = v; return true; } api.setProperty(camelToKebab(k), v); return true; },
  });
}
function parseStyle(text, map) {
  for (const part of String(text || '').split(';')) {
    const i = part.indexOf(':');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(); const v = part.slice(i + 1).trim();
    if (k) map.set(k, v);
  }
}

export class Element extends BaseNode {
  constructor(tag) {
    super();
    this.nodeType = 1;
    this.localName = String(tag).toLowerCase();
    this.tagName = this.localName.toUpperCase();
    this.nodeName = this.tagName;
    this.attributes = new Map();
    this.childNodes = [];
    this.uid = nextId++;
    this._listeners = {};
    this.classList = new ClassList(this);
    this._style = null;
    this._value = undefined;
    this._checked = undefined;
  }
  // 属性
  getAttribute(k) { const v = this.attributes.get(k); return v === undefined ? null : v; }
  setAttribute(k, v) {
    k = String(k).toLowerCase();
    if (k === 'style') { this.style.cssText = v; return; }
    // 12-13：值没变就不通知重画（滚动时每次都设一遍 hidden 之类，以前每次都整页比较一遍）
    if (this.attributes.get(k) === String(v)) return;
    // class / id 变了：下面的 SVG 上色可能跟着变（render.js 按祖先挑规则），整棵子树要重算
    if ((k === 'class' || k === 'id') && this.attributes.get(k) !== String(v)) this._adirty = true;
    this.attributes.set(k, String(v)); onMutate(this);
  }
  removeAttribute(k) { k = String(k).toLowerCase(); if (k === 'style') { this.style.cssText = ''; return; } if (this.attributes.delete(k)) { if (k === 'class' || k === 'id') this._adirty = true; onMutate(this); } }
  hasAttribute(k) { k = String(k).toLowerCase(); return k === 'style' ? !!this.style.cssText : this.attributes.has(k); }
  toggleAttribute(k, force) { const has = this.hasAttribute(k); const want = force === undefined ? !has : !!force; if (want) this.setAttribute(k, ''); else this.removeAttribute(k); return want; }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get style() { if (!this._style) this._style = makeStyle(this); return this._style; }
  get dataset() {
    const el = this;
    return new Proxy({}, {
      get(t, k) { if (typeof k !== 'string') return undefined; const v = el.getAttribute('data-' + camelToKebab(k)); return v === null ? undefined : v; },
      set(t, k, v) { el.setAttribute('data-' + camelToKebab(k), v); return true; },
      deleteProperty(t, k) { el.removeAttribute('data-' + camelToKebab(k)); return true; },
      has(t, k) { return el.hasAttribute('data-' + camelToKebab(k)); },
      ownKeys() { return [...el.attributes.keys()].filter((a) => a.startsWith('data-')).map((a) => kebabToCamel(a.slice(5))); },
      getOwnPropertyDescriptor(t, k) { const v = el.getAttribute('data-' + camelToKebab(k)); return v === null ? undefined : { value: v, enumerable: true, configurable: true }; },
    });
  }
  // 布尔属性
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(v) { this.toggleAttribute('hidden', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get open() { return this.hasAttribute('open'); }
  set open(v) { this.toggleAttribute('open', !!v); }
  get type() { return (this.getAttribute('type') || (this.localName === 'button' ? 'submit' : 'text')).toLowerCase(); }
  set type(v) { this.setAttribute('type', v); }
  get name() { return this.getAttribute('name') || ''; }
  get placeholder() { return this.getAttribute('placeholder') || ''; }
  get href() { return this.getAttribute('href') || ''; }
  set href(v) { this.setAttribute('href', v); }
  get src() { return this.getAttribute('src') || ''; }
  set src(v) { this.setAttribute('src', v); }
  get tabIndex() { return Number(this.getAttribute('tabindex') || -1); }
  // 表单控件的当前值（用户输入后和 value 属性分开）
  get value() {
    if (this.localName === 'select') {
      if (this._value !== undefined) return this._value;
      const opts = this.querySelectorAll('option');
      const sel = opts.find((o) => o.hasAttribute('selected')) || opts[0];
      return sel ? (sel.getAttribute('value') ?? sel.textContent) : '';
    }
    if (this.localName === 'textarea') return this._value !== undefined ? this._value : this.textContent;
    if (this.localName === 'option') return this.getAttribute('value') ?? this.textContent;
    if (this._value !== undefined) return this._value;
    return this.getAttribute('value') ?? (this.type === 'checkbox' ? 'on' : '');
  }
  set value(v) { this._value = String(v ?? ''); onMutate(this); }
  get valueAsNumber() { const n = parseFloat(this.value); return Number.isNaN(n) ? NaN : n; }
  get checked() { return this._checked !== undefined ? this._checked : this.hasAttribute('checked'); }
  set checked(v) { this._checked = !!v; onMutate(this); }
  get selectedIndex() { const opts = this.querySelectorAll('option'); return Math.max(0, opts.findIndex((o) => o.value === this.value)); }
  get options() { return this.querySelectorAll('option'); }
  get files() { return this._files || []; }
  set files(v) { this._files = v; }
  // 子节点
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
  get nextElementSibling() { const p = this.parentNode; if (!p) return null; const c = p.children; return c[c.indexOf(this) + 1] || null; }
  get previousElementSibling() { const p = this.parentNode; if (!p) return null; const c = p.children; return c[c.indexOf(this) - 1] || null; }
  get childElementCount() { return this.children.length; }
  _adopt(node) {
    if (typeof node === 'string') node = new Text(node);
    if (node.nodeType === 11) return node.childNodes.slice();
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    return [node];
  }
  appendChild(node) { const list = this._adopt(node); for (const n of list) { n.parentNode = this; this.childNodes.push(n); } onMutate(this); return node; }
  append(...nodes) { for (const n of nodes) this.appendChild(n); }
  prepend(...nodes) { for (const n of nodes.reverse()) this.insertBefore(typeof n === 'string' ? new Text(n) : n, this.firstChild); }
  insertBefore(node, ref) {
    if (!ref) return this.appendChild(node);
    const list = this._adopt(node);
    const i = this.childNodes.indexOf(ref);
    for (const n of list) n.parentNode = this;
    this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, ...list);
    onMutate(this);
    return node;
  }
  removeChild(node) {
    const i = this.childNodes.indexOf(node);
    if (i >= 0) { this.childNodes.splice(i, 1); node.parentNode = null; forget(node); onMutate(this); }
    return node;
  }
  replaceChild(node, old) { this.insertBefore(node, old); this.removeChild(old); return old; }
  replaceWith(node) { if (this.parentNode) this.parentNode.replaceChild(typeof node === 'string' ? new Text(node) : node, this); }
  replaceChildren(...nodes) { for (const c of this.childNodes) { c.parentNode = null; forget(c); } this.childNodes = []; this.append(...nodes); onMutate(this); }
  contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
  cloneNode(deep) {
    const e = new Element(this.localName);
    for (const [k, v] of this.attributes) e.attributes.set(k, v);
    if (this._style) e.style.cssText = this.style.cssText;
    if (this._raw) e._raw = this._raw;
    if (deep) for (const c of this.childNodes) e.appendChild(c.cloneNode(true));
    return e;
  }
  // 文本 / HTML
  get textContent() { return this._raw ? '' : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { for (const c of this.childNodes) { c.parentNode = null; forget(c); } this.childNodes = []; if (v !== '' && v != null) this.appendChild(new Text(v)); onMutate(this); }
  get innerText() {
    if (this.hidden) return '';
    const block = /^(div|p|li|h\d|ul|ol|tr|section|header|footer|main|nav|br)$/;
    return this.childNodes.map((c) => (c.nodeType === 3 ? c.data : c.localName === 'br' ? '\n' : (block.test(c.localName) ? '\n' : '') + c.innerText)).join('').replace(/\n{2,}/g, '\n').trim();
  }
  set innerText(v) { this.textContent = v; }
  get innerHTML() { return this._raw ? this._raw.replace(/^<svg[^>]*>|<\/svg>$/g, '') : this.childNodes.map(serialize).join(''); }
  set innerHTML(html) {
    for (const c of this.childNodes) { c.parentNode = null; forget(c); }
    this.childNodes = [];
    const frag = parseHTML(String(html ?? ''));
    for (const n of frag) { n.parentNode = this; this.childNodes.push(n); }
    onMutate(this);
  }
  get outerHTML() { return serialize(this); }
  insertAdjacentHTML(pos, html) {
    const nodes = parseHTML(html);
    const p = this.parentNode;
    if (pos === 'beforeend') nodes.forEach((n) => this.appendChild(n));
    else if (pos === 'afterbegin') nodes.reverse().forEach((n) => this.insertBefore(n, this.firstChild));
    else if (pos === 'beforebegin' && p) nodes.forEach((n) => p.insertBefore(n, this));
    else if (pos === 'afterend' && p) { const nx = this.nextSibling; nodes.forEach((n) => p.insertBefore(n, nx)); }
  }
  // 选择器
  querySelectorAll(sel) { const list = parseSelector(sel); const out = []; walk(this, (e) => { if (e !== this && matchList(e, list)) out.push(e); }); return out; }
  querySelector(sel) { const list = parseSelector(sel); let found = null; walk(this, (e) => { if (!found && e !== this && matchList(e, list)) found = e; return !!found; }); return found; }
  getElementsByTagName(t) { return this.querySelectorAll(t); }
  getElementsByClassName(c) { return this.querySelectorAll('.' + c.trim().split(/\s+/).join('.')); }
  matches(sel) { return matchList(this, parseSelector(sel)); }
  closest(sel) { const list = parseSelector(sel); let e = this; while (e && e.nodeType === 1) { if (matchList(e, list)) return e; e = e.parentNode; } return null; }
  // 事件
  addEventListener(type, fn, opts) { if (!fn) return; (this._listeners[type] ||= []).push({ fn, once: !!(opts && opts.once) }); }
  removeEventListener(type, fn) { const l = this._listeners[type]; if (l) this._listeners[type] = l.filter((x) => x.fn !== fn); }
  dispatchEvent(ev) { return dispatch(this, ev); }
  click() {
    const ok = dispatch(this, makeEvent('click', { bubbles: true }));
    // <a download> 的默认动作：导出文件（小程序里由 bom.js 改成复制到剪贴板）
    if (ok && this.localName === 'a' && this.hasAttribute('download') && this._download) this._download();
  }
  focus() { this.ownerDocument && (this.ownerDocument.activeElement = this); onFocus(this); }
  blur() {}
  select() {}
  scrollIntoView() { onScrollIntoView(this); }
  scrollTo() {}
  // 布局：小程序里拿不到同步的尺寸，用渲染后量到的值（没量过就是估计值）
  getBoundingClientRect() { return measure(this); }
  get offsetWidth() { return measure(this).width; }
  get offsetHeight() { return measure(this).height; }
  get clientWidth() { return measure(this).width; }
  get clientHeight() { return measure(this).height; }
  get offsetTop() { return measure(this).top; }
  get offsetLeft() { return measure(this).left; }
  get scrollWidth() { return measure(this).width; }
  get scrollHeight() { return measure(this).height; }
  get scrollTop() { return this._scrollTop || 0; }
  set scrollTop(v) { this._scrollTop = v; }
  get scrollLeft() { return this._scrollLeft || 0; }
  set scrollLeft(v) { this._scrollLeft = v; }
  getClientRects() { return this.hidden ? [] : [measure(this)]; }
}

// 从页面上拿掉的节点（整棵子树）：位置编号不再指向它们，渲染缓存作废
function forget(node) {
  if (node.nodeType !== 1) return;
  if (node._ri !== undefined && byId.get(node._ri) === node) byId.delete(node._ri);
  node._rn = null; node._ri = undefined;
  for (const c of node.childNodes) forget(c);
}

// on<事件> 属性：onclick / oninput / onchange …
for (const t of ['click', 'input', 'change', 'submit', 'keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'pointerleave', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'load', 'error', 'focus', 'blur', 'toggle', 'animationend', 'transitionend']) {
  Object.defineProperty(Element.prototype, 'on' + t, {
    get() { return this['_on' + t] || null; },
    set(fn) { this['_on' + t] = fn; },
  });
}

export class DocumentFragment {
  constructor() { this.nodeType = 11; this.childNodes = []; }
  appendChild(n) { this.childNodes.push(n); return n; }
  append(...ns) { ns.forEach((n) => this.appendChild(typeof n === 'string' ? new Text(n) : n)); }
}

// ---------- 事件 ----------

export function makeEvent(type, init = {}) {
  return {
    type, bubbles: !!init.bubbles, cancelable: true, defaultPrevented: false, target: null, currentTarget: null,
    _stop: false, _stopNow: false, timeStamp: Date.now(), isTrusted: true,
    clientX: init.clientX || 0, clientY: init.clientY || 0, pageX: init.clientX || 0, pageY: init.clientY || 0,
    key: init.key || '', detail: init.detail, touches: init.touches || [], pointerType: 'touch',
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this._stop = true; },
    stopImmediatePropagation() { this._stop = true; this._stopNow = true; },
    composedPath() { const p = []; let n = this.target; while (n) { p.push(n); n = n.parentNode; } return p; },
  };
}

function dispatch(target, ev) {
  ev.target = target;
  const path = [];
  for (let n = target; n; n = n.parentNode) path.push(n);
  if (target.ownerDocument && target.ownerDocument.defaultView) path.push(target.ownerDocument.defaultView);
  for (const node of ev.bubbles ? path : [target]) {
    ev.currentTarget = node;
    const prop = node['_on' + ev.type];
    if (typeof prop === 'function') { try { prop.call(node, ev); } catch (e) { report(e); } }
    const list = node._listeners && node._listeners[ev.type];
    if (list) {
      for (const l of list.slice()) {
        if (l.once) node.removeEventListener(ev.type, l.fn);
        try { l.fn.call(node, ev); } catch (e) { report(e); }
        if (ev._stopNow) break;
      }
    }
    if (ev._stop) break;
  }
  return !ev.defaultPrevented;
}
function report(e) { console.error('[网页代码出错]', e && e.stack || e); }

// ---------- HTML 解析（网页版模板用的写法都是规整的 HTML，这里不需要处理所有边角情况） ----------

const RE_TAG = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const RE_ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function parseHTML(html) {
  const root = new Element('#root');
  const stack = [root];
  let last = 0;
  RE_TAG.lastIndex = 0;
  let m;
  const top = () => stack[stack.length - 1];
  const text = (s) => { if (s) top().childNodes.push(Object.assign(new Text(decodeEntities(s)), { parentNode: top() })); };
  while ((m = RE_TAG.exec(html))) {
    text(html.slice(last, m.index));
    last = RE_TAG.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) { // 结束标签：一直弹到同名标签（容忍没写结束标签的 <p>、<li>）
      const name = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName === name) { stack.length = i; break; }
      continue;
    }
    const name = m[2].toLowerCase();
    const el = new Element(name);
    RE_ATTR.lastIndex = 0;
    let a;
    while ((a = RE_ATTR.exec(m[3] || ''))) {
      const k = a[1].toLowerCase();
      const v = decodeEntities(a[2] ?? a[3] ?? a[4] ?? '');
      if (k === 'style') parseStyle(v, el.style._map); else el.attributes.set(k, v);
    }
    el.parentNode = top();
    top().childNodes.push(el);
    if (name === 'svg') {
      // 整段 SVG 原样保留，渲染成一张图片（小程序不支持内嵌 SVG）
      const end = findClose(html, last, 'svg');
      el._raw = html.slice(m.index, end.close);
      last = end.after;
      RE_TAG.lastIndex = last;
      continue;
    }
    if (name === 'script' || name === 'style' || name === 'textarea') {
      const end = findClose(html, last, name);
      const inner = html.slice(last, end.innerEnd ?? end.close);
      if (name === 'textarea') el._value = decodeEntities(inner);
      last = end.after;
      RE_TAG.lastIndex = last;
      continue;
    }
    if (!VOID.has(name) && !m[4]) stack.push(el);
  }
  text(html.slice(last));
  const nodes = root.childNodes;
  for (const n of nodes) n.parentNode = null;
  return nodes;
}
function findClose(html, from, name) {
  const re = new RegExp(`<(/?)${name}\\b[^>]*>`, 'gi');
  re.lastIndex = from;
  let depth = 1; let m;
  while ((m = re.exec(html))) {
    if (m[1]) { depth--; if (!depth) return { close: re.lastIndex, after: re.lastIndex, innerEnd: m.index }; } else if (!m[0].endsWith('/>')) depth++;
  }
  return { close: html.length, after: html.length, innerEnd: html.length };
}

function serialize(n) {
  if (n.nodeType === 3) return escText(n.data);
  if (n._raw) return n._raw;
  const attrs = [...n.attributes].map(([k, v]) => (v === '' ? ` ${k}` : ` ${k}="${escAttr(v)}"`)).join('');
  const st = n._style && n.style.cssText ? ` style="${escAttr(n.style.cssText)}"` : '';
  if (VOID.has(n.localName)) return `<${n.localName}${attrs}${st}>`;
  return `<${n.localName}${attrs}${st}>${n.childNodes.map(serialize).join('')}</${n.localName}>`;
}

// ---------- 选择器：标签 #id .class [属性] [属性="值"]，后代 / 子代组合，逗号并列 ----------

const selCache = new Map();
function parseSelector(sel) {
  sel = String(sel).trim();
  if (selCache.has(sel)) return selCache.get(sel);
  const list = splitTop(sel, ',').map((part) => {
    const steps = [];
    let comb = ' ';
    const re = /\s*(>|\+|~)?\s*((?:[a-zA-Z*][\w-]*)?(?:#[\w-]+|\.[\w-]+|\[[^\]]+\]|:[\w-]+(?:\([^)]*\))?)*)/g;
    let m;
    const s = part.trim();
    let idx = 0;
    while (idx < s.length) {
      re.lastIndex = idx;
      m = re.exec(s);
      if (!m || !m[0]) break;
      if (m[2]) { steps.push({ comb: m[1] || comb, c: parseCompound(m[2]) }); comb = ' '; } else if (m[1]) comb = m[1];
      idx = re.lastIndex;
    }
    if (steps.length) steps[0].comb = null;
    return steps;
  });
  selCache.set(sel, list);
  return list;
}
function splitTop(s, ch) {
  const out = []; let depth = 0; let cur = '';
  for (const c of s) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === ch && !depth) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
function parseCompound(s) {
  const c = { tag: null, id: null, classes: [], attrs: [], pseudo: [] };
  const re = /^([a-zA-Z*][\w-]*)|#([\w-]+)|\.([\w-]+)|\[\s*([\w-]+)\s*(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]*)))?\s*\]|:([\w-]+)(?:\(([^)]*)\))?/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1]) c.tag = m[1] === '*' ? null : m[1].toLowerCase();
    else if (m[2]) c.id = m[2];
    else if (m[3]) c.classes.push(m[3]);
    else if (m[4]) c.attrs.push({ k: m[4].toLowerCase(), op: m[5], v: m[6] ?? m[7] ?? m[8] });
    else if (m[9]) c.pseudo.push({ name: m[9], arg: m[10] });
    if (!m[0]) break;
  }
  return c;
}
function matchCompound(e, c) {
  if (!e || e.nodeType !== 1) return false;
  if (c.tag && e.localName !== c.tag) return false;
  if (c.id && e.getAttribute('id') !== c.id) return false;
  if (c.classes.length) { const cl = ' ' + (e.getAttribute('class') || '') + ' '; for (const k of c.classes) if (cl.indexOf(' ' + k + ' ') < 0) return false; }
  for (const a of c.attrs) {
    const v = a.k === 'type' && !e.hasAttribute('type') ? null : e.getAttribute(a.k);
    if (v === null) return false;
    if (a.op === '=' && v !== a.v) return false;
    if (a.op === '^=' && !v.startsWith(a.v)) return false;
    if (a.op === '*=' && !v.includes(a.v)) return false;
    if (a.op === '~=' && !v.split(/\s+/).includes(a.v)) return false;
  }
  for (const p of c.pseudo) {
    if (p.name === 'not' && matchList(e, parseSelector(p.arg))) return false;
    if (p.name === 'disabled' && !e.disabled) return false;
    if (p.name === 'checked' && !e.checked) return false;
    if (p.name === 'first-child' && e.parentNode && e.parentNode.children[0] !== e) return false;
    if (p.name === 'last-child' && e.parentNode && e.parentNode.lastElementChild !== e) return false;
  }
  return true;
}
function matchSteps(e, steps, i) {
  if (!matchCompound(e, steps[i].c)) return false;
  if (i === 0) return true;
  const comb = steps[i].comb;
  if (comb === '>') return matchSteps(e.parentNode, steps, i - 1);
  if (comb === '+') return matchSteps(e.previousElementSibling, steps, i - 1);
  for (let p = e.parentNode; p && p.nodeType === 1; p = p.parentNode) if (matchSteps(p, steps, i - 1)) return true;
  return false;
}
function matchList(e, list) {
  for (const steps of list) if (steps.length && matchSteps(e, steps, steps.length - 1)) return true;
  return false;
}
function walk(root, fn) {
  const stack = [...root.childNodes].reverse();
  if (root.nodeType === 1) { /* 从子节点开始 */ }
  while (stack.length) {
    const n = stack.pop();
    if (n.nodeType !== 1) continue;
    if (fn(n)) return;
    for (let i = n.childNodes.length - 1; i >= 0; i--) stack.push(n.childNodes[i]);
  }
}

// ---------- 布局 / 焦点 / 滚动：由 bom.js 注入小程序的实现 ----------

let measureImpl = () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 });
let onFocus = () => {};
let onScrollIntoView = () => {};
export function setLayoutHooks(h) {
  if (h.measure) measureImpl = h.measure;
  if (h.focus) onFocus = h.focus;
  if (h.scrollIntoView) onScrollIntoView = h.scrollIntoView;
}
function measure(el) { return measureImpl(el); }
