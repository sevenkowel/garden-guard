// 12-13 woodFrame 木框内容统一留白（结算面板按钮顶木边）、奶油按钮图、装备信息板九宫格
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh（样式里的图指向本机测试服务器），验完再正常同步
// node scripts/mini-test/frame1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('frame1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`require('web/app.js').confirmBox({ title: '现在退出吗？', body: '退出也算打过这一局。', ok: '退出', cancel: '接着打' })`); await wait(1500);
  console.log('确认框按钮', await get(`[...${G}.document.querySelectorAll('.modal .btn')].map((b) => getComputedStyle(b).height + ' ' + getComputedStyle(b).backgroundImage.slice(0, 70)).join(' | ')`).catch(() => '?'));
  await shot('0-confirm', 300); await closeModals();
  await run(`(() => { const g = ${G}; g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: ['pea', 'nut', 'sunflower'], st: S.battleStatus(S.derive()) }); })()`);
  await wait(3500);
  await run(`(() => { const b = ${G}.window.__battle; b.plantKey('pea', 0); ${G}.document.querySelector('#bt-overlay').hidden = true; })()`); await wait(1500);
  await run(`${G}.document.querySelector('#bt-quit').click()`); await wait(1200);
  await run(`const b = ${G}.document.querySelector('.modal [data-a="yes"]'); b && b.click()`); await wait(3500);
  await shot('1-result', 300);
  await run(`(() => { const o = ${G}.document.querySelector('[data-a="ok"], [data-a="open"]'); o && o.click(); })()`); await wait(2500);
  await closeModals();
  await run(`require('web/learn/dgequip.js').openEquip()`).catch(() => {}); await wait(2500);
  await shot('2-equip', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
