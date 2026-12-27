// 界面美化 24 张接入（2026-12-13）：顶栏 / 底栏 / 分段槽 / 页面底图 / 设置开关 / 二级页羊皮纸 / 商店卡框 / 答题木牌
// node scripts/mini-test/ui24.js
const { open } = require('./lib');
(async () => {
  const t = await open('ui24');
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); await t.closeModals(); }
  const tab = async (k, n) => { await t.closeModals(); await t.run(`document.querySelector('#tabbar [data-tab="${k}"]').click()`); await t.shot(n, 3000); };
  await tab('shop', '01_商店');
  await tab('tasks', '02_任务');
  await tab('study', '03_课堂');
  await t.run(`document.querySelector('#topbar .icon-btn').click()`); await t.shot('04_设置', 2000);
  await t.closeModals();
  await tab('home', '05_花园');
  await t.run(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('清单')); b && b.click()`); await t.shot('06_今日清单', 2500);
  await t.closeModals();
  await t.run(`document.querySelector('[data-bm="cards"]').click()`); await t.shot('07_收藏', 3000);
  await t.closeModals();
  await tab('study', '08_课堂b');
  await t.run(`document.querySelector('[data-review]').click()`); await t.wait(2000);
  await t.shot('09_答题', 1500);
  const o = await t.get(`[...document.querySelectorAll('.ms-opts button')].map((b) => b.dataset.opt)`);
  console.log('选项', o);
  if (o && o.length) { await t.run(`document.querySelectorAll('.ms-opts button')[1].click()`); await t.wait(800); await t.run(`const b = document.querySelectorAll('.ms-opts button:not([disabled])')[2] || document.querySelectorAll('.ms-opts button:not([disabled])')[0]; b && b.click()`); await t.shot('10_答题结果', 1500); }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
