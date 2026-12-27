// 12-17：坚果刚种下的出兵路线（流动的小箭头，约 2.8 秒消失）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('route1217');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  await t.run(pickOff);
  for (const k of (process.argv[2] || 'golden_nut,tall_nut').split(',')) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('${k}', 9); return 1; })()`);
    const t0 = Date.now();
    for (const ms of [250, 700, 1300, 2000, 2600, 3200]) { const w = ms - (Date.now() - t0); if (w > 0) await t.wait(w); await t.shot(`${k}_${ms}`, 0); }
  }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
