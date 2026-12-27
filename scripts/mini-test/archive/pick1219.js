// 12-19：出战页选卡卡顿——量每点一下：网页代码自己算多久（重拼 HTML + patch）、小程序重画（算树 / 比较 / 发给界面）多久、发了多少条
// node scripts/mini-test/pick1219.js
const { open } = require('./lib');
(async () => {
  const t = await open('pick1219');
  await t.tapSel('.btn', '进入花园'); await t.wait(2500); await t.closeModals();
  console.log('准备', await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const { PLANTS } = require('web/data.js'); const od = S.derive;
    // 开发者工具不是测试模式，领不了体验包：临时把所有卡当成已激活，量真实卡多时的速度（只在这次测试的内存里，不存）
    const fake = () => { const d = od(); if (!d.__all) { d.__all = 1; for (const k of Object.keys(PLANTS)) { d.unlockedPlants.add(k); d.activated.add(k); } } return d; };
    try { S.derive = fake; } catch (e) {}
    if (S.derive !== fake) Object.defineProperty(S, 'derive', { value: fake, configurable: true, writable: true });
    const B = require('web/battle.js'); return 'pool ' + B.deckPool(S.derive()).length + ' ' + (S.derive === fake) + ' ' + (B.openBattle(), 1)`));
  await t.wait(1800);
  const fl = () => t.call(() => JSON.stringify((getApp().perf.flushes || []).slice(-3)));
  const nodes = `(() => { let n = 0; const walk = (e) => { n++; for (const c of e.children || []) walk(c); }; walk(document.body); return n; })()`;
  console.log('出战页节点', await t.get(nodes));
  await t.call(() => { getApp().perf.flushes.length = 0; }); await t.wait(3000);
  console.log('出战页静止 3 秒重画次数', await t.call(() => getApp().perf.flushes.length), await fl());
  console.log('动画元素', await t.get(`(() => { const out = {}; for (const e of document.querySelectorAll('*')) { const c = (typeof e.className === 'string' ? e.className : '').split(' ')[0]; if (c) out[c] = (out[c] || 0) + 1; } return Object.keys(out).length; })()`));
  await t.call(() => { getApp().perf.flushes.length = 0; });
  const op = await t.get(`(() => { const t0 = Date.now(); document.querySelector('[data-a="pick"]').click(); return { js: Date.now() - t0, cards: document.querySelectorAll('.bt-pick [data-in], .bt-pick [data-out]').length }; })()`);
  await t.wait(1500);
  console.log('打开选卡', op, '节点', await t.get(nodes), '重画', await fl());
  await t.shot('p_open', 200);
  console.log('铺了', await t.get(`document.querySelectorAll('.bt-pick .bt-deck > *').length`), '节点', await t.get(nodes));
  await t.call(() => { getApp().perf.flushes.length = 0; }); await t.wait(3000);
  console.log('选卡静止 3 秒重画次数', await t.call(() => getApp().perf.flushes.length));
  console.log('每张卡的节点', await t.get(`(() => { const e = document.querySelector('.bt-pick [data-in]'); let n = 0; const walk = (x) => { n++; for (const c of x.children || []) walk(c); }; walk(e); return { n, imgs: e.querySelectorAll('img').length, html: e.outerHTML.length }; })()`));
  const taps = [];
  for (let i = 0; i < 6; i++) {
    await t.call(() => { getApp().perf.flushes.length = 0; });
    const sel = i % 2 ? '.bt-pick [data-out]' : '.bt-pick [data-in]';
    const r = await t.get(`(() => { const b = document.querySelectorAll('${sel}'); const el = b[${i % 2 ? 0 : 3} % b.length]; if (!el) return 'none'; const t0 = Date.now(); el.click(); return Date.now() - t0; })()`);
    await t.wait(900);
    taps.push({ js: r, flush: JSON.parse(await fl()) });
  }
  console.log('点卡（js 毫秒；重画 [算树, 比较, 发给界面到画完, 条数]）');
  for (const x of taps) console.log(' ', JSON.stringify(x));
  await t.call(() => { getApp().perf.flushes.length = 0; });
  const ef = await t.get(`(() => { const b = document.querySelectorAll('.bt-pick [data-elf]'); const t0 = Date.now(); b[2]?.click(); return Date.now() - t0; })()`);
  await t.wait(900);
  console.log('换元素', ef, await fl());
  await t.call(() => { getApp().perf.flushes.length = 0; });
  const cl = await t.get(`(() => { const t0 = Date.now(); document.querySelector('.bt-pick [data-p="ok"]').click(); return Date.now() - t0; })()`);
  await t.wait(1200);
  console.log('关选卡', cl, await fl());
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
