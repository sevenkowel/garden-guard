// 档案大厅和各页（2026-12-26）：在开发者工具里看真实排版。node scripts/mini-test/me.js（约 40 秒，开发者工具已经开着就加 REUSE=1），只看不写数据
const { open } = require('./lib');
(async () => {
  const t = await open('me'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-grid')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals();
  const go = async (attr, v) => { await t.run(`{ const b = document.createElement('button'); b.setAttribute('${attr}', '${v}'); $('#view').appendChild(b); b.click(); }`); await t.wait(1500); await t.closeModals(); };
  await go('data-go', 'me'); await t.shot('1_档案', 1200);
  for (const [i, k] of [[2, 'week'], [3, 'grow'], [4, 'talk'], [5, 'ledger']]) { await go('data-mesec', k); await t.shot(`${i}_${k}`, 700); }
  await go('data-go', 'badges'); await t.shot('6_成就', 700); await go('data-go', 'me');
  await t.run(`$('.me-face').click()`); await t.shot('7_换样子', 1200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
