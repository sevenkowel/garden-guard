// 12-19：宝箱四周光芒淡一点 + 一道直冲天上的光柱
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('loot1219');
  await t.get(`(() => { window.__map = 'orchard'; return 1; })()`);
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.get(`(() => { const b = window.__battle; b.pick(0); b.slot(0); b.hold(true); window.__battleTest.loot(0.5, 0.55); b.hold(false); b.run(1200); b.hold(true); b.draw(); return 1; })()`);
  await t.shot('loot', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
