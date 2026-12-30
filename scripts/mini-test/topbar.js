// 顶栏木板、收藏屋铺满（2026-12-25）：在开发者工具里看真实排版。node scripts/mini-test/topbar.js（约 30 秒），只看不写数据
const { open } = require('./lib');
(async () => {
  const t = await open('topbar'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-grid')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.shot('1_花园', 900);
  const go = async (attr, v) => { await t.run(`{ const b = document.createElement('button'); b.setAttribute('${attr}', '${v}'); $('#view').appendChild(b); b.click(); }`); await t.wait(1500); await t.closeModals(); };
  await go('data-go', 'plants'); await t.shot('2_收藏屋', 900);
  console.log('锁住滑动', await (await t.mp.currentPage()).data('lock'));
  await go('data-go', 'shop'); await t.shot('3_商店', 900);
  await go('data-shopsec', 'money'); await t.shot('4_零花钱', 900); await go('data-shopsec', 'pig'); await t.shot('5_存钱罐', 900);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
