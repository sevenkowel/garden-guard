// 12-18：点「开始对战」马上出加载页（进度条），战场和第一次选卡好了再揭开；巨大化的竹笋 / 太空火箭打出来的也变大
const { open } = require('./lib');
(async () => {
  const t = await open('load1218');
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    require('web/battle.js').openBattle(); return 1`);
  await t.wait(1500);
  console.log('点开始', await t.get(`(() => { const b = document.querySelector('[data-a="go"]'); if (!b) return 'no-btn'; b.click(); return !!document.querySelector('.bt-load'); })()`));
  await t.shot('l_cover', 150);
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const s = await t.get(`(() => { const l = document.querySelector('.ld-fill'); return l ? l.style.width : (document.querySelector('.modal-bg') ? 'modal' : 'gone'); })()`);
    seen.push(s); if (s === 'gone') break; await t.wait(150);
  }
  console.log('进度', seen.join(' '));
  await t.shot('l_pick', 400);
  console.log('选卡', await t.get(`document.querySelectorAll('#bt-overlay .bt-opt').length`));
  // 巨大化：竹笋火箭、太空火箭练满，打一会儿截图
  await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.pick(0); b.slot(0); b.clearPlants(); b.openAll();
    for (const k of ['bamboo_rocket', 'space_rocket']) { b.plantKey(k, 0); T.trait(k, 'giant', 3); } return 1; })()`);
  for (let r = 0; r < 30; r++) {
    const s = await t.get(`(() => { const b = window.__battle; const T = window.__battleTest; b.hold(false);
      for (let i = 0; i < 60; i++) { const ok = document.querySelector('[data-a="foeok"]'); if (ok) ok.click();
        while (b.state.pendingPicks > 0 && document.querySelector('#bt-overlay .bt-opt')) b.pick(0);
        T.heal(); b.run(50); const f = T.rfx(); if (f.missile > 0 && f.sprout.some((x) => x > 80 && x < 300)) { b.hold(true); return 'got'; } }
      return ''; })()`);
    if (s === 'got') { console.log('抓到火箭和竹笋'); break; }
  }
  await t.shot('l_giant', 400);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
