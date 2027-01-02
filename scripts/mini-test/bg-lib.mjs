// 小程序后台自测（12-22）：不开微信开发者工具，在 Node 里用一个假的 wx 直接跑 miniprogram/ 的代码
//   能查：代码报错、模块引用、点击和多指触摸、界面文字、画布画面（真的画出来，能存图）
//   查不了：真实排版（样式、位置）、微信自己的限制、声音 —— 这些发布前还是要开一次开发者工具或真机
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild'; import { keepExports, isEsm } from '../mini-cjs.mjs'; import { createCanvas, Image as NImage, GlobalFonts } from '@napi-rs/canvas'; import { REC, FILM, mark, wrapStage, filmStage } from './clip.mjs'; import { follow } from '../pool.mjs'; import { newDir, forget } from '../tidy.mjs'; import { phoneCtx } from './phone-canvas.mjs'; follow();

const ROOT = fileURLToPath(new URL('../../', import.meta.url)); const MINI = process.env.MINI_DIR ? path.resolve(process.env.MINI_DIR) : path.join(ROOT, 'miniprogram') /* MINI_DIR=打包目录/miniprogram：用压缩好的那份跑 */; const PUB = path.join(ROOT, 'public');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAINT = ['drawImage', 'fillRect', 'strokeRect', 'clearRect', 'fill', 'stroke', 'fillText', 'strokeText', 'putImageData'];
// 随机数固定下来（12-27）：游戏代码里的 Math.random 换成能重来的（mulberry32），同一个种子每次跑出来的怪、掉落、发牌都一样，红了好复现
//   SEED=数字 换一个种子；SEED=0 用真的随机（想看一个自测稳不稳就多跑几遍这个）。只管游戏代码，自测自己用的随机、真实的时间不管
export const SEED = process.env.SEED === undefined || process.env.SEED === '' ? 20261228 : Number(process.env.SEED) >>> 0;
if (process.env.SEED !== undefined && process.env.SEED !== '' && !/^\d+$/.test(process.env.SEED)) { console.log(`✗ SEED 要写数字（现在是「${process.env.SEED}」）`); process.exit(1); }
let told = false;
// 图等到真的要画那一下才解开（12-31，TAI-86）：以前一设地址就解，一段自测里几百张、七八百 MB，九成从来没往画布上涂过
//   一设地址就知道宽高（只读文件头）；读不懂文件头的照旧马上解。静音、自测把 drawImage 换成空的，都走不到这里，就一张也不解
const later = new WeakMap(); // 还没解的图 → 怎么解
const open = (im) => { const f = later.get(im); if (f) { later.delete(im); f(); } };
{ const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); for (const k of ['drawImage', 'createPattern']) { const o = P[k]; P[k] = function (im, ...a) { if (im && later.has(im)) open(im); return o.call(this, im, ...a); }; } }
if (process.env.CENTER) (await import('./canvas-center.mjs')).watch(createCanvas, GlobalFonts); // CENTER=1：列出画布里没居中的字
const sizeOf = (b) => { // webp、png 的宽高
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') { const k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]; } if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)]; return null;
};
const head = (f) => { const b = Buffer.alloc(32); const d = fs.openSync(f, 'r'); try { return sizeOf(b.subarray(0, fs.readSync(d, b, 0, 32, 0))); } finally { fs.closeSync(d); } };
// 「下到手机上」的图和声音（12-31，TAI-88）：以前真的复制一份，一段自测二三十 MB，一天几十 GB。现在只放一个指过去的软链接，读、量大小、删都和真文件一样
//   Node 的 copyFileSync 在 Mac 上克隆不了（加了参数照样整份写，强制就报错），所以不用克隆。放不了链接的地方退回普通复制
//   往链接里写会写进仓库的原图！所以凡是要写，先用 cut() 把链接拿掉
const cut = (f) => { try { if (fs.lstatSync(f).isSymbolicLink()) fs.unlinkSync(f); } catch { /* 本来就没有 */ } return f; };
const put = (src, to) => { fs.rmSync(to, { force: true }); try { if (!src.startsWith(PUB)) throw new Error('孩子拍的照片：原来那张会先删，要真的复制'); fs.symlinkSync(src, to); } catch { fs.copyFileSync(src, to); } };
const SRC = Object.getOwnPropertyDescriptor(NImage.prototype, 'src').set;
// 假的图片。local：地址 → 文件；from：临时文件夹里那份是从哪儿抄来的（等到要画时，那份可能已经删了）；gone：没有这张图
const makeImage = (local, from, gone) => {
  const im = new NImage(); let s = ''; let on = null; let own = true; /* true：「到了」由我们喊；画布库自己解完还会喊一次，不给它看见 */ let turn = 0;
  const size = (wh) => { for (const [k, v] of Object.entries(wh ? { width: wh[0], height: wh[1], naturalWidth: wh[0], naturalHeight: wh[1], complete: true } : {})) Object.defineProperty(im, k, { value: v, configurable: true, writable: true }); if (!wh) for (const k of ['width', 'height', 'naturalWidth', 'naturalHeight', 'complete']) delete im[k]; };
  Object.defineProperty(im, 'onload', { get: () => (own ? null : on), set(f) { on = f; } });
  Object.defineProperty(im, 'src', { get: () => s, set(v) {
    s = v; later.delete(im); const t = ++turn; const f = local(v); if (!f || !fs.existsSync(f)) { gone(v); setTimeout(() => im.onerror?.(new Error('没有这张图')), 0); return; }
    const wh = head(f); size(wh); own = !!wh; if (!wh) { SRC.call(im, fs.readFileSync(f)); return; }
    later.set(im, () => SRC.call(im, fs.readFileSync(fs.existsSync(f) ? f : from.get(f) || f))); setTimeout(() => { if (t === turn) on?.call(im, { type: 'load', target: im }); }, 0);
  } });
  return im;
};
// 接住没人管的错。写在外面：写在 boot 里的话，这几个一直挂着的函数会把整个假手机（图、画布、存档）都拽着，开第二个时第一个放不掉
const catchTo = (errors) => { process.on('unhandledRejection', (e) => errors.push(`没接住：${e?.stack || e}`)); process.on('uncaughtException', (e) => errors.push(`报错：${e?.stack || e}`)); console.error = (...a) => { errors.push(a.map((x) => x?.stack || String(x)).join(' ')); }; };
// 报错不能白白收走（2027-01-01：对战最后一波一开就报错，自测照样说过了）：退出时还有没人看过的报错，就写出来、算没过。对战那一帧出错的，不管自测看没看都算
const guard = (errors, seen) => process.on('exit', (code) => { if (code) return; const l = [...new Set(errors)].filter((e) => /对战这一帧出错/.test(e) || (!seen() && /^(报错|没接住)|\n\s+at /.test(e))); if (!l.length) return; process.stdout.write(`✗ 玩的时候报错了：\n${l.slice(0, 5).map((e) => e.slice(0, 600)).join('\n')}\n`); process.exitCode = 1; });

// 一个四年级的测试账号
export function testState() {
  const now = Date.now(); const day = new Date(now - new Date(now).getTimezoneOffset() * 6e4).toISOString().slice(0, 10); /* 和游戏一样按这台机器的时区算：GitHub 是伦敦时间，写死 +8 的话北京 0～8 点就对不上（12-27） */
  const kid = { createdAt: now, nickname: '测试豆', avatar: 'pea', birthday: '', grade: '四年级', gender: 'boy', agreedRules: { values: { rate: 2, dailyCap: 60, preGateCap: 20, penaltyCap: 30, zombieCapCut: 10, zombieCutMax: 20, familyNight: 5 }, at: now }, updatedAt: now, battleDeck: ['pea'] };
  const state = { version: 1, profile: null, kids: { k1: kid }, settings: { _at: { pinHash: 1 }, pinHash: '3daef02a', updatedAt: 1 }, events: [{ id: 'mbg1', ts: now, day, device: '自测', kid: 'k1', type: 'bonus', kind: 'gift', label: '新手礼包', sun: 20 }] };
  return { 'garden-guard-state-v1': JSON.stringify(state), 'garden-guard-guide-k1': '["tour20","tasks","shop"]', 'gg-bt-intro-k1': `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}` /* 和 arena.js 的 todayStr 一样：本机日期、不补 0，不然开战说明会弹出来挡住对战 */ };
}

export async function boot({ width = 390, height = 844, storage = {}, api = null, photo = null, platform = 'devtools', wxMore = null, onData = null, noLand = false /* 这台手机转不了横屏 */, alias = null /* 图还没到时拿哪张顶着：路径 → 路径 */, spy = {} /* 自测要包一层的模块：{ 'evo/lib/pose.js': (原来的导出) => ({ 换掉的几个 }) }。导出只能读、改不了，要在加载时换 */ } = {}) {
  let cap = { top: 51, height: 32, left: width - 103, right: width - 9, width: 94 }; const errors = []; const tmp = newDir('gg-mini-'); const store = new Map(Object.entries(storage)); const noop = () => {}; const real = console.error;
  let looked = false; catchTo(errors); guard(errors, () => looked);
  for (const f of ['/System/Library/Fonts/PingFang.ttc', '/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/STHeiti Medium.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']) if (fs.existsSync(f)) { GlobalFonts.registerFromPath(f, 'PingFang SC'); break; }
  const local = (u) => { u = String(u).replace(/^https?:\/\/[^/]+/, '').split('?')[0]; if (u.startsWith(tmp)) return u; const f = path.join(PUB, decodeURIComponent(u)); if (fs.existsSync(f) && fs.statSync(f).isFile()) return f; const a = alias?.(u); return a && fs.existsSync(path.join(PUB, a)) ? path.join(PUB, a) : null; };
  const lost = new Set(); const from = new Map(); const mkImage = () => makeImage(local, from, (v) => { if (v && fs.existsSync(tmp)) lost.add(String(v)); /* 自测已经收摊、临时文件夹删了：后面才到的图不算 */ });
  const mkCanvas = (w, h) => { const c = createCanvas(w, h); c.createImage = mkImage; c.requestAnimationFrame = (fn) => setTimeout(() => fn(Date.now()), 16);
    // 手机上 ctx.canvas 是锁死的（不能改、不能换）：直接包一层再换掉它，一读就报错。12-26 万象进化因此只剩草地，电脑上看不出来
    // 只算不画（12-27，m.mute）：假人玩几千帧，九成时间花在真的往画布上涂。静音时这几个「涂」的方法直接返回，游戏自己画画的代码照样每帧都跑（写错了照样报错），量字宽、读像素、变形也照常
    let ph = null; /* 手机没有的画布功能一律去掉（phone-canvas.mjs），不然自测过了、真机上画面停住 */ const get = c.getContext.bind(c); c.getContext = (...a) => { if (ph) return ph; const x = get(...a); if (x && !Object.getOwnPropertyDescriptor(x, 'canvas')) { Object.defineProperty(x, 'canvas', { value: c, writable: false, configurable: false }); for (const k of PAINT) { const o = x[k]; if (typeof o === 'function') x[k] = function () { if (c._mute) return undefined; return o.apply(x, arguments); }; } } return x && !process.env.FULL ? (ph = phoneCtx(x)) : x; }; return c; }; // FULL=1：不去掉，看电脑上本来是什么样
  const nodes = new Map(); let page = null; const audio = () => new Proxy({ currentTime: 0, state: 'running', destination: {}, sampleRate: 44100 }, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : (...a) => { const cb = a.find((x) => typeof x === 'function'); void cb; return audio(); }), set: () => true });
  const query = () => { const q = []; const api = new Proxy({}, { get: (_, k) => (k === 'exec' ? (cb) => setTimeout(() => cb?.(q.map((s) => { const m = /^#cv(\d+)$/.exec(s); if (!m) return s === '.mm' ? rects() : null; const i = Number(m[1]); if (!nodes.has(i)) nodes.set(i, mkCanvas(10, 10)); return { node: nodes.get(i), width, height }; })), 2) : (s) => { if (k === 'select' || k === 'selectAll') q.push(s); return api; }) }); return api; };
  // 只给画布量尺寸：整屏的是整屏，别的是导航栏下面那块
  const rects = () => [...(page?.uidMap || [])].filter(([, el]) => el.localName === 'canvas').map(([i, el]) => (el.classList.contains('rd-cv') ? { dataset: { i }, left: 0, top: 0, width: info.windowWidth, height: info.windowHeight } : { dataset: { i }, left: 0, top: 91, width, height: height - 291 }));
  let land = false; const capP = cap; // 真横屏（12-26）：页面把 ori 设成 landscape 就换尺寸，状态栏没了、胶囊到横屏右上角
  const rotate = (on) => { if (noLand || on === land) return; land = on; const [a, b] = on ? [height, width] : [width, height]; Object.assign(info, { windowWidth: a, windowHeight: b, screenWidth: a, screenHeight: b, statusBarHeight: on ? 0 : 47, safeArea: on ? { left: 47, right: a, top: 0, bottom: b } : { left: 0, right: a, top: 47, bottom: b } }); cap = on ? { top: 8, height: 32, left: a - 111, right: a - 24, bottom: 40, width: 87 } : capP; const size = { windowWidth: a, windowHeight: b }; wx._resize.forEach((f) => f({ size })); page.onResize({ size }); };
  const info = { windowWidth: width, windowHeight: height, screenWidth: width, screenHeight: height, statusBarHeight: 47, pixelRatio: 2, platform: 'devtools', SDKVersion: '3.8.0' }; const fsm = { readdirSync: (d) => fs.readdirSync(d), writeFileSync: (f, d, e) => fs.writeFileSync(cut(f), d instanceof ArrayBuffer ? Buffer.from(d) : d, e), readFileSync: (f, e) => { const b = fs.readFileSync(f); return e ? b.toString(e) : b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, unlinkSync: (f) => fs.unlinkSync(f), mkdirSync: (d, r) => fs.mkdirSync(d, { recursive: !!r }), rmdirSync: (d, r) => fs.rmSync(d, { recursive: !!r }), accessSync: (f) => fs.accessSync(f), saveFile: (o) => o.fail?.({}), copyFile: (o) => { try { fs.copyFileSync(o.srcPath, cut(o.destPath)); o.success?.({}); } catch (e) { o.fail?.({ errMsg: String(e) }); } }, writeFile: (o) => { try { fsm.writeFileSync(o.filePath, o.data, o.encoding); o.success?.({}); } catch (e) { o.fail?.({ errMsg: String(e) }); } }, unlink: (o) => { try { fs.unlinkSync(o.filePath); o.success?.({}); } catch (e) { o.fail?.({}); } }, statSync: (f) => fs.statSync(f) };
  const wx = {
    env: { USER_DATA_PATH: tmp }, getWindowInfo: () => info, getSystemInfoSync: () => info, getDeviceInfo: () => ({ platform }), getAccountInfoSync: () => ({ miniProgram: { envVersion: 'develop' } }), getMenuButtonBoundingClientRect: () => cap,
    getStorageSync: (k) => (store.has(k) ? store.get(k) : ''), setStorageSync: (k, v) => store.set(k, v), removeStorageSync: (k) => store.delete(k), clearStorageSync: () => store.clear(), getStorageInfoSync: () => ({ keys: [...store.keys()], currentSize: 1, limitSize: 10240 }), getFileSystemManager: () => fsm, createSelectorQuery: query, createOffscreenCanvas: (o) => mkCanvas(o.width || 1, o.height || 1),
    chooseMedia: (o) => { setTimeout(() => (photo ? o.success({ tempFiles: [{ tempFilePath: photo(tmp, o), size: 1 }] }) : o.fail?.({ errMsg: 'cancel' })), 3); },
    request: (o) => { const hit = api && o.url.includes('/api/') ? api(o) : null; if (hit) { setTimeout(() => o.success?.({ statusCode: 200, header: {}, data: JSON.stringify(hit) }), 3); return { abort: noop }; } setTimeout(() => { const f = o.url.includes('/api/') ? null : local(o.url); if (!f) o.fail?.({ errMsg: 'request:fail 没有网络（后台自测）' }); else { const b = fs.readFileSync(f); o.success?.({ statusCode: 200, header: {}, data: o.responseType === 'arraybuffer' ? b.buffer.slice(b.byteOffset, b.byteOffset + b.length) : o.dataType === 'json' ? JSON.parse(b) : b.toString() }); } o.complete?.(); }, 3); return { abort: noop }; },
    downloadFile: (o) => { setTimeout(() => { if (!fs.existsSync(tmp)) return; const f = local(o.url); if (f && f.startsWith(tmp) && !fs.existsSync(f)) { o.fail?.({ errMsg: '临时文件已经删了' }); o.complete?.(); return; } /* 照片预览关掉后才轮到它 */ if (!f) { lost.add(o.url); o.success?.({ statusCode: 404 }); } else if (o.filePath) { fs.mkdirSync(path.dirname(o.filePath), { recursive: true }); put(f, o.filePath); from.set(o.filePath, f); o.success?.({ statusCode: 200, filePath: o.filePath, tempFilePath: o.filePath }); } else { const t = path.join(tmp, `t${Math.random().toString(36).slice(2)}${path.extname(f)}`); put(f, t); from.set(t, f); o.success?.({ statusCode: 200, tempFilePath: t }); } o.complete?.(); }, 3); return { abort: noop, onProgressUpdate: noop }; },
    createWebAudioContext: audio, createInnerAudioContext: audio, arrayBufferToBase64: (b) => Buffer.from(b).toString('base64'), base64ToArrayBuffer: (s) => { const b = Buffer.from(s, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, getUpdateManager: () => ({ onUpdateReady: noop, applyUpdate: noop }),
  };
  const crash = {}; wx.onError = (f) => { crash.error = f; }; wx.onUnhandledRejection = (f) => { crash.reject = f; }; // 自测里自己叫：没接住的错
  for (const k of ['onAppShow', 'onAppHide', 'onNetworkStatusChange', 'pageScrollTo', 'vibrateShort', 'vibrateLong', 'showToast', 'showModal', 'setInnerAudioOption', 'loadFontFace', 'setClipboardData', 'reLaunch', 'offWindowResize']) wx[k] = noop;
  wx._kb = []; wx.onKeyboardHeightChange = (f) => wx._kb.push(f); wx.getDeviceBenchmarkInfo = (o) => setTimeout(() => o.success?.({ benchmarkLevel: 30, modelLevel: 1 }), 3); // 键盘、机型档位（bg-login 用）
  wx._resize = []; wx.onWindowResize = (f) => wx._resize.push(f); if (wxMore) Object.assign(wx, typeof wxMore === 'function' ? wxMore(wx) : wxMore); /* 写成函数就能拿到原来的，包一层（bg-load 用） */
  const app = {}; const cache = new Map(); const ctx = vm.createContext({ wx: new Proxy(wx, { get: (t, k) => { if (!(k in t) && typeof k === 'string') errors.push(`假微信环境里没有 wx.${k}`); return t[k]; } }), App: (o) => { Object.assign(app, o); o.onLaunch?.call(app); }, getApp: () => app, Page: (o) => { page = o; }, console, setTimeout, clearTimeout, setInterval, clearInterval });
  if (SEED) vm.runInContext(`(() => { let a = ${SEED}; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`, ctx);
  if (!told) { told = true; console.log(SEED ? `· 随机数种子 SEED=${SEED}` : '· 随机数没固定（SEED=0）'); }
  const load = (file) => {
    if (!path.extname(file)) file += '.js'; if (cache.has(file)) { const c = cache.get(file); return c.done ? c.exports : c.first; } /* 和微信一样：还没跑完就被别人引用，给的是最早那个 exports */ if (!fs.existsSync(file)) throw new Error(`没有这个文件：${path.relative(ROOT, file)}`);
    const m = { exports: {} }; m.first = m.exports; cache.set(file, m); const js = fs.readFileSync(file, 'utf8'); let { code } = esbuild.transformSync(js, { format: 'cjs', target: 'es2022', sourcefile: file }); if (isEsm(js) && code.includes('module.exports =')) code = keepExports(code, file); const req = (p) => load(path.resolve(path.dirname(file), p)); req.async = async (p) => req(p);
    vm.compileFunction(code, ['module', 'exports', 'require'], { filename: path.relative(ROOT, file), parsingContext: ctx })(m, m.exports, req); m.done = true; if ((REC || FILM) && file.endsWith('raid-ui.js')) m.exports = { ...m.exports, makeStage: (FILM ? filmStage : wrapStage)(m.exports.makeStage) }; const sp = spy[path.relative(MINI, file)]; if (sp) m.exports = { ...m.exports, ...sp(m.exports) }; return m.exports;
  };
  load(path.join(MINI, 'app.js')); load(path.join(MINI, 'pages/web/web.js')); page.data = page.data || {}; let renders = 0; const set = page.setData; void set;
  page.setData = function (p, cb) { Object.assign(this.data, p); if (p.ori) setTimeout(() => rotate(p.ori === 'landscape'), 60); renders++; onData?.(p, this); if (cb) setTimeout(cb, 0); }; page.onLoad({}); page.onShow?.(); await sleep(400);
  const doc = load(path.join(MINI, 'dom/bom.js')).document; const uid = (el) => [...page.uidMap].find(([, e]) => e === el)?.[0];
  const kinds = new Set(); const types = new Set([...fs.readFileSync(path.join(MINI, 'pages/web/tree.wxml'), 'utf8').matchAll(/item\.n==='(\w+)'/g)].map((x) => x[1])); const walk = (n) => { if (!n) return; if (n.n) kinds.add(n.n); (Array.isArray(n.k) ? n.k : []).forEach(walk); };
  return {
    app, wx,
    get land() { return land; }, page, doc, crash, get errors() { looked = true; return errors; }, lost, store, load: (p) => load(path.join(MINI, p)), get renders() { return renders; },
    $: (s) => doc.querySelector(s), $$: (s) => [...doc.querySelectorAll(s)],
    async tap(el, x = 0, y = 0) { if (typeof el === 'string') el = doc.querySelector(el); if (!el) throw new Error('要点的东西不在界面上'); page.flush(); let n = el; while (n && uid(n) == null) n = n.parentNode; if (!n) throw new Error('要点的东西没画出来'); page.tap({ currentTarget: { dataset: { i: uid(n) } }, target: { dataset: { i: uid(n) } }, changedTouches: [{ clientX: x, clientY: y }], touches: [], detail: {} }); await sleep(120); },
    // 手指：phase = start / move / end，pts = [[编号, x, y], …]
    touch(el, phase, pts) { page.mt({ type: `touch${phase}`, currentTarget: { dataset: { i: uid(el) } }, changedTouches: pts.map(([identifier, clientX, clientY]) => ({ identifier, clientX, clientY })) }); },
    // 每种节点都得有对应的模板
    tree() { walk(page.prev); return [...kinds].filter((k) => k !== 'z' && !types.has(k)); },
    shot(el, file, { turn = false } = {}) { const c = el._off; if (REC) mark(c, file, turn); const flat = c.width > c.height; if (flat) turn = false; const o = turn ? createCanvas(c.height, c.width) : createCanvas(c.width, c.height); const g = o.getContext('2d'); if (turn) { g.translate(0, c.width); g.rotate(-Math.PI / 2); } g.drawImage(c, 0, 0); if (turn || (flat && land)) { g.fillStyle = 'rgba(120,120,120,.75)'; g.beginPath(); g.roundRect(cap.left * 2, cap.top * 2, cap.width * 2, cap.height * 2, 32); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; if (flat) g.fillRect(0, 0, 47 * 2, width * 2); else g.fillRect(0, 0, width * 2, 32 * 2); } /* 微信胶囊按钮、状态栏的位置 */ fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.toBuffer('image/jpeg')); },
    // 只算不画：mute(画布元素, true) 以后这张画布不真画，mute(画布元素, false) 恢复。只管点名的这一张，游戏自己存小图用的离屏画布照常画
    mute(el, on) { const c = el?._off || el; if (c) c._mute = !!on; },
    // 假人玩小游戏用（bg-play、bg-playboss）：X = house.start() 给的那一局。pace(X).step(dt) 走一帧，默认每 12 帧真画一帧，出结果的那一帧也真画；
    //   截图前、关掉前调 show()：上一帧没真画就原地补画一帧（游戏停住、时间不走）。DRAW=1 每一帧都真画，和以前一样慢，怀疑是「没画」惹的祸时用它对比
    pace(X, every = 12) {
      const all = !!process.env.DRAW; const me = this; let n = 0; let dirty = false; let was = false;
      const one = (dt, real) => { me.mute(X.cv, !real); try { X.st.render(dt); } finally { me.mute(X.cv, false); } dirty = !real; };
      return { step(dt) { one(dt, all || ++n % every === 0); if (!!X.over !== was) { was = !!X.over; this.show(); } }, show() { if (!dirty) return; const w = X.K.wait; X.K.wait = true; try { one(0, true); } finally { X.K.wait = w; } } };
    },
    report(ok) { looked = true;
      const miss = [...lost]; ok(!miss.length, `图片和声音都找得到${miss.length ? `，缺 ${miss.slice(0, 5).join('、')}` : ''}`);
      ok(!errors.length, `没有报错${errors.length ? `：\n${[...new Set(errors)].slice(0, 8).join('\n')}` : ''}`); this.end();
    },
    end() { page.dead = true; clearInterval(page.cvTimer); fs.rmSync(tmp, { recursive: true, force: true }); forget(tmp); console.error = real; },
  };
}
