// 12-20 夜：觉醒换觉醒造型 + 光柱落下；菠萝蜜坦克滚石抠圆滚动
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('awake1220');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('选卡', await t.run(`window.__battle.pick(0); window.__battle.slot(0)`)); await t.wait(1200);
  await t.run(`const b = document.querySelector('[data-a="introok"]'); b && b.click()`); await t.wait(800);
  for (let i = 0; i < 3; i++) { await t.run(`const b = btn('知道了'); b && b.click()`); await t.wait(400); }
  console.log('摆植物', await t.run(`const W = window.__battle, T = window.__battleTest; T.wipe(); W.clearPlants(); W.openAll(); T.put(2, 'ice_pea'); T.put(4, 'tank_pea'); T.put(6, 'dragon_fire'); T.awake(2); T.awake(6)`));
  await t.shot('pillar', 250);
  await t.wait(2000);
  console.log('刷怪', await t.run(`const T = window.__battleTest; T.pin(4, 'normal', 3, 6); T.tough(40)`));
  await t.wait(2500);
  for (let i = 0; i < 3; i++) { await t.run(`const b = btn('知道了'); b && b.click()`); await t.wait(300); }
  await t.shot('roll', 300);
  console.log('招式', await t.get(`window.__battleTest.mvs()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
