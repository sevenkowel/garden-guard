// 12-17：专注星回旋镖飞回来也能打到（以前原路直线回来，僵尸走开了就打不着）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('boom1217');
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); return b.plantKey('double_pea', 0); })()`);
  await t.get(`(() => { const T = window.__battleTest; T.put(0, 'focus_star'); T.put(1, 'focus_star'); T.put(2, 'focus_star'); return 1; })()`);
  for (let r = 0; r < 12; r++) {
    await t.get(`(() => { const T = window.__battleTest; const b = window.__battle; T.heal(); for (let i = 0; i < 2; i++) T.spawn('normal'); b.hold(false); for (let i = 0; i < 120; i++) { if (i % 10 === 0) { const o = [...document.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); b.hold(false); } b.run(33); } return 1; })()`);
  }
  await t.get(`(() => { const b = window.__battle; b.hold(false); for (let i = 0; i < 22; i++) b.run(33); b.hold(true); return 1; })()`);
  await t.shot('a', 500);
  console.log('命中', await t.get('window.__battleTest.fa()'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
