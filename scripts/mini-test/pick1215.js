// 12-15：选卡不到 3 张时居中
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('pick1215');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  for (let i = 0; i < 4; i++) {
    const n = await t.get(`(document.querySelector('.bt-opts') || {}).className || ''`);
    console.log(i, n);
    await t.shot(`0${i}_${n.replace(/\W+/g, '_')}`, 0);
    await t.run(`const r = document.querySelector('[data-a="refresh"]'); if (r && !r.disabled) r.click(); else window.__battle.levelUp()`); await t.wait(1500);
  }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
