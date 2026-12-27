// 12-17：宝箱夸张光芒；晕圈、汗滴小表情
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('emo1217');
  console.log('开局', await startBattle(t)); await t.wait(2500);
  await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.openAll(); T.put(1, 'nut'); T.put(2, 'sunflower'); for (let j = 0; j < 3; j++) T.spawn('bucket'); return 1; })()`);
  await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; for (let i = 0; i < 20; i++) { const o = document.querySelectorAll('.bt-opt'); if (o.length) o[0].click(); b.slot(0); b.hold(false); b.run(200); } b.status(0, 'stun'); b.status(1, 'stun'); T.hearts(1); T.loot(0.5, 0.45); b.run(700); b.hold(true); return T.loot(); })()`);
  await t.shot('emo', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
