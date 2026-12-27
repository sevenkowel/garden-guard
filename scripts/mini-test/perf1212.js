// 性能（2026-12-12 夜）：小程序 requestAnimationFrame 跟着画布刷新走、切后台对战停住
// node scripts/mini-test/perf1212.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('perf1212');
  const { run, get, shot, wait, closeModals } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await startBattle(t); await wait(3000);
  // 开局选卡：后面垫的战场截图应该是本机文件路径，不是几百 KB 的 data: 地址
  console.log('截图垫底', await get(`(() => { const im = document.querySelector('#bt-snap, .bt-snap, img[class*=snap]'); return im ? [im.hidden, im.src.slice(0, 40), im.src.length] : 'no-snap'; })()`));
  await shot('0-pick', 800);
  console.log('快进', await advance(t, 'st.wave >= 1 && !st.paused && !st.placing && !st.pendingPicks', 8));
  const S = () => get(`(() => { const s = require('dom/globals.js').window.__battle.state; return { clock: s.clock, frames: s.frames, paused: s.paused, draw: s.draw, foes: (s.foes || []).length }; })()`);
  const a = await S(); await wait(3000); const b = await S();
  console.log('前台 3 秒', a, b, '帧/秒', ((b.frames - a.frames) / 3).toFixed(1), '游戏时钟走了', b.clock - a.clock);
  await shot('0-front', 300);
  // 模拟切后台（页面 onHide）
  await t.call(new Function(`const p = getCurrentPages().pop(); p.onHide(); return 1`));
  const c = await S(); await wait(3000); const d = await S();
  console.log('后台 3 秒', c, d, '时钟走了', d.clock - c.clock, '帧', d.frames - c.frames);
  await t.call(new Function(`const p = getCurrentPages().pop(); p.onShow(); return 1`));
  const e = await S(); await wait(2000); const f = await S();
  console.log('回前台 2 秒', '时钟走了', f.clock - e.clock, '帧/秒', ((f.frames - e.frames) / 2).toFixed(1));
  await shot('1-back', 300);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
