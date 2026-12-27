// 迷你浏览器环境：在小程序里装上 window / document / localStorage / fetch / 画布 / 声音 等
// 网页版代码（miniprogram/web/，从 public/js 同步过来）只看到这些，跟在浏览器里一样运行
import { Element, Text, DocumentFragment, parseHTML, makeEvent, setMutationHook, setLayoutHooks, markDirty } from './dom.js';
import { apiBase, familyKeyHeader, svgFile, grabSprite, land } from '../platform.js';

// 小程序里不一定有 globalThis：全局对象拿不到时，网页代码靠 globals.js 的导入拿这些对象
const G = typeof globalThis !== 'undefined' ? globalThis : {};
const win = Object.assign({}, wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync());

// 自己画导航栏（app.json 的 navigationStyle: custom）：顶栏的头像 / 阳光 / 设置放进微信标题那一行，
// 右边留给微信的胶囊按钮。页面内容从导航栏下面开始，所以网页版看到的窗口高度要减掉它。
export const nav = { h: 0, css: '' };
function calcNav() {
  const sb = win.statusBarHeight || 0;
  let m = null;
  try { m = wx.getMenuButtonBoundingClientRect(); } catch (e) { /* 个别环境拿不到，用下面的估计值 */ }
  if (!m || !m.height || !(m.left > 0) || m.left > win.windowWidth) m = { top: sb + 6, height: 32, left: win.windowWidth - 97 };
  const gap = Math.max(4, m.top - sb);
  nav.h = Math.round(m.top + m.height + gap);
  nav.css = `--nav-h:${nav.h}px;--nav-top:${Math.round(m.top)}px;--nav-bar:${Math.round(m.height)}px;--nav-right:${Math.round(win.windowWidth - m.left + 8)}px;`;
  win.windowHeight -= nav.h;
}
calcNav();
export const BASE = apiBase + '/';

// ---------- 改动通知：攒一下，一起交给页面渲染 ----------

const mutationListeners = new Set();
let pending = false;
const observers = new Set();
export function onDomChange(fn) { mutationListeners.add(fn); return () => mutationListeners.delete(fn); }
setMutationHook((node) => {
  markDirty(node); // 每一次改动都要标上（攒着一起渲染的只是通知）
  if (pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    for (const fn of mutationListeners) fn();
    for (const o of observers) { try { o.cb([], o); } catch (e) { console.error(e); } }
  }, 0);
});

// ---------- document ----------

const html = new Element('html');
const head = new Element('head');
const body = new Element('body');
html.appendChild(head);
html.appendChild(body);

const document = {
  nodeType: 9,
  documentElement: html,
  head,
  body,
  hidden: false,
  visibilityState: 'visible',
  activeElement: null,
  readyState: 'complete',
  title: '小园丁习惯打卡',
  _listeners: {},
  createElement: (t) => setDoc(new Element(t)),
  createElementNS: (ns, t) => setDoc(new Element(t)),
  createTextNode: (s) => new Text(s),
  createDocumentFragment: () => new DocumentFragment(),
  getElementById: (id) => html.querySelector('#' + id),
  querySelector: (s) => html.querySelector(s),
  querySelectorAll: (s) => html.querySelectorAll(s),
  addEventListener(type, fn, opts) { (this._listeners[type] ||= []).push({ fn, once: !!(opts && opts.once) }); },
  removeEventListener(type, fn) { const l = this._listeners[type]; if (l) this._listeners[type] = l.filter((x) => x.fn !== fn); },
  dispatchEvent(ev) { fire(this, ev); return true; },
  get parentNode() { return null; },
};
html.parentNode = document;
function setDoc(el) { el.ownerDocument = document; return el; }
Object.defineProperty(Element.prototype, 'ownerDocument', { get() { return document; }, set() {}, configurable: true });

function fire(target, ev) {
  ev.target = ev.target || target;
  ev.currentTarget = target;
  const prop = target['on' + ev.type];
  if (typeof prop === 'function') { try { prop.call(target, ev); } catch (e) { console.error(e); } }
  const list = target._listeners[ev.type];
  if (list) for (const l of list.slice()) { if (l.once) target.removeEventListener(ev.type, l.fn); try { l.fn.call(target, ev); } catch (e) { console.error(e); } }
}

// 网页版 index.html 的页面骨架
body.innerHTML = `
  <header id="topbar" hidden></header>
  <div id="storage-warn" class="banner danger" hidden>⚠️ 这台设备存不下新记录了！请爸爸妈妈打开 PC 同步，或在家长中心导出备份。</div>
  <main id="view"></main>
  <nav id="tabbar" hidden></nav>
  <div id="timer-chip" hidden></div>
  <div id="modal-root"></div>
  <div id="toast-root" aria-live="polite"></div>
  <button id="to-top" hidden aria-label="回到顶部"><img src="/sprites/ui/ui_top.webp" alt="" draggable="false"></button>`;

// ---------- window ----------

const listeners = {};
let scrollY = 0;
export function setScrollY(y) { scrollY = y; fireWin(makeEvent('scroll')); }

const mediaQueries = [];
function evalMedia(q) {
  const w = win.windowWidth; const h = win.windowHeight;
  return String(q).split(',').some((part) => part.split(/\band\b/).every((c) => {
    c = c.trim().replace(/^only\s+|^screen\s*/g, '').trim();
    if (!c) return true;
    let m;
    if ((m = c.match(/\(\s*max-width\s*:\s*([\d.]+)px\s*\)/))) return w <= +m[1];
    if ((m = c.match(/\(\s*min-width\s*:\s*([\d.]+)px\s*\)/))) return w >= +m[1];
    if ((m = c.match(/\(\s*orientation\s*:\s*(\w+)\s*\)/))) return (w > h ? 'landscape' : 'portrait') === m[1];
    if (/prefers-reduced-motion\s*:\s*reduce/.test(c)) return false;
    if (/prefers-color-scheme\s*:\s*dark/.test(c)) return false;
    if (/hover\s*:\s*hover/.test(c)) return false;
    if (/pointer\s*:\s*coarse/.test(c)) return true;
    return false;
  }));
}

const history = {
  _stack: [{ state: null }],
  get length() { return this._stack.length; },
  get state() { return this._stack[this._stack.length - 1].state; },
  pushState(state) { this._stack.push({ state }); },
  replaceState(state) { this._stack[this._stack.length - 1] = { state }; },
  back() {
    if (this._stack.length > 1) this._stack.pop();
    const ev = makeEvent('popstate'); ev.state = this.state;
    setTimeout(() => fireWin(ev), 0);
  },
  go(n) { if (n < 0) for (let i = 0; i < -n; i++) this.back(); },
};

const storage = {
  getItem(k) { try { const v = wx.getStorageSync(k); return v === '' || v == null ? null : String(v); } catch (e) { return null; } },
  setItem(k, v) { wx.setStorageSync(k, String(v)); },
  removeItem(k) { try { wx.removeStorageSync(k); } catch (e) { /* ignore */ } },
  clear() { try { wx.clearStorageSync(); } catch (e) { /* ignore */ } },
  key(i) { try { return wx.getStorageInfoSync().keys[i] || null; } catch (e) { return null; } },
  get length() { try { return wx.getStorageInfoSync().keys.length; } catch (e) { return 0; } },
};
const session = new Map();
const sessionStorage = { getItem: (k) => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, String(v)), removeItem: (k) => session.delete(k), clear: () => session.clear() };

const navigator = {
  userAgent: `Mozilla/5.0 (${win.platform === 'android' ? 'Linux; Android' : 'iPhone; CPU iPhone OS'}) MiniProgram Tablet`,
  language: 'zh-CN',
  onLine: true,
  maxTouchPoints: 5,
  // 12-16：不用 vibrateLong（一振 0.4 秒太长）；按时长分轻 / 中 / 重短振（设置里的震动档位在网页那边已经缩过时长）
  vibrate: (ms) => { try { const v = Array.isArray(ms) ? Math.max(...ms.filter((_, i) => !(i % 2))) : ms; if (v > 0) wx.vibrateShort({ type: v < 25 ? 'light' : v < 50 ? 'medium' : 'heavy' }); } catch (e) { /* ignore */ } return true; },
  userActivation: { hasBeenActive: true, isActive: true },
};

const location = {
  href: BASE, origin: apiBase, protocol: apiBase.split(':')[0] + ':', host: apiBase.replace(/^https?:\/\//, ''),
  hostname: apiBase.replace(/^https?:\/\//, '').split(':')[0], pathname: '/', search: '', hash: '',
  reload() { wx.reLaunch({ url: '/pages/web/web' }); },
  assign() {}, replace() {},
};

function fireWin(ev) {
  ev.target = ev.target || windowObj;
  ev.currentTarget = windowObj;
  const prop = windowObj['on' + ev.type];
  if (typeof prop === 'function') { try { prop.call(windowObj, ev); } catch (e) { console.error(e); } }
  const list = listeners[ev.type];
  if (list) for (const l of list.slice()) { if (l.once) windowObj.removeEventListener(ev.type, l.fn); try { l.fn.call(windowObj, ev); } catch (e) { console.error(e); } }
}
export function fireWindowEvent(type, extra = {}) { fireWin(Object.assign(makeEvent(type), extra)); }

// 12-13：回调的时间用 performance.now()（对战里别的时间都用它比；以前传 Date.now()，点植物的射程圈可能一直不显示）
// 12-12 夜（性能）：网页那边的 requestAnimationFrame 排成一队，一帧统一跑一次——
// · 页面上有画布时，由画布自己的刷新（pages/web/web.js 的 attachCanvas）每帧先 flushRaf() 算游戏，再把画好的图贴上去：两个循环合成一个，跟着屏幕刷新走；
//   画布那边万一没在刷新，50ms 的保底定时器接着跑
// · 没有画布时还是 16ms 定时器
// · 切到后台（document.hidden）一律不跑，只每 250ms 看一眼：对战、冒险这些小游戏在后台自动停住，回来接着打
const rafQ = new Map(); let rafN = 0; let rafTimer = 0; let rafLast = 0; const rafPumps = new Set();
let pumpPrev = 0; let pumpIv = 16.7; let pumpOdd = false;
export const rafStat = { calls: 0, lead: 0, runs: 0, iv: 0 };
function rafSchedule() {
  if (rafTimer || !rafQ.size) return;
  rafTimer = setTimeout(() => { rafTimer = 0; flushRaf(); }, document.hidden ? 250 : rafPumps.size ? 50 : 16);
}
export function flushRaf(pump) {
  rafStat.calls++;
  // 页面上好几块画布（对战的战场、技能按钮）：只让最早挂上的那块带头，不然一帧跑好几次
  if (pump != null && rafPumps.size && pump !== rafPumps.values().next().value) return;
  if (pump != null) rafStat.lead++;
  if (rafTimer) { clearTimeout(rafTimer); rafTimer = 0; }
  if (!rafQ.size) return;
  const t = globals.performance.now();
  // 最多 60 帧一秒：看画布刷新的间隔（取平滑平均），120Hz 的高刷屏固定隔一次跑一次，省一半电
  // （不能按「离上次跑过了多久」判断：回调稍晚一点就会多跳一帧，实测掉到 40 帧）
  if (pump != null) {
    if (pumpPrev) pumpIv = pumpIv * 0.9 + Math.min(50, t - pumpPrev) * 0.1;
    pumpPrev = t;
    if (pumpIv < 11 && (pumpOdd = !pumpOdd)) { rafSchedule(); return; }
  }
  // 后台不跑；保底定时器和画布刷新挨得太近时只跑一次
  if (document.hidden || t - rafLast < 4) { rafSchedule(); return; }
  rafLast = t; rafStat.runs++; rafStat.iv = pumpIv;
  const q = [...rafQ.values()]; rafQ.clear();
  for (const cb of q) { try { cb(t); } catch (e) { console.error(e); } }
  rafSchedule();
}
// pump 用每块画布自己的登记对象（不用编号：画布重新挂载时编号不变，旧的停下会把新的一起删掉）
export function setRafPump(pump, on) { if (on) rafPumps.add(pump); else rafPumps.delete(pump); }
const raf = (cb) => { const id = ++rafN; rafQ.set(id, cb); rafSchedule(); return id; };
const caf = (id) => { rafQ.delete(id); };

const windowObj = {
  document,
  history,
  location,
  navigator,
  localStorage: storage,
  sessionStorage,
  get innerWidth() { return win.windowWidth; },
  get innerHeight() { return win.windowHeight; },
  get outerWidth() { return win.windowWidth; },
  get devicePixelRatio() { return win.pixelRatio || 2; },
  get scrollY() { return scrollY; },
  get pageYOffset() { return scrollY; },
  scrollX: 0,
  isSecureContext: false,
  screen: { width: win.screenWidth, height: win.screenHeight },
  addEventListener(type, fn, opts) { (listeners[type] ||= []).push({ fn, once: !!(opts && opts.once) }); },
  removeEventListener(type, fn) { const l = listeners[type]; if (l) listeners[type] = l.filter((x) => x.fn !== fn); },
  dispatchEvent(ev) { fireWin(ev); return true; },
  scrollTo(x, y) {
    const top = typeof x === 'object' ? (x.top ?? scrollY) : (y ?? 0);
    if (land.hold) { land.sy = Math.max(0, top); return; } // 横着的时候先记着，转回竖屏再滚
    wx.pageScrollTo({ scrollTop: Math.max(0, top), duration: typeof x === 'object' && x.behavior === 'smooth' ? 300 : 0 });
  },
  scrollBy(x, y) { const dy = typeof x === 'object' ? (x.top || 0) : (y || 0); windowObj.scrollTo({ top: scrollY + dy }); },
  matchMedia(q) {
    // 12-13：同一个查询只建一个（以前每次撒彩带、闪屏都新建一个放进列表，从不删）
    const had = mediaQueries.find((x) => x.media === q);
    if (had) return had;
    const mq = { media: q, get matches() { return evalMedia(q); }, _l: [], addEventListener(t, fn) { this._l.push(fn); }, removeEventListener(t, fn) { this._l = this._l.filter((x) => x !== fn); }, addListener(fn) { this._l.push(fn); }, removeListener() {} };
    mediaQueries.push(mq);
    return mq;
  },
  getComputedStyle: (el) => ({ getPropertyValue: (k) => (el && el.style ? el.style.getPropertyValue(k) : ''), paddingBottom: '18px', paddingTop: '18px', display: el && el.hidden ? 'none' : 'block' }),
  requestAnimationFrame: raf,
  cancelAnimationFrame: caf,
  requestIdleCallback: (cb) => setTimeout(() => cb({ timeRemaining: () => 10 }), 1),
  alert: (msg) => wx.showModal({ content: String(msg), showCancel: false }),
  confirm: () => false,
  open: () => null,
  print() {},
  speechSynthesis: undefined,
};
windowObj.window = windowObj;
windowObj.self = windowObj;
windowObj.top = windowObj;
windowObj.parent = windowObj;
windowObj.globalThis = windowObj;
document.defaultView = windowObj;

// 窗口大小变了（平板转屏）：通知网页版和媒体查询
if (wx.onWindowResize) {
  wx.onWindowResize((res) => {
    if (land.hold) return; // 花园行动把手机转成横屏了：后面的页面不用跟着变
    Object.assign(win, res.size || {});
    calcNav();
    for (const mq of mediaQueries) for (const fn of mq._l) { try { fn({ matches: mq.matches, media: mq.media }); } catch (e) { console.error(e); } }
    fireWin(makeEvent('resize'));
  });
}

// ---------- fetch（相对地址都指向服务器） ----------

function resolveUrl(u) {
  u = String(u);
  if (/^https?:\/\//.test(u) || u.startsWith('data:')) return u;
  if (u.startsWith('/')) return apiBase + u;
  return BASE + u.replace(/^\.\//, '');
}
function fetch(input, init = {}) {
  const url = resolveUrl(typeof input === 'string' ? input : input.url);
  // 访问自己的服务器：自动带上家庭密钥（小程序没有 cookie）
  const headers = { ...(url.startsWith(apiBase) ? familyKeyHeader() : {}), ...(init.headers || {}) };
  let data = init.body;
  if (data && data._buf) data = data._buf;
  return new Promise((resolve, reject) => {
    wx.request({
      url, method: init.method || 'GET', header: headers, data, responseType: 'arraybuffer', dataType: 'arraybuffer', timeout: 30000,
      success(res) {
        const buf = res.data;
        const text = () => { try { return decodeUtf8(new Uint8Array(buf)); } catch (e) { return ''; } };
        const h = res.header || {};
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode,
          headers: { get: (n) => h[n] ?? h[n.toLowerCase()] ?? null },
          text: async () => text(), json: async () => JSON.parse(text()), arrayBuffer: async () => buf,
        });
      },
      fail(err) { reject(new TypeError(err.errMsg || 'Failed to fetch')); },
    });
  });
}
function decodeUtf8(bytes) {
  let out = ''; let i = 0;
  while (i < bytes.length) {
    const c = bytes[i++];
    if (c < 0x80) out += String.fromCharCode(c);
    else if (c < 0xe0) out += String.fromCharCode(((c & 31) << 6) | (bytes[i++] & 63));
    else if (c < 0xf0) out += String.fromCharCode(((c & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63));
    else { const cp = ((c & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63); out += String.fromCodePoint(cp); }
  }
  return out;
}

// ---------- Blob / File / URL ----------

class Blob {
  constructor(parts = [], opts = {}) {
    this.type = opts.type || '';
    this._parts = parts;
    const b0 = parts.length === 1 ? parts[0] : null; // 别的环境里来的 ArrayBuffer，instanceof 认不出来
    this._buf = b0 && (b0 instanceof ArrayBuffer || Object.prototype.toString.call(b0) === '[object ArrayBuffer]') ? b0 : b0 && ArrayBuffer.isView(b0) ? b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.byteLength) : null;
    this._path = opts._path || null;
    this.size = this._buf ? this._buf.byteLength : parts.reduce((a, p) => a + (typeof p === 'string' ? p.length : (p.byteLength || 0)), 0);
  }
  async text() { if (this._path) return wx.getFileSystemManager().readFileSync(this._path, 'utf8'); return this._parts.map((p) => (typeof p === 'string' ? p : decodeUtf8(new Uint8Array(p)))).join(''); }
  async arrayBuffer() { if (this._buf) return this._buf; if (this._path) return wx.getFileSystemManager().readFileSync(this._path); return new TextEncoderLite().encode(await this.text()).buffer; }
}
class File extends Blob { constructor(parts, name, opts) { super(parts, opts); this.name = name; this.lastModified = Date.now(); } }
class TextEncoderLite {
  encode(s) {
    const out = [];
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }
}
const objectUrls = new Map();
const URLStatic = {
  createObjectURL(blob) {
    if (blob._path) return blob._path;
    // 画布转出来的图片：写成临时文件，<image> 才显示得了（传卷子的预览）
    if (blob._buf && /^image\/(jpeg|png)/.test(blob.type)) { const f = `${wx.env.USER_DATA_PATH}/ou${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${blob.type.slice(6) === 'png' ? 'png' : 'jpg'}`; try { wx.getFileSystemManager().writeFileSync(f, blob._buf); objectUrls.set(f, blob); return f; } catch (e) { console.error('图片写不进去', e); } }
    const id = 'blob:' + Math.random().toString(36).slice(2); objectUrls.set(id, blob); return id;
  },
  revokeObjectURL(id) { if (objectUrls.delete(id) && !id.startsWith('blob:')) { try { wx.getFileSystemManager().unlinkSync(id); } catch (e) { /* 已经没了 */ } } },
};
// 导出备份：小程序里没有「下载」，改成复制到剪贴板
Element.prototype._download = function () {
  const blob = objectUrls.get(this.getAttribute('href'));
  if (!blob) return;
  blob.text().then((t) => wx.setClipboardData({ data: t, success: () => wx.showToast({ title: '已复制到剪贴板', icon: 'none' }) }));
};

// ---------- 画布：网页版同步调用 getContext，这里先画在离屏画布上，页面再把它贴到真画布 ----------

let sharedCanvas = null;
function offscreen(w = 300, h = 150) {
  return wx.createOffscreenCanvas({ type: '2d', width: Math.max(1, w | 0), height: Math.max(1, h | 0) });
}
function sizeOf(el, k, def) { const v = Number(el.getAttribute(k)); return v > 0 ? v : def; }
Object.defineProperty(Element.prototype, 'width', {
  get() { if (this.localName === 'canvas') return sizeOf(this, 'width', 300); if (this.localName === 'img') return this._img ? this._img.width : 0; return 0; },
  set(v) { this.setAttribute('width', v); if (this._off) this._off.width = Math.max(1, v | 0); },
  configurable: true,
});
Object.defineProperty(Element.prototype, 'height', {
  get() { if (this.localName === 'canvas') return sizeOf(this, 'height', 150); if (this.localName === 'img') return this._img ? this._img.height : 0; return 0; },
  set(v) { this.setAttribute('height', v); if (this._off) this._off.height = Math.max(1, v | 0); },
  configurable: true,
});
Element.prototype.getContext = function (type) {
  if (this.localName !== 'canvas' || (type !== '2d' && type !== undefined)) return null;
  if (!this._off) {
    try { this._off = offscreen(this.width, this.height); } catch (e) { console.error('离屏画布不可用', e); return null; }
    const ctx = this._off.getContext('2d');
    const el = this;
    // 真画布的 ctx.canvas 只读，方法也不一定能改：包一层，canvas 指回迷你 DOM 的元素，画图的方法顺便打标记
    el._frame = 0;
    const own = {};
    // 12-13：对战一帧要调几百次，别每次都新建数组（以前 (...a) => a.map(...) 每次两个数组）；只有第一个参数可能是迷你 DOM 的图 / 画布
    const real = (x) => (x && x._img ? x._img : x && x._off ? x._off : x);
    for (const fn of ['fillRect', 'fill', 'stroke', 'fillText', 'strokeText', 'clearRect']) {
      const orig = ctx[fn];
      if (typeof orig === 'function') own[fn] = function () { el._frame++; return orig.apply(ctx, arguments); };
    }
    for (const fn of ['drawImage', 'putImageData', 'createPattern']) {
      const orig = ctx[fn];
      if (typeof orig !== 'function') continue;
      own[fn] = function (a, b, c, d, e, f, g, h, i) {
        el._frame++;
        const n = arguments.length, r = real(a);
        if (n === 3) return orig.call(ctx, r, b, c);
        if (n === 5) return orig.call(ctx, r, b, c, d, e);
        if (n === 9) return orig.call(ctx, r, b, c, d, e, f, g, h, i);
        if (n === 2) return orig.call(ctx, r, b);
        const args = Array.prototype.slice.call(arguments); args[0] = r; return orig.apply(ctx, args);
      };
    }
    // 包在空壳外面，别直接包 ctx：手机上 ctx.canvas 是锁死的，直接包着换掉它，一读就报错（12-26 万象进化只剩草地）
    this._ctx = new Proxy({}, {
      get(_, k) {
        if (k === 'canvas') return el;
        if (k in own) return own[k];
        const v = ctx[k];
        return typeof v === 'function' ? (own[k] = v.bind(ctx)) : v;
      },
      set(_, k, v) { ctx[k] = v; return true; },
      has(_, k) { return k in ctx; },
    });
  }
  return this._ctx;
};
Element.prototype.toDataURL = function (type, q) { return this._off && this._off.toDataURL ? this._off.toDataURL(type, q) : ''; };
Element.prototype.toBlob = function (cb, type = 'image/png', q) {
  const url = this.toDataURL(type === 'image/webp' ? 'image/png' : type, q);
  if (!url) { cb(null); return; }
  const real = url.slice(5, url.indexOf(';'));
  cb(new Blob([wx.base64ToArrayBuffer(url.split(',')[1])], { type: real }));
};

function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36); }

// new Image()：用离屏画布的 createImage 加载（SVG、本地图片、网络图片）
class ImageShim {
  constructor() {
    if (!sharedCanvas) sharedCanvas = offscreen(1, 1);
    this._img = sharedCanvas.createImage();
    this.onload = null; this.onerror = null; this.onbad = null; this.complete = false; // onbad：下不来时叫一声（loading.js 数图用，不占 onerror）
    this._img.onload = () => { this.complete = true; this.onload && this.onload(); };
    this._img.onerror = (e) => { this.onbad && this.onbad(); this.onerror && this.onerror(e); };
  }
  set src(v) {
    this._src = v;
    let u = String(v);
    // 战斗里的植物 / 怪物是 SVG：写成本地文件再加载
    const m = u.match(/^data:image\/svg\+xml;charset=utf-8,(.*)$/s);
    if (m) { const svg = decodeURIComponent(m[1]); u = svgFile(svg, 'c' + svg.length.toString(36) + hashStr(svg)); }
    // 12-13：/sprites/ 的图用手机上存好的那份（和页面上的 <img> 一样）；没存过的先下到手机上再画（12-27，插在后台的队前面）
    if (u.startsWith('/sprites/')) { grabSprite(apiBase + u, (s) => { if (this._src === v) this._img.src = s; }); return; }
    if (u.startsWith('/') && !u.startsWith(wx.env.USER_DATA_PATH)) u = apiBase + u;
    this._img.src = u;
  }
  get src() { return this._src; }
  get width() { return this._img.width; }
  get height() { return this._img.height; }
  get naturalWidth() { return this._img.width; }
  get naturalHeight() { return this._img.height; }
  decode() { return this.complete ? Promise.resolve() : new Promise((r, j) => { const ol = this.onload; this.onload = () => { ol && ol(); r(); }; this.onerror = j; }); }
}

// ---------- 声音：小程序有和网页几乎一样的 WebAudio ----------

function AudioContextShim() {
  const ctx = wx.createWebAudioContext();
  return ctx;
}

// ---------- MutationObserver / 其它 ----------

class MutationObserverShim {
  constructor(cb) { this.cb = cb; }
  observe() { observers.add(this); }
  disconnect() { observers.delete(this); }
  takeRecords() { return []; }
}
class EventShim { constructor(type, init = {}) { return Object.assign(makeEvent(type, init), { detail: init.detail }); } }

// ---------- 布局：渲染后由页面量一次各元素位置，这里先给估计值 ----------

const rects = new Map();
export function setRects(map) { for (const [k, v] of map) rects.set(k, v); }
setLayoutHooks({
  measure(el) {
    const r = rects.get(el.uid);
    if (r) return { x: r.left, y: r.top, left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height, width: r.width, height: r.height };
    // 还没量到：给一个合理的估计（战斗场地 / 画布按整屏，其它按半屏），真实尺寸量到后会发 resize
    if (el.hidden) return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    const full = el.localName === 'canvas' || !!el.closest('.arena, .raid-stage, .adv-stage');
    const w = full ? win.windowWidth : Math.max(0, win.windowWidth - 24);
    const h = full ? win.windowHeight : Math.round(win.windowHeight * 0.5);
    const x = full ? 0 : 12;
    return { x, y: 0, left: x, top: 0, right: x + w, bottom: h, width: w, height: h };
  },
  scrollIntoView(el) { scrollIntoViewHook(el); },
});
let scrollIntoViewHook = () => {};
export function setScrollIntoViewHook(fn) { scrollIntoViewHook = fn; }

// ---------- 装到全局 ----------

const globals = {
  window: windowObj, self: windowObj, document, history, location, navigator, localStorage: storage, sessionStorage,
  fetch, Blob, File, Image: ImageShim, HTMLElement: Element, Element, Node: Element, Text, DocumentFragment,
  MutationObserver: MutationObserverShim, Event: EventShim, CustomEvent: EventShim,
  AudioContext: AudioContextShim, webkitAudioContext: AudioContextShim,
  requestAnimationFrame: raf, cancelAnimationFrame: caf,
  matchMedia: windowObj.matchMedia, getComputedStyle: windowObj.getComputedStyle,
  innerWidth: win.windowWidth, innerHeight: win.windowHeight, devicePixelRatio: win.pixelRatio || 2,
  scrollTo: windowObj.scrollTo, alert: windowObj.alert,
  performance: (typeof performance !== 'undefined' && performance.now) ? performance : { now: () => Date.now() },
};
// 不往真正的全局对象上写 window / document / alert 这些：会把小程序基础库搞乱（它会以为自己在浏览器里）
// 网页代码靠 globals.js 的导入拿这些对象
for (const [k, v] of Object.entries(globals)) {
  if (k !== 'window') { try { if (!(k in windowObj)) windowObj[k] = v; } catch (e) { /* ignore */ } }
}
const URLImpl = typeof G.URL !== 'undefined' ? class extends G.URL {} : class URLShim {
  constructor(u, base) { this.href = /^[a-z]+:/i.test(u) ? u : (base || BASE).replace(/[^/]*$/, '') + u; }
  toString() { return this.href; }
};
URLImpl.createObjectURL = URLStatic.createObjectURL;
URLImpl.revokeObjectURL = URLStatic.revokeObjectURL;
windowObj.URL = URLImpl;
const URLSearchParamsImpl = typeof G.URLSearchParams !== 'undefined' ? G.URLSearchParams
  : class { constructor() { this.m = new Map(); } get(k) { return this.m.has(k) ? this.m.get(k) : null; } has(k) { return this.m.has(k); } set(k, v) { this.m.set(k, String(v)); } };
windowObj.URLSearchParams = URLSearchParamsImpl;
const AbortSignalImpl = typeof G.AbortSignal !== 'undefined' ? G.AbortSignal : { timeout: () => undefined };
globals.URL = URLImpl; globals.URLSearchParams = URLSearchParamsImpl; globals.AbortSignal = AbortSignalImpl;
export { document, windowObj as window, parseHTML, globals, evalMedia };
