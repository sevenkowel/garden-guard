// 12-15：主包减肥后派遣页（挪进分包 learn/expedition.js）能打开；对战选坑时底栏高度不变（以前矮 12px，种下时画面闪、缩放）
// node scripts/mini-test/slim1215.js
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('slim1215');
  console.log('选人', await t.run(`btn('进入花园').click()`)); await t.wait(4000); await t.closeModals();
  console.log('去游戏页', await t.run(`$('[data-tab="sport"]').click()`)); await t.wait(2500);
  console.log('点派遣', await t.run(`$('[data-act="expedition"]').click()`)); await t.wait(3500);
  console.log('派遣页', await t.get(`document.querySelectorAll('[data-spot]').length`));
  await t.shot('01_派遣', 500);
  await t.run(`$('[data-spot]').click()`); await t.wait(1500);
  console.log('选卡', await t.get(`!!$('.exp-pick')`));
  await t.shot('02_选卡', 400);
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const h = `(() => { const r = $('.bt-bar').getBoundingClientRect(); const c = $('.arena-main').getBoundingClientRect(); return [Math.round(r.height), Math.round(c.height), window.__battle.state.placing]; })()`;
  console.log('平时', await t.get(h));
  await t.run(`(async () => { const b = window.__battle; b.openAll(); for (let k = 0; k < 10; k++) { b.levelUp(); await new Promise((r) => setTimeout(r, 300)); const i = b.opts().findIndex((x) => x.startsWith('new')); if (i < 0) { b.pick(0); await new Promise((r) => setTimeout(r, 300)); if (b.state.placing) b.slot(0); await new Promise((r) => setTimeout(r, 300)); continue; } b.pick(i); return; } })()`);
  await t.wait(5000);
  console.log('选坑时', await t.get(h));
  await t.shot('03_选坑', 300);
  await t.run(`window.__battle.slot(0)`); await t.wait(800);
  console.log('种下后', await t.get(h));
  console.log('帧', await t.get('window.__battle.frames()'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
