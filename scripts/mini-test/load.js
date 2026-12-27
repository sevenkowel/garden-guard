// 公用加载页（2026-12-25）：在开发者工具里看真实排版。node scripts/mini-test/load.js（约 30 秒），只看不写数据；开发者工具已经开着就加 REUSE=1
const { open } = require('./lib');
(async () => {
  const t = await open('load'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals();
  const show = async (n, code) => { await t.run(`const L = require('web/loading.js'); document.querySelectorAll('.ld').forEach((x) => x.remove()); ${code}`); await t.shot(n, 1200); };
  await show('1_对战', `L.startLoad('battle')`); await show('2_地下城', `L.startLoad('dg', { title: '冰窟' })`); await show('3_弹框', `L.startLoad('page', { mini: true, title: '翻开卡片' })`);
  await show('4_页面里', `document.querySelector('#view').innerHTML = L.loadBlock('study')`);
  await t.call(() => getCurrentPages()[0].setData({ r: null })); await t.shot('5_启动画面', 900); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); // 第一屏还没画出来时的样子
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
