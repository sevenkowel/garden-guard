// 小节课（12-26）：在开发者工具里看真实排版，不学完、不写数据。REUSE=1 node scripts/mini-test/lesson.js [课:第几步…]（约 50 秒，先开 8788）
const { open } = require('./lib');
(async () => {
  const t = await open('lesson'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`require('web/app.js').go('study')`); await t.wait(2000); await t.shot('0_大厅', 900);
  const list = process.argv.slice(2).length ? process.argv.slice(2) : ['field:2', 'field:3', 'field:5', 'angle:4', 'window:1', 'window:4', 'window:6', 'river:2', 'river:5', 'melon:2'];
  for (const x of list) {
    const [k, n] = x.split(':'); await t.run(`require('web/study.js').openLessonPage('${k}', null, ${n - 1}).then((q) => { getApp().__q = q; })`); await t.shot(`${k}_${n}`, 1500);
    const size = () => t.get(`(() => { const c = $('.cl-cv'); if (!c) return '没有画布'; const r = c.getBoundingClientRect(); const b = $('.cl-st').getBoundingClientRect(); return [r.top, r.height, b.top, b.height, window.innerHeight].map(Math.round).join(','); })()`);
    const a = await size(); await t.run(`getApp().__q.h.solve && getApp().__q.h.solve()`); await t.shot(`${k}_${n}_讲解`, 1600); console.log(x, '画布 顶,高 | 外框 顶,高 | 屏幕高：', a, '→ 讲解弹出后', await size());
    await t.run(`getApp().__q.m.close()`); await t.wait(500);
  }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
