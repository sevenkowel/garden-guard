// 平台层（小程序版）：和 public/js/platform.js 接口一样，用 wx.* 实现
// 核心代码 core/store.js、core/art.js 只通过这里和微信打交道

// 开发者工具里连本机测试服务器（garden-guard-miniapp 目录运行 PORT=8788 node server.js），开发时不碰孩子的真实数据；
// 手机上（体验版）连正式服务器
const IN_DEVTOOLS = (() => {
  try { if (wx.getDeviceInfo && wx.getDeviceInfo().platform === 'devtools') return true; } catch (e) { /* 老基础库没有 */ }
  try { return wx.getSystemInfoSync().platform === 'devtools'; } catch (e) { return false; }
})();
const BASE = IN_DEVTOOLS ? 'http://localhost:8788' : 'https://mylearing.site';

import { bigGet, bigSet } from './bigstore.js';
import { NEXT } from './next-list.js';

const ENV = (() => { try { return wx.getAccountInfoSync().miniProgram.envVersion; } catch (e) { return ''; } })();
export function query() { return null; }
// 手机上的开发版（2026-12-07）= 测试模式：数据单独存一份在手机上，不和服务器同步，和体验版、家里的真实数据隔开
// （第一次打开时从家里拷一份当起点，设置里能重新拷；开发者工具连本机测试服务器，不算测试模式）
export const isTest = ENV === 'develop' && !IN_DEVTOOLS;
// 开发环境（开发者工具、手机开发版）：每日对战不限局数，方便反复测
export const isDev = ENV === 'develop';
export const apiBase = BASE;

// 一个键最多 1MB：大的字符串（全家的记录）拆成几段存，见 bigstore.js
export function storageGet(key) { return bigGet(key); }
export function storageSet(key, val) { return bigSet(key, val); }

// 小程序只有一个窗口，不需要
export function onStorageChange() {}

export function deviceKind() { return '小程序'; }

// 这台设备的编号（登录记录用，seen.js）：自己随机生成、存在这台设备上，和手机、微信的编号都没有关系。存不住的回空的，不每次换一个新的
export function deviceId() {
  const K = 'gg-device'; const good = (x) => /^[a-z0-9]{20}$/.test(x || ''); const old = storageGet(K); if (good(old)) return old;
  let s = ''; while (s.length < 20) s += Math.random().toString(36).slice(2); s = s.slice(0, 20); storageSet(K, s); return storageGet(K) === s ? s : '';
}
// 什么系统、几点几版：「安卓 14」「苹果 18.1」
export function osName() {
  try { const d = wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync(); const p = String(d.platform || '').toLowerCase(); const v = (String(d.system || '').match(/\d+(\.\d+)?/) || [''])[0]; return `${/android|ohos/.test(p) ? '安卓' : p === 'ios' ? '苹果' : '电脑'} ${v}`.trim(); } catch (e) { return ''; }
}

// 和网页版一样返回 { status, ok, body, header(name) }
export function request(path, { method = 'GET', headers = {}, body, timeout = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: BASE + path,
      method,
      header: headers,
      data: body,
      timeout,
      dataType: 'text',
      responseType: 'text',
      success(res) {
        let data = {};
        try { data = typeof res.data === 'string' ? JSON.parse(res.data) : (res.data || {}); } catch (e) { data = {}; }
        const h = res.header || {};
        const header = (n) => h[n] ?? h[n.toLowerCase()] ?? null;
        resolve({ status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300, body: data, header });
      },
      fail(err) { reject(new Error(err.errMsg || '网络不通')); },
    });
  });
}

// 没接住的错（使用统计 usage.js 用）
export function onCrash(fn) {
  wx.onError?.((e) => { const s = String((e && e.message) || e); fn({ message: s.split('\n').find((l) => l.trim() && !/^MiniProgramError/.test(l)) || s, stack: (e && e.stack) || s }); });
  wx.onUnhandledRejection?.((e) => { if (!e.reason || !e.reason.quit) fn(e.reason); });
}

// 键盘弹出、收起（web/door.js）：fn(键盘多高)；门口那几页的输入框关掉了微信自己的顶起（render.js 的 ap），由页面自己让开
export function onKeyboard(fn) { wx.onKeyboardHeightChange?.((r) => fn(Number(r && r.height) || 0)); }
// 手机慢不慢：微信自己给的机型档位（3 = 低端）；老基础库看安卓的性能分（1～50）
export function slowPhone() {
  const old = () => { try { const n = (wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync()).benchmarkLevel; return n >= 1 && n <= 15; } catch (e) { return false; } };
  return new Promise((ok) => { setTimeout(() => ok(old()), 1500); try { if (wx.getDeviceBenchmarkInfo) wx.getDeviceBenchmarkInfo({ success: (r) => ok(r.modelLevel === 3 || (!(r.modelLevel > 0) && old())), fail: () => ok(old()) }); else ok(old()); } catch (e) { ok(old()); } });
}

export function onResume(fn) {
  wx.onAppShow(() => fn());
  wx.onNetworkStatusChange((r) => { if (r.isConnected) fn(); });
}

export async function persistStorage() { return true; }

// SVG 字符串 → <image> 能用的地址（植物、勋章图案直接复用网页版画法）
// 小程序里不能用摄像头识别动作（MediaPipe 跑不了），只给手动计数
// 是不是在小程序里（画布是原生层：弹层打开时画布不显示，要拿截图垫在后面）
export const isMini = true;
// 撒彩带的片数（web/fx.js，12-27）：小程序里每片彩带都是一个真节点，一次几十上百片会卡 → 按三分之一撒，最多 24 片
export const fxScale = 1 / 3; export const fxMax = 24;
// 设置里显示是哪一版（开发版 / 体验版 / 正式版），方便看手机上跑的是不是最新的
// 现在量一个元素在屏幕上的位置：量不到、0.3 秒还没回来就给 null
export const rectNow = (el) => new Promise((ok) => {
  if (!el || el._ri === undefined) { ok(null); return; } setTimeout(() => ok(null), 300);
  try { wx.createSelectorQuery().select(`#n${el._ri}`).boundingClientRect().exec((r) => ok((r && r[0]) || null)); } catch { ok(null); }
});
// 微信胶囊按钮和状态栏的位置（花园行动横屏整屏，要躲开）：{ top, bottom, left, right, bar 状态栏多高 }
export function capsule() {
  let bar = 44; let r = null;
  try { bar = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()).statusBarHeight || 0; r = wx.getMenuButtonBoundingClientRect(); } catch (e) { /* 拿不到就用估计值 */ }
  return r && r.height && r.left > 0 ? { top: r.top, bottom: r.top + r.height, left: r.left, right: r.right, bar } : { top: bar + 6, bottom: bar + 38, left: 280, right: 380, bar };
}
// 真横屏（12-26 用户定）：同一页里把手机转成横屏（web.wxml 的 page-orientation），状态栏没了，胶囊在横屏的右上角。返回转成了没有，转不了的手机以后不再试
//   land.hold：横着的时候，后面的页面仍按竖屏的尺寸算（bom.js、web.js 都不更新），转回来一点不变；land.sy：转回来要滚到哪
export const land = { hold: false, no: false, sy: 0, size: null, n: 0 };
const winNow = () => (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync());
export function setLand(on) {
  const pg = camHub.page; if (!pg || (on ? land.no : !land.hold)) return Promise.resolve(false);
  if (on && !land.hold) { land.sy = pg.scrollTop || 0; land.hold = true; } land.size = null; const n = ++land.n; const t0 = Date.now();
  const turned = () => [land.size, winNow()].some((s) => s && (s.windowWidth > s.windowHeight) === on);
  return new Promise((ok) => {
    const end = (yes) => {
      if (n !== land.n) { ok(false); return; }
      if (on && !yes) { land.no = true; pg.setData({ ori: 'portrait' }); }
      if (!on || !yes) { land.hold = false; wx.pageScrollTo({ scrollTop: land.sy, duration: 0 }); }
      setTimeout(() => pg.measure(() => ok(yes)), 40);
    };
    const look = () => { if (n !== land.n || Date.now() - t0 > 1500) end(false); else if (turned()) end(true); else setTimeout(look, 30); };
    pg.setData({ ori: on ? 'landscape' : 'portrait' }); setTimeout(look, 30);
  });
}
// 横屏时两边要让开的：胶囊按钮、刘海（挖孔）。刚转过去时胶囊的位置可能还是竖屏的，对不上就估一个
export function landEdges(w) {
  let c = null; let s = null; try { c = wx.getMenuButtonBoundingClientRect(); s = winNow().safeArea; } catch (e) { /* 用估计值 */ }
  if (!c || !c.height || c.left < w / 2 || c.right > w) c = { left: w - 111, right: w - 24, bottom: 40 };
  const ok = s && s.right - s.left > s.bottom - s.top; const l = ok ? s.left : 44; const r = ok ? Math.max(0, w - s.right) : 0; // 苹果两边留一样宽，其实只有左边有刘海
  return { l, r: l > 0 && Math.abs(l - r) < 3 ? 0 : r, left: c.left, right: c.right, bottom: c.bottom };
}
export const envName = (() => {
  if (isTest) return '开发版 · 测试数据（只在这台手机上）';
  return { develop: '开发版', trial: '体验版', release: '正式版' }[ENV] || '';
})();
// 摄像头识别动作（2026-12-23 起冒险、日常运动能用）：微信自带的人体识别，只有手机、平板有；开发者工具、电脑版微信认不了人
const PLAT = (() => { try { return ((wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync()).platform || '').toLowerCase(); } catch (e) { return ''; } })();
export const canCamera = !!PLAT && !/devtools|windows|mac/.test(PLAT); // 微信版本太低、手机不支持的，打开时 engine.js 会说清楚
// 手动计数（12-24 用户要求去掉）：手机上没有了，只在开发者工具里留着，不然没法试玩
// 旧手机：内存 2GB 上下的安卓、屏幕窄边不到 380 又只有两倍点的老 iPhone。特别大的图（雾海传说的大王）给它们小一号的
export const lowMem = (() => { try { const d = wx.getDeviceInfo ? wx.getDeviceInfo() : {}; const q = winNow(); return (d.memorySize || 9999) <= 3100 || (Math.min(q.screenWidth || 999, q.screenHeight || 999) < 380 && (q.pixelRatio || 1) <= 2); } catch (e) { return false; } })(); // memorySize 单位是 MB，只有安卓给
export const canManual = /devtools/.test(PLAT);
// <camera> 单独放在 pages/web/web.wxml 末尾（一页只能有一个，跟着树重画会重装）：谁在用（learn/motion/cam.js）、放哪儿，都从这里过
export const camHub = {
  page: null, user: null, now: null,
  use(u) { this.user = u; },
  show(v) { this.now = v; if (this.page) this.page.setData({ camv: v }); },
  canvas(fn) { wx.createSelectorQuery().select('#camsk').fields({ node: true }).exec((r) => fn(r && r[0] && r[0].node)); },
};
// 动作识别试验页（12-23，只在开发版的设置里有入口）：微信自带的人体识别数得准不准，准了再把 canCamera 打开
export const openMotionLab = ENV === 'develop' ? () => wx.navigateTo({ url: '/learn/motion/motion', fail: (e) => wx.showToast({ title: `打不开：${e.errMsg}`, icon: 'none' }) }) : null;
// 青青世界（12-26）：真 3D 挖墙，单独一页、单独一个分包 dig；o 是 learn/dig-gate.js 给的进度、局数
export const openDig = (o) => { getApp().dig = o; wx.navigateTo({ url: '/dig/game/game', fail: (e) => wx.showToast({ title: `打不开：${e.errMsg}`, icon: 'none' }) }); };

// 空闲时把其余分包先下到手机上（12-27）：learn 由 app.json 的 preloadRule 管（微信自己在后台下）；
// 别的包以前要等孩子第一次点进去才下，要等。现在首页画出来 3 秒以后，一个一个按顺序下（一次只下一个，不和页面上的图抢网速）。
// 小程序切到后台时先停着，回来再接着下；哪个没下成就跳过（不重试、不报错，点进去时微信照旧会自己下）；老版本微信没有这个接口就不下。
// 接口：小程序是 wx.preDownloadSubpackage（只下载、不运行），没有的话试 wx.loadSubpackage（小游戏的名字）
const PACKS = ['play', 'cls', 'dig', 'tale', 'evo'];
export const packStat = { api: '', done: [], fail: [] }; // 性能记录：哪些下好了、哪些没下成
let packsOn = false;
export function idlePacks(hidden = () => false) {
  if (packsOn) return; packsOn = true;
  const api = ['preDownloadSubpackage', 'loadSubpackage'].find((k) => k in wx && typeof wx[k] === 'function');
  if (!api) return;
  packStat.api = api;
  const list = PACKS.slice();
  const next = () => {
    if (!list.length) return;
    if (hidden()) { setTimeout(next, 3000); return; }
    const name = list.shift();
    let ended = false;
    const end = (ok) => { if (ended) return; ended = true; (ok ? packStat.done : packStat.fail).push(name); setTimeout(next, 500); };
    try { wx[api]({ name, success: () => end(true), fail: () => end(false) }); } catch (e) { end(false); }
  };
  setTimeout(next, 3000);
}

export function svgSrc(svg) {
  if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const bytes = [];
  for (const ch of svg) {
    let c = ch.codePointAt(0);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return 'data:image/svg+xml;base64,' + wx.arrayBufferToBase64(new Uint8Array(bytes).buffer);
}

// 家庭密钥（网页版 store.js 存在这个键里）：小程序没有 cookie，访问服务器上的文件要带上它
export function familyKeyHeader() {
  const k = storageGet('garden-guard-family-key');
  return k ? { 'X-Family-Key': k } : {};
}

// SVG 写成本地文件，页面里只传一个短路径（不把几十 KB 的 base64 塞进 setData）
// 文件名是按内容算的，所以以前打开时写过的还能用：启动时看一眼文件夹里有哪些，有的就不再写（以前每次打开都把图标重写一遍）
const svgWritten = new Set();
try {
  const names = wx.getFileSystemManager().readdirSync(wx.env.USER_DATA_PATH).filter((f) => f.startsWith('svg-') && f.endsWith('.svg'));
  // 攒太多了（换过很多版）：清掉重来
  if (names.length > 3000) { for (const f of names) { try { wx.getFileSystemManager().unlinkSync(`${wx.env.USER_DATA_PATH}/${f}`); } catch (e) { /* 删不掉就留着 */ } } }
  else for (const f of names) svgWritten.add(f.slice(4, -4));
} catch (e) { /* 列不出来就照旧每个都写 */ }
export const svgStat = { n: 0, ms: 0, bytes: 0 }; // 这次打开写了几个 SVG 文件、花了几毫秒（性能记录用）
export function svgFile(svg, key) {
  if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const file = `${wx.env.USER_DATA_PATH}/svg-${key}.svg`;
  if (svgWritten.has(key)) return file;
  try {
    const t0 = Date.now();
    wx.getFileSystemManager().writeFileSync(file, svg, 'utf8');
    svgStat.n++; svgStat.ms += Date.now() - t0; svgStat.bytes += svg.length;
    svgWritten.add(key);
    return file;
  } catch (e) {
    return svgSrc(svg); // 写文件失败（空间满了等）就退回 base64
  }
}

// 服务器上的图片 → <image> 能用的地址
// · /sprites/ 下的通用美术（植物、图标、怪物……）是公开的：
//   第一次见到的图直接用网络地址（多张并行加载），同时在后台存一份到手机上；下次打开小程序就用手机上的文件，立刻显示。
//   同一次打开里，一张图用哪个地址定下来就不再换（换地址会让已经显示的图重新加载、闪一下）。
//   美术换了图：服务器的素材版本号（/sprites/_v.json）变了，就拿一次每张图的指纹清单（/sprites/_m.json），只扔掉指纹变了的图（12-15 起；以前版本号一变全部重下）
//   网络地址都带上 ?v=版本号：微信自己也有 HTTP 缓存，不带版本号的话「重新下载」可能拿到的还是缓存里的旧图，
//   而且会被当成新版本存下来、一直不换（12-12 发 2.0.22 时觉醒图就这样卡在旧图）。存下来的文件记的是下载时地址里的版本号
// · 家长上传的图片（/img/，按内容起名、永远不变）要带密钥：下载到本地文件长期留着，下次打开直接用
const remote = new Map();
const fs = wx.getFileSystemManager();
const keyOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36) + s.length.toString(36); };

// 2.0.23 起换了目录和存储键（sp2）：以前存的有一部分是旧图冒充新版本的，全部作废重新下载一次；旧目录后台删掉
const SP_DIR = `${wx.env.USER_DATA_PATH}/sp2`;
const SP_KEY = 'garden-guard-sprite-cache2';
setTimeout(() => {
  try { wx.removeStorageSync('garden-guard-sprite-cache'); } catch (e) { /* 没有就算了 */ }
  try { fs.rmdirSync(`${wx.env.USER_DATA_PATH}/sp`, true); } catch (e) { /* 没有就算了 */ }
}, 5000);
// files：图片路径 → '版本号:指纹'（还没对过清单的只有版本号）；v：现在用的版本号；有效 = 记的版本号等于 v
// m（12-27 起）：图片路径 → [文件多大（字节，0 = 还不知道）, 最近哪天用过（从 1970 年起第几天）]，清理时用；老版本存的清单没有 m，照样能读
const spIndex = (() => { const x = storageGet(SP_KEY); return x && typeof x === 'object' && x.files ? x : { v: '', files: {} }; })();
if (!spIndex.m || typeof spIndex.m !== 'object') spIndex.m = {};
const spChoice = new Map(); // 这次打开里每张图定下来的地址
let spSaveTimer = 0;
const spSave = () => { clearTimeout(spSaveTimer); spSaveTimer = setTimeout(() => storageSet(SP_KEY, spIndex), 1500); };
try { fs.mkdirSync(SP_DIR, true); } catch (e) { /* 已经有了 */ }
const spName = (rel) => rel.replace(/[^\w.-]/g, '_');
const spFile = (rel) => `${SP_DIR}/${spName(rel)}`;

// ---------- 存了哪些、多大、哪天用过（12-27）----------
// 微信给每个小程序的本地文件空间是 200MB，全部美术加起来比这多。存满以后新图再也存不下（每次都走网络），连图标文件、对战截图都写不进去。
// 所以：记下每张图多大、最近哪天用过；存的超过 SP_MAX 就把最久没用的删到 SP_KEEP 以下。
// 保守的地方：只在打开几秒以后清一次；这次打开用到过的（spUsed）一张不删；字体不删；一小批一小批地删，不卡界面；
//   删错了也只是那张图下次重新走网络、再存一遍。SP_TRIM 改成 false 就完全不清（只记大小）
const SP_TRIM = true;
const SP_MAX = 150 * 1024 * 1024;
const SP_KEEP = 120 * 1024 * 1024;
const SP_GUESS = 30 * 1024; // 量不到大小的按 30KB 算（现在平均一张 32KB）
const spToday = () => Math.floor(Date.now() / 864e5);
const spUsed = new Set(); // 这次打开用到过的图（路径）
// 启动时列一次文件夹：之后「这张图存过没有」查这张表，不用每张图同步问一次文件系统；表还没回来之前照旧一张一张问
let spHave = null;
const spGot = new Set(); // 这次打开新下好的（列文件夹那一下可能还没有它）
try {
  if (typeof fs.readdir === 'function') fs.readdir({ dirPath: SP_DIR, success: (r) => { if (r && Array.isArray(r.files)) spHave = new Set(r.files); } });
} catch (e) { /* 列不出来就照旧一张一张问 */ }
const spHas = (rel) => {
  const name = spName(rel);
  if (spGot.has(name)) return true;
  if (spHave) return spHave.has(name);
  try { fs.accessSync(spFile(rel)); return true; } catch (e) { return false; }
};
// 用了一次：记上今天（一天只记一次，不用每次都存清单）
function spTouch(rel) {
  spUsed.add(rel);
  const m = spIndex.m[rel]; const d = spToday();
  if (!m) { spIndex.m[rel] = [0, d]; spSave(); } else if (m[1] !== d) { m[1] = d; spSave(); }
}
// 刚下好：量一下多大（异步；量不到就先记 0，算总数时按 SP_GUESS）
function spSized(rel) {
  spIndex.m[rel] = [0, spToday()];
  spGot.add(spName(rel));
  const set = (n) => { const m = spIndex.m[rel]; if (m && n > 0) { m[0] = n; spSave(); } };
  try {
    if (typeof fs.stat === 'function') fs.stat({ path: spFile(rel), success: (r) => set(Number(r && r.stats && r.stats.size) || 0) });
    else if (typeof fs.getFileInfo === 'function') fs.getFileInfo({ filePath: spFile(rel), success: (r) => set(Number(r && r.size) || 0) });
  } catch (e) { /* 量不到就按估的算 */ }
}
const spSize = (rel) => { const m = spIndex.m[rel]; return m && m[0] > 0 ? m[0] : SP_GUESS; };
export const spStat = { bytes: 0, files: 0, cut: 0, cutBytes: 0 }; // 性能记录：存了多少、这次打开清掉了几张
// 清理：超过 SP_MAX 就把这次没用到的、最久没用的删到 SP_KEEP 以下。done(删了几张) 给自测用
export function spTrim(done = () => {}, max = SP_MAX, keep = SP_KEEP) {
  const fl = spIndex.files; const meta = spIndex.m; const today = spToday();
  for (const rel of Object.keys(meta)) if (!fl[rel]) delete meta[rel]; // 换了图、已经扔掉的不用再记
  // 老版本存下来的没记过哪天用的：从今天算起（不然一升级就被当成最久没用的）
  let fresh = false;
  for (const rel of Object.keys(fl)) if (!meta[rel]) { meta[rel] = [0, today]; fresh = true; }
  if (fresh) spSave();
  const go = () => {
    let total = 0; const rels = Object.keys(fl);
    for (const rel of rels) total += spSize(rel);
    spStat.bytes = total; spStat.files = rels.length;
    if (!SP_TRIM || !(total > max)) { done(0); return; }
    const list = rels.filter((rel) => !spUsed.has(rel) && !rel.startsWith('fonts/')).sort((a, b) => meta[a][1] - meta[b][1]);
    let n = 0;
    const step = () => {
      // 一次删 20 张，歇一下再删（同步删几百张会卡住界面）
      for (let i = 0; i < 20 && list.length && total > keep; i++) {
        const rel = list.shift();
        if (spUsed.has(rel) || !fl[rel]) continue; // 等的这一会儿里刚好用上了：留着
        const size = spSize(rel);
        delete fl[rel]; delete meta[rel];
        spGot.delete(spName(rel)); if (spHave) spHave.delete(spName(rel));
        try { fs.unlinkSync(spFile(rel)); } catch (e) { /* 本来就没有 */ }
        total -= size; n++; spStat.cut++; spStat.cutBytes += size;
      }
      spStat.bytes = total; spStat.files = Object.keys(fl).length;
      if (list.length && total > keep) setTimeout(step, 120); else { if (n) spSave(); done(n); }
    };
    step();
  };
  // 还不知道多大的（老版本存的、上次没量到的）：整个文件夹量一次；量不了就按估的算
  // （按估的算连上限的四分之一都不到，就不用量了：不会超）
  const blank = Object.keys(fl).some((rel) => !(meta[rel][0] > 0));
  let guess = 0; for (const rel of Object.keys(fl)) guess += spSize(rel);
  let asked = false;
  if (blank && guess > max / 4) {
    try {
      if (typeof fs.stat === 'function') {
        asked = true;
        let ended = false; const end = () => { if (!ended) { ended = true; go(); } };
        fs.stat({
          path: SP_DIR, recursive: true,
          success: (r) => {
            try {
              const byName = new Map();
              for (const x of (r && Array.isArray(r.stats) ? r.stats : [])) { const nm = String((x && x.path) || '').replace(/^\/+/, ''); const sz = Number(x && x.stats && x.stats.size); if (nm && sz > 0) byName.set(nm, sz); }
              let hit = false;
              for (const rel of Object.keys(fl)) { const sz = byName.get(spName(rel)); if (sz && meta[rel][0] !== sz) { meta[rel][0] = sz; hit = true; } }
              if (hit) spSave();
            } catch (e) { /* 格式不认识：按估的算 */ }
            end();
          },
          fail: end,
        });
      }
    } catch (e) { asked = false; }
  }
  if (!asked) go();
}
setTimeout(() => { try { spTrim(); } catch (e) { /* 清不了就不清 */ } }, 8000);
const spOk = (rel) => { const x = spIndex.files[rel]; return !!x && (x.split(':')[0] === spIndex.v || !spIndex.v); };
const spBare = () => Object.keys(spIndex.files).some((k) => !spIndex.files[k].includes(':'));
// 对清单：指纹没变的改记成新版本号，变了的、删了的扔掉；没指纹的只有版本号和清单一样才留（就是这一版下的）
let spMan = null;
function spApply(m) {
  spMan = m;
  const fl = spIndex.files;
  for (const rel of Object.keys(fl)) {
    const [tv, th] = fl[rel].split(':');
    const h = m.f[rel];
    if (h && (th ? th === h : tv === m.v)) fl[rel] = `${m.v}:${h}`;
    else { delete fl[rel]; if (!h) { try { fs.unlinkSync(spFile(rel)); } catch (e) { /* 没有就算了 */ } } } // 变了的不删文件（这次打开里可能正显示着），下次下载直接覆盖
  }
  spIndex.v = m.v; spSave();
}
let spManT = 0;
function spFetchMan() {
  wx.request({ url: `${BASE}/sprites/_m.json`, dataType: 'json', success: (r) => { const m = r.statusCode === 200 && r.data; if (m && m.v && m.f) spApply(m); } });
}
// 问一下服务器现在的素材版本：变了（或者有还没对过清单的图）就拿清单来对（这次打开里已经显示的不动）
wx.request({
  url: `${BASE}/sprites/_v.json`, dataType: 'json',
  success: (r) => { const v = r.statusCode === 200 && r.data && r.data.v; if (v && (v !== spIndex.v || spBare())) spFetchMan(); },
});
// 后台下载排队（最多同时 3 张，别和页面上正在显示的图抢网速）
const spQueue = [];
let spBusy = 0;
const spKeep = (rel, ver) => { spIndex.files[rel] = spMan && ver === spMan.v && spMan.f[rel] ? `${ver}:${spMan.f[rel]}` : ver || '?'; spSized(rel); spSave(); };
function spPump() {
  while (!grabN && spBusy < 3 && spQueue.length) { // 有等着看的图在下：后台的先让一让
    const { key, url, rel, file, ver } = spQueue.shift();
    spBusy++; spFly.add(key);
    wx.downloadFile({
      url, filePath: file,
      success: (r) => { if (r.statusCode === 200) spKeep(rel, ver); },
      // 这一批下完了还有没指纹的：过一会儿拿清单补上（不然下次换版本时会被当成旧图扔掉）
      complete: () => { spBusy--; grabDone(key); spPump(); if (!spBusy && !spQueue.length && spBare()) { clearTimeout(spManT); spManT = setTimeout(spFetchMan, 20000); } },
    });
  }
}
// 马上就要看的图（12-27）：加载页盖着时要的、画布里要的，不排后台的队，直接下到手机上，下好了就用手机上那份。
//   以前是「先从网络显示，后台再下一遍存起来」：同一张图下两遍；画布先下好的那份，页面上的 <image> 也用不上，还要再等一次
//   同时最多 6 张（加上后台的 3 张，不超过微信的 10 张）；下不来就退回网络地址
const grabQ = []; let grabN = 0; const grabs = new Map(); const spFly = new Set(); // grabs：地址 → 等它的人；spFly：后台正在下的
export const grabbing = () => grabs.size; // 还有几张在等（自测看）
const isNet = (src) => src.startsWith(BASE);
// 重画过的图（<旧名>_v2，loading.js 的 oldPic）没下到：手机上存着旧的那张就先用它，这次打开里不再换回来
function oldShot(key) { const o = key.replace(/(_summer|_autumn|_winter)?_v2(?=[._])/, ''); if (o === key || spOk(spRel(key).rel)) return; const { rel } = spRel(o); if (spOk(rel) && spHas(rel)) spChoice.set(key, spFile(rel)); }
function grabDone(key) {
  spFly.delete(key); const l = grabs.get(key); const rel = spRel(key).rel;
  const cur = spChoice.get(key); if (cur && !isNet(cur)) { /* 等不及，已经用旧图了：这次打开里不换 */ } else if (spOk(rel) && spHas(rel)) spChoice.set(key, spFile(rel)); else oldShot(key); // 下好了：以后都用手机上的
  if (l) { grabs.delete(key); const src = spChoice.get(key) || key; l.forEach((f) => f(src)); }
}
function grabPump() {
  while (grabN < 6 && grabQ.length) {
    const { key, url, rel, file, ver } = grabQ.shift(); grabN++;
    wx.downloadFile({
      url, filePath: file,
      success: (r) => { if (r.statusCode === 200) spKeep(rel, ver); },
      complete: () => { grabN--; grabDone(key); grabPump(); if (!grabN) spPump(); },
    });
  }
}
export function grabSprite(key, fn) {
  const src = spriteSrc(key); if (!isNet(src)) { fn(src); return; }
  const l = grabs.get(key); if (l) { l.push(fn); return; }
  grabs.set(key, [fn]); if (spFly.has(key)) return; // 后台正好在下它：等它就行
  const i = spQueue.findIndex((q) => q.key === key); const { rel } = spRel(key);
  grabQ.push(i >= 0 ? spQueue.splice(i, 1)[0] : { key, url: src, rel, file: spFile(rel), ver: spIndex.v }); grabPump();
}
// 加载页盖着的时候（公用的 loading.js 会改 on、up）：页面上新出来的图先下到手机上，齐了一起显示；left() 是还差几张
//   只管最前面 60 张（弹出来的页排在最后面，底下那页的也算进来了），后面的照旧自己慢慢下；超时了还没下好的退回网络地址
const cvWait = new Set(); const cvBad = new Set(); let cvDraw = null;
export const cover = {
  on: 0, up: 0,
  img(key, draw) {
    const src = spriteSrc(key); if (!isNet(src) || cvBad.has(key)) return src; if (cvWait.has(key)) return ''; if (cvWait.size >= 60) return src;
    cvDraw = draw; cvWait.add(key); grabSprite(key, (s) => { if (isNet(s)) cvBad.add(key); if (cvWait.delete(key) && !cvWait.size) draw(); }); return '';
  },
  left: () => cvWait.size,
  done() { cvBad.clear(); if (!cvWait.size) return; cvWait.forEach(oldShot); cvWait.clear(); cvDraw?.(); },
};
const spVerUrl = (url, ver) => (ver ? `${url.split('?')[0]}?v=${ver}` : url);
function spRel(url) {
  const rel = url.slice(url.indexOf('/sprites/') + 9).split('?')[0];
  if (isTest && NEXT.has(rel)) return { url: url.replace('/sprites/', '/sprites/_next/'), rel: `_next/${rel}` }; // 开发版：还没发布的同名新图放在旁边，不盖掉体验版正在用的
  return { url, rel };
}
function spriteSrc(url) {
  const got = spChoice.get(url);
  if (got) return got;
  const key = url; let rel; ({ url, rel } = spRel(key));
  const file = spFile(rel);
  let src = url;
  spUsed.add(rel);
  if (spOk(rel)) {
    if (spHas(rel)) { src = file; spTouch(rel); } else delete spIndex.files[rel];
  }
  if (src === url) {
    const v = spIndex.v;
    src = spVerUrl(url, v);
    spQueue.push({ key, url: src, rel, file, ver: v });
    setTimeout(spPump, 800);
  }
  spChoice.set(key, src);
  return src;
}

// 游戏字体（站酷快乐体）：小程序里用拆好的两个小包（scripts/font-subset.py），不再每次打开都下 872KB 的整套字体
// · 界面包（约 176KB，界面上所有的字）先加载；扩展包（约 276KB，其余常用字，家长写的任务名、昵称）晚一点再加载
// · 第一次从网络加载，同时存到手机上；以后直接从手机读，转成 data URL 交给 loadFontFace，不用等网络
//   字体文件放在 /sprites/fonts/ 下，跟着素材版本号走：换了字体，下次打开会重新下载
export function loadGameFonts() {
  const load = (family, rel) => {
    const url = `${BASE}/sprites/${rel}`;
    const file = spFile(rel);
    let source = '';
    spUsed.add(rel);
    if (spOk(rel)) {
      try { source = `url("data:font/woff2;base64,${fs.readFileSync(file, 'base64')}")`; } catch (e) { delete spIndex.files[rel]; }
    }
    if (!source) {
      source = `url("${spVerUrl(url, spIndex.v)}")`;
      spQueue.push({ key: url, url: spVerUrl(url, spIndex.v), rel, file, ver: spIndex.v });
      setTimeout(spPump, 3000);
    }
    try { wx.loadFontFace({ family, source, global: true, scopes: ['webview', 'native'], fail: () => {} }); } catch (e) { /* 加载不了就用系统字体 */ }
  };
  load('GG Kuaile', 'fonts/kuaile-ui.woff2');
  setTimeout(() => load('GG Kuaile Ext', 'fonts/kuaile-ext.woff2'), 2500);
}

export function remoteImage(url, onReady) {
  if (url.includes('/sprites/')) return spriteSrc(url);
  const hit = remote.get(url);
  if (hit && hit.path) return hit.path;
  if (hit) return '';
  // 以前存过的（上传图片按内容起名，内容不会变，存下来就一直能用）
  const ext = (url.match(/\.(png|webp|jpe?g|gif)(?:$|\?)/i) || [, 'img'])[1];
  const file = /\/img\//.test(url) ? `${wx.env.USER_DATA_PATH}/img-${keyOf(url)}.${ext}` : '';
  if (file) {
    try { fs.accessSync(file); remote.set(url, { path: file }); return file; } catch (e) { /* 还没存过 */ }
  }
  remote.set(url, { path: '' });
  wx.downloadFile({
    url, header: familyKeyHeader(), ...(file ? { filePath: file } : {}),
    success: (r) => {
      if (r.statusCode !== 200) { remote.delete(url); if (file) { try { fs.unlinkSync(file); } catch (e) { /* 没写成 */ } } return; }
      remote.set(url, { path: file || r.tempFilePath });
      onReady();
    },
    fail: () => { remote.delete(url); }, // 下次重画时再试
  });
  return '';
}

// 放一段语音（课堂英语单词、句子的读音，2026-12-02）：音频文件在服务器 /sprites/voice/ 下；同一时间只放一段
// 先用 downloadFile 下到手机上再放（和图片走同一个合法域名；直接给网络地址，有的手机放不出来），下过的记住临时路径
// 每次新建一个播放器（旧的销毁）；苹果手机静音键开着也要能听到；放不出来弹一句原因（方便排查）
let voice = null; let voiceOpt = false;
const voiceFiles = new Map();
const voiceFail = (msg) => { try { wx.showToast({ title: `读音放不出来：${String(msg || '').slice(0, 30)}`, icon: 'none', duration: 2500 }); } catch (e) { /* */ } };
function playLocal(path) {
  try {
    if (!voiceOpt && wx.setInnerAudioOption) { voiceOpt = true; wx.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: true, fail: () => {} }); }
    if (voice) { try { voice.destroy(); } catch (e) { /* 已经没了 */ } }
    const v = wx.createInnerAudioContext();
    voice = v;
    v.onError((err) => voiceFail(err && (err.errMsg || err.errCode)));
    v.src = path;
    v.play();
  } catch (e) { voiceFail(e && e.message); }
}
// 一串读音接着放（2026-12-08 中文读题）：先全部下到手机上，再一段接一段放；新的一串打断旧的
let seqId = 0;
const fetchVoice = (url) => new Promise((ok) => {
  const full = /^https?:/.test(url) ? url : BASE + url;
  const hit = voiceFiles.get(full);
  if (hit) { ok(hit); return; }
  wx.downloadFile({ url: full, success: (r) => { if (r.statusCode === 200 && r.tempFilePath) { voiceFiles.set(full, r.tempFilePath); ok(r.tempFilePath); } else ok(null); }, fail: () => ok(null) });
});
// 先下到手机上，用到时马上能放（运动时的语音提醒 learn/camsay.js）
export function preloadVoice(urls) { urls.forEach(fetchVoice); }
// quiet：台词（learn/lines.js）放不出来就算了，不弹提示
export function playVoiceSeq(urls, quiet = false) {
  const my = ++seqId;
  Promise.all(urls.map(fetchVoice)).then((paths) => {
    if (my !== seqId) return;
    const list = paths.filter(Boolean);
    if (!list.length) { if (!quiet) voiceFail('没下载到'); return; }
    const next = () => {
      if (my !== seqId || !list.length) return;
      try {
        if (!voiceOpt && wx.setInnerAudioOption) { voiceOpt = true; wx.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: true, fail: () => {} }); }
        if (voice) { try { voice.destroy(); } catch (e) { /* */ } }
        const v = wx.createInnerAudioContext();
        voice = v;
        v.onEnded(next);
        v.onError(() => next());
        v.src = list.shift();
        v.play();
      } catch (e) { /* */ }
    };
    next();
  });
}
// 小程序没有自带朗读
export function speakText() { return false; }
export const canSpeak = () => false;
// 正在读的停下来（雾海传说四步图翻页）；还在下载的那句也不放了
export function stopVoice() { seqId++; if (voice) { try { voice.stop(); } catch (e) { /* */ } } }
export function playVoice(url) {
  const my = ++seqId;
  const full = /^https?:/.test(url) ? url : BASE + url;
  const hit = voiceFiles.get(full);
  if (hit) { playLocal(hit); return; }
  wx.downloadFile({
    url: full,
    success: (r) => { if (r.statusCode === 200 && r.tempFilePath) { voiceFiles.set(full, r.tempFilePath); if (my === seqId) playLocal(r.tempFilePath); } else voiceFail(`下载 ${r.statusCode}`); },
    fail: (e) => voiceFail(e && e.errMsg),
  });
}

// 对战选卡时垫在后面的战场截图（2026-12-12 夜，性能）：以前把整张图的 data: 地址（100～270KB）塞进 setData 传给页面，
// 现在写成本机临时文件只传路径。文件名每次换（同名的图片组件会用旧的缓存），只留最近 3 张；上次打开剩下的第一次用时清掉
const snapFiles = [];
let snapN = 0;
export function snapUrl(dataUrl) {
  const i = dataUrl.indexOf(',');
  if (i < 0 || !dataUrl.startsWith('data:image/')) return dataUrl;
  const dir = wx.env.USER_DATA_PATH;
  if (!snapN) { try { for (const f of fs.readdirSync(dir)) if (f.startsWith('snap-')) fs.unlinkSync(`${dir}/${f}`); } catch (e) { /* 清不掉就算了 */ } }
  const file = `${dir}/snap-${++snapN}.${dataUrl.startsWith('data:image/png') ? 'png' : 'jpg'}`;
  try { fs.writeFileSync(file, dataUrl.slice(i + 1), 'base64'); } catch (e) { return dataUrl; }
  snapFiles.push(file);
  while (snapFiles.length > 3) { try { fs.unlinkSync(snapFiles.shift()); } catch (e) { /* 已经没了 */ } }
  return file;
}
// 把一段文字放进剪贴板（家长中心「复制成文字」）
export function copyText(text) { return new Promise((ok) => wx.setClipboardData({ data: text, success: () => ok(true), fail: () => ok(false) })); }
