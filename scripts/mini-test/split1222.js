// 12-22 拆分后核对：分包里的卡片详情、各弹框、注册流程能打开，对战能打到 Boss
// node scripts/mini-test/split1222.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('split1222'); const top = `([...document.querySelectorAll('.modal-bg')].pop() || { textContent: '（没有弹框）' }).textContent.replace(/\\s+/g, ' ').trim().slice(0, 60)`;
  if (await t.run(`const b = btn('进入花园'); b.click()`) === 'ok') { await t.wait(2500); await t.closeModals(); }
  console.log('主页加载耗时', await t.call(() => JSON.stringify(getApp().perf.boot || Object.keys(getApp().perf))));
  for (const tab of ['info', 'up', 'skin']) { console.log(tab, await t.run(`require('web/app.js').openCard('pea', { tab: '${tab}' })`)); await t.wait(1500); console.log('  ', await t.get(top)); if (tab === 'info') await t.shot('01_卡片', 300); await t.closeModals(); }
  for (const [n, sel] of [['领奖台', '[data-bm="podium"]']]) { const r = await t.run(`const b = $('${sel}'); if (!b) throw new Error('这页没有入口'); b.click()`); await t.wait(1500); console.log(n, r, await t.get(top)); await t.closeModals(); }
  console.log('开局', await startBattle(t)); await t.wait(3500); await t.shot('02_开局', 300);
  console.log('快进到 Boss', await advance(t, 'st.foes.some((f) => f.boss)')); await t.shot('03_Boss', 800);
  console.log('状态', await t.get(`(() => { const st = window.__battle.state; return { wave: st.wave, hearts: st.hearts, plants: st.plants.length, finished: !!st.finished }; })()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
