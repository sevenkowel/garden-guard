// 植物详情页五页（2026-12-26 重排）：在开发者工具里看真实排版。REUSE=1 node scripts/mini-test/card.js（约 40 秒），只看不写数据
const { open } = require('./lib');
(async () => {
  const t = await open('card'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(6000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals();
  const k = await t.get(`(() => { const S = require('web/store.js'); const d = S.derive(); const D = require('web/data.js'); return '${process.env.PLANT || ''}' || ['ice_dragon', 'popcorn_dragon'].find((x) => d.unlockedPlants.has(x)) || Object.keys(D.PLANTS).filter((x) => d.unlockedPlants.has(x)).sort((a, b) => (S.awakenCheck(a, d).no ? 1 : 0) - (S.awakenCheck(b, d).no ? 1 : 0))[0]; })()`);
  console.log('看的是', k);
  await t.run(`require('web/app.js').openCard('${k}')`); await t.wait(3000); await t.shot('1_介绍', 900);
  // 真的点台词气泡：每次都要换一句
  { const say = () => t.get(`($('.pd-say .talk-bub') || {}).textContent || ''`); const seen = [await say()];
    for (let i = 0; i < 3; i++) { const hit = await (await t.mp.currentPage()).$('.talk-bub'); if (hit) await hit.tap(); await t.wait(500); seen.push(hit ? await say() : '没点到'); }
    console.log('点气泡', seen.every((x, i) => x && x !== '没点到' && (!i || x !== seen[i - 1])) ? '✓ 每次都换' : '✗', JSON.stringify(seen)); }
  for (const [i, key, name] of [[2, 'up', '升级'], [3, 'star', '升星'], [4, 'awaken', '觉醒'], [5, 'skin', '皮肤']]) {
    const has = await t.get(`!!$('[data-cptab="${key}"]')`); if (!has) { console.log('没有这一页', key, has); continue; }
    await t.run(`$('[data-cptab="${key}"]').click()`); await t.shot(`${i}_${name}`, 1200);
  }
  await t.run(`document.querySelectorAll('.sk-tile')[1].click()`); await t.shot('6_选中皮肤', 1500);
  await t.run(`$('[data-sksec="shop"]').click()`); await t.shot('7_商店里', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
