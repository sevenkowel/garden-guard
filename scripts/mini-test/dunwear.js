// 雾海传说：在微信开发者工具里看头顶称号、胸前勋章的真实画面（12-31）。先在本目录开 PORT=8788 node server.js，再 node scripts/mini-test/dunwear.js [称号] [勋章]（约 1 分钟；几个窗口同时测时写 WXPORT=9447）
//   截图存到 out/dunwear/：镇上全亮 / 最淡、副本里、背包、结算。开发者工具报的内存是 2GB，走的是旧手机的简单版。只在开发者工具里改，不写真实数据
const { open } = require('./lib');
(async () => {
  const [T = 'p_100', M = 'h_0'] = process.argv.slice(2); let t = await open('dunwear'); let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? '✓' : '✗', n, x); };
  t.mp.on('exception', () => { bad++; });
  if (await t.call(() => { const { document } = require('dom/globals.js'); return !document.querySelector('#tabbar [data-tab="sport"]'); })) { const { testState } = await import('./bg-lib.mjs'); console.log('放存档', await t.call((s) => { try { const S = require('web/store.js'); S.importJson(s['garden-guard-state-v1']); S.flushSave(); wx.setStorageSync('garden-guard-kid', 'k1'); wx.setStorageSync('garden-guard-guide-k1', s['garden-guard-guide-k1']); return 'ok'; } catch (e) { return e.message; } }, testState())); await t.wait(1500); await t.mp.close(); await t.wait(4000); t = await open('dunwear'); }
  await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`$('#tabbar [data-tab="sport"]').click()`); await t.wait(1500); await t.closeModals(); console.log('点海报', await t.run(`$('[data-dun]').click()`));
  for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun && window.__dun.page === 'town')`)); i++) await t.wait(700);
  if (!(await t.get(`!!window.__dun`))) { await t.shot('0_没进去', 100); await t.mp.close(); throw new Error('没进到镇上，看 0_没进去.png'); }
  const wear = `(() => { const W = window.__dun.wear; const A = W.breath; return { 戴着: W.title, 简单版: W.lite, 图齐了: W.ready ? W.ready() : null }; })()`;
  await t.run(`const X = window.__dun; X.o.cheat(34, 0); const f = X.o.meta; X.o.meta = () => { const m = f(); if (m) { m.title = '${T}'; m.medal = '${M}'; } return m; }`); await t.wait(1500);
  const s = await t.get(wear); console.log(JSON.stringify(s)); say('称号戴上了', s && s.戴着 === T);
  await t.run(`window.__dun.wear.lit()`); await t.shot('1_镇上全亮', 700); await t.shot('2_镇上淡的时候', 2600);
  await t.run(`window.__dun.start('s2', 0, 0)`); for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun.page === 'play' && window.__dun.g)`)); i++) await t.wait(500); await t.wait(2500);
  await t.run(`const X = window.__dun; X.joy.id = 7; X.joy.dx = 60; X.joy.dy = 0;`); await t.shot('3_副本里跑', 900); await t.run(`window.__dun.joy.id = null; window.__dun.joy.dx = 0; window.__dun.wear.lit()`); await t.shot('4_副本里全亮', 700); say('还在副本里', await t.get(`window.__dun.page === 'play'`));
  await t.run(`window.__dun.toTown()`); await t.wait(1500); await t.run(`window.__dun.town.enter('gear')`); await t.shot('5_背包', 2500);
  if (process.env.REUSE) await t.mp.disconnect(); else await t.mp.close(); console.log(bad ? `✗ ${bad}` : '✓ 都对'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
