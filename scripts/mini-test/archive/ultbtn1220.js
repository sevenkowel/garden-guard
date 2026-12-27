// 12-20 晚：右边觉醒头像（能量圈、攒满「点我」、点头像放大招）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('ultbtn1220');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('选卡', await t.run(`window.__battle.pick(0); window.__battle.slot(0)`)); await t.wait(1200);
  await t.run(`const b = document.querySelector('[data-a="introok"]'); b && b.click()`); await t.wait(800);
  console.log('摆植物', await t.run(`const W = window.__battle, T = window.__battleTest; T.wipe(); W.clearPlants(); W.openAll(); T.put(2, 'ice_pea'); T.put(4, 'dragon_fire'); T.put(6, 'toxic_pea'); T.awake(2); T.awake(4); T.awake(6)`));
  await t.wait(2000);
  console.log('刷怪', await t.run(`const W = window.__battle, T = window.__battleTest; for (let i = 0; i < 6; i++) T.spawn('normal'); T.tough(5); W.hold(false); W.run(2500); W.hold(true); T.ultFill(4); W.hold(false)`));
  await t.wait(600);
  for (let i = 0; i < 3; i++) { console.log('关提示', await t.run(`const b = btn('知道了'); b && b.click()`)); await t.wait(500); }
  await t.run(`const W = window.__battle, T = window.__battleTest; T.ultFill(4)`);
  await t.shot('btns', 1200);
  console.log('头像', await t.get(`window.__battleTest.ultBtns()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
