// 美术 6 项（2026-12-12 夜）：对战木框血条、卡牌详情底部页签、弹框缎带标题、新 7 株植物和 3 张觉醒
// node scripts/mini-test/art1212b.js
const { open, advance } = require('./lib');
(async () => {
  const t = await open('art1212b');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await get(`(() => { require('web/app.js').openCard('fortress'); return 1; })()`);
  await shot('0-card', 1800);
  await closeModals();
  await get(`(() => { require('web/app.js').modal('<h3>你是男孩还是女孩？</h3><p>测试内容</p>', { close: true }); return 1; })()`);
  await shot('1-ribbon', 1200);
  await closeModals();
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    B.runBattle({ deck: ['rocket', 'wish_star', ...pool.filter((k) => k !== 'rocket' && k !== 'wish_star').slice(0, 3)], st: S.battleStatus(S.derive()) }); return 1; })()`));
  await wait(3000);
  console.log('快进', await advance(t, 'st.wave >= 2 && st.foes.length >= 3', 8));
  await shot('2-battle', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
