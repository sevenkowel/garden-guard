// 12-20 晚：开场地图说明改成居中弹框（每天第一次进对战弹，「今天不再弹」）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('intro1220');
  await t.run(`const g = require('dom/globals.js'); Object.keys(g.localStorage).filter((k) => k.startsWith('gg-bt-intro')).forEach((k) => g.localStorage.removeItem(k))`);
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('选卡', await t.run(`window.__battle.pick(0); window.__battle.slot(0)`)); await t.wait(1500);
  console.log('弹框', await t.get(`(() => { const o = document.querySelector('#bt-overlay'); return [o.hidden, o.textContent.replace(/\\s+/g, ' ').slice(0, 80)]; })()`));
  await t.shot('intro', 1500);
  console.log('点确定', await t.run(`document.querySelector('[data-a="introok"]').click()`)); await t.wait(2500);
  console.log('之后', await t.get(`[document.querySelector('#bt-overlay').hidden, document.querySelector('#bt-wave').textContent]`));
  await t.shot('after', 500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
