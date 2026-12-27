// 对战结算宝箱（2026-12-12）：打完一局 → 截结算 → 点「打开宝箱」→ 截开箱（光晕不被切、奖励格不贴边）
// 会照常结算（测试服务器 8788 的数据）。node scripts/mini-test/result.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('result');
  console.log('开局', await startBattle(t)); await t.wait(4000);
  console.log('快进到打完', await advance(t, 'false', 40));
  await t.wait(2500);
  // 先出的是「本局 MVP」卡：点「继续」到结算
  console.log('继续', await t.run(`const b = $('#bt-overlay [data-a="next"]'); b && b.click()`));
  await t.shot('01_结算', 2500);
  console.log('开箱', await t.run(`const b = $('#bt-overlay [data-a="open"]'); b && b.click()`));
  await t.shot('02_开箱', 2500);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
