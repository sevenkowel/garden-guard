// 觉醒卡的显示：卡册小卡、详情大卡（等级牌、觉醒牌、品质角标）、每日对战选卡（等级牌居中、属性右上）、带带队力角标的地下城挑卡
// node scripts/mini-test/awk.js（只在内存里把已激活的卡标成已觉醒，不写记录）
const { open } = require('./lib');
(async () => {
  const t = await open('awk');
  await t.run(`const S = require('web/store.js'); const d = S.derive(); for (const k of d.activated) d.awakened.add(k)`);
  await t.run(`document.querySelector('[data-bm="cards"]').click()`); await t.wait(2000);
  await t.run(`document.querySelector('.card-grid').scrollIntoView()`); await t.shot('01_卡册', 1500);
  await t.run(`document.querySelector('.card-grid .gcard:not(.sealed):not(.unknown)').click()`); await t.shot('02_详情', 2000);
  await t.run(`document.querySelector('.cp-body').scrollTop = 380`); await t.shot('03_详情成长', 1000);
  await t.run(`document.querySelector('[data-a="back"]').click()`); await t.wait(800);
  await t.run(`[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('花园')).click()`); await t.wait(1200);
  await t.run(`document.querySelector('[data-bm="battle"]').click()`); await t.wait(2500);
  await t.run(`document.querySelector('[data-a="pick"]').click()`); await t.shot('04_选卡', 1500);
  await t.run(`const K = require('web/kit.js'); const S = require('web/store.js');
    const div = document.createElement('div'); div.className = 'modal-bg'; div.style.zIndex = 500;
    div.innerHTML = '<div class="dg-cand v2" style="display:flex;gap:6px;background:#fff8e6;padding:10px">' + ['pea', 'twin_sun', 'nut'].map((k) => '<div style="width:110px">' + K.cardTile(k, S.derive(), { cls: 'dg-ck', size: 56, corner: K.leafIcon(14) + '3', sub: '范围' }) + '</div>').join('') + '</div>';
    document.body.appendChild(div)`);
  await t.shot('05_地下城挑卡', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
