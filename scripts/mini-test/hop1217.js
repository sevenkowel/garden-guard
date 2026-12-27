// 12-17：闪电兔连跳每只只弹回一点；家挨打冒烟着火
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('hop1217');
  console.log('开局', await startBattle(t)); await t.wait(2500);
  await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.openAll(); b.clearPlants(); T.put(2, 'thunder_bunny'); for (let j = 0; j < 4; j++) T.spawn('bucket'); T.tough(30); return 1; })()`);
  const r = await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; const out = []; for (let i = 0; i < 300 && out.length < 6; i++) { const o = document.querySelectorAll('.bt-opt'); if (o.length) { o[0].click(); b.slot(0); } b.hold(false); const before = T.foes().map((f) => f.d); const kb0 = T.fa().kb || 0; b.run(33); if ((T.fa().kb || 0) > kb0) { const after = T.foes().map((f) => f.d); out.push(before.map((d, k) => d - (after[k] ?? d)).filter((x) => x > 2).map(Math.round)); } } T.hearts(1); b.run(800); b.hold(true); return out; })()`);
  console.log('每次弹回（像素）', JSON.stringify(r));
  await t.shot('hop', 400);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
