// 12-17：怪物被打回去时滑回去（往后仰、残影、脚下蹭土），不再一下闪回去
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('kb1217');
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); return b.plantKey('double_pea', 0); })()`);
  await t.get(`(() => { const T = window.__battleTest; T.put(0, 'spring'); T.put(1, 'spring'); T.put(2, 'thunder_bunny'); return 1; })()`);
  for (let r = 0; r < 3; r++) {
    let got = false;
    for (let c = 0; c < 20 && !got; c++) {
      got = await t.get(`(() => { const T = window.__battleTest; const b = window.__battle; b.hold(false); for (let i = 0; i < 60; i++) { if (i % 20 === 0) { T.heal(); if (!b.state.zombies) for (let k = 0; k < 3; k++) T.spawn('normal'); const o = [...document.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); b.hold(false); } const m = T.fa().kb || 0; b.run(16); if ((T.fa().kb || 0) > m) { b.run(110); b.hold(true); return true; } } return false; })()`);
    }
    await t.shot(`kb_${r}`, 700);
  }
  console.log('打回次数', await t.get('window.__battleTest.fa()'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
