// 12-17：光环花「本事更强」写出自己的本事；学霸豆（连锁电）有自己的一套特技
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('trait1217');
  console.log('开局', await startBattle(t)); await t.wait(2500);
  await t.get(`(() => { const b = window.__battle; b.openAll(); const T = window.__battleTest; T.put(0, 'midas'); T.put(1, 'scholar_pea'); return 1; })()`);
  for (const re of ['本事更强', '落雷|电麻|导电|多跳']) {
    console.log(re, await t.get(`(() => { const b = window.__battle; for (let i = 0; i < 30; i++) { b.levelUp(); const txt = [...document.querySelectorAll('.bt-opt')].map((x) => x.textContent).join(' | '); if (/${re}/.test(txt)) return txt; const o = document.querySelectorAll('.bt-opt'); if (o.length) o[o.length - 1].click(); b.slot(0); } return 'none'; })()`));
    await t.shot(re.slice(0, 2), 600);
    await t.get(`(() => { const o = document.querySelectorAll('.bt-opt'); if (o.length) o[0].click(); window.__battle.slot(0); return 1; })()`);
  }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
