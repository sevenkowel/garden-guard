// 12-15：口算炮蓄力、粗激光、落地大爆炸在小程序画布里能画（不报错），截几张图看
// node scripts/mini-test/cannon1215.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('cannon1215');
  await t.run(`require('web/store.js').profile().cannon = 'laser'`);
  console.log('开局', await startBattle(t)); await t.wait(6000);
  console.log('快进', await advance(t, 'st.wave >= 1 && st.foes.length >= 2'));
  await t.run('window.__battle.spread(); window.__battle.fire("cannon")');
  await t.wait(1000); await t.shot('01_蓄力', 0);
  await t.wait(500); await t.shot('02_激光', 0);
  await t.wait(2500); await t.shot('03_之后', 0);
  console.log('帧', await t.get('window.__battle.frames()'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
