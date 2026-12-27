// 14 张觉醒立绘重出（2026-12-13）：在小程序里把 14 张图摆一排，确认都能加载、拿到的是新图（不是本机旧缓存）
// node scripts/mini-test/awaken1213.js
const { open } = require('./lib');
const KS = 'ice_pea cosmic_gatling steam_pea cherry_pea crown sun_god happy_home masterpiece butter_sun midas archmage bomb_nut fortress guardian'.split(' ');
(async () => {
  const t = await open('awaken1213');
  await t.closeModals();
  await t.run(`const d = document.createElement('div'); d.className = 'modal-bg'; d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:99;background:#2e3440;display:flex;flex-wrap:wrap;align-content:flex-start;padding-top:90px';
    d.innerHTML = ${JSON.stringify(KS)}.map((k) => '<img src="/sprites/awaken/' + k + '.webp" style="width:25%;height:auto;aspect-ratio:1">').join(''); document.body.appendChild(d)`);
  await t.shot('all14', 4000);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
