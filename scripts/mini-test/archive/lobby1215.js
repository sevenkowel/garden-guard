// 12-16：出战页简化（局数圆盘、加成标签三段图、羁绊进标题行、底部答题 / 兄弟小圆钮、左上角口算炮皮肤）+ 弹框 ✕ 留边距
const { open } = require('./lib');
(async () => {
  const t = await open('lobby1215');
  await t.run(`btn('进入花园').click()`); await t.wait(4000); await t.closeModals();
  await t.run(`require('web/battle.js').openBattle()`); await t.wait(3500);
  console.log('局数', await t.get(`document.querySelector('.bt-left').className + ' ' + document.querySelector('.bt-left').textContent`));
  console.log('标签', await t.get(`[...document.querySelectorAll('.bt-tags > span')].map((x) => x.textContent).join(' | ')`));
  console.log('底栏', await t.get(`[...document.querySelectorAll('.bt-foot button')].map((x) => x.dataset.a + ':' + x.textContent.trim()).join(' | ')`));
  await t.shot('01_出战页', 300);
  await t.run(`document.querySelector('[data-a="mode"]').click()`); await t.wait(1500);
  await t.shot('02_兄弟一起打', 300);
  await t.run(`document.querySelector('[data-a="mode"]').click()`); await t.wait(800);
  await t.run(`document.querySelector('[data-a="bonds"]').click()`); await t.wait(1500);
  await t.shot('03_羁绊弹框', 300);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
