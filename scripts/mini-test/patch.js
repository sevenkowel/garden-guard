// 「只改变了的地方」（public/js/patch.js）在迷你 DOM 里的自检（2026-12-09）
// 打开每日对战 → 选卡面板 → 拿下 / 放回一张卡，检查：节点是原来那个、✕ 还在、标题数字对；再开一组课堂题答一题
// node scripts/mini-test/patch.js
const { open } = require('./lib');
(async () => {
  const t = await open('patch');
  await t.get(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('进入花园')); if (b) b.click(); return !!b; })()`);
  await t.wait(2500);
  await t.get(`(() => { document.querySelectorAll('.modal-bg').forEach((x) => x.remove()); return 1; })()`);
  const r = await t.get(`(() => { const b = document.querySelector('[data-bm="battle"]'); if (b) b.click(); return !!b; })()`);
  await t.wait(1500);
  console.log('打开对战', r);
  console.log(await t.get(`(() => {
    const intro = document.querySelector('.bt-intro');
    if (!intro) return '没有出战页';
    intro.querySelector('[data-a="pick"]').click();
    const pk = document.querySelector('.bt-pick');
    const grid = pk.querySelector('.bt-deck');
    const first = grid.firstElementChild;
    const out = pk.querySelector('.bt-deck [data-out]');
    const k = out && out.dataset.out;
    const h0 = pk.querySelector('h3').textContent;
    if (out) out.click();
    const h1 = pk.querySelector('h3').textContent;
    const back = k && pk.querySelector('.bt-deck [data-in="' + k + '"]');
    const same = back === out;
    if (back) back.click();
    const h2 = pk.querySelector('h3').textContent;
    return JSON.stringify({ h0, h1, h2, same, gridSame: grid === pk.querySelector('.bt-deck'), firstSame: first === grid.firstElementChild,
      x: pk.querySelectorAll('.m-x').length, xIntro: intro.querySelectorAll('.m-x').length });
  })()`));
  await t.shot('01_选卡', 1500);
  console.log(await t.get(`(() => {
    const pk = document.querySelector('.bt-pick');
    pk.querySelector('[data-elf]:not(.on)') && pk.querySelector('[data-elf]:not(.on)').click();
    return pk.querySelector('[data-elf].on').dataset.elf + ' · ' + pk.querySelectorAll('.bt-deck > *').length + ' 张';
  })()`));
  await t.shot('02_筛选', 1200);
  console.log(await t.get(`(() => { document.querySelectorAll('.modal .m-x').forEach((x) => x.click()); return document.querySelectorAll('.modal').length; })()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
