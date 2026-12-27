// 对战：开一局 → 种第一株 → 快进到第 5 波 Boss → 截图，最后打印画布自检记录
// node scripts/mini-test/battle.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('battle');
  console.log('开局', await startBattle(t)); await t.wait(4000);
  await t.shot('01_开局选卡');
  console.log('快进到 Boss', await advance(t, 'st.foes.some((f) => f.boss)'));
  await t.shot('02_Boss来了', 500);
  await t.shot('03_Boss之后', 2500);
  console.log('状态', await t.get(`(() => { const st = window.__battle.state; return { wave: st.wave, hearts: st.hearts, paused: st.paused, plants: st.plants, modal: !!$('.modal-bg'), panel: !!$('#bt-overlay .panel') }; })()`));
  console.log('画布自检记录', await t.call(() => JSON.stringify(getApp().perf.cvFix || [])));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
