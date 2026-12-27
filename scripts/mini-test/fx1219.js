// 12-19：雪原新坑位、凤凰果火羽、蹦床草抓上蹦床、微笑花逗笑、礼貌豆粗闪电
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('fx1219');
  await t.get(`(() => { window.__map = 'snow'; return 1; })()`);
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.get(`(() => { const b = window.__battle, T = window.__battleTest; b.pick(0); b.slot(0); b.hold(true); b.clearPlants(); b.openAll(); ['corn','phoenix','star_nut','smile_flower','galaxy_pea','polite_pea','sunflower','nut'].forEach((k, i) => T.put(i, k)); b.draw(); return 1; })()`);
  await t.shot('slots', 600);
  await t.get(`(() => { document.querySelectorAll('button').forEach((x) => { if (/知道了/.test(x.textContent)) x.click(); }); return 1; })()`); await t.wait(400);
  await t.get(`(() => { const T = window.__battleTest; for (let i = 0; i < 6; i++) T.spawn('normal'); window.__battle.spread(); window.__f = {}; return 1; })()`);
  for (let k = 0; k < 12; k++) {
    await t.get(`(() => { document.querySelectorAll('button').forEach((x) => { if (/知道了/.test(x.textContent)) x.click(); }); return 1; })()`); await t.wait(300);
    await t.get(`(() => { const b = window.__battle, T = window.__battleTest, f = window.__f; b.hold(false); for (let i = 0; i < 20; i++) { b.run(33); const n = T.fxn(); if (n.feathers) f.fe = 1; if (n.vault) f.va = 1; if (n.arcs) f.ar = 1; } b.hold(true); return 1; })()`);
  }
  console.log('跑', await t.get(`(() => { window.__battle.draw(); return window.__f; })()`));
  await t.shot('fight', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
