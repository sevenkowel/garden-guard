// 12-15：光环花圈改小改细；辅助花和罩着的植物之间一直有流动的连线（按光环种类分颜色）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('link1215');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('种花', await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); ['pea', 'heart', 'star', 'gold', 'corn', 'aurora', 'pea', 'clockflower'].forEach((k, i) => b.plantKey(k, i)); return b.auras(); })()`));
  await t.run(`document.querySelectorAll('.bt-pick').forEach((x) => x.remove()); window.__battle.hold(false)`);
  await t.wait(6000);
  await t.shot('01_连线', 0);
  console.log('帧', await t.get('window.__battle.frames()'), '画一帧', await t.get('window.__battle.state.draw'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
