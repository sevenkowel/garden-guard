// 12-20：袜子入口圆形、苹果弹不再闪红影（连拍几张）
const { open } = require('./lib');
(async () => {
  const t = await open('xmas1220b');
  console.log('进花园', await t.run(`btn('进入花园').click()`)); await t.wait(4000);
  for (let i = 0; i < 3; i++) { if (await t.tapSel('.btn', '知道啦')) await t.wait(600); } await t.closeModals(); await t.wait(1000);
  await t.shot('home', 300);
  await t.get(`(() => { document.querySelector('[data-act="xmas"]').click(); return 1; })()`);
  await t.wait(2000);
  await t.get(`(() => { const s = document.querySelector('.xd-st'); s.scrollIntoView && s.scrollIntoView({ block: 'center' }); return 1; })()`);
  // 等到苹果弹那一段（每 8 秒一轮，第 0.5～3 秒）
  const p0 = await t.get(`(() => { const a = document.querySelector('[data-xd="ap"]'); return a.style.left; })()`);
  console.log('苹果位置', p0);
  for (let i = 0; i < 12; i++) { await t.shot('f' + i, 0); const l = await t.get(`document.querySelector('[data-xd="ap"]').style.left + ' ' + document.querySelector('[data-xd="ap"]').style.opacity`); console.log(i, l); }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
