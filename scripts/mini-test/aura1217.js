// 12-17 晚：光环圈里的波纹（声波 / 海浪 / 旋转 / 扩散）、共鸣、花瓣守护、要塞坚果小兵大小
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('aura1217');
  console.log('开局', await startBattle(t)); await t.wait(4000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); return b.plantKey('double_pea', 0); })()`);
  await t.get(`(() => { const T = window.__battleTest; T.put(0, 'midas'); T.put(1, 'galaxy_pea'); T.put(2, 'crown'); T.put(3, 'clockflower'); T.put(4, 'aurora'); T.put(5, 'fortress'); for (const k of ['midas', 'crown', 'clockflower', 'aurora']) { T.trait(k, 'reso', 1); T.trait(k, 'guard', 1); } return 1; })()`);
  for (let r = 0; r < 4; r++) {
    await t.get(`(() => { const T = window.__battleTest; const b = window.__battle; T.heal(); for (let i = 0; i < 3; i++) T.spawn('normal'); b.hold(false); for (let i = 0; i < 90; i++) { if (i % 10 === 0) { const o = [...document.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); b.hold(false); } b.run(33); } if (${r} === 2) T.zzz(1, 'ice'); b.hold(true); return 1; })()`);
    await t.wait(700); await t.shot(`a_${r}`, 60);
  }
  console.log('本事', await t.get('JSON.stringify(window.__battleTest.fa())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
