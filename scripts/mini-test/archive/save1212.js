// 性能（2026-12-12 夜）：合并写、分段存储只写变了的段、新客户端连老服务器（8788）同步照常
// node scripts/mini-test/save1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('save1212');
  const { run, get, wait, closeModals, shot } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await wait(4000);
  console.log('同步', await get(`(() => { const S = require('web/store.js'); const s = S.getSyncStatus(); return { online: s.online, error: s.error, disabled: s.disabled, events: S.getRaw().events.length }; })()`));
  // 记一条：存储里马上还没有，0.6 秒后有；再切后台立刻写
  console.log('记一条', await get(`(() => { const S = require('web/store.js'); const n = () => (wx.getStorageInfoSync().keys.filter((k) => k.startsWith('garden-guard-state')).map((k) => String(wx.getStorageSync(k))).join('').match(/"id"/g) || []).length;
    const a = n(); S.recordGuide('minisave'); const b = n(); globalThis.__n = n; return { before: a, right: b, mem: S.getRaw().events.length }; })()`));
  await wait(800);
  console.log('0.8 秒后', await get(`globalThis.__n()`));
  console.log('再记一条然后切后台', await get(`(() => { const S = require('web/store.js'); S.recordGuide('minisave2'); const a = globalThis.__n(); getCurrentPages().pop().onHide(); const b = globalThis.__n(); getCurrentPages().pop().onShow(); return { before: a, afterHide: b }; })()`));
  await wait(3000);
  console.log('同步后', await get(`(() => { const S = require('web/store.js'); const s = S.getSyncStatus(); return { online: s.online, error: s.error, events: S.getRaw().events.length }; })()`));
  await shot('0', 300);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
