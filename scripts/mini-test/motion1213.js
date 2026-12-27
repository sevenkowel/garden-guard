// 12-13 动作加强：每日对战里僵尸挪重心走路、植物风吹、倒下变灰化烟（自动选卡、正常速度）
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh，验完再正常同步
// node scripts/mini-test/motion1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('motion1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`(() => { const g = ${G}; g.location.search = '?nosync'; g.window.__auto = { speed: 1 };
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: ['pea', 'nut', 'sunflower'], st: S.battleStatus(S.derive()) }); })()`);
  await wait(12000);
  for (let i = 0; i < 3; i++) await shot(`walk${i}`, 350);
  await wait(6000);
  await shot('later', 300);
  console.log('状态', await get(`JSON.stringify(${G}.window.__autoState ? ${G}.window.__autoState() : null)`));
  console.log('性能', await get(`JSON.stringify((getApp().perf || {}).cvFix || null)`));
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
