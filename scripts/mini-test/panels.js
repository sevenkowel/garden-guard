// 单独渲染：结算面板的碎片格、地下城「胜利」横幅、长名字小卡
// node scripts/mini-test/panels.js
const { open } = require('./lib');
(async () => {
  const t = await open('panels');
  console.log(await t.run(`const K = require('web/kit.js'); const S = require('web/store.js');
    const div = document.createElement('div'); div.className = 'modal-bg'; div.style.zIndex = 500;
    div.innerHTML = '<div style="width:100%;max-width:420px;max-height:90vh;overflow:auto">' + K.resultPanel({ won: true, title: '测试', cards: [{ key: 'pea', gain: 4 }, { key: 'nut', gain: 3 }, { key: 'sunflower', gain: 2 }], btns: [{ label: '好', a: 'x' }] }, S.derive())
      + '<div class="dgf-result" style="display:flex;justify-content:center;margin-top:30px"><span class="dgf-ribbon img win"><img src="/sprites/dungeon/ui_victory_banner.webp" alt=""><b>胜利</b></span></div>'
      + '<div class="bt-slots v2" style="position:relative;margin-top:20px">' + ['twin_sun', 'pea', 'twin_sun', 'nut', 'twin_sun'].map((k) => K.cardTile(k, S.derive(), { cls: 'bt-slot ck-mini', size: 40 })).join('') + '</div></div>';
    document.body.appendChild(div)`));
  await t.shot('01_面板', 2000);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
