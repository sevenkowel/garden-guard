// 12-12 晚：蘑菇按长相分 9 种招式（横扫、喷雾、抛投、炮击、法阵、声波、照亮、落雷、涂色、回旋），特效先用程序画
// node scripts/mini-test/mush.js
const { open, advance } = require('./lib');
const KEYS = [['broom', 150], ['giant_shroom', 200], ['pizza_shroom', 700], ['wizard', 300], ['kindbell', 300], ['lantern', 1000], ['thunder_shroom', 90], ['brush', 500], ['inventor_shroom', 380]];
(async () => {
  const t = await open('mush');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  console.log('卡牌', await get(`(() => { require('web/app.js').openCard('broom'); return [...require('dom/globals.js').document.querySelectorAll('.cd-row, .cd-ab, b, span')].map((e) => e.textContent).filter((x) => /横扫/.test(x)).slice(0, 2); })()`));
  await shot('0-card', 2500);
  await closeModals();
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    B.runBattle({ deck: pool.slice(0, 5), st: S.battleStatus(S.derive()) }); return 1; })()`));
  await wait(3000);
  console.log('快进', await advance(t, 'st.wave >= 2 && st.foes.length >= 3', 8));
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; const pk = () => { for (let i = 0; i < 4; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) { x.click(); continue; } if (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) { b.pick(0); continue; } break; } }; pk(); ${code} })()`);
  for (const [k, delay] of KEYS) {
    const r = await B(`b.clearPlants(); b.plantKey('${k}', 3); const n0 = b.mf().filter((x) => x.startsWith('${k}:')).length; b.hold(false);
      for (let t = 0; t < 9000; t += 50) { pk(); if (b.state.foes.length >= 3 && t % 1000 === 0) b.spread(); b.run(50); if (b.mf().filter((x) => x.startsWith('${k}:')).length > n0) break; }
      b.run(${delay}); b.hold(true); b.draw(); return b.mf().filter((x) => x.startsWith('${k}:')).slice(-1)[0] || 'none'`);
    console.log(k, r);
    await shot(`1-${k}`, 600);
  }
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
