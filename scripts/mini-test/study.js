// 课堂大厅（2026-12-25）：在开发者工具里看真实排版。node scripts/mini-test/study.js（约 30 秒），只看不写数据；开发者工具已经开着就加 REUSE=1
const { open } = require('./lib');
(async () => {
  const t = await open('study'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-grid')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals();
  const go = async (attr, v) => { await t.run(`{ const b = document.createElement('button'); b.setAttribute('${attr}', '${v}'); $('#view').appendChild(b); b.click(); }`); await t.wait(2500); await t.closeModals(); };
  await go('data-go', 'study'); await t.shot('1_大厅', 900);
  for (const [i, k] of ['math', 'eng', 'chn'].entries()) { await go('data-studysec', k); await t.shot(`${i + 2}_${k}`, 900); }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
