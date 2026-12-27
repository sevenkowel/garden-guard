// 卡册滑到底自动加载（12-12）：一直往下滑，看卡片数量涨上去
// node scripts/mini-test/cards1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('cards1212');
  await t.wait(2500);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); await t.closeModals(); }
  await t.run(`document.querySelector('[data-bm="cards"]').click()`); await t.wait(2500);
  const n = `document.querySelectorAll('#view .card-grid > *').length`;
  const out = [await t.get(n)];
  for (let i = 0; i < 8; i++) {
    await t.mp.pageScrollTo(200 + i * 10); await t.wait(600);
    await t.mp.pageScrollTo(99999); await t.wait(1500);
    out.push(`${await t.get(n)}@${await t.get('window.scrollY')}`);
  }
  console.log('卡片数', out.join(' → '), await t.get(`(document.querySelector('.more-auto') || {}).textContent || '没有提示了'`));
  await t.shot('01_底部', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
