// 12-13 对战开局提示字换木牌、地下城主角 8 格属性换细木框小牌
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh，验完再正常同步
// node scripts/mini-test/cue1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('cue1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1500);
  await run(`const b = [...${G}.document.querySelectorAll('#view button')].find((x) => x.textContent.trim().includes('地下城')); b && b.click()`); await wait(2500);
  await closeModals(); await run(`const b = ${G}.document.querySelector('[data-dgequip]'); b && b.click()`); await wait(3000);
  await run(`const e = ${G}.document.querySelector('.dg-info.v3'); e && e.scrollIntoView && e.scrollIntoView()`); await wait(800);
  await shot('0-equip', 800); await closeModals(); await wait(800);
  await run(`(() => { const g = ${G}; g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: ['pea', 'nut', 'sunflower'], st: S.battleStatus(S.derive()) }); })()`);
  await wait(3500);
  await run(`const o = ${G}.document.querySelector('#bt-overlay .bt-opt'); o && o.click()`); await wait(700);
  console.log('木牌', await get(`(() => { const c = ${G}.document.querySelector('#bt-cue'); return c ? c.className + ' | ' + c.textContent : 'none'; })()`));
  await shot('1-place', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
