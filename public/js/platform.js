// 平台层（网页版）：核心代码（store.js / art.js）只通过这里碰浏览器
// 小程序里有一份同样接口的 miniprogram/platform.js，用 wx.* 实现

const params = new URLSearchParams(location.search);

// 地址带 ?xxx 的参数（?nosync 测试模式、?tod= 预览时段）
export function query(name) {
  return params.get(name);
}
export const isTest = params.has('nosync');
// 开发环境：每日对战不限局数（网页版就是测试模式；小程序里还包括开发者工具）
// 加 &real：测试模式里也按孩子平常的局数算（看「还差一步」「今天玩完了」这些样子用）
export const isDev = isTest && !params.has('real');

// 服务器地址：网页版和网站同源，直接用相对路径
export const apiBase = '';

export function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function storageSet(key, val) {
  try { localStorage.setItem(key, val); return true; } catch { return false; }
}

// 同一台设备上另一个窗口改了存储
export function onStorageChange(key, fn) {
  window.addEventListener('storage', (e) => { if (e.key === key && e.newValue) fn(e.newValue); });
}

// 加载页（loading.js）盖着几层；小程序里渲染、画布要看它（那边的 cover 还有 left / done）
export const cover = { on: 0, up: 0 };

// 能不能开摄像头识别动作
// 是不是在小程序里（画布是原生层：弹层打开时画布不显示，要拿截图垫在后面）
export const isMini = false;
// 撒彩带的片数（fx.js）：网页版照原样；小程序里每片是一个真节点，要减量
export const fxScale = 1; export const fxMax = 999;
export const rectNow = async (el) => el?.getBoundingClientRect?.() || null; // 现在量元素在屏幕上的位置（小程序里要问页面，所以是异步的）
export const capsule = () => null; // 小程序右上角胶囊按钮和状态栏的位置（整屏游戏要躲开）；网页版没有
export const landEdges = () => null; // 真横屏时要让开的边（只有小程序有）
export const setLand = async () => false; // 把手机真的转成横屏（只有小程序能，花园行动用）；网页版不转
export const envName = '网页版'; // 设置里显示：网页版 / 小程序开发版 / 体验版 / 正式版
export const canCamera = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
// 旧手机：内存 2GB 上下的安卓、屏幕窄边不到 380 又只有两倍点的老 iPhone。特别大的图（雾海传说的大王）给它们小一号的
export const lowMem = (navigator.deviceMemory || 9) <= 2 || (Math.min(window.screen?.width || 999, window.screen?.height || 999) < 380 && (window.devicePixelRatio || 1) <= 2);
export const canManual = true; // 能不能自己点按钮计数（小程序 12-24 起去掉了，都用摄像头数）

export const openMotionLab = null; // 动作识别试验页只有小程序开发版有
export const openDig = (o) => import('./dig/web.js').then((m) => m.openWeb(o)); // 青青世界：网页版盖一层，小程序单独开一页

export function deviceKind() {
  return /Android|iPad|Tablet|Mobile/i.test(navigator.userAgent) ? '平板' : '电脑';
}

// 这台设备的编号（登录记录用，seen.js）：自己随机生成、存在这台设备上，和手机、微信的编号都没有关系。存不住的回空的，不每次换一个新的
export function deviceId() {
  const K = 'gg-device'; const good = (x) => /^[a-z0-9]{20}$/.test(x || ''); const old = storageGet(K); if (good(old)) return old;
  let s = ''; while (s.length < 20) s += Math.random().toString(36).slice(2); s = s.slice(0, 20); storageSet(K, s); return storageGet(K) === s ? s : '';
}
// 什么系统，只到「安卓 / 苹果 / 电脑」
export function osName() { const u = navigator.userAgent; return /android/i.test(u) ? '安卓' : /iphone|ipad/i.test(u) || (/macintosh/i.test(u) && navigator.maxTouchPoints > 1) ? '苹果' : '电脑'; }

// 发请求，返回 { status, ok, body, header(name) }；body 已经按 JSON 解析（解析不了是 {}）
export async function request(path, { method = 'GET', headers = {}, body, timeout = 8000 } = {}) {
  const res = await fetch(apiBase + path, { method, headers, body, signal: AbortSignal.timeout(timeout) });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body: data, header: (n) => res.headers.get(n) };
}

// 没接住的错（使用统计 usage.js 用）；图片、声音没下到不算
export function onCrash(fn) {
  window.addEventListener('error', (e) => { if (e.error || e.message) fn(e.error || { message: e.message }); });
  window.addEventListener('unhandledrejection', (e) => { if (!e.reason?.quit) fn(e.reason); });
}

// 键盘弹出、收起（door.js）：fn(挡住了多高)。手机浏览器的页面不会变矮，要看「看得见的那一块」
export function onKeyboard(fn) {
  const v = window.visualViewport; if (!v) return; let was = 0;
  const see = () => { const h = v.scale > 1.05 ? 0 : Math.max(0, window.innerHeight - v.height - v.offsetTop); if (Math.abs(h - was) > 1) { was = h; fn(h); } }; // 双指放大时也会变小，不算键盘
  v.addEventListener('resize', see); v.addEventListener('scroll', see);
}
// 这台设备慢不慢（door.js 用来少放会动的）：内存、核数特别小的直接算慢；别的真的量一秒，不到 40 帧算慢
export async function slowPhone() {
  if ((navigator.deviceMemory || 8) <= 1 || (navigator.hardwareConcurrency || 8) <= 2) return true;
  await new Promise((ok) => { setTimeout(ok, 2500); }); if (document.hidden) return false; // 刚打开那两秒都在读代码，量出来不准
  return new Promise((ok) => { let n = 0; let t0 = 0; const f = (t) => { t0 ||= t; n++; if (t - t0 < 1000) requestAnimationFrame(f); else ok(n < 40); }; requestAnimationFrame(f); setTimeout(() => ok(false), 4000); });
}

// 网络恢复、回到前台时
export function onResume(fn) {
  window.addEventListener('online', fn);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
}

export async function persistStorage() {
  try { return await navigator.storage?.persist?.(); } catch { return false; }
}

// 放一段语音（课堂英语单词、句子的读音，2026-12-02）：同一时间只放一段，新的打断旧的
let voiceEl = null;
export function playVoice(url) {
  try {
    seqId++; window.speechSynthesis?.cancel();
    if (!voiceEl) voiceEl = new Audio();
    voiceEl.onended = null;
    voiceEl.pause();
    voiceEl.src = url;
    voiceEl.currentTime = 0;
    const p = voiceEl.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* 放不出来就算了 */ }
}
// 正在读的停下来（雾海传说四步图翻页）
export function stopVoice() { seqId++; try { voiceEl?.pause(); } catch (e) { /* */ } }
// 先下好，用到时马上能放（运动时的语音提醒 learn/camsay.js）
export function preloadVoice(urls) { for (const u of urls) fetch(u).catch(() => {}); }
// 一串读音接着放（2026-12-08 中文读题：文字段 + 数字拼起来）；新的一串打断旧的
let seqId = 0;
export function playVoiceSeq(urls) {
  const my = ++seqId;
  try { window.speechSynthesis?.cancel(); } catch (e) { /* */ }
  const list = urls.slice();
  // 先把后面几段都预读上，接得紧一点
  for (const u of list.slice(1)) { try { const a = new Audio(); a.preload = 'auto'; a.src = u; } catch (e) { /* */ } }
  const next = () => {
    if (my !== seqId || !list.length) return;
    try {
      if (!voiceEl) voiceEl = new Audio();
      voiceEl.onended = next;
      voiceEl.pause(); voiceEl.src = list.shift(); voiceEl.currentTime = 0;
      const p = voiceEl.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* */ }
  };
  next();
}
// 浏览器自带的朗读（没有录好的读音时网页版用）；读不了返回 false
export function speakText(text, lang = 'zh-CN') {
  try {
    const ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === 'undefined') return false;
    ++seqId; if (voiceEl) voiceEl.pause();
    ss.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.9;
    ss.speak(u);
    return true;
  } catch (e) { return false; }
}
export const canSpeak = () => typeof window !== 'undefined' && !!window.speechSynthesis;

// 对战选卡时垫的战场截图：网页版直接用 data: 地址（小程序里写成临时文件，见 miniprogram/platform.js）
export function snapUrl(dataUrl) { return dataUrl; }
// 把一段文字放进剪贴板（家长中心「复制成文字」）；放不进去返回 false，由界面摆出来让人自己选
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 旧浏览器、没有权限：下面用老办法 */ }
  try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; }
}
