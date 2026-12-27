// 12-17：光环花各自的本事 + 激光专属特技（小程序里跑一会，看有没有报错、本事放没放出来）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('flower1217');
  console.log('开局', await startBattle(t)); await t.wait(4000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll(".bt-opt")]; if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); const T = window.__battleTest; T.put(0, 'midas'); T.put(1, 'galaxy_pea'); T.put(2, 'fire_pea'); T.put(3, 'crown'); T.put(4, 'double_pea'); T.trait('galaxy_pea', 'fork', 2); T.trait('galaxy_pea', 'lburn', 1); return 1; })()`);
  await t.run(pickOff);
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 5; i++) await t.run(`window.__battleTest.spawn('normal')`);
    for (let i = 0; i < 3; i++) { await t.wait(900); await t.run(pickOff); await t.run('window.__battle.hold(true)'); await t.shot(`fl_${r}_${i}`, 60); await t.run('window.__battle.hold(false)'); }
  }
  console.log('本事', await t.get('JSON.stringify(window.__battleTest.fa())'));
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
