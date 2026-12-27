// 性能（2026-12-12 夜）：僵尸多的时候每帧画面要几毫秒
// node scripts/mini-test/perfdraw.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('perfdraw');
  const { run, get, wait, closeModals, shot } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await startBattle(t); await wait(3000);
  console.log('快进', await advance(t, 'st.foes.length >= 10 && !st.paused && !st.placing && !st.pendingPicks', 20));
  const S = () => get(`(() => { const s = require('dom/globals.js').window.__battle.state; const r = require('dom/bom.js').rafStat || {}; return { t: s.drawT, n: s.drawN, foes: (s.foes || []).length, wave: s.wave, r: { ...r } }; })()`);
  const a = await S(); await wait(4000); const b = await S();
  console.log('僵尸', a.foes, '→', b.foes, '波', b.wave, '这 4 秒每帧画面', ((b.t - a.t) / Math.max(1, b.n - a.n)).toFixed(2), 'ms，帧数', b.n - a.n);
  if (a.r) console.log('raf 4 秒', { calls: b.r.calls - a.r.calls, lead: b.r.lead - a.r.lead, runs: b.r.runs - a.r.runs, iv: b.r.iv });
  await shot('0', 200);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
