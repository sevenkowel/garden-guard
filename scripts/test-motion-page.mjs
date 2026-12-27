// 动作识别试验页自测（2026-12-23）：假的微信接口（摄像头、人体识别），把页面从打开到出结果跑一遍。node scripts/test-motion-page.mjs [-v]
// 假手机能设：识别要多久（排队做）、没人时回不回话、画面断掉、孩子走开、手机先横着拿
import fs from 'node:fs';
import { registerHooks } from 'node:module';
let bad = 0; const ok = (c, name, more = '') => { if (!c) bad++; if (!c || process.argv.includes('-v')) console.log(`${c ? '✓' : '✗'} ${name}${more}`); };
let now = 1e6; Date.now = () => now;
let timers = []; const add = (fn, ms, every) => { const t = { fn, at: now + ms, every }; timers.push(t); return t; }; const del = (t) => { timers = timers.filter((x) => x !== t); };
globalThis.setInterval = (fn, ms) => add(fn, ms, ms); globalThis.setTimeout = (fn, ms) => add(fn, ms, 0); globalThis.clearInterval = del; globalThis.clearTimeout = del;
let seed = 3; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// 声音换成假的：只记说了哪几句
globalThis.__said = [];
registerHooks({ load(u, c, next) { return u.endsWith('/lib/camsay.js') ? { format: 'module', shortCircuit: true, source: 'export const camSay = (k, o) => { const t = Date.now(); const b = globalThis.__busy || 0; if (!(o && o.now) && (t < b || t - ((globalThis.__at ||= {})[k] || 0) < ((o && o.gap) ?? 4000))) return false; (globalThis.__at ||= {})[k] = t; globalThis.__busy = t + 1200; globalThis.__said.push(k); return true; }; export const camWarm = () => {}; export const sayMs = () => 2000;' } : next(u, c); } });
let page; globalThis.Page = (p) => { page = p; };
await import('../miniprogram/learn/motion/motion.js');

// 一个人：k 是开合跳打开的程度；dy 往上挪多少（手会出画面）；side 手机横着拿
const body = (k, { dy = 0, side = false } = {}) => {
  const p = Array.from({ length: 23 }, () => ({ x: 0.5, y: 0.2 - dy })); const set = (i, x, y) => { p[i] = { x: 0.5 + x, y: y - dy }; p[i + 1] = { x: 0.5 - x, y: y - dy }; };
  set(5, 0.12, 0.3); set(7, 0.18, 0.3 + 0.1 * (1 - 2 * k)); set(9, 0.2, 0.3 + 0.2 * (1 - 2 * k)); set(11, 0.07, 0.52); set(13, 0.07 + 0.05 * k, 0.7); set(15, 0.06 + 0.12 * k, 0.88);
  return side ? p.map((q) => ({ x: q.y, y: 1 - q.x })) : p;
};

function boot({ privacy = null, camera = null, start = 0, vk = true, sdk = '3.17.6', silent = false, lat = () => 40, phoneOff = false, noFrame = false, bug = false, scope = true, init = 100, vkWait = false } = {}) {
  const st = { frame: null, vks: [], listens: 0, pose: () => null, net: 0, awake: false, waiting: [], freeAt: 0, calls: 0, real: [], most: 0, size: '', camera: 0, opened: [], beeps: 0, ac: null, noFrame }; timers = [];
  const res = (fail) => (a) => queueMicrotask(() => (fail ? a.fail(fail) : a.success({})));
  const out = () => { st.net++; return {}; };
  globalThis.wx = {
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667 }), getAppBaseInfo: () => ({ SDKVersion: sdk }), getDeviceInfo: () => ({ brand: 'X', model: 'Y', system: 'iOS 18' }), getAppAuthorizeSetting: () => ({ cameraAuthorized: phoneOff ? 'denied' : 'authorized' }),
    createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: (f) => f([{ node: { getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) } }]) }) }) }),
    requirePrivacyAuthorize: res(privacy), authorize: res(camera), setKeepScreenOn: (a) => { st.awake = a.keepScreenOn; }, pageScrollTo() {},
    openSetting: (a) => { st.opened.push('app'); a.success({ authSetting: { 'scope.camera': scope } }); }, openAppAuthorizeSetting: () => { st.opened.push('sys'); },
    createCameraContext: () => ({ onCameraFrame: (f) => ({ start(a) { st.frame = f; st.listens++; if (st.noFrame) a.fail({ errMsg: '取不到' }); }, stop() { if (st.frame === f) st.frame = null; } }) }),
    createWebAudioContext: () => { const n = () => ({ frequency: {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, start() { if (st.ac.state === 'running') st.beeps++; }, stop() {} }); st.ac = { state: 'running', currentTime: 0, createOscillator: n, createGain: n, resume() { this.state = 'running'; return Promise.resolve(); }, close() { this.state = 'closed'; } }; return st.ac; },
    // 会往外传、往硬盘存的接口：页面一个都不许碰
    request: out, uploadFile: out, connectSocket: out, setStorage: out, setStorageSync: out, getFileSystemManager: out, setClipboardData: out, createVideoContext: out, saveImageToPhotosAlbum: out,
  };
  if (vk) wx.createVKSession = (o) => {
    const h = {}; const v = { o, dead: false, on: (k, f) => { h[k] = f; }, start: (f) => { if (!vkWait) queueMicrotask(() => f(start)); }, stop() {}, destroy() { v.dead = true; },
      detectBody: () => { if (v.dead) throw new Error('关了'); if (bug) throw new Error('不认这种画面'); const p = st.pose(); const from = Math.max(now, st.freeAt); st.freeAt = from + lat(st.calls++); st.waiting.push({ at: st.freeAt, p, sent: now, h, v }); st.most = Math.max(st.most, st.waiting.length); } };
    st.vks.push(v); return v;
  };
  const inst = Object.create(page); inst.data = structuredClone(page.data);
  // <camera> 装上时才读画面大小，装好了喊 bindinitdone
  inst.setData = (d, cb) => { const was = inst.data.cam && inst.data.camOn; Object.assign(inst.data, d); const is = inst.data.cam && inst.data.camOn; if (is && !was) { st.camera++; st.size = inst.data.size; add(() => inst.data.camOn && inst.camReady(), init, 0); } if (!is) st.size = ''; cb && cb(); };
  inst.onLoad(); inst.onReady(); inst.onShow();
  const wait = () => new Promise((r) => { setImmediate(r); });
  const DIM = { small: [288, 352], medium: [480, 640], large: [720, 1280] };
  let next = now;
  const run = (ms, fps = 15, until = () => false) => {
    const end = now + ms;
    while (now < end && !until()) {
      now += 5;
      for (const t of [...timers]) if (now >= t.at && timers.includes(t)) { if (t.every) t.at += t.every; else del(t); t.fn(); }
      for (const w of [...st.waiting]) if (now >= w.at) { st.waiting = st.waiting.filter((x) => x !== w); if (w.v.dead) continue; st.real.push(w.at - w.sent); if (w.p) w.h.updateAnchors([{ points: w.p, confidence: w.p.map(() => 0.9), score: 0.9 }]); else if (!silent) w.h.removeAnchors(); }
      if (now >= next) { next = now + (1000 / fps) * (0.8 + rnd() * 0.4); if (st.frame && st.size && !st.noFrame) { const [width, height] = DIM[st.size]; st.frame({ width, height, data: new ArrayBuffer(8) }); } }
    }
  };
  // 孩子做 n 个开合跳，每个 dur 毫秒；miss 是单帧认不到的比例；leave 做完就走开；skip 第几个做得太小
  const kid = ({ n = 10, dur = 1000, miss = 0, leave = false, dy = 0, small = -1 } = {}) => { let t0 = 0; st.pose = () => { if (inst.data.phase !== 'go') { t0 = 0; return body(0, { dy }); } t0 ||= now; const m = (now - t0 - 500) / dur; if (rnd() < miss) return null; if (m >= n + 0.8 && leave) return null; let k = m > 0 && m < n ? Math.max(0, Math.min(1, (0.5 - 0.5 * Math.cos(m * 6.2832)) * 1.2 - 0.1)) : 0; if (Math.floor(m) === small) k *= 0.3; return body(k, { dy }); }; };
  const go = async () => { await inst.open(); await wait(); run(400); };
  const test = (o, fps = 15) => { kid(o); inst.go(); run(100000, fps, () => !inst.data.running); return inst.data.last; };
  return { inst, st, wait, run, kid, go, test };
}
const show = (l) => (l ? `：数到 ${l.count}，每秒 ${l.fps}，看得见 ${l.seen}%，${l.text}` : '：没有结果');

for (const silent of [false, true]) {
  const w = silent ? '没人时不回话' : '没人时会回话'; const { inst, st, run, go, test } = boot({ silent }); await go();
  ok(inst.data.cam && inst.data.vkOk && inst.data.live && st.awake, `${w}：打开摄像头和识别`); ok(st.vks[0].o.track.body.mode === 2, '用的是喂图识别');
  run(1500); ok(!inst.data.running, '没点开始不数'); inst.go(); run(6000); ok(inst.data.phase === 'find', `${w}：没人就一直等`, `：${inst.data.phase}`); inst.cancel();
  let l = test(); ok(l && l.count === 10 && l.ok === 2 && l.seen >= 95, `${w}：做 10 个数到 10 个`, show(l));
  for (let i = 0; i < 4; i++) inst.real({ currentTarget: { dataset: { d: '1' } } });
  ok(inst.data.last.real === 14 && inst.data.last.ok === 0, '家长改成实际 14 个，结论跟着变', show(inst.data.last));
  l = test({ small: 4, leave: true }); ok(l.count === 9 && l.text === '基本准', `${w}：漏 1 个，做完走过来看手机`, show(l));
  l = test({ n: 5, leave: true }); for (let i = 0; i < 5; i++) inst.real({ currentTarget: { dataset: { d: '-1' } } }); l = inst.data.last; ok(l.count === 5 && l.text === '全对', `${w}：只做 5 个就走开`, show(l));
  // 点开始又停下：上一行还能改；点别的行能改别的行
  inst.go(); run(500); inst.cancel(); ok(inst.data.last && inst.data.last.id === 3, '停下以后，上一次的结果还能改'); inst.choose({ currentTarget: { dataset: { i: 0 } } }); inst.real({ currentTarget: { dataset: { d: '-1' } } }); ok(inst.data.rows[0].real === 13 && inst.data.rows[2].real === 5, '点哪行改哪行');
  // 换画面大小：摄像头要重装才生效
  inst.setSize(); run(1500); ok(st.camera === 2 && st.size === 'medium' && inst.data.frame === '480×640' && inst.data.live, '换画面大小会重装摄像头', `：${inst.data.frame}`);
  inst.setSeen(); l = test(); ok(l.count === 10 && l.set === '中/严', '换了设置也数得对，结果里写着设置', show(l) + l.set); inst.toggle(); ok(/^jack 10 medium\/480x640\/0\.5\/0 /.test(inst.data.data), '动作数据带着设置', `：${inst.data.data.slice(0, 40)}`);
  // 中途切后台、退出
  inst.go(); run(500); st.ac.state = 'suspended'; inst.onHide(); ok(!inst.data.running && !st.frame, '切到后台就停'); run(5000); inst.onShow(); ok(!!st.frame && st.ac.state === 'running', '回来接着取画面，声音也叫醒'); run(1000); ok(inst.data.cam, '回来后不误报没画面');
  inst.onUnload(); ok(!st.frame && st.vks.every((v) => v.dead) && !st.awake && !timers.length, '退出全关掉'); ok(st.net === 0, '不联网、不存、不碰剪切板', `：${st.net}`);
}

// 识别有快有慢：页面上写的用时要和真的差不多，不排长队，慢手机要说「太慢」而不是一直叫孩子后退
for (const [name, lat, want] of [['一次 60 毫秒', () => 60, 10], ['一次 100 毫秒', () => 100, 10], ['第一次要 1.5 秒', (i) => (i ? 60 : 1500), 10], ['第一次要 3 秒', (i) => (i ? 60 : 3000), 10], ['有快有慢 40～160', () => 40 + rnd() * 120, 9], ['跑着跑着变慢 50 → 130', (i) => (i < 60 ? 50 : 130), 9], ['偶尔卡一下 400', (i) => (i % 25 === 24 ? 400 : 60), 8]]) for (const silent of [false, true]) {
  const { inst, st, run, go, test } = boot({ lat, silent }); await go(); run(4000); st.most = 0; const l = test({ dur: 1200 }); run(4000); const typ = inst.pace.typ(); const real = [...st.real].slice(-30).sort((a, b) => a - b)[15];
  ok(l && l.count >= want && l.count <= 10, `${name}${silent ? '（没人不回话）' : ''}`, show(l)); ok(Math.abs(typ - real) < 40 && st.most <= 3, `  写的用时 ${typ}，真的 ${real}，最多排 ${st.most} 个`); inst.onUnload();
}
for (const ms of [250, 350, 450, 700, 1200]) for (const silent of [false, true]) {
  const { inst, st, run, go, test } = boot({ lat: () => ms, silent }); await go(); run(3000); const l = test({ dur: 1500 }); const typ = inst.pace.typ();
  ok(l && l.text === '手机认得太慢' && Math.abs(typ - ms) < 80 && st.most <= 2, `慢手机一次 ${ms} 毫秒${silent ? '（没人不回话）' : ''}`, `${show(l)}，写的用时 ${typ}`); inst.onUnload();
}
// 单帧认不到
for (const silent of [false, true]) { const c = []; for (let i = 0; i < 6; i++) { const { inst, go, test } = boot({ silent, lat: () => 20 }); await go(); c.push(test({ miss: 0.1, dur: 1000 }).count); inst.onUnload(); } ok(c.every((x) => x >= 8) && c.reduce((a, b) => a + b, 0) >= 55, `10% 的帧认不到${silent ? '（不回话）' : ''}`, `：${c}`); }
// 没人时不回话 + 开头慢后来快：不能一直卡在「往后退」
for (const [a, b] of [[150, 60], [200, 80], [300, 100], [600, 80]]) for (const silent of [false, true]) { const { inst, st, run, go, test } = boot({ silent, lat: (i) => (i < 5 ? a : b) }); st.pose = () => body(0); await go(); run(3000, 15, () => st.calls >= 5); st.pose = () => null; run(6000); const l = test(); run(3000); ok(l && l.count >= 9 && l.ok === 2 && Math.abs(inst.pace.typ() - b) < 30, `先 ${a} 后 ${b} 毫秒，中间没人${silent ? '（不回话）' : ''}`, `${show(l)}，写的用时 ${inst.pace.typ()}`); inst.onUnload(); }
// 有快有慢，再加上认不到的帧
for (const [name, lat] of [['40～160', () => 40 + rnd() * 120], ['三成 40、其余 120', () => (rnd() < 0.3 ? 40 : 120)]]) for (const silent of [false, true]) { const c = []; for (let i = 0; i < 6; i++) { const { inst, go, test } = boot({ silent, lat }); await go(); const l = test({ miss: 0.05, dur: 1200 }); c.push(l ? l.count : 0); inst.onUnload(); } ok(c.every((x) => x >= 7 && x <= 10) && c.reduce((a, b) => a + b, 0) >= 53, `用时 ${name}，5% 认不到${silent ? '（不回话）' : ''}`, `：${c}`); }
// 开始就走开：说看不见人，不说手机慢
for (const silent of [false, true]) { const { inst, run, go, kid } = boot({ silent, lat: () => 60 }); await go(); kid({ n: 0, leave: true }); inst.go(); run(100000, 15, () => !inst.data.running); ok(inst.data.last.text === '经常看不见人', `一开始就走开${silent ? '（不回话）' : ''}`, show(inst.data.last)); inst.onUnload(); }
// 规则漏一半、做完走开：怪规则；做到第 8 个起出了画面：怪看不见
{ const { inst, st, run, go } = boot(); await go(); let t0 = 0; st.pose = () => { if (inst.data.phase !== 'go') return body(0); t0 ||= now; const m = (now - t0 - 500) / 1000; if (m > 10.8) return null; const k = m > 0 && m < 10 ? Math.max(0, Math.min(1, (0.5 - 0.5 * Math.cos(m * 6.2832)) * 1.2 - 0.1)) : 0; return body(Math.floor(m) % 2 ? k * 0.3 : k); }; inst.go(); run(100000, 15, () => !inst.data.running); ok(inst.data.last.count === 5 && inst.data.last.text === '不准', '漏一半再走开：不怪看不见', show(inst.data.last)); inst.onUnload(); }
{ const { inst, run, go, kid } = boot(); await go(); kid({ n: 7, leave: true }); inst.go(); run(100000, 15, () => !inst.data.running); ok(inst.data.last.count === 7 && inst.data.last.seen < 80, '第 8 个起出了画面：看得见会变低', show(inst.data.last)); inst.onUnload(); }
// 四个新动作：选动作 → 开始 → 数到 10 → 结果里写对名字
{ const { inst, st, run, go } = boot(); await go();
  const pose = (mode, m) => { // m：第几个（带小数）
    const p = body(0); const q = m % 1; const w = m > 0 && m < 10 ? Math.max(0, Math.min(1, (0.5 - 0.5 * Math.cos(q * 6.2832)) * 1.25 - 0.1)) : 0; const i = Math.floor(m) % 2; const o = 1 - i; const d = i ? -1 : 1; if (!w) return p; const mv = (n, x, y) => { p[n] = { x: p[n].x + (x - p[n].x) * w, y: p[n].y + (y - p[n].y) * w }; };
    if (mode === 'knee' || mode === 'cross') { mv(13 + i, p[13 + i].x, 0.53); mv(15 + i, p[15 + i].x, 0.7); if (mode === 'cross') mv(9 + o, 0.5 + d * 0.05, 0.48); }
    if (mode === 'side') { for (const n of [5, 6, 7, 8, 9, 10, 11, 12]) mv(n, p[n].x + d * 0.24, p[n].y + 0.12); mv(15 + i, 0.5 + d * 0.32, 0.88); mv(13 + i, 0.5 + d * 0.33, 0.7); mv(13 + o, 0.5 + d * 0.06, 0.76); }
    if (mode === 'rise') { const dn = Math.max(0, Math.min(1, Math.sin(Math.min(1, q / 0.6) * Math.PI) * 1.2)); const up = q < 0.4 ? 0 : Math.max(0, Math.min(1, Math.sin(((q - 0.4) / 0.6) * Math.PI) * 1.3)); return body(0).map((c, n) => (n >= 15 ? c : n >= 13 ? { x: c.x + (n === 13 ? 1 : -1) * 0.12 * dn, y: c.y + 0.02 * dn } : { x: c.x, y: c.y + 0.16 * dn - (n === 9 || n === 10 ? 0.4 * up : 0) })); }
    return p;
  };
  for (const [mode, name, dur] of [['knee', '高抬腿', 700], ['side', '侧弓步', 1900], ['cross', '手碰膝', 1100], ['rise', '蹲起举手', 2300]]) {
    inst.pick({ currentTarget: { dataset: { k: mode } } }); let t0 = 0; st.pose = () => { if (inst.data.phase !== 'go') { t0 = 0; return body(0); } t0 ||= now; const m = (now - t0 - 500) / dur; return m > 10.8 ? null : pose(mode, m); };
    __said.length = 0; globalThis.__at = {}; globalThis.__busy = 0; inst.go(); run(100000, 15, () => !inst.data.running); const l = inst.data.last; ok(l && l.name === name && l.count === 10 && l.ok === 2, `新动作 ${name}`, show(l)); const t = __said.join(' '); ok(/^(back |seen )+i_\w+ n3 n2 n1 go/.test(t) && /over$/.test(t) && [...Array(10)].every((_, i) => t.includes(` ${mode === 'side' || mode === 'rise' ? 'f' : 'c'}${i + 1} `)), `${name} 从站好到做完都有语音`, `：${t}`);
  } inst.onUnload(); }
// 手机先横着拿，再立起来
{ const { inst, st, run, go, test } = boot(); st.pose = () => body(0, { side: true }); await go(); run(1500); ok(inst.turn > 0, '横着拿时认得出横着', `：${inst.turn}`); const l = test(); ok(l && l.count === 10, '立起来以后照样数对', show(l)); inst.onUnload(); }
// 站太近，手举起来会出画面
{ const { inst, st, run, go } = boot(); await go(); st.pose = () => body(0, { dy: 0.12 }); inst.go(); run(4000); ok(inst.data.phase === 'find' && /手举起来/.test(inst.data.hint), '手举起来会出画面：先叫孩子再退', `：${inst.data.hint}`); st.pose = () => body(0); run(1500); ok(inst.data.phase === 'ready', '退后就开始倒数'); inst.onUnload(); }
// 做到一半走了
{ const { inst, st, run, go, kid } = boot({ silent: true }); await go(); kid({ n: 4, leave: true }); inst.go(); run(100000, 15, () => !inst.data.running); const l = inst.data.last; ok(l.count === 4 && l.text === '经常看不见人', '做到第 4 个走了', show(l)); inst.onUnload(); }
// 画面来不了、识别一直报错、画面中途断
{ const { inst, run, go } = boot({ noFrame: true }); await go(); inst.go(); ok(!inst.data.running, '没画面点不了开始'); run(13000); ok(/取不到/.test(inst.data.err) && !inst.data.cam, '一直没画面会说出来', `：${inst.data.err}`); inst.onUnload(); }
{ const { inst, run, go } = boot({ bug: true }); await go(); run(5000); ok(/识别出错/.test(inst.data.err), '识别一直报错会说出来', `：${inst.data.err}｜${inst.data.errTip}`); inst.onUnload(); }
{ const { inst, st, run, go, kid } = boot(); await go(); kid(); inst.go(); run(2000); st.noFrame = true; inst.camStop(); run(14000); ok(/取不到/.test(inst.data.err), '画面中途断了会说出来', `：${inst.data.err}`); st.noFrame = false; await inst.open(); run(500); ok(inst.data.cam, '再点能重开'); inst.onUnload(); }
for (const init of [1200, 4500]) { const { inst, st, run, go, wait, test } = boot({ init }); await go(); run(6000); ok(inst.data.live, `摄像头 ${init} 毫秒才装好也能用`); test(); ok(!!inst.data.last, '有结果'); inst.go(); run(1000); st.noFrame = true; run(22000); ok(/取不到/.test(inst.data.err) && inst.data.last, '测到一半断了：会说，上一次的结果还能改'); st.noFrame = false; await inst.open(); await wait(); run(7000); ok(inst.data.cam && inst.data.live, '重开也不会马上又说打不开'); inst.onUnload(); }
{ const { inst, run, go } = boot({ vkWait: true }); await go(); run(1000); inst.onHide(); run(60000); inst.onShow(); run(5000); ok(inst.data.cam, '后台待着的时间不算进等识别的 20 秒'); run(20000); ok(/没启动/.test(inst.data.err), '真的 20 秒没反应会说'); inst.onUnload(); }

for (const [name, o, want, set] of [['隐私指引没通过', { privacy: { errno: 112, errMsg: 'api scope is not declared in the privacy agreement' } }, /审核/, ''], ['摄像头接口没声明', { camera: { errMsg: 'authorize:fail api scope is not declared in the privacy agreement' } }, /审核/, ''], ['不同意隐私', { privacy: { errno: 104 } }, /没有同意/, ''], ['没给摄像头权限', { camera: { errMsg: 'authorize:fail auth deny' } }, /权限/, 'app'], ['手机系统没给（授权时）', { camera: { errno: 3, errMsg: 'system permission denied' } }, /没让微信/, 'sys'], ['手机系统没给（查得到）', { camera: { errMsg: 'authorize:fail auth deny' }, phoneOff: true }, /没让微信/, 'sys'], ['手机不支持', { start: 2000004 }, /不支持/, ''], ['系统没给权限', { start: 2003001 }, /没让微信/, 'sys'], ['微信太老', { sdk: '2.27.9' }, /版本/, ''], ['没有识别接口', { vk: false }, /版本/, ''], ['没见过的错误', { start: 999 }, /启动/, '']]) {
  const { inst, wait } = boot(o); await inst.open(); await wait();
  ok(!inst.data.cam && !inst.data.opening && want.test(inst.data.err) && inst.data.needSet === set, name, `：${inst.data.err}｜${inst.data.errTip}`); inst.onUnload();
}
{ const { inst, st, go, wait } = boot(); await go(); inst.camError({ detail: { errMsg: 'insertCamera:fail auth deny' } }); ok(inst.data.needSet === 'app', '摄像头报没权限'); inst.openSet(); await wait(); inst.camError({ detail: { errMsg: 'insertCamera:fail auth deny' } }); ok(inst.data.needSet === 'sys', '权限开着还不行：改去手机设置，不来回转圈'); inst.openSet(); ok(st.opened.join() === 'app,sys', '两个按钮去的地方不一样', `：${st.opened}`); inst.onShow(); ok(inst.data.needSet === '', '从手机设置回来能再试'); inst.onUnload(); }
{ const { inst, go } = boot({ sdk: '2.28.0' }); await go(); ok(inst.data.vkOk, '刚好 2.28.0 能用'); inst.onUnload(); }
// 隐私承诺：代码里不许出现往外传、往里存的接口
{ const src = ['motion.js', 'bench.js', 'engine.js', 'cam.js'].map((f) => fs.readFileSync(new URL(`../miniprogram/learn/motion/${f}`, import.meta.url), 'utf8')).join('\n'); const hit = src.match(/wx\.(request|uploadFile|connectSocket|setStorage\w*|getFileSystemManager|setClipboardData|save\w+|cloud)|takePhoto|startRecord|toDataURL|canvasToTempFilePath/g); ok(!hit, '代码里没有联网、存盘、拍照的接口', hit ? `：${hit}` : ''); }
console.log(bad ? `${bad} 处不对` : '✓ 动作识别试验页：数数、改数、快慢手机、切后台、断画面、各种打不开的情况都对');
process.exit(bad ? 1 : 0);
