// 摄像头数动作接进游戏的自测（12-23）：假的 <camera> 和人体识别，在小程序代码里真的玩一关冒险、一次日常运动
// node scripts/mini-test/bg-cam.mjs [adv | ex | side | manual | fold]
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0;
const ok = (c, n) => { if (!c) bad++; console.log(`${c ? '✓' : '✗'} ${n}`); };
const say = (el, s = '') => (el && el.textContent.trim()) || s;

// 一个人：jack 开合跳、squat 深蹲、arms 举手，k 是做到多少（0～1）
const body = (mv, k) => {
  const p = Array.from({ length: 23 }, () => ({ x: 0.5, y: 0.2 }));
  const set = (i, x, y) => { p[i] = { x: 0.5 + x, y }; p[i + 1] = { x: 0.5 - x, y }; };
  const j = mv === 'jack' ? k : 0; const u = mv === 'squat' ? 0 : k; const d = mv === 'squat' ? k * 0.17 : 0;
  set(5, 0.12, 0.3 + d); set(7, 0.18, 0.3 + d + 0.1 * (1 - 2 * u)); set(9, 0.2, 0.3 + d + 0.2 * (1 - 2 * u));
  set(11, 0.07, 0.52 + d); set(13, 0.07 + 0.05 * j + d * 0.9, 0.7 + d * 0.15); set(15, 0.06 + 0.12 * j, 0.88);
  return p;
};

async function phone({ deny = null, side = false, width = 390, height = 844 } = {}) {
  const said = []; const st = { said, side, vk: null, frame: null, cams: 0, pose: () => body('jack', 0), noFrame: false, deny, on: false, awake: false, opened: 0 };
  const wxMore = {
    requirePrivacyAuthorize: (o) => setTimeout(() => o.success({}), 2),
    authorize: (o) => setTimeout(() => (st.deny ? o.fail(st.deny) : o.success({})), 2),
    getAppAuthorizeSetting: () => ({ cameraAuthorized: 'authorized' }),
    getAppBaseInfo: () => ({ SDKVersion: '3.8.0' }),
    setKeepScreenOn: (o) => { st.awake = o.keepScreenOn; },
    openSetting: (o) => { st.opened++; st.deny = null; o.success({ authSetting: { 'scope.camera': true } }); },
    openAppAuthorizeSetting: () => {},
    downloadFile: (o) => setTimeout(() => o.success?.({ statusCode: 200, tempFilePath: o.url }), 1),
    createInnerAudioContext: () => ({ set src(u) { const k = /voice\/cam\/(\w+)\.mp3/.exec(u); if (k) said.push(k[1]); }, play() {}, stop() {}, pause() {}, destroy() {}, onEnded() {}, onError() {}, onCanplay() {} }),
    createCameraContext: () => ({ onCameraFrame: (f) => ({ start() { st.frame = f; }, stop() { if (st.frame === f) st.frame = null; } }) }),
    createVKSession: () => {
      const h = {};
      const v = {
        on: (k, f) => { h[k] = f; }, start: (f) => setTimeout(() => f(0), 5), stop() {}, destroy() { v.gone = true; },
        detectBody() {
          let p = st.pose(); if (p && st.side) p = p.map((q) => ({ x: q.y, y: 1 - q.x })); // 有的手机给的画面是横着的
          setTimeout(() => { if (v.gone) return; if (p) h.updateAnchors([{ points: p, confidence: p.map(() => 0.9), score: 0.9 }]); else h.removeAnchors(); }, 25);
        },
      };
      st.vk = v; return v;
    },
  };
  const onData = (p, page) => {
    if (!('camv' in p)) return;
    const on = !!(p.camv && p.camv.on);
    if (on && !st.on) { st.cams++; setTimeout(() => { if (st.on) page.camReady(); }, 60); }
    st.on = on;
  };
  const m = await boot({ width, height, storage: testState(), platform: 'ios', wxMore, onData });
  const tick = setInterval(() => { if (st.on && st.frame && !st.noFrame) st.frame({ width: st.side ? 352 : 288, height: st.side ? 288 : 352, data: new ArrayBuffer(8) }); }, 50);
  // 做动作：每 per 毫秒一个
  st.move = (mv, per = 1100) => {
    const t0 = Date.now();
    st.pose = () => { const r = ((Date.now() - t0) % per) / per; return body(mv, Math.max(0, Math.min(1, (0.5 - 0.5 * Math.cos(r * 6.2832)) * 1.3 - 0.15))); };
  };
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(40); } return false; };
  st.wide = () => Number((/width:(\d+)px/.exec(m.page.data.camv?.css || '') || [])[1] || 0);
  m.$$('.modal-bg').forEach((x) => x.remove());
  return { m, st, until, stop() { clearInterval(tick); m.end(); } };
}
const part = process.argv[2];
const clean = (m) => ok(!m.errors.length, `没有报错${m.errors.length ? `：\n${[...new Set(m.errors)].slice(0, 5).join('\n')}` : ''}`);
const level = (m) => m.load('web/data.js').LEVELS[0];

if (!part || part === 'adv') {
  const { m, st, until, stop } = await phone();
  ok(m.load('platform.js').canCamera === true, '手机上：能用摄像头');
  const { runLevel } = m.load('learn/lib/adv-run.js'); const lv = level(m);
  const cue = () => m.$('#adv-cue'); const over = () => m.$('#adv-overlay');
  const n = () => ['jack', 'squat', 'arms'].reduce((a, k) => a + Number(say(m.$(`#cnt-${k}`), '0')), 0);
  st.pose = () => null; runLevel(lv, { manual: false });
  ok(await until(() => m.page.data.camv?.on, 1500), '打开：<camera> 装上了');
  ok(await until(() => over().hidden, 2500) && /往后退/.test(say(cue())), `没人时提示：${say(cue(), '（没提示）')}`);
  ok(st.wide() > 300, `开始前画面放大：宽 ${st.wide()}`); ok(st.said.includes('back'), '说「往后退」');
  await sleep(1500); ok(!cue().classList.contains('count'), '没人就一直等，不倒数');
  st.pose = () => body('jack', 0);
  ok(await until(() => /站好别动/.test(say(cue())), 1500) && m.page.data.camv.st === 'ok', '看到全身：框变绿');
  ok(await until(() => cue().classList.contains('count'), 9000), '先说一句怎么做，再倒数');
  ok(await until(() => !cue().classList.contains('count'), 6000), '倒数完开始');
  ok(['seen', 'n3', 'n2', 'n1', 'go'].every((k) => st.said.includes(k)), `倒数是说出来的：${st.said.join(' ')}`);
  await sleep(200); const main = m.$('.adv-arena .arena-main'); ok(st.wide() > 60 && st.wide() < 130 && !main.classList.contains('cam-big'), `开打后缩成小窗：宽 ${st.wide()}`);
  const mv = lv.moves[0]; st.move(mv); ok(await until(() => n() >= 3, 8000) && say(m.$(`#pad-${mv}`)) === String(n()), `做动作会算数：数到 ${n()} 个，操作台上也是`);
  st.pose = () => null;
  ok(await until(() => m.page.data.camv.tip, 3500) && m.page.data.camv.st === 'warn' && st.wide() > 200 && st.said.includes('lost'), `走开：画面放大（宽 ${st.wide()}），写「${m.page.data.camv.tip}」，也说出来`);
  const c0 = n(); await sleep(600); ok(n() === c0, '走开时不算数');
  st.move(mv); ok(await until(() => n() > c0, 5000) && m.page.data.camv.st === 'ok' && !m.page.data.camv.tip && st.wide() < 130 && st.said.includes('resume'), '回来接着数，画面缩回去');
  m.page.onHide(); await sleep(300); ok(!st.frame, '切到后台：不取画面');
  m.page.onShow(); const c1 = n(); ok(await until(() => n() > c1, 6000), '回来还能接着数');
  ok(st.cams === 1, `摄像头只装了一次（${st.cams}）`);
  // 中途断画面：自己重装一次；还不行就说清楚，能再试
  st.noFrame = true; ok(await until(() => /画面断了/.test(say(cue())), 2500), '断了画面：先暂停，说「画面断了」'); ok(st.wide() < 130, '断画面时不放大（不是孩子走开了）');
  ok(await until(() => st.cams === 2, 9000), '接着自己重装一次');
  ok(await until(() => /取不到/.test(say(over())), 9000), `还不行就说：${say(over()).slice(0, 12)}`);
  ok(m.page.data.camv === null, '说打不开时摄像头已经拆掉');
  const c2 = n(); st.noFrame = false; await m.tap('#adv-overlay [data-a="retry"]');
  ok(await until(() => n() > c2, 8000) && over().hidden, `再试一次：接着数，次数还在（${c2} → ${n()}）`);
  await m.tap('#adv-quit'); await sleep(200);
  ok(m.page.data.camv === null && !st.frame && !st.awake && st.vk.gone, '退出：摄像头、识别、常亮全关');
  clean(m); stop();
}

if (!part || part === 'ex') {
  const { m, st, until, stop } = await phone({ deny: { errMsg: 'authorize:fail auth deny' } });
  const { startExercise } = m.load('learn/lib/exercise.js'); startExercise('jack');
  const over = () => m.$('#ex-overlay'); const n = () => Number(say(m.$('#ex-reps'), '0'));
  ok(/手机竖着立好/.test(over().textContent) && !!m.$('#ex-overlay [data-a="cam"]'), '日常运动：说明写的是手机，有「开始」');
  await m.tap('#ex-overlay [data-a="cam"]');
  ok(await until(() => m.$('#ex-overlay [data-a="fix"]'), 2000), `没权限：${say(over()).slice(0, 12)}`);
  await m.tap('#ex-overlay [data-a="fix"]');
  ok(st.opened === 1 && await until(() => over().hidden, 3000), '点「去打开」回来自动接着开');
  ok(await until(() => m.$('#ex-cue').classList.contains('count'), 8000), '站好就倒数'); ok(st.said.includes('i_jack'), '倒数前先说做什么动作');
  st.pose = () => body('jack', 0); await until(() => !m.$('#ex-cue').classList.contains('count'), 7000); await sleep(900); const tip = () => say(m.$('.cam-pad .cam-l'), '（没有）'); ok(/跳！/.test(tip()) && m.$('#ex-cue').hidden, `开始以后操作台上一直提示：${tip()}`);
  st.move('jack'); ok(await until(() => n() >= 3, 12000), `数到 ${n()} 个`); ok(st.said.includes('jack_go') && st.said.includes('c1') && st.said.includes('c3'), `一路有语音：${st.said.slice(-6).join(' ')}`);
  await m.tap('#ex-quit'); await sleep(200); ok(m.page.data.camv === null && st.vk.gone, '退出全关');
  clean(m); stop();
}

if (!part || part === 'side') {
  // 画面横着的手机：玩到一半断了，再试一次以后还要认得方向
  const { m, st, until, stop } = await phone({ side: true });
  const { runLevel } = m.load('learn/lib/adv-run.js'); const lv = level(m); const n = () => ['jack', 'squat', 'arms'].reduce((a, k) => a + Number(say(m.$(`#cnt-${k}`), '0')), 0);
  runLevel(lv, { manual: false }); const cue = () => m.$('#adv-cue'); await until(() => cue().classList.contains('count'), 6000); await until(() => !cue().classList.contains('count'), 6000);
  st.move(lv.moves[0]); ok(await until(() => n() >= 2, 8000), `横着的画面：数到 ${n()} 个`);
  st.noFrame = true; ok(await until(() => m.$('#adv-overlay [data-a="retry"]') && !m.$('#adv-overlay').hidden, 20000), '断了以后说清楚'); const c = n(); st.noFrame = false; await m.tap('#adv-overlay [data-a="retry"]');
  ok(await until(() => n() > c + 1, 9000), `再试一次还能数（${c} → ${n()}）`); await m.tap('#adv-quit'); clean(m); stop();
}

if (!part || part === 'manual') {
  const { m, st, until, stop } = await phone({ deny: { errMsg: 'authorize:fail auth deny' } });
  const { runLevel } = m.load('learn/lib/adv-run.js'); const lv = level(m);
  runLevel(lv, { manual: false, sealed: true });
  await until(() => m.$('#adv-overlay [data-a="quit"]') && m.$('#adv-overlay [data-a="fix"]'), 2000);
  ok(!m.$('[data-a="manual"]') && /去打开/.test(say(m.$('#adv-overlay'))), `打不开摄像头：只有退出和去打开，没有手动计数`);
  await m.tap('#adv-overlay [data-a="quit"]'); await sleep(100); ok(!m.$('.adv-arena') && m.page.data.camv === null, '点退出能退');
  m.load('web/adventure.js').openLevel(lv.id); await sleep(200); ok(!!m.$('.lv-foot2 [data-a="go"]') && !m.$('.lv-foot2 [data-a="manual"]') && !/手动/.test(m.$('.lv-modal').textContent), '关卡弹框：只有开始');
  m.$$('.modal-bg').forEach((x) => x.remove());
  m.load('learn/lib/exercise.js').startExercise('jack'); await sleep(100); ok(!!m.$('#ex-overlay [data-a="cam"]') && !m.$('#ex-overlay [data-a="manual"]') && !/手动/.test(m.$('.ex-arena').textContent), '日常运动：只有开始'); await m.tap('#ex-quit');
  // 正在问权限的时候退出，之后不能自己又开起来
  st.deny = null; runLevel(lv, { manual: false }); await m.tap('#adv-quit'); await sleep(600);
  ok(m.page.data.camv === null && !st.on, '还没打开就退出：不会又自己打开');
  clean(m); stop();
}
if (!part || part === 'fold') {
  // 展开的折叠屏（接近正方形）：画面也要有大小；头顶不够举手、偶尔丢一帧，站住 8 秒也要开始
  const { m, st, until, stop } = await phone({ width: 756, height: 813 });
  const { runLevel } = m.load('learn/lib/adv-run.js'); const lv = m.load('web/data.js').LEVELS[14]; const cue = () => m.$('#adv-cue');
  const low = () => body('jack', 0).map((q) => ({ x: q.x, y: q.y - 0.17 })); let k = 0; st.pose = () => (++k % 40 ? low() : null);
  runLevel(lv, { manual: false }); ok(await until(() => st.wide() > 200, 2500) && m.$('.adv-arena .arena-main').classList.contains('cam-on'), `接近正方形的屏幕：画面宽 ${st.wide()}`);
  ok(await until(() => /手也要进画面/.test(say(cue())), 3000), '头顶不够：提示手也要进画面');
  ok(await until(() => cue().classList.contains('count'), 14000), '退不了的，偶尔丢一帧也能开始'); st.pose = () => body('jack', 0);
  await until(() => !cue().classList.contains('count'), 6000); st.move('squat'); await until(() => /没有怪物/.test(say(cue())), 6000); st.pose = () => body('jack', 0);
  await until(() => !/没有怪物/.test(say(cue())), 5000); ok(!/站好别动/.test(say(cue())), `提示过期后不会又冒出「站好别动」：${say(cue(), '（空）')}`);
  clean(m); stop(); // 这关还没解锁，不点退出（退出要存成绩）
}
console.log(bad ? `✗ ${bad} 处不对` : '✓ 摄像头进游戏：都对');
process.exit(bad ? 1 : 0);
