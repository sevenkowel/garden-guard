// 12-17：每日对战新玩法在小程序里跑一遍（今日规则、波次花样、连杀、完美守住、二选一、宝箱、Boss 弱点、地图机关、随机事件、挪植物）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('play1217');
  await t.get(`(() => { window.__rule = 'elite'; window.__ev = 'gold'; return 1; })()`);
  console.log('开局', await startBattle(t)); await t.wait(2500);
  console.log('开场', await t.get(`document.querySelector('.arena-cue')?.textContent || ''`));
  await t.shot('p_intro', 400);
  await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.openAll(); for (let i = 0; i < T.slots().length; i++) T.put(i, 'pea'); return 1; })()`);
  // 宝箱：放一个，截图，点掉
  await t.get(`(() => { window.__battle.hold(true); return window.__battleTest.loot(0.5, 0.45); })()`);
  await t.shot('p_loot', 500);
  console.log('点宝箱', await t.get(`(() => { const T = window.__battleTest; const [x, y] = T.loot()[0]; return T.tapLoot(x, y - 20); })()`));
  // 往下打：自动选卡（挑战选「接受挑战」），打完整局
  for (let r = 0; r < 120; r++) {
    const s = await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.hold(false);
      for (let i = 0; i < 40; i++) {
        if (b.state.finished) return 'end';
        const o = [...document.querySelectorAll('.bt-opt')]; const tt = document.querySelector('.bt-pick-title')?.textContent || '';
        if (o.length) { (tt.includes('挑战') ? o[1] : o[0]).click(); continue; }
        const ok = document.querySelector('[data-a="foeok"]'); if (ok) { ok.click(); continue; }
        b.slot(0); if (i % 10 === 0) T.heal(); b.run(200);
      }
      return b.state.wave; })()`);
    if (s === 'end') break;
    if (r === 30) await t.shot('p_mid', 300);
  }
  console.log('计数', await t.get('window.__battleTest.fa()'));
  await t.shot('p_end', 600);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
