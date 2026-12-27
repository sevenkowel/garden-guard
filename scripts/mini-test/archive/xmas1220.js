// 12-20：圣诞活动弹框在小程序里的排版（演示区样式改行内、脚本动画）
const { open } = require('./lib');
(async () => {
  const t = await open('xmas1220');
  console.log('进花园', await t.run(`btn('进入花园').click()`)); await t.wait(4000);
  for (let i = 0; i < 3; i++) { if (await t.tapSel('.btn', '知道啦')) await t.wait(600); } await t.closeModals(); await t.wait(1000);
  console.log('点活动', await t.get(`(() => { const b = document.querySelector('[data-act="xmas"]'); if (!b) return 'no-btn'; b.click(); return 1; })()`));
  await t.wait(2500);
  await t.shot('top', 300);
  console.log('演示区', await t.get(`(() => { const s = document.querySelector('.xd-st'); if (!s) return 'none'; s.scrollIntoView && s.scrollIntoView({ block: 'center' }); return [...s.querySelectorAll('[data-xd]')].slice(0, 4).map((e) => e.dataset.xd + ':' + (e.style.opacity || '') + ':' + (e.style.transform || '')).join(' | '); })()`));
  await t.shot('demo-a', 600);
  await t.wait(4200);
  await t.shot('demo-b', 0);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
