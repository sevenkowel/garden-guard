// 阳光银行和实验室（2026-12-26）：在开发者工具里看真实排版。先开 8788，再 REUSE=1 node scripts/mini-test/bank.js（约 40 秒）
const { open } = require('./lib');
(async () => {
  const t = await open('bank'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals();
  const go = async (attr, v) => { await t.run(`{ const b = document.createElement('button'); b.setAttribute('${attr}', '${v}'); $('#view').appendChild(b); b.click(); }`); await t.wait(1800); };
  await go('data-go', 'shop'); await t.closeModals(); await t.shot('1_商店', 900);
  await go('data-bank', '1'); await t.shot('2_银行', 1500);
  await t.run(`$('.bk-pig').click()`); await t.wait(700); await t.run(`[...document.querySelectorAll('[data-ok]')].pop().click()`); await t.wait(150); await t.shot('3_存进去', 0);
  await t.wait(1500); await t.run(`$('[data-pot="0"]').click()`); await t.wait(700); await t.run(`[...document.querySelectorAll('[data-ok]')].pop().click()`); await t.shot('3b_种下去', 1800);
  await t.run(`$('[data-pot="2"]').click()`); await t.shot('4_种多久', 900); await t.run(`[...document.querySelectorAll('.m-x')].pop()?.click()`); await t.wait(500);
  await t.run(`$('[data-money]').click()`); await t.shot('5_换零花钱', 1200);
  await t.run(`[...document.querySelectorAll('.cp-back')].pop().click()`); await t.wait(500); await t.run(`[...document.querySelectorAll('.cp-back')].pop().click()`); await t.wait(500);
  await go('data-go', 'plants:lab'); await t.closeModals(); await t.shot('6_实验室', 1200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
