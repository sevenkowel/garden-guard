// 12-19：小程序里打开选卡 136 毫秒花在哪：声音、弹框、解析 HTML、对战页重画
const { open } = require('./lib');
(async () => {
  const t = await open('pickprobe');
  await t.tapSel('.btn', '进入花园'); await t.wait(2500); await t.closeModals();
  console.log(await t.get(`(() => {
    const g = require('dom/globals.js'); g.location.search = '?nosync';
    const { sfx } = require('web/sound.js'); const A = require('web/app.js'); const S = require('web/store.js'); const B = require('web/battle.js');
    const tm = (f) => { const t0 = Date.now(); f(); return Date.now() - t0; };
    const out = {};
    out.sfx = tm(() => sfx.tap());
    out.sfx2 = tm(() => sfx.tap());
    out.derive = tm(() => S.derive());
    out.modalSmall = tm(() => { const m = A.modal('<p>x</p>'); m.close(); });
    const html = '<div>' + '<button class="ck"><span><img src="/a.webp"><b>x</b></span></button>'.repeat(24) + '</div>';
    out.parse24 = tm(() => { const d = document.createElement('div'); d.innerHTML = html; });
    B.openBattle();
    out.pickClick = tm(() => document.querySelector('[data-a="pick"]').click());
    out.pickClick2 = tm(() => { document.querySelector('.bt-pick [data-p="ok"]').click(); document.querySelector('[data-a="pick"]').click(); });
    return out; })()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
