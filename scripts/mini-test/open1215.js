// 12-15：进每日对战不闪：出战页等战场摆好（底图、第一次选卡、截图）再关
// 每 20ms 记一次：出战页在不在、战场藏没藏、选卡面板、截图
const { open } = require('./lib');
(async () => {
  const t = await open('open1215');
  await t.run(`btn('进入花园').click()`); await t.wait(4000); await t.closeModals();
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null; require('web/battle.js').openBattle()`);
  await t.wait(2500);
  await t.run(`const D = require('dom/globals.js').document; const log = []; const t0 = Date.now(); globalThis.__openLog = log;
    const iv = setInterval(() => { const a = D.querySelector('.battle-arena'); const sn = D.querySelector('#bt-snap');
      const cv = D.querySelector('canvas.game'); const st = [D.querySelector('.modal-bg') ? '弹框' : '-', cv ? cv.width + 'x' + cv.height : '无画布', a ? (a.style.visibility === 'hidden' ? '战场藏' : '战场露') : '无战场', D.querySelector('#bt-overlay .panel') ? '选卡' : '-', sn && !sn.hidden ? '截图' : '-'].join(' ');
      if (!log.length || log[log.length - 1][1] !== st) log.push([Date.now() - t0, st]); if (Date.now() - t0 > 8000) clearInterval(iv); }, 20);
    [...D.querySelectorAll('button')].find((b) => b.dataset.a === 'go').click();`);
  await t.wait(1200);
  await t.shot('01_刚进', 0);
  await t.wait(7000);
  console.log(await t.get('globalThis.__openLog.map((x) => x[0] + "ms " + x[1]).join("\\n")'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
