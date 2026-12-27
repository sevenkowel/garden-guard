// 12-16：菠萝定时炸弹：落地先亮 1 秒预警圈
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('pine1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('pineapple_bomb', 9); return 1; })()`);
  await t.run(pickOff);
  for (let i = 0; i < 4; i++) await t.run(`window.__battleTest.spawn('normal')`);
  await t.run(`window.__battleTest.tough(40); window.__battleTest.park(9)`);
  let shot = false; const log = [];
  for (let i = 0; i < 120; i++) {
    const f = JSON.parse(await t.get(`JSON.stringify({ ...window.__battleTest.fxn(), pl: window.__battleTest.plants().map((q) => q.k + ':' + q.d).join(',') })`));
    if (i % 15 === 0) log.push(`${i}:${f.warn}/${f.pl}`);
    if (f.warn && !shot) { shot = true; await t.wait(300); await t.run('window.__battle.hold(true)'); await t.shot('warn', 60); await t.run('window.__battle.hold(false)'); await t.wait(900); await t.run('window.__battle.hold(true)'); await t.shot('boom', 60); await t.run('window.__battle.hold(false)'); }
    await t.run(pickOff); await t.wait(80);
  }
  console.log(log.join(' | '));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
