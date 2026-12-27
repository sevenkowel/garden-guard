// 每日对战（2026-12-12）：点植物看详情、Boss 震地 / 暴怒（蓄力 → 冲击波 → 发红 + 火星）
// node scripts/mini-test/boss.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('boss');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await startBattle(t); await wait(3000);
  for (let k = 0; k < 12; k++) {
    const r = await advance(t, 'st.foes.some((f) => f.boss) && st.plants.length >= 3', 6);
    console.log('快进到 Boss', k, r, await get(`window.__battle.state.wave`));
    if (r === 'ok' || r === 'finished') break;
    await run(`const x = document.querySelector('[data-a="next"]') || btn('继续'); x && x.click()`); await wait(800);
  }
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; for (let i = 0; i < 3; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (!x || /接着打/.test(x.textContent)) break; x.click(); } ${code} })()`);
  const tip = () => run(`const x = document.querySelector('#bt-overlay [data-a="foeok"]'); x && x.click()`);
  await wait(500); await B(`b.run(3500); return 1`); await tip();
  console.log('状态', await B(`const s = b.state; return { wave: s.wave, plants: s.plants, boss: s.foes.filter((f) => f.boss) }`));
  // 点一棵植物：详情
  console.log('点植物', await B(`return b.tapPlant(0)`)); await shot('1-plant'); await B(`return 1`);
  await tip(); await wait(300);
  // 震地：预警 → 跺地
  console.log('震地', await B(`b.bossAt(-1); const r = b.bossSkill('slam'); b.run(100); b.hold(true); return r`)); await shot('2-slam-warn', 600);
  await B(`b.hold(false); b.run(1100); b.hold(true); return 1`); await shot('3-slam-hit', 300);
  await B(`b.hold(false); b.run(600); b.hold(true); return b.state.slept`).then((n) => console.log('震地后晕住', n)); await shot('4-stunned', 300);
  // 暴怒：蓄力 → 冲击波 → 之后身上发红、冒火星
  console.log('暴怒', await B(`b.hold(false); const r = b.bossHp(0.45); b.run(400); b.hold(true); return r`)); await shot('5-roar', 300);
  await B(`b.hold(false); b.run(800); b.hold(true); return 1`); await shot('6-quake', 300);
  await B(`b.hold(false); b.run(1500); b.hold(true); return 1`); await shot('7-raged', 300);
  console.log('Boss', await B(`return b.state.foes.filter((f) => f.boss)`));
  // 冲锋：红箭头 → 猛冲，撞晕路边植物
  console.log('冲锋', await B(`for (let i = 0; i < 3 && b.state.pendingPicks; i++) b.pick(0); b.hold(false); b.bossAt(-1); const r = b.bossSkill('charge'); b.run(1000); b.hold(true); return [r, b.state.slept]`)); await shot('8-charge', 300);
  console.log('撞晕', await B(`b.hold(false); b.run(400); b.hold(true); return [b.state.slept, b.state.foes.filter((f) => f.boss)[0]]`)); await shot('9-trample', 300);
  // 召唤：血掉到 0.65、0.3 各叫一次
  console.log('召唤', await B(`b.hold(false); const n0 = b.state.foes.length; b.bossHp(0.25); b.run(300); b.hold(true); return [n0, b.state.foes.length, b.state.foes.filter((f) => f.boss)[0]?.skill]`)); await shot('10-summon', 300);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
