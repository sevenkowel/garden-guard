// 12-17：右下角按钮冷却阴影不出圆；特技卡说明两行放得下（共鸣、花瓣守护）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('rb1217');
  console.log('开局', await startBattle(t)); await t.wait(2500);
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.plantKey('midas', 0); return 1; })()`);
  await t.wait(800);
  // 选卡：只留共鸣、花瓣守护和一张强化
  console.log('选项', await t.get(`(() => { const b = window.__battle; for (let i = 0; i < 20; i++) { b.levelUp(); const txt = [...document.querySelectorAll('.bt-up-nm')].map((x) => x.textContent).join(','); if (/共鸣|花瓣守护/.test(txt)) return txt; const o = document.querySelectorAll('.bt-opt'); if (o.length) o[0].click(); b.slot(0); } return 'none'; })()`));
  await t.shot('rb_pick', 600);
  // 关掉选卡，放阳光冲击，看冷却
  await t.get(`(() => { const o = document.querySelectorAll('.bt-opt'); if (o.length) o[0].click(); window.__battle.slot(0); return 1; })()`);
  await t.wait(500);
  await t.get(`(() => { window.__battle.hold(false); return 1; })()`); await t.wait(400);
  console.log('放技能', await t.get(`(() => { document.querySelector('#bt-skill').click(); return 1; })()`));
  await t.wait(2500);
  console.log('阴影', await t.get(`document.querySelector('#bt-skill .bt-rb-cd').style.background`));
  await t.shot('rb_cd', 300);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
