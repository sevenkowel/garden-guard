// 12-19 晚：龙持续喷、雷电系各打各的、辅助花摆弄僵尸、樱花斩
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('fx1219b');
  await t.get(`(() => { window.__map = 'snow'; return 1; })()`);
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.get(`(() => { const b = window.__battle, T = window.__battleTest; b.pick(0); b.slot(0); b.hold(true); b.clearPlants(); b.openAll(); ['dragon_fire','ice_dragon','scholar_pea','timer_pea','genius_star','bubble_flower','windmill_flower','big_sun','blaze_pea','sakura_samurai'].forEach((k, i) => T.put(i, k)); b.draw(); return 1; })()`);
  await t.shot('slots', 600);
  await t.get(`(() => { document.querySelectorAll('button').forEach((x) => { if (/知道了/.test(x.textContent)) x.click(); }); return 1; })()`); await t.wait(400);
  await t.get(`(() => { const T = window.__battleTest; for (let i = 0; i < 10; i++) T.pin(i, 'normal', 1); window.__f = {}; return 1; })()`);
  for (let k = 0; k < 20; k++) {
    await t.get(`(() => { document.querySelectorAll('button').forEach((x) => { if (/知道了/.test(x.textContent)) x.click(); }); return 1; })()`); await t.wait(300);
    await t.get(`(() => { const b = window.__battle, T = window.__battleTest, f = window.__f; b.hold(false); for (let i = 0; i < 20; i++) { b.run(33); const n = T.fxn(); if (n.jets) f.jet = 1; const th = n.thunder.split(','); if (+th[0]) f.sky = 1; if (+th[1]) f.al = 1; if (+th[3]) f.tes = 1; if (n.ride) f.ride = n.ride; if (n.lens) f.lens = 1; } b.hold(true); return 1; })()`);
  }
  console.log('跑', await t.get(`(() => { window.__battle.draw(); return window.__f; })()`));
  await t.shot('fight', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
